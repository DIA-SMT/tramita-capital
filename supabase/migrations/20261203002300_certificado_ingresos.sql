-- =====================================================================
-- Certificado de trabajo e ingresos con firma autorizada (03/12/2026)
--
-- Capital Humano aceptó como solución provisoria que Registro genere el
-- certificado de ingresos con su programa «Emisión de Certificados de
-- Ingresos» y lo adjunte al trámite, pero pidió la firma del funcionario
-- autorizado antes de entregarlo. Se usa la emisión con firma autorizada
-- de la migración 001900: la Dirección autoriza una vez con su clave en
-- «Mi firma» y cada certificado sale con su firma y el QR.
--
-- - tipos_tramite.emision_adjunto: clave del documento que el certificado
--   firma (certificado_ingresos). Sin él adjunto, no se emite.
-- - emitir_certificado: exige ese documento, lo identifica en el texto
--   (nombre y SHA-256) y en datos.certificado, completa {{periodo}} y usa
--   el nombre del trámite en el título de la foja. Lo demás, igual.
-- =====================================================================

alter table public.tipos_tramite
  add column if not exists emision_adjunto text;

comment on column public.tipos_tramite.emision_adjunto is
  'Clave del documento que firma el certificado de emisión automática (lo adjunta el área antes de emitir), por ejemplo certificado_ingresos.';

/**
 * Emite el certificado de un expediente de emisión automática y lo cierra.
 * - El/la agente que lo inició: solo si su perfil confirma «Liquida SÍ» con un dato de menos de
 *   vigencia_dato_liquida() días y hay una autorización de firma vigente. Si no, devuelve
 *   {emitido: false, motivo} y el pedido sigue en Registro.
 * - Una persona del área que tiene el expediente (Registro): después de controlar en Civitas. Deja el dato
 *   «Liquida SÍ» al día en el perfil, y puede completar la fecha de ingreso y la situación de revista.
 * - Si el trámite firma un documento adjunto (tipos_tramite.emision_adjunto, migración 002300), hace falta que el área
 *   lo haya adjuntado: si no, el/la agente recibe {emitido: false, motivo: 'documento'} y el área, un error.
 *   El certificado lo identifica por nombre y SHA-256.
 * Devuelve {emitido: true, actuacion_id, numero}. Si ya se emitió, devuelve el mismo certificado.
 */
create or replace function public.emitir_certificado(
  p_expediente        uuid,
  p_fecha_ingreso     date default null,
  p_situacion_revista text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_hoy     date := (now() at time zone 'America/Argentina/Tucuman')::date;
  v_exp     public.expedientes;
  v_tipo    public.tipos_tramite;
  v_area    boolean;
  v_aut     public.autorizaciones_firma;
  v_firma   public.firmas_registradas;
  v_perfil  public.perfiles;
  v_modelo  text;
  v_num     text;
  v_fecha   text;
  v_texto   text;
  v_act     public.actuaciones;
  v_previo  public.actuaciones;
  v_doc     public.documentos;
begin
  select * into v_exp from public.expedientes where id = p_expediente for update;
  if not found then
    raise exception 'Expediente inexistente';
  end if;
  select * into v_tipo from public.tipos_tramite where id = v_exp.tipo_tramite_id;
  if not v_tipo.emision_automatica then
    raise exception 'Este trámite no emite certificado' using errcode = '22023';
  end if;

  v_area := public.es_miembro_area(v_exp.area_actual_id) or public.es_admin();
  if not v_area and v_exp.iniciador_id is distinct from v_uid then
    raise exception 'Solo el/la agente que lo pidió o el área que tiene el expediente' using errcode = '42501';
  end if;

  select * into v_previo from public.actuaciones
   where expediente_id = v_exp.id and tipo::text = 'certificado' and estado = 'firmada'
   order by foja desc limit 1;
  if found then
    return jsonb_build_object('emitido', true, 'actuacion_id', v_previo.id, 'numero', v_previo.datos -> 'protocolo' ->> 'numero');
  end if;
  if v_exp.estado not in ('iniciado', 'en_tramite') then
    raise exception 'El expediente está cerrado o en otro estado: no se emite el certificado';
  end if;

  -- El documento que el certificado firma (el certificado de ingresos que genera Registro con su programa).
  if v_tipo.emision_adjunto is not null then
    select * into v_doc from public.documentos
     where expediente_id = v_exp.id and requisito_clave = v_tipo.emision_adjunto
     order by created_at desc limit 1;
    if not found then
      if v_area then
        raise exception 'Primero adjuntá el certificado de ingresos que genera el programa de Registro.' using errcode = '22023';
      end if;
      return jsonb_build_object('emitido', false, 'motivo', 'documento');
    end if;
  end if;

  -- Firma autorizada vigente (con la firma registrada activa).
  select a.* into v_aut
    from public.autorizaciones_firma a
    join public.firmas_registradas f on f.id = a.registro_id and f.activa
   where a.tipo_tramite_id = v_tipo.id and a.revocada_at is null;
  if not found then
    if v_area then
      raise exception 'La Dirección todavía no autorizó la emisión automática de este certificado (en "Mi firma").' using errcode = '42501';
    end if;
    return jsonb_build_object('emitido', false, 'motivo', 'autorizacion');
  end if;
  select * into v_firma from public.firmas_registradas where id = v_aut.registro_id;

  if v_area then
    -- Registro controló en Civitas: el dato queda al día para el próximo pedido.
    update public.perfiles
       set liquida = true, liquida_al = v_hoy,
           fecha_ingreso = coalesce(p_fecha_ingreso, fecha_ingreso),
           situacion_revista = coalesce(nullif(left(trim(p_situacion_revista), 120), ''), situacion_revista)
     where id = v_exp.iniciador_id;
  end if;
  select * into v_perfil from public.perfiles where id = v_exp.iniciador_id;

  if not v_area then
    if v_perfil.liquida is not true or v_perfil.liquida_al is null or v_perfil.liquida_al < v_hoy - public.vigencia_dato_liquida() then
      return jsonb_build_object('emitido', false, 'motivo', 'liquida');
    end if;
    if nullif(trim(coalesce(v_perfil.legajo, '')), '') is null then
      return jsonb_build_object('emitido', false, 'motivo', 'datos');
    end if;
  end if;

  select cuerpo into v_modelo
    from public.plantillas
   where tipo_tramite_id = v_tipo.id and tipo_documento::text = 'certificado' and activa
   order by version desc limit 1;
  if v_modelo is null then
    raise exception 'El trámite no tiene modelo de certificado en el catálogo';
  end if;

  v_num := public.siguiente_certificado();
  v_fecha := to_char(v_hoy, 'DD/MM/YYYY');
  -- Los marcadores opcionales traen su propia puntuación: si falta el dato, desaparecen.
  v_texto := v_modelo;
  v_texto := replace(v_texto, '{{numero_certificado}}', v_num);
  v_texto := replace(v_texto, '{{fecha_certificado}}', v_fecha);
  v_texto := replace(v_texto, '{{agente}}', coalesce(nullif(trim(concat_ws(' ', v_perfil.nombre, v_perfil.apellido)), ''), '—'));
  v_texto := replace(v_texto, '{{cuil}}', coalesce(nullif(trim(v_perfil.cuil), ''), '—'));
  v_texto := replace(v_texto, '{{legajo}}', coalesce(nullif(trim(v_perfil.legajo), ''), '—'));
  v_texto := replace(v_texto, '{{desde_ingreso}}', coalesce(', desde el ' || to_char(v_perfil.fecha_ingreso, 'DD/MM/YYYY'), ''));
  v_texto := replace(v_texto, '{{situacion_revista}}', coalesce(', en ' || nullif(trim(v_perfil.situacion_revista), ''), ''));
  v_texto := replace(v_texto, '{{categoria}}', coalesce(', categoría ' || nullif(trim(v_perfil.categoria), ''), ''));
  v_texto := replace(v_texto, '{{dependencia}}', coalesce(', dependiente de ' || nullif(trim(v_perfil.dependencia), ''), ''));
  v_texto := replace(v_texto, '{{reparticion}}', coalesce(', con prestación de servicios en ' || nullif(trim(v_perfil.reparticion), ''), ''));
  v_texto := replace(v_texto, '{{presentar_ante}}', coalesce(nullif(left(trim(v_exp.datos ->> 'presentar_ante'), 200), ''), 'quien corresponda'));
  v_texto := replace(v_texto, '{{periodo}}', coalesce(nullif(left(trim(v_exp.datos ->> 'periodo'), 40), ''), '—'));
  v_texto := replace(v_texto, '{{archivo_certificado}}', coalesce(v_doc.nombre_archivo, '—'));
  v_texto := replace(v_texto, '{{huella_certificado}}', coalesce(v_doc.sha256, '—'));

  v_act := public._incorporar_actuacion(
    v_exp.id, 'certificado', v_tipo.nombre || ' N.º ' || v_num, v_texto,
    jsonb_build_object(
      'firma', jsonb_build_object(
        'tipo', 'automatica',
        'autorizacion_id', v_aut.id,
        'autorizada_at', v_aut.created_at,
        'registro_id', v_aut.registro_id,
        'aclaracion', v_aut.aclaracion,
        'cargo', v_aut.cargo,
        'visible', v_firma.visible,
        'tinta', coalesce(v_firma.tinta, '#1e3a8a')
      ),
      'protocolo', jsonb_build_object('numero', v_num, 'fecha', v_fecha),
      'certificado', jsonb_build_object(
        'emision', case when v_area then 'registro' else 'automatica' end,
        'verificado_por', case when v_area then v_uid end,
        'liquida_al', v_perfil.liquida_al,
        'documento_id', v_doc.id,
        'archivo', v_doc.nombre_archivo,
        'sha256', v_doc.sha256
      )
    ),
    v_aut.perfil_id, v_exp.area_actual_id
  );

  update public.expedientes
     set estado = 'archivado', resultado = 'aprobado', resuelto_at = now(), asignado_a = null
   where id = v_exp.id;
  insert into public.auditoria (tabla, registro_id, accion, actor_id, datos)
  values ('actuaciones', v_act.id, 'certificado_emitido', v_uid,
          jsonb_build_object('expediente', v_exp.id, 'numero', v_num, 'emision', case when v_area then 'registro' else 'automatica' end));

  return jsonb_build_object('emitido', true, 'actuacion_id', v_act.id, 'numero', v_num);
end;
$$;

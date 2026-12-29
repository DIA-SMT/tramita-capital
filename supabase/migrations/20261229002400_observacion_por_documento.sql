-- =====================================================================
-- Observaciones por documento (sugerencia 2.2 de Capital Humano, 28/12/2026)
--
-- 1. La oficina que observa puede señalar cada documento mal cargado con su
--    motivo: van en los datos de la foja de observación (`datos.documentos`)
--    y en su texto, numerados, para que el agente sepa qué corregir.
-- 2. El agente reemplaza cada documento observado: el archivo nuevo dice a
--    cuál reemplaza (`documentos.reemplaza_id`). Los documentos siguen siendo
--    de solo agregado: el viejo no se toca, queda en el expediente y se
--    reconoce como reemplazado porque otro lo nombra.
-- 3. Lo reemplazado no pasa al legajo digital al archivar.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. El documento nuevo dice a cuál reemplaza (del mismo expediente)
-- ---------------------------------------------------------------------
alter table public.documentos
  add column if not exists reemplaza_id uuid references public.documentos (id);
create index if not exists documentos_reemplaza_idx on public.documentos (reemplaza_id) where reemplaza_id is not null;
comment on column public.documentos.reemplaza_id is
  'Documento del mismo expediente que este reemplaza (por ejemplo, el observado por la oficina). El reemplazado no pasa al legajo.';

create or replace function public.documentos_reemplazo_valido()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.reemplaza_id is not null and not exists (
    select 1 from public.documentos o where o.id = new.reemplaza_id and o.expediente_id = new.expediente_id
  ) then
    raise exception 'Solo se reemplaza un documento del mismo expediente' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists documentos_reemplazo_valido on public.documentos;
create trigger documentos_reemplazo_valido before insert on public.documentos
  for each row execute function public.documentos_reemplazo_valido();

-- ---------------------------------------------------------------------
-- 2. Registrar documentos: cada uno puede indicar a cuál reemplaza
-- ---------------------------------------------------------------------
create or replace function public.registrar_documentos(p_expediente uuid, p_documentos jsonb)
returns public.actuaciones
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_doc    jsonb;
  v_lineas text := '';
  v_area   uuid;
  v_id     uuid;
  v_reemp  text;
begin
  if not public.puede_subir_documento(p_expediente) then
    raise exception 'Sin permiso para adjuntar documentos a este expediente' using errcode = '42501';
  end if;
  if jsonb_typeof(p_documentos) <> 'array' or jsonb_array_length(p_documentos) = 0 then
    raise exception 'No hay documentos para registrar' using errcode = '22023';
  end if;

  for v_doc in select * from jsonb_array_elements(p_documentos) loop
    if public.carpeta_expediente(v_doc ->> 'storage_path') is distinct from p_expediente then
      raise exception 'Ruta de archivo inválida' using errcode = '22023';
    end if;
    if coalesce(v_doc ->> 'sha256', '') !~ '^[0-9a-f]{64}$' then
      raise exception 'Huella SHA-256 inválida' using errcode = '22023';
    end if;
    v_reemp := nullif(v_doc ->> 'reemplaza', '');
    if v_reemp is not null and v_reemp !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Documento a reemplazar inválido' using errcode = '22023';
    end if;
    v_lineas := v_lineas || format(e'- %s%s%s · SHA-256 `%s…`\n',
      v_doc ->> 'nombre_archivo',
      coalesce(' (' || nullif(v_doc ->> 'etiqueta', '') || ')', ''),
      case when v_reemp is not null then
        coalesce(' · reemplaza a ' || (select d.nombre_archivo from public.documentos d where d.id = v_reemp::uuid and d.expediente_id = p_expediente), '')
      else '' end,
      left(v_doc ->> 'sha256', 16));
  end loop;

  select case when public.es_miembro_area(e.area_actual_id) then e.area_actual_id end
    into v_area
  from public.expedientes e where e.id = p_expediente;

  insert into public.actuaciones (expediente_id, tipo, titulo, contenido, datos, autor_id, area_id)
  values (p_expediente, 'documento', 'Documentación acompañada', v_lineas,
          jsonb_build_object('documentos', p_documentos), v_uid, v_area)
  returning id into v_id;

  insert into public.documentos (expediente_id, actuacion_id, requisito_clave, nombre_archivo, storage_path, mime_type, tamano_bytes, sha256, subido_por, reemplaza_id)
  select p_expediente, v_id, nullif(d ->> 'requisito_clave', ''), d ->> 'nombre_archivo', d ->> 'storage_path',
         d ->> 'mime_type', (d ->> 'tamano_bytes')::bigint, d ->> 'sha256', v_uid,
         nullif(d ->> 'reemplaza', '')::uuid
  from jsonb_array_elements(p_documentos) d;

  return public._sellar_actuacion(v_id, v_uid);
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Observar: con un motivo general, o por documento, o las dos cosas
-- ---------------------------------------------------------------------
drop function if exists public.observar_expediente(uuid, text);

create or replace function public.observar_expediente(p_expediente uuid, p_motivo text, p_documentos jsonb default '[]'::jsonb)
returns public.expedientes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_exp    public.expedientes;
  v_item   jsonb;
  v_doc    public.documentos;
  v_lista  jsonb := '[]'::jsonb;
  v_texto  text := '';
  v_motivo text;
  v_nombre text;
  v_n      integer := 0;
begin
  if coalesce(jsonb_typeof(p_documentos), 'null') not in ('array', 'null') then
    raise exception 'Documentos observados inválidos' using errcode = '22023';
  end if;
  if coalesce(trim(p_motivo), '') = '' and coalesce(jsonb_array_length(p_documentos), 0) = 0 then
    raise exception 'Indicá qué debe subsanar el agente' using errcode = '22023';
  end if;
  select * into v_exp from public.expedientes where id = p_expediente for update;
  if not found then
    raise exception 'Expediente inexistente';
  end if;
  if not (public.es_miembro_area(v_exp.area_actual_id) or public.es_admin()) then
    raise exception 'Solo el área que tiene el expediente puede observarlo' using errcode = '42501';
  end if;
  if v_exp.estado in ('resuelto', 'archivado', 'rechazado') then
    raise exception 'El expediente ya está resuelto: no se puede observar';
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_documentos, '[]'::jsonb)) loop
    if coalesce(v_item ->> 'documento_id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Documento observado inválido' using errcode = '22023';
    end if;
    select * into v_doc from public.documentos where id = (v_item ->> 'documento_id')::uuid and expediente_id = v_exp.id;
    if not found then
      raise exception 'El documento observado no es de este expediente' using errcode = '22023';
    end if;
    v_motivo := left(trim(coalesce(v_item ->> 'motivo', '')), 1000);
    if v_motivo = '' then
      raise exception 'Indicá qué tiene que corregir en %', v_doc.nombre_archivo using errcode = '22023';
    end if;
    if v_lista @> jsonb_build_array(jsonb_build_object('documento_id', v_doc.id)) then
      raise exception 'El documento % está dos veces', v_doc.nombre_archivo using errcode = '22023';
    end if;
    -- El nombre del requisito lo manda la pantalla (sale del catálogo); si no viene, el del archivo.
    v_nombre := coalesce(nullif(left(trim(coalesce(v_item ->> 'etiqueta', '')), 200), ''), v_doc.nombre_archivo);
    v_n := v_n + 1;
    v_lista := v_lista || jsonb_build_array(jsonb_build_object(
      'documento_id', v_doc.id,
      'requisito_clave', v_doc.requisito_clave,
      'etiqueta', v_nombre,
      'nombre_archivo', v_doc.nombre_archivo,
      'motivo', v_motivo));
    v_texto := v_texto || case when v_nombre = v_doc.nombre_archivo
      then format(e'%s. %s: %s\n', v_n, v_nombre, v_motivo)
      else format(e'%s. %s (%s): %s\n', v_n, v_nombre, v_doc.nombre_archivo, v_motivo) end;
  end loop;

  v_texto := concat_ws(e'\n\n',
    nullif(trim(coalesce(p_motivo, '')), ''),
    case when v_n > 0 then e'Documentos a corregir:\n' || rtrim(v_texto, e'\n') end);

  perform public._incorporar_actuacion(v_exp.id, 'observacion', 'Observación al agente', v_texto,
    case when v_n > 0 then jsonb_build_object('documentos', v_lista) else '{}'::jsonb end, v_uid, v_exp.area_actual_id);

  update public.expedientes set estado = 'observado' where id = v_exp.id returning * into v_exp;
  return v_exp;
end;
$$;

revoke all on function public.observar_expediente(uuid, text, jsonb) from public, anon;
grant execute on function public.observar_expediente(uuid, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 4. Lo reemplazado no va al legajo digital
-- ---------------------------------------------------------------------
-- Las funciones que archivan copian al legajo los documentos de la documentación final. En lugar de cambiar cada una,
-- el legajo descarta al insertar un documento que otro reemplazó.
create or replace function public.legajo_sin_reemplazados()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.documento_id is not null and exists (select 1 from public.documentos n where n.reemplaza_id = new.documento_id) then
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists legajo_sin_reemplazados on public.legajo_documentos;
create trigger legajo_sin_reemplazados before insert on public.legajo_documentos
  for each row execute function public.legajo_sin_reemplazados();

revoke all on function public.documentos_reemplazo_valido(), public.legajo_sin_reemplazados() from public, anon, authenticated;

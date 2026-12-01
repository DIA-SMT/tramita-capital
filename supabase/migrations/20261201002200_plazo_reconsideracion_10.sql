-- =====================================================================
-- Plazo extraordinario de la reconsideración: hasta las 10 (respuesta de
-- Capital Humano del 30/11/2026, informada por Asesoría Legal).
--
-- La OPA es la Ordenanza N.º 731/82. Su art. 25 admite el recurso en las
-- dos primeras horas del día hábil siguiente al vencimiento, y la atención
-- administrativa es de lunes a viernes de 8 a 13: el límite pasa de las 9
-- (se había calculado desde las 7) a las 10. Lo demás de la función queda
-- igual que en la migración 001700.
-- =====================================================================

/**
 * Plazo de la reconsideración de un expediente, para quien puede verlo (RLS): null si el trámite no la admite,
 * si es un recurso o si todavía no tiene resolución firmada. El último día es el 8.º hábil desde la notificación;
 * el límite, las 10 (las 2 primeras horas desde las 8, inicio de la atención) del día hábil siguiente, por el
 * art. 25 de la OPA (Ordenanza N.º 731/82).
 */
create or replace function public.plazo_reconsideracion(p_expediente uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_exp    public.expedientes;
  v_tipo   public.tipos_tramite;
  v_res    public.actuaciones;
  v_notif  date;
  v_ultimo date;
  v_limite timestamptz;
begin
  select * into v_exp from public.expedientes where id = p_expediente;
  if not found or v_exp.instancia > 0 then
    return null;
  end if;
  select * into v_tipo from public.tipos_tramite where id = v_exp.tipo_tramite_id;
  if v_tipo.reconsideracion is null then
    return null;
  end if;
  select * into v_res from public.actuaciones
   where expediente_id = v_exp.id and tipo = 'resolucion' and estado = 'firmada'
   order by foja desc
   limit 1;
  if not found or v_res.firmada_at is null then
    return null;
  end if;

  v_notif := (v_res.firmada_at at time zone 'America/Argentina/Tucuman')::date;
  v_ultimo := public.dia_habil(v_notif, 8);
  v_limite := (public.dia_habil(v_ultimo, 1) + time '10:00') at time zone 'America/Argentina/Tucuman';

  return jsonb_build_object(
    'notificacion', v_notif,
    'ultimo_dia', v_ultimo,
    'limite', v_limite,
    'vigente', now() <= v_limite,
    'recurso', (
      select jsonb_build_object('id', r.id, 'numero', r.numero, 'estado', r.estado, 'resultado', r.resultado)
        from public.expedientes r
       where r.origen_id = v_exp.id
    )
  );
end;
$$;

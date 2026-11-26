-- =====================================================================
-- Respuestas de Capital Humano del 26/11/2026 (preguntas 1 a 10)
--
-- 1. Tablero en días hábiles y hasta el cierre. La línea de base del área
--    (Informe de Manejo de Expedientes DCH 2024) es la permanencia promedio
--    en días hábiles desde el ingreso hasta la salida o el archivo. El tablero
--    medía días corridos hasta la resolución: ahora mide igual que el área.
--    - dias_habiles_entre(desde, hasta): días hábiles (lunes a viernes, sin
--      public.feriados) después de "desde" y hasta "hasta" inclusive.
--    - expedientes.cerrado_at: cuándo se archivó o rechazó (lo pone un
--      trigger; los ya cerrados toman la fecha de la auditoría).
--    - metricas_por_tipo suma "cerrados" y su promedio_dias pasa a días
--      hábiles hasta el cierre; metricas_resumen, igual (cierres de 90 días).
--
-- 3. Sexo del agente. Civitas lo tiene (Datos Personales) y el área pide que
--    el prenatal de la agente y la maternidad no aparezcan a los hombres.
--    - perfiles.sexo ('F' o 'M'), que cargan Registro, Liquidación o
--      Administración con actualizar_datos_civitas (los agentes no lo
--      escriben: el grant de update de perfiles es por columna).
--    - tipos_tramite.solo_sexo: el catálogo del agente lo oculta a quien
--      tiene cargado otro sexo, y un trigger impide iniciarlo. Sin el dato,
--      se ofrece igual.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Días hábiles
-- ---------------------------------------------------------------------
create or replace function public.dias_habiles_entre(p_desde date, p_hasta date)
returns integer
language sql
stable
set search_path = ''
as $$
  select case
    when p_desde is null or p_hasta is null then null
    else (
      select count(*)::integer
        from generate_series((p_desde + 1)::timestamp, p_hasta::timestamp, interval '1 day') as g(dia)
       where extract(isodow from g.dia) < 6
         and not exists (select 1 from public.feriados f where f.fecha = g.dia::date)
    )
  end;
$$;

comment on function public.dias_habiles_entre(date, date) is
  'Días hábiles (lunes a viernes, sin feriados) después de p_desde y hasta p_hasta inclusive. 0 si es el mismo día.';

grant execute on function public.dias_habiles_entre(date, date) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Fecha de cierre del expediente
-- ---------------------------------------------------------------------
alter table public.expedientes
  add column if not exists cerrado_at timestamptz;

comment on column public.expedientes.cerrado_at is 'Cuándo se archivó o rechazó (salida de Capital Humano). Lo pone un trigger.';

create or replace function public._marcar_cierre()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.estado in ('archivado', 'rechazado') then
    new.cerrado_at := coalesce(new.cerrado_at, now());
  else
    new.cerrado_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists expedientes_marcar_cierre on public.expedientes;
create trigger expedientes_marcar_cierre
  before insert or update of estado on public.expedientes
  for each row execute function public._marcar_cierre();

-- Los ya cerrados: la última vez que la auditoría los vio pasar a archivado o rechazado
-- (si no, su última modificación). Sin tocar updated_at, que usa el tiempo por oficina.
alter table public.expedientes disable trigger expedientes_updated_at;
update public.expedientes e
   set cerrado_at = coalesce(
         (select max(a.created_at)
            from public.auditoria a
           where a.tabla = 'expedientes'
             and a.registro_id = e.id
             and a.accion = 'update'
             and a.datos -> 'despues' ->> 'estado' in ('archivado', 'rechazado')
             and coalesce(a.datos -> 'antes' ->> 'estado', '') not in ('archivado', 'rechazado')),
         e.updated_at)
 where e.estado in ('archivado', 'rechazado')
   and e.cerrado_at is null;
alter table public.expedientes enable trigger expedientes_updated_at;

-- ---------------------------------------------------------------------
-- 3. Métricas en días hábiles hasta el cierre
-- ---------------------------------------------------------------------
create or replace function public.metricas_resumen()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  if not (public.es_interno() or public.es_admin()) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'activos',            count(*) filter (where e.estado in ('iniciado', 'en_tramite', 'observado')),
    'ingresados_hoy',     count(*) filter (where e.created_at >= date_trunc('day', now() at time zone 'America/Argentina/Tucuman') at time zone 'America/Argentina/Tucuman'),
    'resueltos_30d',      count(*) filter (where e.resuelto_at >= now() - interval '30 days'),
    'vencidos',           count(*) filter (where e.estado in ('iniciado', 'en_tramite', 'observado') and e.vence_at < now()),
    'urgentes',           count(*) filter (where e.estado in ('iniciado', 'en_tramite', 'observado') and e.prioridad in ('alta', 'urgente')),
    -- Días hábiles desde el ingreso hasta el cierre, de los cerrados en los últimos 90 días (como la línea de base).
    'promedio_dias',      round((avg(public.dias_habiles_entre(
                              (e.created_at at time zone 'America/Argentina/Tucuman')::date,
                              (e.cerrado_at at time zone 'America/Argentina/Tucuman')::date))
                            filter (where e.cerrado_at >= now() - interval '90 days'))::numeric, 1),
    'linea_base_dias',    (select round(avg(t.linea_base_dias), 1) from public.tipos_tramite t where t.linea_base_dias is not null),
    'hojas_evitadas',     (select count(*) from public.actuaciones a where a.estado = 'firmada') + (select count(*) from public.movimientos),
    'borradores_ia',      (select count(*) from public.ia_generaciones g where g.tipo in ('dictamen', 'resolucion', 'providencia')),
    'borradores_ia_aceptados', (select count(*) from public.ia_generaciones g where g.aceptada)
  ) into v
  from public.expedientes e;
  return v;
end;
$$;

-- Cambia el tipo de resultado (suma "cerrados"): hay que borrarla y crearla de nuevo.
drop function if exists public.metricas_por_tipo();
create function public.metricas_por_tipo()
returns table (
  tipo_id uuid, codigo text, nombre text, total bigint, activos bigint, resueltos bigint, cerrados bigint,
  promedio_dias numeric, linea_base_dias numeric, plazo_dias integer
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not (public.es_interno() or public.es_admin()) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  return query
  select t.id, t.codigo, t.nombre,
         count(e.id),
         count(e.id) filter (where e.estado in ('iniciado', 'en_tramite', 'observado')),
         count(e.id) filter (where e.resuelto_at is not null),
         count(e.id) filter (where e.cerrado_at is not null),
         -- Días hábiles desde el ingreso hasta el cierre, como la línea de base del área.
         round((avg(public.dias_habiles_entre(
                  (e.created_at at time zone 'America/Argentina/Tucuman')::date,
                  (e.cerrado_at at time zone 'America/Argentina/Tucuman')::date))
                filter (where e.cerrado_at is not null))::numeric, 1),
         t.linea_base_dias, t.plazo_dias
  from public.tipos_tramite t
  left join public.expedientes e on e.tipo_tramite_id = t.id
  where t.activo
  group by t.id
  order by count(e.id) desc, t.nombre;
end;
$$;

revoke execute on function public.metricas_por_tipo() from public, anon;
grant execute on function public.metricas_por_tipo() to authenticated;

-- ---------------------------------------------------------------------
-- 4. Sexo del agente y trámites según el sexo
-- ---------------------------------------------------------------------
alter table public.perfiles
  add column if not exists sexo text constraint perfiles_sexo_valido check (sexo in ('F', 'M'));

comment on column public.perfiles.sexo is 'Civitas (Datos Personales): F (femenino) o M (masculino); null sin dato. Lo cargan Registro, Liquidación o Administración.';

alter table public.tipos_tramite
  add column if not exists solo_sexo text constraint tipos_tramite_solo_sexo_valido check (solo_sexo in ('F', 'M'));

comment on column public.tipos_tramite.solo_sexo is 'Solo para agentes de ese sexo según Civitas (prenatal de la agente y maternidad). A quien no tiene el dato se le ofrece igual.';

create or replace function public._tramite_segun_sexo()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_solo text;
  v_sexo text;
begin
  select t.solo_sexo into v_solo from public.tipos_tramite t where t.id = new.tipo_tramite_id;
  if v_solo is null then
    return new;
  end if;
  select p.sexo into v_sexo from public.perfiles p where p.id = new.iniciador_id;
  if v_sexo is not null and v_sexo <> v_solo then
    raise exception 'Este trámite no corresponde según los datos de tu legajo en Civitas. Si el dato está mal, pedí a Registro que lo corrija.'
      using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists expedientes_tramite_segun_sexo on public.expedientes;
create trigger expedientes_tramite_segun_sexo
  before insert on public.expedientes
  for each row execute function public._tramite_segun_sexo();

-- actualizar_datos_civitas suma el sexo (cambia la firma: se borra la anterior).
drop function if exists public.actualizar_datos_civitas(uuid, boolean, date, text);
create function public.actualizar_datos_civitas(
  p_perfil            uuid,
  p_liquida           boolean,
  p_fecha_ingreso     date default null,
  p_situacion_revista text default null,
  p_sexo              text default null
)
returns public.perfiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_perfil public.perfiles;
begin
  if not (public.es_admin() or exists (
    select 1 from public.miembros_area m join public.areas a on a.id = m.area_id
     where m.perfil_id = v_uid and a.codigo in ('REG', 'LIQ')
  )) then
    raise exception 'Los datos de Civitas los cargan Registro, Liquidación o Administración' using errcode = '42501';
  end if;
  if p_fecha_ingreso is not null and p_fecha_ingreso > current_date then
    raise exception 'La fecha de ingreso no puede ser futura' using errcode = '22023';
  end if;
  if p_sexo is not null and p_sexo not in ('F', 'M') then
    raise exception 'El sexo es F (femenino) o M (masculino), como en Civitas' using errcode = '22023';
  end if;
  update public.perfiles
     set liquida = p_liquida,
         liquida_al = case when p_liquida is null then null else (now() at time zone 'America/Argentina/Tucuman')::date end,
         fecha_ingreso = p_fecha_ingreso,
         situacion_revista = nullif(left(trim(p_situacion_revista), 120), ''),
         sexo = p_sexo
   where id = p_perfil
  returning * into v_perfil;
  if not found then
    raise exception 'Perfil inexistente';
  end if;
  insert into public.auditoria (tabla, registro_id, accion, actor_id, datos)
  values ('perfiles', p_perfil, 'datos_civitas', v_uid,
          jsonb_build_object('liquida', p_liquida, 'fecha_ingreso', p_fecha_ingreso,
                             'situacion_revista', p_situacion_revista, 'sexo', p_sexo));
  return v_perfil;
end;
$$;

revoke all on function public.actualizar_datos_civitas(uuid, boolean, date, text, text) from public, anon;
grant execute on function public.actualizar_datos_civitas(uuid, boolean, date, text, text) to authenticated;

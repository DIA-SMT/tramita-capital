-- Respuestas de Capital Humano del 26/11/2026 (migración 002100): el tablero mide días hábiles hasta el cierre, como
-- la línea de base del área, y un trámite solo para agentes mujeres no se inicia con otro sexo cargado de Civitas.
begin;
\ir ayudantes.inc
select * from no_plan();
select pruebas.compartir_resultados();

-- 1. Días hábiles: lunes a viernes sin feriados, después del primer día y hasta el último inclusive.
--    Semana de prueba: lunes 10/3/2031 a lunes 17/3/2031, con un feriado el miércoles 12.
insert into public.feriados (fecha, motivo) values ('2031-03-12', 'Feriado de prueba') on conflict (fecha) do nothing;
select is(public.dias_habiles_entre('2031-03-10', '2031-03-10'), 0, 'El mismo día son 0 días hábiles');
select is(public.dias_habiles_entre('2031-03-10', '2031-03-11'), 1, 'De lunes a martes, 1');
select is(public.dias_habiles_entre('2031-03-10', '2031-03-14'), 3, 'De lunes a viernes con un feriado, 3');
select is(public.dias_habiles_entre('2031-03-14', '2031-03-17'), 1, 'De viernes a lunes, 1: el fin de semana no cuenta');
select is(public.dias_habiles_entre('2031-03-17', '2031-03-10'), 0, 'Hacia atrás, 0');
select is(public.dias_habiles_entre(null, '2031-03-10'), null, 'Sin fecha, sin dato');

-- 2. Fecha de cierre y promedio por tipo de trámite.
select pruebas.persona('ana@prueba.test', 'Ana', 'Agente') as ana \gset
select pruebas.interno('bonif@prueba.test', 'BONIF') as bonif \gset
select pruebas.tramite('PRUEBA-HABILES') as tipo \gset
update public.tipos_tramite set linea_base_dias = 68 where id = :'tipo';

select pruebas.como(:'ana');
select id as exp from public.crear_expediente('PRUEBA-HABILES', 'Bonificación', '{"titulo":"Abogada"}') \gset
reset role;
select is((select cerrado_at from public.expedientes where id = :'exp'), null, 'Un expediente en curso no tiene fecha de cierre');

select pruebas.resolver(:'exp');
select is((select cerrado_at from public.expedientes where id = :'exp'), null, 'Resuelto todavía no está cerrado: falta la novedad y el archivo');

update public.expedientes set estado = 'archivado' where id = :'exp';
select ok((select cerrado_at is not null from public.expedientes where id = :'exp'), 'Al archivarlo queda la fecha de cierre');
update public.expedientes set estado = 'en_tramite' where id = :'exp';
select is((select cerrado_at from public.expedientes where id = :'exp'), null, 'Si vuelve a estar en curso, se borra');
update public.expedientes set estado = 'archivado' where id = :'exp';

-- Ingresó el lunes 10/3/2031 y se archivó el lunes 17: 4 días hábiles (el miércoles 12 es feriado).
update public.expedientes
   set created_at = '2031-03-10 10:00-03', cerrado_at = '2031-03-17 16:00-03'
 where id = :'exp';

select pruebas.como(:'bonif');
select is(
  (select array[total::int, cerrados::int, promedio_dias::numeric, linea_base_dias::numeric]
     from public.metricas_por_tipo() where codigo = 'PRUEBA-HABILES'),
  array[1, 1, 4, 68]::numeric[],
  'Por tipo: el promedio son días hábiles desde el ingreso hasta el cierre, como la línea de base');
reset role;

-- 3. Sexo de Civitas: lo cargan Registro, Liquidación o Administración.
select pruebas.persona('jorge@prueba.test', 'Jorge', 'Agente') as jorge \gset
select pruebas.persona('sindato@prueba.test', 'Sin', 'Dato') as sindato \gset
select pruebas.interno('reg@prueba.test', 'REG') as reg \gset
select pruebas.tramite('PRUEBA-MAT') as mat \gset
update public.tipos_tramite set solo_sexo = 'F' where id = :'mat';

select pruebas.como(:'bonif');
select throws_ok(format('select public.actualizar_datos_civitas(%L, null, null, null, %L)', :'jorge', 'M'), '42501', null,
  'Bonificaciones no carga datos de Civitas');
reset role;

select pruebas.como(:'reg');
select throws_ok(format('select public.actualizar_datos_civitas(%L, null, null, null, %L)', :'jorge', 'X'), '22023', null,
  'El sexo es F o M, como en Civitas');
select lives_ok(format('select public.actualizar_datos_civitas(%L, null, null, null, %L)', :'jorge', 'M'), 'Registro carga el sexo');
select lives_ok(format('select public.actualizar_datos_civitas(%L, null, null, null, %L)', :'ana', 'F'), 'Y el de otra agente');
reset role;
select is((select sexo from public.perfiles where id = :'jorge'), 'M', 'Queda en el perfil');
select ok(exists (select 1 from public.auditoria where tabla = 'perfiles' and registro_id = :'jorge' and datos ->> 'sexo' = 'M'),
  'Y en la auditoría');

select pruebas.como(:'jorge');
select throws_ok(format('update public.perfiles set sexo = %L where id = %L', 'F', :'jorge'), '42501', null,
  'Un agente no cambia su propio sexo');
select throws_ok($$select public.crear_expediente('PRUEBA-MAT', 'Maternidad', '{"titulo":"Preparto"}')$$, '22023', null,
  'Un trámite solo para mujeres no lo inicia quien tiene cargado otro sexo');
reset role;

select pruebas.como(:'ana');
select lives_ok($$select public.crear_expediente('PRUEBA-MAT', 'Maternidad', '{"titulo":"Preparto"}')$$, 'Lo inicia una agente');
reset role;

select pruebas.como(:'sindato');
select lives_ok($$select public.crear_expediente('PRUEBA-MAT', 'Maternidad', '{"titulo":"Preparto"}')$$, 'Sin el dato, se puede iniciar');
select lives_ok($$select public.crear_expediente('PRUEBA-HABILES', 'Bonificación', '{"titulo":"Abogado"}')$$, 'Los demás trámites, igual que siempre');
reset role;

select * from finish();
rollback;

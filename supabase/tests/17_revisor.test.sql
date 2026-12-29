-- Rol revisor (sugerencia 3.2 de Capital Humano, 28/12/2026): el área «Revisión» no tiene pasos en ningún circuito.
-- Consulta todos los expedientes (los reservados, con ve_reservados) y las métricas, pero no toma, pasa, observa ni
-- tilda controles: todas esas RPC piden ser del área que tiene el expediente.
begin;
\ir ayudantes.inc
select * from no_plan();

select pruebas.persona('ana.rev@prueba.test', 'Ana', 'Agente') as ana \gset
select pruebas.interno('revisor@prueba.test', 'REV', 'operador', true) as revisor \gset
select pruebas.interno('revisor.sin@prueba.test', 'REV', 'operador', false) as sin_reservados \gset
select pruebas.tramite('PRUEBA-REV') as tipo \gset
select pruebas.tramite('PRUEBA-REV-RES', true) as tipo_reservado \gset

select ok(not exists (select 1 from public.pasos_circuito p join public.areas a on a.id = p.area_id where a.codigo = 'REV'),
  'El área Revisión no tiene pasos en ningún circuito');

select pruebas.como(:'ana');
select id as exp from public.crear_expediente('PRUEBA-REV', 'Pedido común', '{"titulo":"Bachiller"}') \gset
select id as reservado from public.crear_expediente('PRUEBA-REV-RES', 'Pedido reservado', '{"titulo":"Perito"}') \gset
reset role;

-- Consulta
select pruebas.como(:'revisor');
select is((select count(*)::int from public.expedientes where id in (:'exp', :'reservado')), 2, 'El revisor ve los expedientes, también los reservados');
select ok((public.metricas_resumen()) is not null, 'Y las métricas del tablero');
reset role;

select pruebas.como(:'sin_reservados');
select is((select count(*)::int from public.expedientes where id in (:'exp', :'reservado')), 1, 'Sin ve_reservados no ve los reservados');
reset role;

-- Nada de modificar
select pruebas.como(:'revisor');
select throws_ok(format('select public.tomar_expediente(%L)', :'exp'), '42501', null, 'El revisor no toma el expediente');
select throws_ok(format('select public.pasar_expediente(%L)', :'exp'), '42501', null, 'Ni lo pasa');
select throws_ok(format($$select public.observar_expediente(%L, 'Falta algo')$$, :'exp'), '42501', null, 'Ni lo observa');
select throws_ok(format('select public.marcar_control(%L, 0, true)', :'exp'), '42501', null, 'Ni tilda sus controles');
reset role;

select is((select estado::text from public.expedientes where id = :'exp'), 'iniciado', 'El expediente quedó como estaba');

select * from finish();
rollback;

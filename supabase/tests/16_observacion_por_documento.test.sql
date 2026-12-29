-- Observaciones por documento (migración 002400, sugerencia 2.2 de Capital Humano): la oficina marca cada documento mal
-- cargado con su motivo, el agente lo reemplaza con otro que dice a cuál reemplaza, y lo reemplazado no va al legajo.
begin;
\ir ayudantes.inc
select * from no_plan();

select pruebas.persona('ana.obs@prueba.test', 'Ana', 'Agente') as ana \gset
select pruebas.interno('bonif.obs@prueba.test', 'BONIF') as bonif \gset
select pruebas.tramite('PRUEBA-OBS') as tipo \gset

select pruebas.como(:'ana');
select id as exp from public.crear_expediente('PRUEBA-OBS', 'Pedido con documentos', '{"titulo":"Bachiller"}') \gset
select id as otro from public.crear_expediente('PRUEBA-OBS', 'Otro pedido', '{"titulo":"Perito"}') \gset
reset role;

insert into public.documentos (expediente_id, requisito_clave, nombre_archivo, storage_path, mime_type, tamano_bytes, sha256, subido_por)
values (:'exp', 'titulo_pdf', 'titulo.pdf', :'exp' || '/prueba/titulo.pdf', 'application/pdf', 1024, repeat('a', 64), :'ana')
returning id as doc \gset
insert into public.documentos (expediente_id, requisito_clave, nombre_archivo, storage_path, mime_type, tamano_bytes, sha256, subido_por)
values (:'otro', 'titulo_pdf', 'ajeno.pdf', :'otro' || '/prueba/ajeno.pdf', 'application/pdf', 1024, repeat('b', 64), :'ana')
returning id as ajeno \gset

-- 1. La oficina observa con un motivo general y un documento con su motivo.
select pruebas.como(:'bonif');
select throws_ok(format($$select public.observar_expediente(%L, '  ')$$, :'exp'), '22023', null,
  'Sin motivo general ni documentos no se observa');
select throws_ok(format($$select public.observar_expediente(%L, '', %L::jsonb)$$, :'exp',
  jsonb_build_array(jsonb_build_object('documento_id', :'ajeno', 'etiqueta', 'Título', 'motivo', 'No es legible.'))), '22023', null,
  'No se observa un documento de otro expediente');
select throws_ok(format($$select public.observar_expediente(%L, '', %L::jsonb)$$, :'exp',
  jsonb_build_array(jsonb_build_object('documento_id', :'doc', 'etiqueta', 'Título', 'motivo', ' '))), '22023', null,
  'Cada documento observado lleva su motivo');
select is((select estado::text from public.observar_expediente(:'exp', 'Revisá lo que falta.',
  jsonb_build_array(jsonb_build_object('documento_id', :'doc', 'etiqueta', 'Título', 'motivo', 'No es legible.'))))),
  'observado', 'Con un documento y su motivo, el expediente queda observado');
reset role;

select is((select jsonb_array_length(datos -> 'documentos') from public.actuaciones where expediente_id = :'exp' and tipo = 'observacion'), 1,
  'La foja de observación guarda el documento observado');
select is((select datos -> 'documentos' -> 0 ->> 'motivo' from public.actuaciones where expediente_id = :'exp' and tipo = 'observacion'),
  'No es legible.', 'Con su motivo');
select is((select contenido from public.actuaciones where expediente_id = :'exp' and tipo = 'observacion'),
  e'Revisá lo que falta.\n\nDocumentos a corregir:\n1. Título (titulo.pdf): No es legible.', 'El texto numera los documentos a corregir');

-- La observación general de siempre sigue andando (sin documentos).
select pruebas.como(:'bonif');
select is((select estado::text from public.observar_expediente(:'otro', 'Falta la firma.')), 'observado', 'La observación general sigue igual');
reset role;
select is((select datos from public.actuaciones where expediente_id = :'otro' and tipo = 'observacion'), '{}'::jsonb,
  'Sin documentos, la foja no lleva lista');

-- 2. El agente sube el archivo nuevo, que reemplaza al observado.
select pruebas.como(:'ana');
select ok((select id from public.registrar_documentos(:'exp', jsonb_build_array(jsonb_build_object(
  'storage_path', :'exp' || '/prueba/titulo-nuevo.pdf', 'nombre_archivo', 'titulo-nuevo.pdf', 'requisito_clave', 'titulo_pdf',
  'etiqueta', 'Título', 'sha256', repeat('c', 64), 'reemplaza', :'doc')))) is not null, 'El agente registra el reemplazo');
select throws_ok(format($$select public.registrar_documentos(%L, %L::jsonb)$$, :'exp', jsonb_build_array(jsonb_build_object(
  'storage_path', :'exp' || '/prueba/x.pdf', 'nombre_archivo', 'x.pdf', 'sha256', repeat('d', 64), 'reemplaza', :'ajeno'))), '22023', null,
  'No se reemplaza un documento de otro expediente');
select throws_ok(format($$select public.registrar_documentos(%L, %L::jsonb)$$, :'exp', jsonb_build_array(jsonb_build_object(
  'storage_path', :'exp' || '/prueba/y.pdf', 'nombre_archivo', 'y.pdf', 'sha256', repeat('e', 64), 'reemplaza', 'no-es-un-id'))), '22023', null,
  'El documento a reemplazar tiene que ser un id');
reset role;

select is((select count(*)::int from public.documentos where reemplaza_id = :'doc'), 1, 'El documento nuevo dice a cuál reemplaza');
select is((select count(*)::int from public.documentos where id = :'doc'), 1, 'El observado sigue en el expediente (solo agregado)');
select matches((select string_agg(contenido, ' ') from public.actuaciones where expediente_id = :'exp' and tipo = 'documento'),
  'titulo-nuevo\.pdf \(Título\) · reemplaza a titulo\.pdf', 'La foja de la documentación dice qué reemplaza');
select throws_ok(format($$insert into public.documentos (expediente_id, nombre_archivo, storage_path, reemplaza_id) values (%L, 'z.pdf', %L, %L)$$,
  :'exp', :'exp' || '/prueba/z.pdf', :'ajeno'), '22023', null, 'Ni insertando directo se reemplaza algo de otro expediente');

-- 3. Al archivar, lo reemplazado no pasa al legajo.
insert into public.legajo_documentos (perfil_id, expediente_id, documento_id, tipo, titulo)
select :'ana', :'exp', d.id, 'documento', d.nombre_archivo from public.documentos d where d.expediente_id = :'exp';
select is((select array_agg(titulo order by titulo) from public.legajo_documentos where expediente_id = :'exp'), array['titulo-nuevo.pdf'],
  'Al legajo va el documento nuevo, no el reemplazado');

select * from finish();
rollback;

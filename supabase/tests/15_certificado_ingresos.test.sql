-- Certificado de trabajo e ingresos (migración 002300): Registro adjunta el PDF que genera su programa y lo emite con la
-- firma autorizada de la Dirección. Sin el PDF no sale, ni al pedirlo ni desde Registro; el certificado lo identifica.
begin;
\ir ayudantes.inc
select * from no_plan();
select pruebas.compartir_resultados();

select pruebas.persona('ana@prueba.test', 'Ana', 'Agente') as ana \gset
select pruebas.interno('reg@prueba.test', 'REG') as reg \gset
select pruebas.interno('dir@prueba.test', 'DIR', 'firmante') as dir \gset
update public.perfiles set legajo = '45679', cuil = '27-31555667-2', categoria = '18', liquida = true,
       liquida_al = (now() at time zone 'America/Argentina/Tucuman')::date
 where id = :'ana';

insert into public.tipos_tramite (codigo, nombre, categoria, formulario, requisitos, plazo_dias, emision_automatica, emision_adjunto)
values ('PRUEBA-CERT-ING', 'Certificado de ingresos de prueba', 'Pruebas',
        '[{"clave":"periodo","etiqueta":"Período","tipo":"texto","obligatorio":true}]', '[]', 1, true, 'certificado_ingresos')
returning id as cert \gset
insert into public.pasos_circuito (tipo_tramite_id, orden, nombre, area_id, accion)
select :'cert', 1, 'Emisión del certificado', a.id, 'analisis' from public.areas a where a.codigo = 'REG';
insert into public.plantillas (tipo_tramite_id, tipo_documento, nombre, cuerpo)
values (:'cert', 'certificado', 'Certificado de prueba',
        'CERTIFICADO N.º {{numero_certificado}}: {{agente}}, período {{periodo}}, archivo {{archivo_certificado}}, huella {{huella_certificado}}.');

select pruebas.como(:'dir');
select pruebas.registrar_mi_firma();
select ok(public.autorizar_emision_automatica('PRUEBA-CERT-ING', '482915') ? 'autorizacion_id', 'La Dirección autoriza la firma de estos certificados');
reset role;

-- 1. Al pedirlo, aunque el dato de Civitas esté al día, no sale: falta el PDF de Registro.
select pruebas.como(:'ana');
select id as exp from public.crear_expediente('PRUEBA-CERT-ING', 'Certificado de ingresos', '{"periodo":"10/2026"}') \gset
select is(public.emitir_certificado(:'exp') ->> 'motivo', 'documento', 'Sin el PDF de ingresos no sale al pedirlo');
reset role;
select is((select estado::text from public.expedientes where id = :'exp'), 'iniciado', 'El pedido queda en Registro');

-- 2. Registro tampoco lo emite sin adjuntar el PDF.
select pruebas.como(:'reg');
select throws_ok(format($$select public.emitir_certificado(%L)$$, :'exp'), '22023', null, 'Registro no lo emite sin el PDF');
reset role;

-- 3. Con el PDF adjunto, Registro lo emite y el certificado lo identifica.
insert into public.documentos (expediente_id, requisito_clave, nombre_archivo, storage_path, mime_type, tamano_bytes, sha256, subido_por)
values (:'exp', 'certificado_ingresos', 'certificado-ingresos-10-2026.pdf', :'exp' || '/prueba/certificado.pdf', 'application/pdf', 1024,
        'abc123huella', :'reg');

select pruebas.como(:'reg');
select is(public.emitir_certificado(:'exp') ->> 'emitido', 'true', 'Con el PDF adjunto, Registro lo emite');
reset role;

select is((select estado::text || '/' || resultado from public.expedientes where id = :'exp'), 'archivado/aprobado', 'El trámite queda cerrado');
select ok((select a.firmada_por = :'dir'::uuid and a.datos -> 'firma' ->> 'tipo' = 'automatica'
             from public.actuaciones a where a.expediente_id = :'exp' and a.tipo = 'certificado'),
  'Con la firma autorizada de la Dirección');
select matches((select contenido from public.actuaciones where expediente_id = :'exp' and tipo = 'certificado'),
  'período 10/2026, archivo certificado-ingresos-10-2026\.pdf, huella abc123huella\.', 'El texto identifica el PDF y el período');
select is((select a.datos -> 'certificado' ->> 'sha256' from public.actuaciones a where a.expediente_id = :'exp' and a.tipo = 'certificado'),
  'abc123huella', 'Y la foja guarda la huella del PDF');
select matches((select titulo from public.actuaciones where expediente_id = :'exp' and tipo = 'certificado'),
  '^Certificado de ingresos de prueba N\.º \d+/CT/\d{4}$', 'El título lleva el nombre del trámite');

select * from finish();
rollback;

-- =====================================================================
-- Catálogo de Capital Humano: áreas, trámites, circuitos y modelos.
-- GENERADO por scripts/generar-catalogo.ts desde src/lib/semilla/catalogo.ts
-- (npm run catalogo). No editar a mano.
--
-- Relevamiento de Capital Humano del 16/11/2026 (circuito FINAL DIGITAL).
-- La licencia por examen sigue provisoria.
-- Idempotente: se puede aplicar sobre un proyecto que ya tiene catálogo.
-- No crea usuarios.
-- =====================================================================

-- (corte)

-- Áreas
insert into public.areas (codigo, nombre, descripcion) values
  ('MESA', 'Mesa de Entradas', 'Recepción y notificaciones. En el circuito digital de Bonificaciones no interviene.'),
  ('BONIF', 'Área Bonificaciones', 'Adicionales por título, asignaciones familiares y escolaridad: control, proyectos de resolución y novedades a Liquidación'),
  ('LIC', 'Sección Licencias', 'Control de días disponibles de la licencia por examen (provisorio)'),
  ('MEDLAB', 'Departamento de Medicina Laboral', 'Licencias médicas y por maternidad, entrevistas e informes médicos'),
  ('DICT', 'Asesoría Legal', 'Dictámenes jurídicos de la Dirección de Capital Humano'),
  ('DESP', 'Despacho', 'Proyectos de resolución de la licencia por examen (provisorio)'),
  ('DIR', 'Dirección de Capital Humano', 'Control y firma de resoluciones'),
  ('LIQ', 'Liquidación de Haberes', 'Impacto de las novedades en la liquidación'),
  ('HYS', 'Departamento de Higiene y Seguridad', 'Control del recorrido entre el domicilio y el lugar de trabajo (cobertura de accidentes in itinere)'),
  ('REG', 'Departamento de Registro', 'Certificados de trabajo y datos de Civitas del personal («Liquida SÍ», ingreso, situación de revista y sexo)'),
  ('REV', 'Revisión', 'Consulta y seguimiento de todos los expedientes e informes, sin firmar ni modificar')
on conflict (codigo) do update set nombre = excluded.nombre, descripcion = excluded.descripcion;

-- Áreas ajenas a Capital Humano: se borran si no tienen circuitos, expedientes ni fojas (las membresías caen en cascada)
delete from public.areas a
 where a.codigo in ('FISC', 'SGOB')
   and not exists (select 1 from public.pasos_circuito p where p.area_id = a.id)
   and not exists (select 1 from public.expedientes e where e.area_actual_id = a.id)
   and not exists (select 1 from public.movimientos m where m.desde_area_id = a.id or m.hacia_area_id = a.id)
   and not exists (select 1 from public.actuaciones x where x.area_id = a.id);

-- (corte)

-- Trámites retirados: se desactivan y, si no tienen expedientes, se borran (con sus pasos y modelos)
update public.tipos_tramite set activo = false where codigo in ('BONIF-TITULO', 'ASIG-FAMILIAR', 'LIC-HIJO-DISC');
delete from public.tipos_tramite t
 where t.codigo in ('BONIF-TITULO', 'ASIG-FAMILIAR', 'LIC-HIJO-DISC')
   and not exists (select 1 from public.expedientes e where e.tipo_tramite_id = t.id);

-- (corte)

-- Tipos de trámite
insert into public.tipos_tramite
  (codigo, nombre, descripcion, categoria, icono, normativa, requisitos, formulario, plazo_dias, linea_base_dias,
   prioridad_base, reservado, activo, codigo_relevamiento, oficina, pasos_actuales, documentacion_final, es_recurso, reconsideracion, altas_adicionales, emision_automatica, solo_sexo, emision_adjunto)
values
(
  'BONIF-TIT-SEC', 'Adicional por título secundario',
  'Pago del adicional salarial por título secundario.',
  'Bonificaciones por título', 'school',
  'Ordenanza N.º 3537/04, art. 1º (porcentajes sobre la asignación de la categoría de revista), y Decretos N.º 82/77, 23/81, 204/91, 1320/01 y 143/79 (art. 5º), según el formulario y los modelos del Área Bonificaciones. Pueden pedirlo los agentes de planta permanente y los contratados. Porcentaje: 17,5 % de la asignación de la categoría de revista (Ordenanza N.º 3537/04, art. 1º, inc. d).',
  '[{"clave":"certificado_analitico","nombre":"Certificado analítico","descripcion":"Copia certificada","obligatorio":true}]'::jsonb,
  '[{"clave":"nivel_titulo","etiqueta":"Tipo de título","tipo":"seleccion","obligatorio":true,"opciones":["Secundario","Terciario","Universitario (incluye licenciaturas)"],"tramites":{"Secundario":"BONIF-TIT-SEC","Terciario":"BONIF-TIT-TER","Universitario (incluye licenciaturas)":"BONIF-TIT-UNI"},"ayuda":"Define qué documentación te pedimos"},{"clave":"institucion","etiqueta":"Establecimiento que lo expide","tipo":"texto","obligatorio":true},{"clave":"localidad_institucion","etiqueta":"Localidad del establecimiento","tipo":"texto","obligatorio":true},{"clave":"domicilio_institucion","etiqueta":"Domicilio del establecimiento","tipo":"texto","obligatorio":false},{"clave":"mail_institucion","etiqueta":"Mail del establecimiento","tipo":"texto","obligatorio":false,"ayuda":"Sirve para pedir la verificación del título"},{"clave":"fecha_egreso","etiqueta":"Fecha de egreso","tipo":"fecha","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '001', 'Área Bonificaciones', 8, array['certificado_analitico']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'BONIF-TIT-TER', 'Adicional por título terciario',
  'Pago del adicional salarial por título terciario.',
  'Bonificaciones por título', 'book-open',
  'Ordenanza N.º 3537/04, art. 1º (porcentajes sobre la asignación de la categoría de revista), y Decretos N.º 82/77, 23/81, 204/91, 1320/01 y 143/79 (art. 5º), según el formulario y los modelos del Área Bonificaciones. Pueden pedirlo los agentes de planta permanente y los contratados. Porcentaje: 30 % de la asignación de la categoría de revista, con un mínimo equivalente al 30 % de la categoría 13 (Ordenanza N.º 3537/04, art. 1º, inc. c: estudios superiores de nivel terciario). Según el Área Bonificaciones, la carrera tiene que durar al menos 3 años.',
  '[{"clave":"certificado_analitico","nombre":"Certificado analítico","descripcion":"Copia certificada","obligatorio":true},{"clave":"diploma","nombre":"Diploma autenticado","descripcion":"Copia certificada, anverso y reverso","obligatorio":true}]'::jsonb,
  '[{"clave":"nivel_titulo","etiqueta":"Tipo de título","tipo":"seleccion","obligatorio":true,"opciones":["Secundario","Terciario","Universitario (incluye licenciaturas)"],"tramites":{"Secundario":"BONIF-TIT-SEC","Terciario":"BONIF-TIT-TER","Universitario (incluye licenciaturas)":"BONIF-TIT-UNI"},"ayuda":"Define qué documentación te pedimos"},{"clave":"duracion","etiqueta":"Duración de la carrera (años)","tipo":"numero","obligatorio":true,"ayuda":"Según el plan de estudios"},{"clave":"institucion","etiqueta":"Establecimiento que lo expide","tipo":"texto","obligatorio":true},{"clave":"localidad_institucion","etiqueta":"Localidad del establecimiento","tipo":"texto","obligatorio":true},{"clave":"domicilio_institucion","etiqueta":"Domicilio del establecimiento","tipo":"texto","obligatorio":false},{"clave":"mail_institucion","etiqueta":"Mail del establecimiento","tipo":"texto","obligatorio":false,"ayuda":"Sirve para pedir la verificación del título"},{"clave":"fecha_egreso","etiqueta":"Fecha de egreso","tipo":"fecha","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '002', 'Área Bonificaciones', 8, array['certificado_analitico', 'diploma']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'BONIF-TIT-UNI', 'Adicional por título universitario',
  'Pago del adicional salarial por título universitario.',
  'Bonificaciones por título', 'graduation-cap',
  'Ordenanza N.º 3537/04, art. 1º (porcentajes sobre la asignación de la categoría de revista), y Decretos N.º 82/77, 23/81, 204/91, 1320/01 y 143/79 (art. 5º), según el formulario y los modelos del Área Bonificaciones. Pueden pedirlo los agentes de planta permanente y los contratados. Porcentajes de la Ordenanza N.º 3537/04, art. 1º, sobre la asignación de la categoría de revista: títulos de grado de 4, 5 o más años, 50 % (mínimo: 50 % de la categoría 13); de pregrado de 4 años, 40 % (mínimo: 40 % de la categoría 13); universitarios de 3 años, 30 % (mínimo: 30 % de la categoría 13). Los títulos anteriores a 2012 (el registro SIU-CIN empieza ese año) se verifican por correo electrónico o en forma presencial ante la institución.',
  '[{"clave":"diploma","nombre":"Diploma autenticado","descripcion":"Copia certificada, anverso y reverso","obligatorio":true}]'::jsonb,
  '[{"clave":"nivel_titulo","etiqueta":"Tipo de título","tipo":"seleccion","obligatorio":true,"opciones":["Secundario","Terciario","Universitario (incluye licenciaturas)"],"tramites":{"Secundario":"BONIF-TIT-SEC","Terciario":"BONIF-TIT-TER","Universitario (incluye licenciaturas)":"BONIF-TIT-UNI"},"ayuda":"Define qué documentación te pedimos"},{"clave":"duracion","etiqueta":"Duración de la carrera (años)","tipo":"numero","obligatorio":true,"ayuda":"Según el plan de estudios"},{"clave":"tipo_titulo","etiqueta":"Grado o pregrado","tipo":"seleccion","obligatorio":true,"opciones":["De grado","De pregrado"],"ayuda":"Las licenciaturas son de grado. Figura en el diploma o en el plan de estudios"},{"clave":"institucion","etiqueta":"Establecimiento que lo expide","tipo":"texto","obligatorio":true},{"clave":"localidad_institucion","etiqueta":"Localidad del establecimiento","tipo":"texto","obligatorio":true},{"clave":"domicilio_institucion","etiqueta":"Domicilio del establecimiento","tipo":"texto","obligatorio":false},{"clave":"mail_institucion","etiqueta":"Mail del establecimiento","tipo":"texto","obligatorio":false,"ayuda":"Sirve para pedir la verificación del título"},{"clave":"fecha_egreso","etiqueta":"Fecha de egreso","tipo":"fecha","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '003', 'Área Bonificaciones', 8, array['diploma']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'BAJA-ESTUDIOS', 'Baja de asignación por hijo/a por interrupción de estudios',
  'Cese del pago de la asignación familiar por hijo/a cuando deja de estudiar.',
  'Bajas de asignaciones', 'user-minus',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. Declaración jurada de interrupción de estudios: art. 19 del Decreto N.º 584/SEH/75 (falsedad de lo declarado). No se pide certificado de estudios ni la firma del encargado de personal. La baja comprende la escolaridad y las demás asignaciones por ese hijo/a.',
  '[]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del hijo/a","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del hijo/a","tipo":"texto","obligatorio":true},{"clave":"fecha_nacimiento","etiqueta":"Fecha de nacimiento del hijo/a","tipo":"fecha","obligatorio":true},{"clave":"fecha_interrupcion","etiqueta":"Fecha de interrupción de los estudios","tipo":"fecha","obligatorio":true},{"clave":"declaracion_jurada","etiqueta":"Declaración jurada","tipo":"seleccion","obligatorio":true,"opciones":["Declaro bajo juramento que mi hijo/a dejó de estudiar en la fecha indicada"],"ayuda":"Reemplaza al Formulario 9.1: no hace falta el certificado de estudios ni la firma del encargado de personal"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '004', 'Área Bonificaciones', 8, '{}'::text[],
  false, null, '{}'::text[], false, null, null
),
(
  'BAJA-DIVORCIO', 'Baja de asignación por cónyuge por divorcio',
  'Cese del pago de la asignación familiar por cónyuge a raíz del divorcio.',
  'Bajas de asignaciones', 'user-minus',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario.',
  '[{"clave":"sentencia_divorcio","nombre":"Sentencia judicial de divorcio","descripcion":"O acta de matrimonio con la anotación del divorcio","obligatorio":true}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del/de la ex cónyuge","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del/de la ex cónyuge","tipo":"texto","obligatorio":true},{"clave":"fecha_divorcio","etiqueta":"Fecha de la sentencia de divorcio","tipo":"fecha","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  5, 68, 'normal', false, true,
  '005', 'Área Bonificaciones', 8, array['sentencia_divorcio']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'BAJA-FALLECIMIENTO', 'Baja de asignación por fallecimiento',
  'Cese del pago de la asignación familiar por fallecimiento del hijo/a o del cónyuge.',
  'Bajas de asignaciones', 'user-minus',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario.',
  '[{"clave":"acta_defuncion","nombre":"Acta de defunción","obligatorio":true}]'::jsonb,
  '[{"clave":"vinculo","etiqueta":"Vínculo con la persona fallecida","tipo":"seleccion","obligatorio":true,"opciones":["Cónyuge","Hijo/a"]},{"clave":"familiar","etiqueta":"Apellido y nombre del familiar","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del familiar","tipo":"texto","obligatorio":true},{"clave":"fecha_fallecimiento","etiqueta":"Fecha de fallecimiento","tipo":"fecha","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  5, 68, 'normal', false, true,
  '006', 'Área Bonificaciones', 8, array['acta_defuncion']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'BAJA-PARTICULAR', 'Baja de asignación o adicional por motivos particulares',
  'Pedido del/de la agente para dejar de percibir una asignación familiar o un adicional (por hijo/a, cónyuge, escolaridad, título u otro). La baja de la asignación por hijo/a corta también la escolaridad y lo demás de ese hijo/a.',
  'Bajas de asignaciones', 'user-minus',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario.',
  '[]'::jsonb,
  '[{"clave":"concepto","etiqueta":"Qué querés dar de baja","tipo":"seleccion","obligatorio":true,"opciones":["Asignación por hijo/a","Solo la escolaridad de un hijo/a","Asignación por cónyuge","Adicional por título","Otra asignación o adicional"]},{"clave":"familiar","etiqueta":"Apellido y nombre del familiar","tipo":"texto","obligatorio":false,"ayuda":"Si es por un hijo/a o por tu cónyuge"},{"clave":"dni_familiar","etiqueta":"DNI del familiar","tipo":"texto","obligatorio":false},{"clave":"detalle","etiqueta":"Cuál","tipo":"texto","obligatorio":false,"ayuda":"Si elegiste un adicional u otra asignación"},{"clave":"desde","etiqueta":"A partir de","tipo":"fecha","obligatorio":true},{"clave":"motivo","etiqueta":"Motivo","tipo":"texto_largo","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '007', 'Área Bonificaciones', 5, '{}'::text[],
  false, null, '{}'::text[], false, null, null
),
(
  'ESC-FIN', 'Certificado de fin de clases',
  'Presentación del certificado de fin de clases en término (hasta el 31 de diciembre inclusive), para cobrar la asignación por escolaridad. Si ya pasó el plazo, iniciá el de fuera de término.',
  'Escolaridad', 'backpack',
  'Competencia: Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08 (según los modelos de resolución del Área Bonificaciones). Régimen: Ordenanza N.º 546/75 (la escolaridad es accesoria de la asignación por hijo/a, art. 14) y Decreto Reglamentario N.º 584/SEH/75. Plazos: el certificado de inicio de clases se presenta en término hasta el 30 de abril inclusive y el de fin de clases hasta el 31 de diciembre inclusive; fuera de término, hasta dos años después del vencimiento. Cubre los niveles inicial, primario, secundario y superior, de los 3 a los 21 años, y se puede presentar por varios hijos/as en un mismo trámite. Fuera de término, el inicio de clases se liquida desde marzo del ciclo lectivo si el hijo/a ya estaba declarado/a con la asignación por hijo/a vigente, o desde el mes en que se declaró. Estos certificados no van al legajo. [COMPLETAR por Liquidación de Haberes: desde qué mes se liquida el certificado de fin de clases fuera de término y cómo se aplica el límite de edad].',
  '[{"clave":"certificado_fin_clases","nombre":"Certificado escolar de fin de clases","descripcion":"Formulario de concurrencia escolar del Portal del Empleado, con sello y firma del establecimiento","obligatorio":true}]'::jsonb,
  '[{"clave":"ciclo_lectivo","etiqueta":"Ciclo lectivo","tipo":"numero","obligatorio":true},{"clave":"hijos","etiqueta":"Hijos/as que incluye el certificado","tipo":"texto_largo","obligatorio":true,"ayuda":"Solo los que te generan asignación por hijo/a. Para cada uno: apellido y nombre, DNI, curso o grado, e institución a la que asiste"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  5, 68, 'normal', false, true,
  '008', 'Área Bonificaciones', 3, '{}'::text[],
  false, null, '{}'::text[], false, null, null
),
(
  'ESC-FIN-EXT', 'Certificado de fin de clases fuera de término',
  'Presentación del certificado de fin de clases después del 31 de diciembre, hasta dos años después, para cobrar la asignación por escolaridad.',
  'Escolaridad', 'backpack',
  'Competencia: Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08 (según los modelos de resolución del Área Bonificaciones). Régimen: Ordenanza N.º 546/75 (la escolaridad es accesoria de la asignación por hijo/a, art. 14) y Decreto Reglamentario N.º 584/SEH/75. Plazos: el certificado de inicio de clases se presenta en término hasta el 30 de abril inclusive y el de fin de clases hasta el 31 de diciembre inclusive; fuera de término, hasta dos años después del vencimiento. Cubre los niveles inicial, primario, secundario y superior, de los 3 a los 21 años, y se puede presentar por varios hijos/as en un mismo trámite. Fuera de término, el inicio de clases se liquida desde marzo del ciclo lectivo si el hijo/a ya estaba declarado/a con la asignación por hijo/a vigente, o desde el mes en que se declaró. Estos certificados no van al legajo. [COMPLETAR por Liquidación de Haberes: desde qué mes se liquida el certificado de fin de clases fuera de término y cómo se aplica el límite de edad].',
  '[{"clave":"certificado_fin_clases","nombre":"Certificado escolar de fin de clases","descripcion":"Formulario de concurrencia escolar del Portal del Empleado, con sello y firma del establecimiento","obligatorio":true}]'::jsonb,
  '[{"clave":"ciclo_lectivo","etiqueta":"Ciclo lectivo","tipo":"numero","obligatorio":true},{"clave":"hijos","etiqueta":"Hijos/as que incluye el certificado","tipo":"texto_largo","obligatorio":true,"ayuda":"Solo los que te generan asignación por hijo/a. Para cada uno: apellido y nombre, DNI, curso o grado, e institución a la que asiste"},{"clave":"motivo","etiqueta":"Motivo de la presentación fuera de término","tipo":"texto_largo","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '009', 'Área Bonificaciones', 8, '{}'::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'ESC-INICIO', 'Certificado de inicio de clases',
  'Presentación del certificado de inicio de clases en término (hasta el 30 de abril inclusive), para cobrar la asignación por escolaridad. Si ya pasó el plazo, iniciá el de fuera de término.',
  'Escolaridad', 'backpack',
  'Competencia: Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08 (según los modelos de resolución del Área Bonificaciones). Régimen: Ordenanza N.º 546/75 (la escolaridad es accesoria de la asignación por hijo/a, art. 14) y Decreto Reglamentario N.º 584/SEH/75. Plazos: el certificado de inicio de clases se presenta en término hasta el 30 de abril inclusive y el de fin de clases hasta el 31 de diciembre inclusive; fuera de término, hasta dos años después del vencimiento. Cubre los niveles inicial, primario, secundario y superior, de los 3 a los 21 años, y se puede presentar por varios hijos/as en un mismo trámite. Fuera de término, el inicio de clases se liquida desde marzo del ciclo lectivo si el hijo/a ya estaba declarado/a con la asignación por hijo/a vigente, o desde el mes en que se declaró. Estos certificados no van al legajo. [COMPLETAR por Liquidación de Haberes: desde qué mes se liquida el certificado de fin de clases fuera de término y cómo se aplica el límite de edad].',
  '[{"clave":"certificado_inicio_clases","nombre":"Certificado escolar de inicio de clases","descripcion":"Formulario de concurrencia escolar del Portal del Empleado, con sello y firma del establecimiento","obligatorio":true}]'::jsonb,
  '[{"clave":"ciclo_lectivo","etiqueta":"Ciclo lectivo","tipo":"numero","obligatorio":true},{"clave":"hijos","etiqueta":"Hijos/as que incluye el certificado","tipo":"texto_largo","obligatorio":true,"ayuda":"Solo los que te generan asignación por hijo/a. Para cada uno: apellido y nombre, DNI, curso o grado, e institución a la que asiste"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  5, 68, 'normal', false, true,
  '010', 'Área Bonificaciones', 3, '{}'::text[],
  false, null, '{}'::text[], false, null, null
),
(
  'ESC-INICIO-EXT', 'Certificado de inicio de clases fuera de término',
  'Presentación del certificado de inicio de clases después del 30 de abril, hasta dos años después, para cobrar la asignación por escolaridad.',
  'Escolaridad', 'backpack',
  'Competencia: Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08 (según los modelos de resolución del Área Bonificaciones). Régimen: Ordenanza N.º 546/75 (la escolaridad es accesoria de la asignación por hijo/a, art. 14) y Decreto Reglamentario N.º 584/SEH/75. Plazos: el certificado de inicio de clases se presenta en término hasta el 30 de abril inclusive y el de fin de clases hasta el 31 de diciembre inclusive; fuera de término, hasta dos años después del vencimiento. Cubre los niveles inicial, primario, secundario y superior, de los 3 a los 21 años, y se puede presentar por varios hijos/as en un mismo trámite. Fuera de término, el inicio de clases se liquida desde marzo del ciclo lectivo si el hijo/a ya estaba declarado/a con la asignación por hijo/a vigente, o desde el mes en que se declaró. Estos certificados no van al legajo. [COMPLETAR por Liquidación de Haberes: desde qué mes se liquida el certificado de fin de clases fuera de término y cómo se aplica el límite de edad].',
  '[{"clave":"certificado_inicio_clases","nombre":"Certificado escolar de inicio de clases","descripcion":"Formulario de concurrencia escolar del Portal del Empleado, con sello y firma del establecimiento","obligatorio":true}]'::jsonb,
  '[{"clave":"ciclo_lectivo","etiqueta":"Ciclo lectivo","tipo":"numero","obligatorio":true},{"clave":"hijos","etiqueta":"Hijos/as que incluye el certificado","tipo":"texto_largo","obligatorio":true,"ayuda":"Solo los que te generan asignación por hijo/a. Para cada uno: apellido y nombre, DNI, curso o grado, e institución a la que asiste"},{"clave":"motivo","etiqueta":"Motivo de la presentación fuera de término","tipo":"texto_largo","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '011', 'Área Bonificaciones', 8, '{}'::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'ASIG-FAM-NUM', 'Asignación familiar por familia numerosa',
  'Pago de la asignación por familia numerosa, desde el tercer hijo/a, si tus hijos/as ya están declarados. Si estás declarando al tercero, pedila en la asignación por hijo/a.',
  'Asignaciones familiares', 'users-round',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar]. Familia numerosa (según el área): corresponde al declarar el tercer hijo/a, siempre que ninguno de los tres sea mayor de 21 años y que los mayores de 15 perciban la asignación por escolaridad. Al declarar el tercero, se pide en el mismo trámite de la asignación por hijo/a. Se liquida mensualmente sobre el hijo/a menor declarado/a, en un único concepto, hasta que el/la mayor de los tres cumpla 21 años o alguno/a se dé de baja.',
  '[{"clave":"acta_nacimiento","nombre":"Acta de nacimiento del hijo/a","descripcion":"Una por cada hijo/a del pedido: podés subir un archivo por acta","obligatorio":true,"presencial":"No tengo el acta digital: presento en persona la copia autenticada por el Registro Civil"},{"clave":"negativa_anses","nombre":"Negativa de ANSES de la madre o del padre","descripcion":"Certifica que el otro progenitor no percibe la asignación","obligatorio":true,"alternativa":{"opcion":"No tengo la negativa de ANSES: presento el recibo de sueldo del otro progenitor y la constancia de su empleador","requisitos":[{"clave":"recibo_sueldo_progenitor","nombre":"Recibo de sueldo del otro progenitor","descripcion":"El último que cobró, completo","obligatorio":true},{"clave":"constancia_empleador_progenitor","nombre":"Constancia del empleador del otro progenitor","descripcion":"Que no percibe asignaciones familiares por el/la mismo/a hijo/a","obligatorio":true}]}},{"clave":"certificado_escolaridad","nombre":"Certificado de escolaridad","descripcion":"Cuando el hijo/a está escolarizado (uno por cada hijo/a)","obligatorio":false}]'::jsonb,
  '[{"clave":"hijos","etiqueta":"Hijos/as","tipo":"hijos","obligatorio":true,"ayuda":"Los hijos/as por los que pedís la familia numerosa (desde el tercero)."},{"clave":"cantidad_hijos","etiqueta":"Cantidad de hijos/as a tu cargo","tipo":"numero","obligatorio":true},{"clave":"progenitor","etiqueta":"Apellido y nombre del otro progenitor","tipo":"texto","obligatorio":false,"ayuda":"El de la negativa de ANSES"},{"clave":"cuil_progenitor","etiqueta":"CUIL del otro progenitor","tipo":"texto","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '012', 'Área Bonificaciones', 8, array['acta_nacimiento', 'certificado_escolaridad']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'ASIG-HIJO', 'Asignación familiar por hijo/a',
  'Pago de la asignación familiar por hijo/a, por uno o más hijos/as en el mismo trámite. Al declarar el tercero, también la de familia numerosa.',
  'Asignaciones familiares', 'users',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar]. Según el área: hasta los 15 años se paga sin certificado de escolaridad; cumplidos los 15, para seguir percibiéndola hay que presentar los certificados de inicio y fin de clases.',
  '[{"clave":"acta_nacimiento","nombre":"Acta de nacimiento del hijo/a","descripcion":"Una por cada hijo/a del pedido: podés subir un archivo por acta","obligatorio":true,"presencial":"No tengo el acta digital: presento en persona la copia autenticada por el Registro Civil"},{"clave":"negativa_anses","nombre":"Negativa de ANSES de la madre o del padre","descripcion":"Certifica que el otro progenitor no percibe la asignación","obligatorio":true,"alternativa":{"opcion":"No tengo la negativa de ANSES: presento el recibo de sueldo del otro progenitor y la constancia de su empleador","requisitos":[{"clave":"recibo_sueldo_progenitor","nombre":"Recibo de sueldo del otro progenitor","descripcion":"El último que cobró, completo","obligatorio":true},{"clave":"constancia_empleador_progenitor","nombre":"Constancia del empleador del otro progenitor","descripcion":"Que no percibe asignaciones familiares por el/la mismo/a hijo/a","obligatorio":true}]}},{"clave":"certificado_escolaridad","nombre":"Certificado de escolaridad","descripcion":"Solo por los hijos/as de 15 años o más (uno por cada hijo/a)","obligatorio":false}]'::jsonb,
  '[{"clave":"hijos","etiqueta":"Hijos/as","tipo":"hijos","obligatorio":true,"ayuda":"Cargá todos los hijos/as por los que pedís la asignación: van en el mismo trámite y en la misma resolución."},{"clave":"familia_numerosa","etiqueta":"¿Pedís también la asignación por familia numerosa?","tipo":"seleccion","obligatorio":false,"opciones":["No","Sí"],"ayuda":"Corresponde desde el tercer hijo/a, si ninguno de los tres pasa los 21 años y los mayores de 15 cobran escolaridad."},{"clave":"progenitor","etiqueta":"Apellido y nombre del otro progenitor","tipo":"texto","obligatorio":false,"ayuda":"El de la negativa de ANSES"},{"clave":"cuil_progenitor","etiqueta":"CUIL del otro progenitor","tipo":"texto","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '013', 'Área Bonificaciones', 8, array['acta_nacimiento', 'certificado_escolaridad']::text[],
  false, 'RECON-BONIF', array['ASIG-FAM-NUM']::text[], false, null, null
),
(
  'ASIG-HIJO-DISC', 'Asignación familiar por hijo/a con discapacidad',
  'Alta de la asignación familiar por hijo/a con discapacidad. Si ya la cobrás y te renovaron el CUD, iniciá «Actualización del Certificado Único de Discapacidad».',
  'Asignaciones familiares', 'heart-handshake',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar]. Según el área: se paga sin límite de edad, aun después de los 21 años, mientras el Certificado Único de Discapacidad esté vigente; si vence, se corta la asignación. Se pide por cada hijo/a. Ley 26.378 (Convención sobre los Derechos de las Personas con Discapacidad).',
  '[{"clave":"cud","nombre":"Certificado Único de Discapacidad (CUD)","descripcion":"Vigente, con la consulta de autenticidad","obligatorio":true},{"clave":"acta_nacimiento","nombre":"Acta de nacimiento del hijo/a","obligatorio":true,"presencial":"No tengo el acta digital: presento en persona la copia autenticada por el Registro Civil"},{"clave":"negativa_anses","nombre":"Negativa de ANSES de la madre o del padre","obligatorio":true,"alternativa":{"opcion":"No tengo la negativa de ANSES: presento el recibo de sueldo del otro progenitor y la constancia de su empleador","requisitos":[{"clave":"recibo_sueldo_progenitor","nombre":"Recibo de sueldo del otro progenitor","descripcion":"El último que cobró, completo","obligatorio":true},{"clave":"constancia_empleador_progenitor","nombre":"Constancia del empleador del otro progenitor","descripcion":"Que no percibe asignaciones familiares por el/la mismo/a hijo/a","obligatorio":true}]}}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del hijo/a","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del hijo/a","tipo":"texto","obligatorio":true},{"clave":"fecha_nacimiento","etiqueta":"Fecha de nacimiento del hijo/a","tipo":"fecha","obligatorio":true},{"clave":"vencimiento_cud","etiqueta":"Vencimiento del CUD","tipo":"fecha","obligatorio":true,"ayuda":"La fecha de actualización que figura en el certificado"},{"clave":"progenitor","etiqueta":"Apellido y nombre del otro progenitor","tipo":"texto","obligatorio":false,"ayuda":"El de la negativa de ANSES"},{"clave":"cuil_progenitor","etiqueta":"CUIL del otro progenitor","tipo":"texto","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el CUD ya los contiene"}]'::jsonb,
  5, 68, 'alta', true, true,
  '014', 'Área Bonificaciones', 9, '{}'::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'ASIG-HIJO-DISC-CUD', 'Actualización del Certificado Único de Discapacidad',
  'Si ya cobrás la asignación por hijo/a con discapacidad y te renovaron el CUD, presentá el certificado nuevo para que siga el pago.',
  'Asignaciones familiares', 'heart-handshake',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. Hijo/a con discapacidad: Ordenanza N.º 546/75, art. 9º. El Certificado Único de Discapacidad lo otorga la Junta Evaluadora; la asignación se paga sin límite de edad mientras esté vigente. Se presenta solo el certificado nuevo y va al legajo.',
  '[{"clave":"cud","nombre":"Certificado Único de Discapacidad (CUD) nuevo","descripcion":"Vigente, con la consulta de autenticidad","obligatorio":true}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del hijo/a","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del hijo/a","tipo":"texto","obligatorio":true},{"clave":"fecha_nacimiento","etiqueta":"Fecha de nacimiento del hijo/a","tipo":"fecha","obligatorio":true},{"clave":"vencimiento_cud","etiqueta":"Nueva fecha de validez del CUD","tipo":"fecha","obligatorio":true,"ayuda":"La que figura en el certificado nuevo"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el CUD ya los contiene"}]'::jsonb,
  5, 68, 'alta', true, true,
  '014', 'Área Bonificaciones', null, array['cud']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'ASIG-MATRIMONIO', 'Asignación familiar por matrimonio (pago único)',
  'Pago único de la asignación familiar por matrimonio del/de la agente. Se pide dentro del año de la celebración.',
  'Asignaciones familiares', 'heart',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar]. Según el área: se dispone de un (1) año desde la fecha de celebración del matrimonio para solicitarla.',
  '[{"clave":"acta_matrimonio","nombre":"Acta de matrimonio","obligatorio":true}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del/de la cónyuge","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del/de la cónyuge","tipo":"texto","obligatorio":true},{"clave":"fecha_matrimonio","etiqueta":"Fecha de matrimonio","tipo":"fecha","obligatorio":true,"ayuda":"Tenés un año desde la celebración para pedirla"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '016', 'Área Bonificaciones', 8, array['acta_matrimonio']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'ASIG-NACIMIENTO', 'Asignación familiar por nacimiento (pago único)',
  'Pago único por el nacimiento de un hijo/a y, en el mismo trámite, la asignación mensual por hijo/a. En un parto múltiple, todos juntos.',
  'Asignaciones familiares', 'baby',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar].',
  '[{"clave":"acta_nacimiento","nombre":"Acta de nacimiento del hijo/a","descripcion":"Una por cada hijo/a del pedido: podés subir un archivo por acta","obligatorio":true,"presencial":"No tengo el acta digital: presento en persona la copia autenticada por el Registro Civil"},{"clave":"negativa_anses","nombre":"Negativa de ANSES de la madre o del padre","descripcion":"Certifica que el otro progenitor no percibe la asignación","obligatorio":true,"alternativa":{"opcion":"No tengo la negativa de ANSES: presento el recibo de sueldo del otro progenitor y la constancia de su empleador","requisitos":[{"clave":"recibo_sueldo_progenitor","nombre":"Recibo de sueldo del otro progenitor","descripcion":"El último que cobró, completo","obligatorio":true},{"clave":"constancia_empleador_progenitor","nombre":"Constancia del empleador del otro progenitor","descripcion":"Que no percibe asignaciones familiares por el/la mismo/a hijo/a","obligatorio":true}]}},{"clave":"no_percepcion_empleador","nombre":"Certificado de no percepción de salario familiar del empleador","descripcion":"Solo si la negativa de ANSES muestra al otro progenitor como trabajador registrado","obligatorio":false},{"clave":"certificado_discapacidad","nombre":"Certificado Único de Discapacidad (CUD)","descripcion":"Solo si el hijo/a tiene discapacidad: se tramita junto con la asignación por hijo/a con discapacidad","obligatorio":false}]'::jsonb,
  '[{"clave":"hijos","etiqueta":"Hijos/as","tipo":"hijos","obligatorio":true,"ayuda":"Si nacieron mellizos o más, cargalos a todos: van en el mismo trámite."},{"clave":"asignacion_hijo","etiqueta":"¿Pedís también la asignación mensual por hijo/a?","tipo":"seleccion","obligatorio":true,"opciones":["Sí","No"],"ayuda":"Con un hijo/a recién nacido/a se piden las dos: el pago único por nacimiento y la asignación mensual. Van en el mismo trámite y en la misma resolución."},{"clave":"familia_numerosa","etiqueta":"¿Pedís también la asignación por familia numerosa?","tipo":"seleccion","obligatorio":false,"opciones":["No","Sí"],"ayuda":"Si con este nacimiento llegás a tres hijos/as o más, ninguno de los tres pasa los 21 años y los mayores de 15 cobran escolaridad."},{"clave":"progenitor","etiqueta":"Apellido y nombre del otro progenitor","tipo":"texto","obligatorio":false,"ayuda":"El de la negativa de ANSES"},{"clave":"cuil_progenitor","etiqueta":"CUIL del otro progenitor","tipo":"texto","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '017', 'Área Bonificaciones', 8, array['acta_nacimiento', 'certificado_discapacidad']::text[],
  false, 'RECON-BONIF', array['ASIG-HIJO', 'ASIG-FAM-NUM']::text[], false, null, null
),
(
  'ASIG-PRENATAL', 'Asignación familiar prenatal (agente embarazada)',
  'Pago de la asignación prenatal durante el embarazo. La pide la agente embarazada.',
  'Asignaciones familiares', 'heart-pulse',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar]. Prenatal: no se exige un mínimo de semanas de gestación; se presentan la ecografía y el certificado médico con FUM y FPP, y Medicina Laboral cita a la persona gestante para el examen físico. Se liquida por mensualidades completas durante un máximo de nueve (9) meses (Ordenanza N.º 546/75, art. 5º, y Decreto Reglamentario N.º 584/75, art. 4º).',
  '[{"clave":"certificado_medico_fpp","nombre":"Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)","obligatorio":true},{"clave":"ecografia","nombre":"Ecografía","obligatorio":true}]'::jsonb,
  '[{"clave":"fecha_probable_parto","etiqueta":"Fecha probable de parto","tipo":"fecha","obligatorio":true}]'::jsonb,
  10, 68, 'normal', true, true,
  '018', 'Área Bonificaciones', 10, array['certificado_medico_fpp', 'ecografia']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, 'F', null
),
(
  'ASIG-PRENATAL-VARON', 'Asignación familiar prenatal (cónyuge o conviviente embarazada)',
  'Pago de la asignación prenatal durante el embarazo de tu cónyuge o conviviente.',
  'Asignaciones familiares', 'heart-pulse',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar]. Prenatal: no se exige un mínimo de semanas de gestación; se presentan la ecografía y el certificado médico con FUM y FPP, y Medicina Laboral cita a la persona gestante para el examen físico. Se liquida por mensualidades completas durante un máximo de nueve (9) meses (Ordenanza N.º 546/75, art. 5º, y Decreto Reglamentario N.º 584/75, art. 4º).',
  '[{"clave":"certificado_medico_fpp","nombre":"Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)","obligatorio":true},{"clave":"ecografia","nombre":"Ecografía","obligatorio":true},{"clave":"acta_vinculo","nombre":"Acta de matrimonio o de unión convivencial","obligatorio":true},{"clave":"negativa_anses","nombre":"Negativa de ANSES de la madre","descripcion":"Certifica que la madre no percibe la asignación","obligatorio":true},{"clave":"certificado_empleador","nombre":"Certificado del empleador de la madre","descripcion":"Solo si trabaja: acredita que no percibe asignaciones familiares","obligatorio":false}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre de tu cónyuge o conviviente","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI de tu cónyuge o conviviente","tipo":"texto","obligatorio":true},{"clave":"cuil_familiar","etiqueta":"CUIL de tu cónyuge o conviviente","tipo":"texto","obligatorio":false,"ayuda":"El de la negativa de ANSES"},{"clave":"vinculo","etiqueta":"Vínculo","tipo":"seleccion","obligatorio":true,"opciones":["Matrimonio","Unión convivencial"]},{"clave":"fecha_probable_parto","etiqueta":"Fecha probable de parto","tipo":"fecha","obligatorio":true}]'::jsonb,
  10, 68, 'normal', true, true,
  '019', 'Área Bonificaciones', 10, array['certificado_medico_fpp', 'ecografia']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'ASIG-CONYUGE', 'Asignación familiar por cónyuge',
  'Pago de la asignación familiar por cónyuge.',
  'Asignaciones familiares', 'heart',
  'Ordenanza N.º 546/75 de Asignaciones Familiares y su Decreto Reglamentario N.º 584/SEH/75. Competencia: Decreto N.º 143/G/79, art. 2º (según los modelos de resolución del Área Bonificaciones). Los importes los determina Liquidación de Haberes y se ven en el recibo de sueldo: no se publican en el formulario. En el pago por nacimiento y por hijo/a, el dictamen modelo cita la Ordenanza N.º 546/75, arts. 2º, 6º y 8º, y el Decreto Reglamentario N.º 584/75, arts. 3º, 5º, 7º y 15; el art. 6º de la Ordenanza exige una antigüedad y un plazo para solicitar la asignación. El Formulario 14 cita además la Ordenanza N.º 646/86, los Decretos N.º 302/90, 550/86 y 557/99, la Ley N.º 24.195 y el Dictamen de Fiscalía Municipal N.º 19963 (el área confirmó que se suman a la normativa). [COMPLETAR por Capital Humano: antigüedad mínima y plazo para solicitar].',
  '[{"clave":"acta_matrimonio","nombre":"Acta de matrimonio","obligatorio":true},{"clave":"negativa_anses","nombre":"Certificación negativa de ANSES de tu cónyuge","obligatorio":true},{"clave":"certificado_empleador","nombre":"Certificado del empleador de tu cónyuge","descripcion":"Solo si trabaja: acredita que no percibe asignaciones familiares","obligatorio":false},{"clave":"certificado_discapacidad","nombre":"Certificado Único de Discapacidad (CUD) del/de la cónyuge","descripcion":"Solo si tu cónyuge tiene discapacidad","obligatorio":false}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del/de la cónyuge","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del/de la cónyuge","tipo":"texto","obligatorio":true},{"clave":"fecha_matrimonio","etiqueta":"Fecha de matrimonio","tipo":"fecha","obligatorio":true},{"clave":"conyuge_trabaja","etiqueta":"¿Tu cónyuge trabaja?","tipo":"seleccion","obligatorio":true,"opciones":["No","Sí"],"ayuda":"Si trabaja, sumá el certificado de su empleador"},{"clave":"conyuge_discapacidad","etiqueta":"¿Tu cónyuge tiene discapacidad?","tipo":"seleccion","obligatorio":true,"opciones":["No","Sí"]},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  10, 68, 'normal', false, true,
  '020', 'Área Bonificaciones', 8, array['acta_matrimonio']::text[],
  false, 'RECON-BONIF', '{}'::text[], false, null, null
),
(
  'CAMBIO-DOMICILIO', 'Cambio de domicilio',
  'Actualizá tu domicilio y marcá en el mapa el recorrido hasta tu lugar de trabajo: es el que cubre un accidente en el trayecto.',
  'Datos personales', 'map-pin',
  'Ordenanza N.º 731/82 de Procedimiento Administrativo (Libro XI del Digesto Municipal), Título VIII, Sección II, «Constitución y denuncia de domicilio», arts. 51 a 55. No hay un plazo fijado para informar el cambio, pero el domicilio real tiene que estar al día para recibir notificaciones, las auditorías médicas domiciliarias y demás actuaciones. El recorrido declarado entre el domicilio y el lugar de trabajo es el que se tiene en cuenta ante un accidente en el trayecto (in itinere); si no es razonable, Higiene y Seguridad lo devuelve para que lo corrijas o te consulta.',
  '[]'::jsonb,
  '[{"clave":"domicilio_nuevo","etiqueta":"Nuevo domicilio","tipo":"texto","obligatorio":true,"ayuda":"Calle, número, piso y departamento"},{"clave":"barrio_localidad","etiqueta":"Barrio y localidad","tipo":"texto","obligatorio":true},{"clave":"desde","etiqueta":"Desde cuándo vivís ahí","tipo":"fecha","obligatorio":true},{"clave":"lugar_trabajo","etiqueta":"Dirección de tu lugar de trabajo","tipo":"texto","obligatorio":true,"ayuda":"Donde prestás servicios"},{"clave":"recorrido","etiqueta":"Recorrido de tu casa al trabajo","tipo":"recorrido","obligatorio":true,"ayuda":"Tocá el mapa para marcar tu casa, las esquinas por donde pasás y tu lugar de trabajo, en ese orden"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  5, 87, 'normal', false, true,
  '021', 'Departamento de Higiene y Seguridad', 4, array['presentacion']::text[],
  false, null, '{}'::text[], false, null, null
),
(
  'CERT-TRABAJO', 'Certificado de trabajo e ingresos',
  'Constancia de que trabajás en la Municipalidad, con el detalle de tus haberes del mes que elijas. La genera el Departamento de Registro, sale firmada por la Dirección y la descargás desde tu trámite.',
  'Certificados', 'briefcase-business',
  'Certificado de ingresos que emite el Departamento de Registro con el programa «Emisión de Certificados de Ingresos»: datos laborales, remuneraciones y descuentos del período pedido e importe neto, con numeración propia. Sale con la firma electrónica de la autoridad de la Dirección de Capital Humano, autorizada para estos certificados, y un código y QR de verificación. Pendiente con el área: si va al legajo y cómo se integra el programa (consulta a la DITEC).',
  '[]'::jsonb,
  '[{"clave":"periodo","etiqueta":"Período de los haberes","tipo":"texto","obligatorio":true,"ayuda":"Mes y año, por ejemplo 10/2026"},{"clave":"presentar_ante","etiqueta":"¿Ante quién lo vas a presentar?","tipo":"texto","obligatorio":false,"ayuda":"Por ejemplo, un banco o una institución"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  2, null, 'normal', false, true,
  '022', 'Departamento de Registro', 3, '{}'::text[],
  false, null, '{}'::text[], true, null, 'certificado_ingresos'
),
(
  'LIC-EXAMEN', 'Licencia por examen',
  'Licencia para rendir exámenes en carreras de nivel medio, terciario o universitario.',
  'Licencias', 'graduation-cap',
  '[COMPLETAR por Capital Humano: artículo del Estatuto / régimen de licencias aplicable]',
  '[{"clave":"constancia_inscripcion","nombre":"Constancia de inscripción al examen","descripcion":"Emitida por la institución educativa","obligatorio":true},{"clave":"certificado_rendido","nombre":"Certificado de examen rendido","descripcion":"Podés adjuntarlo después de rendir","obligatorio":false}]'::jsonb,
  '[{"clave":"institucion","etiqueta":"Institución educativa","tipo":"texto","obligatorio":true},{"clave":"carrera","etiqueta":"Carrera","tipo":"texto","obligatorio":true},{"clave":"materia","etiqueta":"Materia / espacio curricular","tipo":"texto","obligatorio":true},{"clave":"fecha_examen","etiqueta":"Fecha del examen","tipo":"fecha","obligatorio":true},{"clave":"dias_solicitados","etiqueta":"Días de licencia solicitados","tipo":"numero","obligatorio":true,"ayuda":"Incluye el día del examen"}]'::jsonb,
  2, 35, 'normal', false, true,
  null, null, null, array['certificado_rendido']::text[],
  false, null, '{}'::text[], false, null, null
),
(
  'LIC-ENFERMEDAD', 'Licencia por enfermedad',
  'Justificación de inasistencias por enfermedad, con entrevista en Medicina Laboral.',
  'Licencias médicas', 'stethoscope',
  'Decreto N.º 337/EH/77 (régimen de licencias), Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/G/88, y Ordenanza N.º 223/84 (según el Formulario 15). Competencia: Decreto N.º 337/77, art. 64. Enfermedad: arts. 18 a 31 del Decreto N.º 337/EH/77 (art. 18: 30 días por año; art. 19: afecciones de largo tratamiento, 6 meses con goce íntegro y 6 meses al 50 %; art. 30: cada certificación por hasta 30 días, con nueva revisación). El aviso se da hasta 2 horas después del horario de ingreso y la entrevista con el certificado original es hasta las 11 h del día hábil siguiente. Cada prórroga es un expediente nuevo, de hasta 30 días corridos. Sin examen preocupacional no se emite la nota médica (Decreto N.º 374/79, art. 1º, inc. b). [COMPLETAR por Capital Humano: confirmar plazos].',
  '[{"clave":"certificado_medico","nombre":"Certificado médico","descripcion":"Llevá el original a la entrevista en Medicina Laboral, hasta las 11 h del día hábil siguiente","obligatorio":true}]'::jsonb,
  '[{"clave":"prorroga","etiqueta":"¿Es prórroga de una licencia anterior?","tipo":"seleccion","obligatorio":false,"opciones":["No","Sí"]},{"clave":"expediente_anterior","etiqueta":"Expediente de la licencia anterior","tipo":"texto","obligatorio":false,"ayuda":"Si es prórroga"},{"clave":"fecha_desde","etiqueta":"Desde qué día","tipo":"fecha","obligatorio":true},{"clave":"domicilio_reposo","etiqueta":"Domicilio donde hacés reposo","tipo":"texto","obligatorio":true,"ayuda":"Para la visita domiciliaria de Medicina Laboral"},{"clave":"turno","etiqueta":"Tu turno de trabajo","tipo":"seleccion","obligatorio":true,"opciones":["Mañana","Tarde","Noche","Rotativo"]},{"clave":"dias_certificado","etiqueta":"Días que indica el certificado","tipo":"numero","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el certificado ya los contiene"}]'::jsonb,
  2, 53, 'normal', true, true,
  '027', 'Departamento de Medicina Laboral', 6, '{}'::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, null, null
),
(
  'LIC-ACCIDENTE', 'Licencia por accidente de trabajo',
  'Licencia por accidente en el trabajo, en el trayecto o por enfermedad profesional.',
  'Licencias médicas', 'hard-hat',
  'Decreto N.º 337/EH/77 (régimen de licencias), Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/G/88, y Ordenanza N.º 223/84 (según el Formulario 15). Competencia: Decreto N.º 337/77, art. 64. Accidente de trabajo o enfermedad profesional: art. 28 del Decreto N.º 337/EH/77 (salario íntegro); in itinere, art. 29 (denuncia policial dentro de las 24 horas); art. 30 (certificaciones por hasta 30 días). Régimen de riesgos del trabajo: Ley Nacional N.º 24.557 (reemplaza a la Ley N.º 9.688). La denuncia ante la ART se presenta solo en el expediente inicial, que cubre los primeros 10 días de licencia; en los siguientes, solo el certificado médico sellado y auditado por la ART; con el alta médica, la documentación del alta.',
  '[{"clave":"certificado_medico","nombre":"Certificado médico","descripcion":"Después del primer trámite, sellado y auditado por la ART. Llevá el original a Medicina Laboral; queda en tu ficha médica","obligatorio":true},{"clave":"denuncia_art","nombre":"Denuncia del accidente ante la ART","descripcion":"Solo en el primer trámite del accidente (cubre los primeros 10 días)","obligatorio":false},{"clave":"alta_medica","nombre":"Documentación del alta médica","descripcion":"Solo cuando te dieron el alta","obligatorio":false},{"clave":"constancia_policial","nombre":"Denuncia policial","descripcion":"Solo si el accidente fue en el trayecto: dentro de las 24 horas","obligatorio":false}]'::jsonb,
  '[{"clave":"tipo_accidente","etiqueta":"Dónde ocurrió","tipo":"seleccion","obligatorio":true,"opciones":["En el lugar de trabajo","En el trayecto (in itinere)","En ocasión del trabajo","Enfermedad profesional"]},{"clave":"fecha_accidente","etiqueta":"Fecha del accidente","tipo":"fecha","obligatorio":true},{"clave":"expediente_inicial","etiqueta":"Expediente inicial del accidente","tipo":"texto","obligatorio":false,"ayuda":"Si ya hiciste el primer trámite por este accidente"},{"clave":"circunstancias","etiqueta":"Cómo ocurrió","tipo":"texto_largo","obligatorio":true,"ayuda":"Lo que pasó, sin datos médicos"},{"clave":"prorroga","etiqueta":"¿Es prórroga de una licencia anterior?","tipo":"seleccion","obligatorio":false,"opciones":["No","Sí"]},{"clave":"expediente_anterior","etiqueta":"Expediente de la licencia anterior","tipo":"texto","obligatorio":false,"ayuda":"Si es prórroga"},{"clave":"fecha_desde","etiqueta":"Desde qué día","tipo":"fecha","obligatorio":true},{"clave":"domicilio_reposo","etiqueta":"Domicilio donde hacés reposo","tipo":"texto","obligatorio":true,"ayuda":"Para la visita domiciliaria de Medicina Laboral"},{"clave":"turno","etiqueta":"Tu turno de trabajo","tipo":"seleccion","obligatorio":true,"opciones":["Mañana","Tarde","Noche","Rotativo"]},{"clave":"dias_certificado","etiqueta":"Días que indica el certificado","tipo":"numero","obligatorio":false},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el certificado ya los contiene"}]'::jsonb,
  3, 29, 'alta', true, true,
  '023', 'Departamento de Medicina Laboral', 6, '{}'::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, null, null
),
(
  'LIC-FAMILIAR-ENFERMO', 'Licencia por atención de familiar enfermo',
  'Licencia con goce de sueldo para atender a un familiar enfermo: hasta 10 días hábiles por año.',
  'Licencias médicas', 'hand-heart',
  'Decreto N.º 337/EH/77 (régimen de licencias), Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/G/88, y Ordenanza N.º 223/84 (según el Formulario 15). Competencia: Decreto N.º 337/77, art. 64. Atención de familiar enfermo: art. 50 del Decreto N.º EH-337/77, Ordenanza N.º 936/87 y Decreto Reglamentario N.º 10/88: diez días hábiles por año calendario con percepción íntegra de haberes.',
  '[{"clave":"certificado_medico","nombre":"Certificado médico del familiar","descripcion":"Que indique que requiere tu atención personal","obligatorio":true}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del familiar","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del familiar","tipo":"texto","obligatorio":true},{"clave":"parentesco","etiqueta":"Parentesco","tipo":"seleccion","obligatorio":true,"opciones":["Cónyuge o conviviente","Hijo/a","Padre o madre","Otra persona conviviente"]},{"clave":"declaracion_jurada","etiqueta":"Declaración jurada del vínculo","tipo":"seleccion","obligatorio":true,"opciones":["Declaro bajo juramento el vínculo y que convivimos"],"ayuda":"Alcanza a cualquier persona que conviva con vos"},{"clave":"fecha_desde","etiqueta":"Desde","tipo":"fecha","obligatorio":true},{"clave":"fecha_hasta","etiqueta":"Hasta","tipo":"fecha","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el certificado ya los contiene"}]'::jsonb,
  2, 53, 'normal', true, true,
  '028', 'Departamento de Medicina Laboral', 6, array['presentacion']::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, null, null
),
(
  'LIC-FAMILIAR-DISC', 'Licencia especial por familiar con discapacidad',
  'Licencia o pago especial para acompañar el tratamiento de un hijo/a o cónyuge con discapacidad.',
  'Licencias médicas', 'heart-handshake',
  'Ordenanza N.º 5363/24 (licencia y asignación especial por hijo/a o cónyuge con discapacidad), art. 4º, de aplicación al personal de todas las reparticiones excepto la Dirección de Educación. Según el Formulario 3: licencia especial de 30 a 90 días por tratamiento dentro de la provincia o de 30 a 180 días fuera de la provincia, o pago especial; agotada la licencia con goce de haberes, se otorga sin goce hasta 60 días por tratamiento dentro de la provincia o 120 días fuera. Al terminar, el/la agente presenta en Medicina Laboral los certificados de los tratamientos realizados. [COMPLETAR por Capital Humano: monto del pago especial y vínculos alcanzados]. Ley 26.378 (Convención sobre los Derechos de las Personas con Discapacidad).',
  '[{"clave":"cud","nombre":"Certificado Único de Discapacidad (CUD)","descripcion":"Vigente","obligatorio":true},{"clave":"certificado_medico","nombre":"Certificado médico","descripcion":"Que indique si el tratamiento es dentro o fuera de la provincia, que requiere tu atención personal y permanente, y el tipo de tratamiento","obligatorio":true},{"clave":"plan_terapeutico","nombre":"Historia clínica y plan de tratamiento","descripcion":"Emitidos por los profesionales que atienden a tu familiar; si la discapacidad es neurológica, también la historia clínica del pediatra o neurólogo","obligatorio":true},{"clave":"acta_vinculo","nombre":"Acta de nacimiento o de matrimonio o unión convivencial","descripcion":"La que acredita el parentesco","obligatorio":true},{"clave":"copia_dni_familiar","nombre":"DNI del familiar","descripcion":"Copia","obligatorio":true},{"clave":"ddjj_grupo_familiar","nombre":"Declaración jurada de grupo familiar conviviente (Formulario 22)","obligatorio":false}]'::jsonb,
  '[{"clave":"vinculo","etiqueta":"Vínculo","tipo":"seleccion","obligatorio":true,"opciones":["Hijo/a","Cónyuge o conviviente"]},{"clave":"familiar","etiqueta":"Apellido y nombre del familiar","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del familiar","tipo":"texto","obligatorio":true},{"clave":"fecha_nacimiento","etiqueta":"Fecha de nacimiento del familiar","tipo":"fecha","obligatorio":true},{"clave":"convive","etiqueta":"¿Convive con vos?","tipo":"seleccion","obligatorio":true,"opciones":["Sí","No"]},{"clave":"solicita","etiqueta":"Qué pedís","tipo":"seleccion","obligatorio":true,"opciones":["Días de licencia","Pago especial","Días de licencia y pago especial"]},{"clave":"lugar_tratamiento","etiqueta":"Dónde es el tratamiento","tipo":"seleccion","obligatorio":true,"opciones":["Dentro de la provincia","Fuera de la provincia"],"ayuda":"Dentro de la provincia, de 30 a 90 días; fuera, de 30 a 180 días"},{"clave":"goce","etiqueta":"Goce de haberes","tipo":"seleccion","obligatorio":true,"opciones":["Con goce de haberes","Sin goce de haberes"],"ayuda":"Sin goce, solo si ya agotaste la licencia con goce: hasta 60 días dentro de la provincia o 120 fuera"},{"clave":"fecha_desde","etiqueta":"Desde","tipo":"fecha","obligatorio":true},{"clave":"fecha_hasta","etiqueta":"Hasta","tipo":"fecha","obligatorio":true},{"clave":"vencimiento_cud","etiqueta":"Vencimiento del CUD","tipo":"fecha","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el certificado ya los contiene"}]'::jsonb,
  5, 53, 'alta', true, true,
  '024', 'Departamento de Medicina Laboral', 9, array['cud']::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, null, null
),
(
  'MAT-PREPARTO', 'Licencia por maternidad (preparto)',
  'Licencia por maternidad antes del parto. Después del parto se pide la licencia postparto.',
  'Licencias médicas', 'heart-pulse',
  'Decreto N.º 337/EH/77 (régimen de licencias), Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/G/88, y Ordenanza N.º 223/84 (según el Formulario 15). Competencia: Decreto N.º 337/77, art. 64. Maternidad: Decreto N.º 337/77, arts. 32 a 38, y su modificatoria, Ordenanza N.º 223/84, art. 1º. Requisitos: antigüedad mínima en el municipio superior a un mes y más de seis meses en cualquier actividad en relación de dependencia en los doce meses anteriores a la iniciación del último empleo. Duración (respuesta del área): 30 días de preparto y 150 de postparto, 180 días corridos en total; si el parto es antes del preparto, solo los 150 días de postparto; si es durante el preparto, los días que faltan se suman al postparto; en el parto múltiple, 10 días más de postparto. Rige para el personal de planta y el contratado.',
  '[{"clave":"certificado_medico","nombre":"Certificado médico con fecha probable de parto","obligatorio":true}]'::jsonb,
  '[{"clave":"fecha_desde","etiqueta":"Desde qué día","tipo":"fecha","obligatorio":true},{"clave":"fecha_probable_parto","etiqueta":"Fecha probable de parto","tipo":"fecha","obligatorio":true},{"clave":"dias_reduccion","etiqueta":"Días de preparto que pasás al postparto","tipo":"numero","obligatorio":false,"ayuda":"Si optás por reducir el preparto"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el certificado ya los contiene"}]'::jsonb,
  3, 53, 'alta', true, true,
  '026', 'Departamento de Medicina Laboral', 6, '{}'::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, 'F', null
),
(
  'MAT-POSTPARTO', 'Licencia por maternidad (postparto)',
  'Licencia por maternidad después del parto, con el acta de nacimiento. En el mismo trámite se pide la hora de lactancia.',
  'Licencias médicas', 'baby',
  'Decreto N.º 337/EH/77 (régimen de licencias), Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/G/88, y Ordenanza N.º 223/84 (según el Formulario 15). Competencia: Decreto N.º 337/77, art. 64. Maternidad: Decreto N.º E-H 337/77, art. 32 y siguientes, y su modificatoria, Ordenanza N.º 223/84. Permiso de lactancia: Decreto N.º 337/77, art. 39: una hora al inicio o al final de la jornada, durante un año desde que termina la licencia. Duración (respuesta del área): 30 días de preparto y 150 de postparto, 180 días corridos en total; si el parto es antes del preparto, solo los 150 días de postparto; si es durante el preparto, los días que faltan se suman al postparto; en el parto múltiple, 10 días más de postparto. Rige para el personal de planta y el contratado. Se presentan el certificado de nacido vivo y el acta de nacimiento.',
  '[{"clave":"certificado_nacido_vivo","nombre":"Certificado de nacido vivo","obligatorio":true},{"clave":"acta_nacimiento","nombre":"Acta de nacimiento del hijo/a","obligatorio":true}]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del hijo/a","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del hijo/a","tipo":"texto","obligatorio":true},{"clave":"fecha_nacimiento","etiqueta":"Fecha de nacimiento del hijo/a","tipo":"fecha","obligatorio":true},{"clave":"fecha_desde","etiqueta":"Desde qué día","tipo":"fecha","obligatorio":true},{"clave":"resolucion_preparto","etiqueta":"Resolución de la licencia preparto","tipo":"texto","obligatorio":false,"ayuda":"Si la tuviste: número de resolución o de expediente"},{"clave":"solicita_lactancia","etiqueta":"¿Pedís también la hora de lactancia?","tipo":"seleccion","obligatorio":true,"opciones":["Sí","No"],"ayuda":"Una hora al inicio o al final de tu jornada, durante un año desde que termina la licencia postparto. Va en la misma resolución."},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false,"ayuda":"No incluyas diagnósticos: el certificado ya los contiene"}]'::jsonb,
  3, 53, 'alta', true, true,
  '025', 'Departamento de Medicina Laboral', 6, array['acta_nacimiento']::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, 'F', null
),
(
  'MAT-LACTANCIA', 'Permiso de lactancia',
  'Una hora al inicio o al final de tu jornada, durante un año desde que termina la licencia postparto. Si ya la pediste en la licencia postparto, no hace falta: va en esa resolución.',
  'Licencias médicas', 'milk',
  'Decreto N.º 337/EH/77 (régimen de licencias), Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/G/88, y Ordenanza N.º 223/84 (según el Formulario 15). Competencia: Decreto N.º 337/77, art. 64. Permiso de lactancia: Decreto N.º 337/77, art. 39: una hora al inicio o al final de la jornada laboral, durante un año desde que termina la licencia postparto.',
  '[]'::jsonb,
  '[{"clave":"familiar","etiqueta":"Apellido y nombre del hijo/a","tipo":"texto","obligatorio":true},{"clave":"dni_familiar","etiqueta":"DNI del hijo/a","tipo":"texto","obligatorio":true},{"clave":"fecha_nacimiento","etiqueta":"Fecha de nacimiento del hijo/a","tipo":"fecha","obligatorio":true},{"clave":"fecha_desde","etiqueta":"Desde qué día","tipo":"fecha","obligatorio":true,"ayuda":"En general, al terminar la licencia postparto"},{"clave":"resoluciones_previas","etiqueta":"Resoluciones de preparto y postparto","tipo":"texto","obligatorio":false,"ayuda":"Número de resolución o de expediente"},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  3, 53, 'normal', true, true,
  '025', 'Departamento de Medicina Laboral', null, '{}'::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, 'F', null
),
(
  'LIC-ADOPCION', 'Licencia por adopción',
  'Licencia para la vinculación (30 días) y para la guarda con fines de adopción (150 días corridos desde que te notifican la resolución judicial; 10 días más si son dos o más niños/as).',
  'Licencias', 'baby',
  'Decreto N.º 337/EH/77 (régimen de licencias). Adopción (respuesta del área del 02/12/2026): 30 días de vinculación y 150 días corridos de guarda desde la notificación de la resolución judicial, con 10 días adicionales si son dos o más niños/as. Rige para el personal de planta y el contratado. Competencia: Decreto N.º 337/77, art. 64. [COMPLETAR por Capital Humano: artículo aplicable y documentación de cada etapa].',
  '[{"clave":"resolucion_judicial","nombre":"Resolución judicial","descripcion":"La de vinculación o la de guarda con fines de adopción, con la constancia de notificación","obligatorio":true}]'::jsonb,
  '[{"clave":"etapa","etiqueta":"Etapa","tipo":"seleccion","obligatorio":true,"opciones":["Vinculación (30 días)","Guarda con fines de adopción (150 días)"]},{"clave":"fecha_notificacion","etiqueta":"Fecha en que te notificaron la resolución judicial","tipo":"fecha","obligatorio":true},{"clave":"cantidad_ninos","etiqueta":"Cantidad de niños/as","tipo":"numero","obligatorio":true,"ayuda":"Si son dos o más, corresponden 10 días más"},{"clave":"fecha_desde","etiqueta":"Desde qué día","tipo":"fecha","obligatorio":true},{"clave":"observaciones","etiqueta":"Observaciones","tipo":"texto_largo","obligatorio":false}]'::jsonb,
  3, null, 'alta', true, true,
  null, 'Departamento de Registro', null, '{}'::text[],
  false, 'RECON-MEDLAB', '{}'::text[], false, null, null
),
(
  'RECON-BONIF', 'Recurso de reconsideración (Área Bonificaciones)',
  'Pedido de reconsideración de una resolución de Capital Humano. Se pide desde el trámite resuelto, dentro de los 8 días hábiles de la notificación.',
  'Recursos', 'scale',
  'Recurso de reconsideración: Ordenanza N.º 731/82 de Procedimiento Administrativo (OPA); la competencia general de la Administración Pública Municipal está en su Título III (arts. 7º a 20). Se interpone dentro de los ocho (8) días hábiles de la notificación de la resolución. Por el plazo extraordinario del art. 25 de la OPA, se admite incluso en las dos (2) primeras horas del día hábil siguiente: con la atención de 8 a 13, hasta las 10. Si se rechaza, procede el recurso jerárquico, que se presenta en papel.',
  '[{"clave":"documentacion_nueva","nombre":"Documentación nueva","descripcion":"Solo si tenés algo que no presentaste antes","obligatorio":false}]'::jsonb,
  '[{"clave":"fundamentos","etiqueta":"Fundamentos","tipo":"texto_largo","obligatorio":true}]'::jsonb,
  10, null, 'normal', false, true,
  null, 'Área Bonificaciones', 7, '{}'::text[],
  true, null, '{}'::text[], false, null, null
),
(
  'RECON-MEDLAB', 'Recurso de reconsideración (Departamento de Medicina Laboral)',
  'Pedido de reconsideración de una resolución de Capital Humano. Se pide desde el trámite resuelto, dentro de los 8 días hábiles de la notificación.',
  'Recursos', 'scale',
  'Recurso de reconsideración: Ordenanza N.º 731/82 de Procedimiento Administrativo (OPA); la competencia general de la Administración Pública Municipal está en su Título III (arts. 7º a 20). Se interpone dentro de los ocho (8) días hábiles de la notificación de la resolución. Por el plazo extraordinario del art. 25 de la OPA, se admite incluso en las dos (2) primeras horas del día hábil siguiente: con la atención de 8 a 13, hasta las 10. Si se rechaza, procede el recurso jerárquico, que se presenta en papel.',
  '[{"clave":"documentacion_nueva","nombre":"Documentación nueva","descripcion":"Solo si tenés algo que no presentaste antes","obligatorio":false}]'::jsonb,
  '[{"clave":"fundamentos","etiqueta":"Fundamentos","tipo":"texto_largo","obligatorio":true}]'::jsonb,
  10, null, 'normal', false, true,
  null, 'Departamento de Medicina Laboral', null, '{}'::text[],
  true, null, '{}'::text[], false, null, null
)
on conflict (codigo) do update set
  nombre = excluded.nombre, descripcion = excluded.descripcion, categoria = excluded.categoria, icono = excluded.icono,
  normativa = excluded.normativa, requisitos = excluded.requisitos, formulario = excluded.formulario,
  plazo_dias = excluded.plazo_dias, linea_base_dias = excluded.linea_base_dias, prioridad_base = excluded.prioridad_base,
  reservado = excluded.reservado, activo = true, codigo_relevamiento = excluded.codigo_relevamiento,
  oficina = excluded.oficina, pasos_actuales = excluded.pasos_actuales, documentacion_final = excluded.documentacion_final,
  es_recurso = excluded.es_recurso, reconsideracion = excluded.reconsideracion,
  altas_adicionales = excluded.altas_adicionales, emision_automatica = excluded.emision_automatica,
  solo_sexo = excluded.solo_sexo, emision_adjunto = excluded.emision_adjunto;

-- (corte)

-- Circuitos (se reemplazan completos)
delete from public.pasos_circuito where tipo_tramite_id in (select id from public.tipos_tramite where codigo in ('BONIF-TIT-SEC', 'BONIF-TIT-TER', 'BONIF-TIT-UNI', 'BAJA-ESTUDIOS', 'BAJA-DIVORCIO', 'BAJA-FALLECIMIENTO', 'BAJA-PARTICULAR', 'ESC-FIN', 'ESC-FIN-EXT', 'ESC-INICIO', 'ESC-INICIO-EXT', 'ASIG-FAM-NUM', 'ASIG-HIJO', 'ASIG-HIJO-DISC', 'ASIG-HIJO-DISC-CUD', 'ASIG-MATRIMONIO', 'ASIG-NACIMIENTO', 'ASIG-PRENATAL', 'ASIG-PRENATAL-VARON', 'ASIG-CONYUGE', 'CAMBIO-DOMICILIO', 'CERT-TRABAJO', 'LIC-EXAMEN', 'LIC-ENFERMEDAD', 'LIC-ACCIDENTE', 'LIC-FAMILIAR-ENFERMO', 'LIC-FAMILIAR-DISC', 'MAT-PREPARTO', 'MAT-POSTPARTO', 'MAT-LACTANCIA', 'LIC-ADOPCION', 'RECON-BONIF', 'RECON-MEDLAB'));
insert into public.pasos_circuito
  (tipo_tramite_id, orden, nombre, area_id, accion, plazo_horas, instrucciones, controles, revisa, genera, permite_subsanacion, destino_final)
select t.id, p.orden, p.nombre, a.id, p.accion::public.accion_paso, p.plazo_horas, p.instrucciones, p.controles, p.revisa, p.genera, p.permite_subsanacion, p.destino_final
from (values
  ('BONIF-TIT-SEC', 1, 'Control de documentación y verificación del título', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar la autenticidad del título', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente no esté cobrando ya el adicional por título secundario', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Certificado analítico']::text[],
   '{}'::text[], true, null),
  ('BONIF-TIT-SEC', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia del adicional por título']::text[],
   array['Formulario', 'Certificado analítico']::text[],
   array['Dictamen']::text[], true, null),
  ('BONIF-TIT-SEC', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Certificado analítico']::text[],
   array['Resolución']::text[], true, null),
  ('BONIF-TIT-SEC', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Certificado analítico']::text[],
   array['Resolución firmada']::text[], false, null),
  ('BONIF-TIT-SEC', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('BONIF-TIT-TER', 1, 'Control de documentación y verificación del título', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar la autenticidad del título', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente no esté cobrando ya el adicional por título terciario', 'Controlar que la carrera dure al menos 3 años (si dura menos, no corresponde el 30 %)', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Certificado analítico', 'Diploma autenticado']::text[],
   '{}'::text[], true, null),
  ('BONIF-TIT-TER', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia del adicional por título']::text[],
   array['Formulario', 'Certificado analítico', 'Diploma autenticado']::text[],
   array['Dictamen']::text[], true, null),
  ('BONIF-TIT-TER', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Certificado analítico', 'Diploma autenticado']::text[],
   array['Resolución']::text[], true, null),
  ('BONIF-TIT-TER', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Certificado analítico', 'Diploma autenticado']::text[],
   array['Resolución firmada']::text[], false, null),
  ('BONIF-TIT-TER', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('BONIF-TIT-UNI', 1, 'Control de documentación y verificación del título', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar el título online en el Registro Público de Graduados Universitarios (SIU-CIN) o, si es extranjero, en el de convalidaciones; si es anterior a 2012 (el registro empieza ese año), pedir la verificación a la institución por correo electrónico o en forma presencial', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente no esté cobrando ya el adicional por título universitario', 'Controlar la duración de la carrera y si el título es de grado o de pregrado: definen el porcentaje', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Diploma autenticado']::text[],
   '{}'::text[], true, null),
  ('BONIF-TIT-UNI', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia del adicional por título']::text[],
   array['Formulario', 'Diploma autenticado']::text[],
   array['Dictamen']::text[], true, null),
  ('BONIF-TIT-UNI', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Diploma autenticado']::text[],
   array['Resolución']::text[], true, null),
  ('BONIF-TIT-UNI', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Diploma autenticado']::text[],
   array['Resolución firmada']::text[], false, null),
  ('BONIF-TIT-UNI', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('BAJA-ESTUDIOS', 1, 'Control de la declaración jurada', 'BONIF', 'analisis', 48, null,
   array['Controlar la declaración jurada y la fecha de interrupción', 'Verificar en Civitas que el hijo/a esté registrado/a y que el/la agente perciba la asignación por hijo/a por él/ella (requisito excluyente)', 'Verificar en Civitas que la asignación esté vigente y desde cuándo se liquida', 'Verificar en Civitas qué percibe por ese hijo/a (asignación por hijo/a, con discapacidad, escolaridad) y si cobra familia numerosa: la baja corta todo lo de ese hijo/a, y la familia numerosa se analiza según los hijos/as que quedan a cargo', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario']::text[],
   '{}'::text[], true, null),
  ('BAJA-ESTUDIOS', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la baja y la fecha de cese (comprende la escolaridad y lo demás que perciba por ese hijo/a)']::text[],
   array['Formulario']::text[],
   array['Dictamen']::text[], true, null),
  ('BAJA-ESTUDIOS', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario']::text[],
   array['Resolución']::text[], true, null),
  ('BAJA-ESTUDIOS', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario']::text[],
   array['Resolución firmada']::text[], false, null),
  ('BAJA-ESTUDIOS', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('BAJA-DIVORCIO', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar en Civitas que el/la cónyuge esté declarado/a en el grupo familiar', 'Verificar en Civitas que no haya una solicitud duplicada', 'Verificar en Civitas que la asignación esté vigente y desde cuándo se liquida', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Sentencia judicial de divorcio']::text[],
   '{}'::text[], true, null),
  ('BAJA-DIVORCIO', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la baja y desde cuándo cesa la asignación']::text[],
   array['Formulario', 'Sentencia judicial de divorcio']::text[],
   array['Dictamen']::text[], true, null),
  ('BAJA-DIVORCIO', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Sentencia judicial de divorcio']::text[],
   array['Resolución']::text[], true, null),
  ('BAJA-DIVORCIO', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Sentencia judicial de divorcio']::text[],
   array['Resolución firmada']::text[], false, null),
  ('BAJA-DIVORCIO', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('BAJA-FALLECIMIENTO', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar en Civitas que el familiar esté declarado/a en el grupo familiar', 'Verificar en Civitas que la asignación esté vigente y desde cuándo se liquida', 'Si es un hijo/a: verificar en Civitas qué percibe por ese hijo/a (asignación por hijo/a, con discapacidad, escolaridad) y si cobra familia numerosa: la baja corta todo lo de ese hijo/a, y la familia numerosa se analiza según los hijos/as que quedan a cargo', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Acta de defunción']::text[],
   '{}'::text[], true, null),
  ('BAJA-FALLECIMIENTO', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la baja y la fecha de cese']::text[],
   array['Formulario', 'Acta de defunción']::text[],
   array['Dictamen']::text[], true, null),
  ('BAJA-FALLECIMIENTO', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Acta de defunción']::text[],
   array['Resolución']::text[], true, null),
  ('BAJA-FALLECIMIENTO', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Acta de defunción']::text[],
   array['Resolución firmada']::text[], false, null),
  ('BAJA-FALLECIMIENTO', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('BAJA-PARTICULAR', 1, 'Control de la solicitud', 'BONIF', 'analisis', 48, null,
   array['Controlar la solicitud y el motivo', 'Verificar en Civitas que el/la agente perciba lo que pide dar de baja y, si es por un familiar, que esté declarado/a en el grupo familiar', 'Verificar en Civitas que la asignación esté vigente y desde cuándo se liquida', 'Si es la asignación por hijo/a: verificar en Civitas qué percibe por ese hijo/a (asignación por hijo/a, con discapacidad, escolaridad) y si cobra familia numerosa: la baja corta todo lo de ese hijo/a, y la familia numerosa se analiza según los hijos/as que quedan a cargo', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario']::text[],
   '{}'::text[], true, null),
  ('BAJA-PARTICULAR', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la baja solicitada']::text[],
   array['Formulario']::text[],
   array['Dictamen']::text[], true, null),
  ('BAJA-PARTICULAR', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario']::text[],
   array['Resolución']::text[], true, null),
  ('BAJA-PARTICULAR', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario']::text[],
   array['Resolución firmada']::text[], false, null),
  ('BAJA-PARTICULAR', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ESC-FIN', 1, 'Control y carga en el sistema de escolaridad', 'BONIF', 'notificacion', 48, null,
   array['Controlar la documentación adjunta', 'Controlar que el certificado corresponda al ciclo lectivo, esté en término (inicio: hasta el 30 de abril; fin: hasta el 31 de diciembre) y tenga sello y firma del establecimiento', 'Verificar en Civitas que el hijo/a esté registrado/a y que el/la agente perciba la asignación por hijo/a por él/ella (requisito excluyente)', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Cargar el certificado en el sistema de escolaridad', 'Registrar la escolaridad en la foja de servicios']::text[],
   array['Formulario', 'Certificado escolar de fin de clases']::text[],
   '{}'::text[], true, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ESC-FIN-EXT', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Controlar que el certificado corresponda al ciclo lectivo y tenga sello y firma del establecimiento', 'Verificar en Civitas que el hijo/a esté registrado/a y que el/la agente perciba la asignación por hijo/a por él/ella (requisito excluyente)', 'Controlar que se presente dentro de los 2 años del vencimiento (inicio: 30 de abril; fin: 31 de diciembre del ciclo lectivo)', 'Controlar que cada hijo/a tenga entre 3 y 21 años y curse nivel inicial, primario, secundario o superior', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Certificado escolar de fin de clases']::text[],
   '{}'::text[], true, null),
  ('ESC-FIN-EXT', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la admisión del certificado presentado fuera de término']::text[],
   array['Formulario', 'Certificado escolar de fin de clases']::text[],
   array['Dictamen']::text[], true, null),
  ('ESC-FIN-EXT', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Certificado escolar de fin de clases']::text[],
   array['Resolución']::text[], true, null),
  ('ESC-FIN-EXT', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Certificado escolar de fin de clases']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ESC-FIN-EXT', 5, 'Carga en el sistema de escolaridad y cierre', 'BONIF', 'notificacion', 24, null,
   array['Cargar el certificado admitido en el sistema de escolaridad', 'Registrar la escolaridad en la foja de servicios']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ESC-INICIO', 1, 'Control y carga en el sistema de escolaridad', 'BONIF', 'notificacion', 48, null,
   array['Controlar la documentación adjunta', 'Controlar que el certificado corresponda al ciclo lectivo, esté en término (inicio: hasta el 30 de abril; fin: hasta el 31 de diciembre) y tenga sello y firma del establecimiento', 'Verificar en Civitas que el hijo/a esté registrado/a y que el/la agente perciba la asignación por hijo/a por él/ella (requisito excluyente)', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Cargar el certificado en el sistema de escolaridad', 'Registrar la escolaridad en la foja de servicios']::text[],
   array['Formulario', 'Certificado escolar de inicio de clases']::text[],
   '{}'::text[], true, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ESC-INICIO-EXT', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Controlar que el certificado corresponda al ciclo lectivo y tenga sello y firma del establecimiento', 'Verificar en Civitas que el hijo/a esté registrado/a y que el/la agente perciba la asignación por hijo/a por él/ella (requisito excluyente)', 'Controlar que se presente dentro de los 2 años del vencimiento (inicio: 30 de abril; fin: 31 de diciembre del ciclo lectivo)', 'Controlar que cada hijo/a tenga entre 3 y 21 años y curse nivel inicial, primario, secundario o superior', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Certificado escolar de inicio de clases']::text[],
   '{}'::text[], true, null),
  ('ESC-INICIO-EXT', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la admisión del certificado presentado fuera de término']::text[],
   array['Formulario', 'Certificado escolar de inicio de clases']::text[],
   array['Dictamen']::text[], true, null),
  ('ESC-INICIO-EXT', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Certificado escolar de inicio de clases']::text[],
   array['Resolución']::text[], true, null),
  ('ESC-INICIO-EXT', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Certificado escolar de inicio de clases']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ESC-INICIO-EXT', 5, 'Carga en el sistema de escolaridad y cierre', 'BONIF', 'notificacion', 24, null,
   array['Cargar el certificado admitido en el sistema de escolaridad', 'Registrar la escolaridad en la foja de servicios']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-FAM-NUM', 1, 'Control de documentación y grupo familiar', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Consultar en Civitas el grupo familiar: que sea el tercer hijo/a o más, que ninguno de los tres pase los 21 años y que los mayores de 15 perciban escolaridad', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Actualizar el grupo familiar en Civitas', 'Si el agente presenta en persona la copia del acta autenticada por el Registro Civil: recibirla, controlarla y dejar constancia en el expediente', 'Controlar la negativa de ANSES del otro progenitor o, en su lugar, su recibo de sueldo y la constancia de su empleador de que no percibe la asignación', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   '{}'::text[], true, null),
  ('ASIG-FAM-NUM', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la asignación por familia numerosa']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-FAM-NUM', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-FAM-NUM', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-FAM-NUM', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-HIJO', 1, 'Control de documentación y grupo familiar', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta: un acta de nacimiento por cada hijo/a del pedido', 'Controlar la negativa de ANSES del otro progenitor o, en su lugar, su recibo de sueldo y la constancia de su empleador de que no percibe la asignación', 'Por cada hijo/a de 15 años o más, controlar el certificado de escolaridad', 'Verificar en Civitas que cada hijo/a no esté declarado/a en el grupo familiar o, si lo está, que figure en el ítem Asignación con código A (a cargo) o N (no genera asignación); si ya genera asignación, no corresponde el trámite', 'Actualizar el grupo familiar en Civitas', 'Si pide familia numerosa, consultar en Civitas el grupo familiar: que sea el tercer hijo/a o más, que ninguno de los tres pase los 21 años y que los mayores de 15 perciban escolaridad', 'Si con este pedido el/la agente llega a tres hijos/as y no pidió la familia numerosa, indicarle que puede pedirla', 'Si el agente presenta en persona la copia del acta autenticada por el Registro Civil: recibirla, controlarla y dejar constancia en el expediente', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre', 'Certificado de escolaridad']::text[],
   '{}'::text[], true, null),
  ('ASIG-HIJO', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la asignación por cada hijo/a y, si se pidió, de la familia numerosa']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre', 'Certificado de escolaridad']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-HIJO', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre', 'Certificado de escolaridad']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-HIJO', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre', 'Certificado de escolaridad']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-HIJO', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-HIJO-DISC', 1, 'Control del CUD y de la documentación', 'MEDLAB', 'analisis', 48, null,
   array['Controlar el Certificado Único de Discapacidad y su vigencia', 'Controlar la veracidad de la documentación adjunta']::text[],
   array['Formulario', 'Certificado Único de Discapacidad (CUD)']::text[],
   '{}'::text[], true, null),
  ('ASIG-HIJO-DISC', 2, 'Control de documentación y grupo familiar', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar en Civitas la fecha de vencimiento del CUD, en caso de corresponder', 'Verificar en Civitas que el hijo/a no genere ya asignación (código A o N en el ítem Asignación) y que no se haya hecho lugar antes a la misma solicitud: si ya la cobra, corresponde la actualización del CUD', 'Actualizar el grupo familiar en Civitas', 'Si el agente presenta en persona la copia del acta autenticada por el Registro Civil: recibirla, controlarla y dejar constancia en el expediente', 'Controlar la negativa de ANSES del otro progenitor o, en su lugar, su recibo de sueldo y la constancia de su empleador de que no percibe la asignación', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Certificado Único de Discapacidad (CUD)', 'Negativa de ANSES de la madre o del padre']::text[],
   '{}'::text[], true, null),
  ('ASIG-HIJO-DISC', 3, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la asignación']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Certificado Único de Discapacidad (CUD)']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-HIJO-DISC', 4, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Certificado Único de Discapacidad (CUD)']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-HIJO-DISC', 5, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Certificado Único de Discapacidad (CUD)']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-HIJO-DISC', 6, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas', 'Registrar el vencimiento del CUD para el aviso de renovación']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-HIJO-DISC-CUD', 1, 'Control del CUD', 'BONIF', 'analisis', 48, null,
   array['Controlar el Certificado Único de Discapacidad nuevo: vigencia, autenticidad (imprimir la consulta) y que corresponda al hijo/a', 'Verificar en Civitas que el/la agente ya cobre la asignación por hijo/a con discapacidad por ese hijo/a', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Certificado Único de Discapacidad (CUD) nuevo']::text[],
   '{}'::text[], true, null),
  ('ASIG-HIJO-DISC-CUD', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la recepción del CUD actualizado y la continuidad del pago']::text[],
   array['Formulario', 'Certificado Único de Discapacidad (CUD) nuevo']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-HIJO-DISC-CUD', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Certificado Único de Discapacidad (CUD) nuevo']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-HIJO-DISC-CUD', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Certificado Único de Discapacidad (CUD) nuevo']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-HIJO-DISC-CUD', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas', 'Registrar en Civitas la nueva validez del CUD']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-MATRIMONIO', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Controlar que se pida dentro del año de la celebración del matrimonio', 'Verificar en Civitas que el/la cónyuge no esté declarado/a en el grupo familiar o, si lo está, que figure en el ítem Asignación con código A (a cargo) o N (no genera asignación); si ya genera asignación, no corresponde el trámite', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Acta de matrimonio']::text[],
   '{}'::text[], true, null),
  ('ASIG-MATRIMONIO', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la asignación']::text[],
   array['Formulario', 'Acta de matrimonio']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-MATRIMONIO', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Acta de matrimonio']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-MATRIMONIO', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Acta de matrimonio']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-MATRIMONIO', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas', 'Es pago único: la novedad se registra para un solo período, el mes desde el que rige']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-NACIMIENTO', 1, 'Control de documentación y grupo familiar', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta: un acta de nacimiento por cada hijo/a del pedido', 'Controlar la negativa de ANSES del otro progenitor o, en su lugar, su recibo de sueldo y la constancia de su empleador de que no percibe la asignación', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Si pide también la asignación por hijo/a: verificar en Civitas que cada hijo/a no esté declarado/a en el grupo familiar o, si lo está, que figure en el ítem Asignación con código A (a cargo) o N (no genera asignación); si ya genera asignación, no corresponde el trámite', 'Actualizar el grupo familiar en Civitas (si el hijo/a no estaba declarado/a, se declara en este trámite; no hace falta que el/la cónyuge esté declarado/a)', 'Si pide familia numerosa, consultar en Civitas el grupo familiar: que sea el tercer hijo/a o más, que ninguno de los tres pase los 21 años y que los mayores de 15 perciban escolaridad', 'Si con este nacimiento el/la agente llega a tres hijos/as y no pidió la familia numerosa, indicarle que puede pedirla', 'Si se acompaña CUD, indicar al/a la agente que inicie también la asignación por hijo/a con discapacidad', 'Si el agente presenta en persona la copia del acta autenticada por el Registro Civil: recibirla, controlarla y dejar constancia en el expediente', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   '{}'::text[], true, null),
  ('ASIG-NACIMIENTO', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre el pago único por nacimiento y, si se pidieron, la asignación por hijo/a y la familia numerosa']::text[],
   array['Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-NACIMIENTO', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-NACIMIENTO', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Acta de nacimiento del hijo/a', 'Negativa de ANSES de la madre o del padre']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-NACIMIENTO', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas', 'Es pago único: la novedad se registra para un solo período, el mes desde el que rige', 'Si pidió también la asignación por hijo/a, la novedad lleva por cada hijo/a una línea de pago único por nacimiento y otra mensual por hijo/a']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-PRENATAL', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)', 'Ecografía']::text[],
   '{}'::text[], true, null),
  ('ASIG-PRENATAL', 2, 'Entrevista e informe médico', 'MEDLAB', 'analisis', 72, null,
   array['Controlar la documentación médica y su veracidad', 'Citar a la persona gestante para el examen físico', 'Constatar el embarazo y la fecha probable de parto']::text[],
   array['Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)', 'Ecografía']::text[],
   array['Informe de Medicina Laboral']::text[], true, null),
  ('ASIG-PRENATAL', 3, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la asignación prenatal']::text[],
   array['Formulario', 'Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)', 'Ecografía', 'Informe de Medicina Laboral']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-PRENATAL', 4, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Informe de Medicina Laboral']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-PRENATAL', 5, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Informe de Medicina Laboral']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-PRENATAL', 6, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-PRENATAL-VARON', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Controlar el vínculo con la madre y su negativa de ANSES', 'Verificar en Civitas que no se haya hecho lugar antes a la misma solicitud', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)', 'Ecografía', 'Acta de matrimonio o de unión convivencial', 'Negativa de ANSES de la madre']::text[],
   '{}'::text[], true, null),
  ('ASIG-PRENATAL-VARON', 2, 'Entrevista e informe médico', 'MEDLAB', 'analisis', 72, null,
   array['Controlar la documentación médica y su veracidad', 'Citar a la persona gestante para el examen físico', 'Constatar el embarazo y la fecha probable de parto']::text[],
   array['Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)', 'Ecografía']::text[],
   array['Informe de Medicina Laboral']::text[], true, null),
  ('ASIG-PRENATAL-VARON', 3, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la asignación prenatal']::text[],
   array['Formulario', 'Certificado médico con fecha de última menstruación (FUM) y fecha probable de parto (FPP)', 'Ecografía', 'Acta de matrimonio o de unión convivencial', 'Negativa de ANSES de la madre', 'Informe de Medicina Laboral']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-PRENATAL-VARON', 4, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Informe de Medicina Laboral']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-PRENATAL-VARON', 5, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Informe de Medicina Laboral']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-PRENATAL-VARON', 6, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('ASIG-CONYUGE', 1, 'Control de documentación', 'BONIF', 'analisis', 48, null,
   array['Controlar la documentación adjunta', 'Verificar en Civitas que el/la cónyuge no esté declarado/a en el grupo familiar o, si lo está, que figure en el ítem Asignación con código A (a cargo) o N (no genera asignación); si ya genera asignación, no corresponde el trámite', 'Controlar la negativa de ANSES del/de la cónyuge y, si trabaja, el certificado de su empleador', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario', 'Acta de matrimonio', 'Certificación negativa de ANSES de tu cónyuge']::text[],
   '{}'::text[], true, null),
  ('ASIG-CONYUGE', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la asignación']::text[],
   array['Formulario', 'Acta de matrimonio', 'Certificación negativa de ANSES de tu cónyuge']::text[],
   array['Dictamen']::text[], true, null),
  ('ASIG-CONYUGE', 3, 'Proyecto de resolución', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Formulario', 'Acta de matrimonio', 'Certificación negativa de ANSES de tu cónyuge']::text[],
   array['Resolución']::text[], true, null),
  ('ASIG-CONYUGE', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Formulario', 'Acta de matrimonio', 'Certificación negativa de ANSES de tu cónyuge']::text[],
   array['Resolución firmada']::text[], false, null),
  ('ASIG-CONYUGE', 5, 'Novedad a Liquidación y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Informar la novedad a Liquidación de Haberes', 'Registrar la novedad en Civitas']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('CAMBIO-DOMICILIO', 1, 'Control del recorrido y registro', 'HYS', 'notificacion', 48, null,
   array['Controlar el recorrido marcado en el mapa: que una el domicilio con el lugar de trabajo por un camino razonable (si no lo es, observarlo para que el/la agente lo corrija o le consulte)', 'Registrar el nuevo domicilio y el recorrido en Civitas', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso']::text[],
   array['Formulario']::text[],
   '{}'::text[], true, 'Notificación electrónica al agente; el formulario con el recorrido va a su legajo digital'),
  ('CERT-TRABAJO', 1, 'Emisión del certificado', 'REG', 'analisis', 24, 'Generá el certificado en «Emisión de Certificados de Ingresos» con el legajo, el período, ante quién se presenta y las observaciones del pedido, adjuntá el PDF con «Adjuntar» y tocá «Emitir certificado»: sale con la firma autorizada de la Dirección y el QR, se cierra el trámite y se avisa al agente. Si no figura activo/a en Civitas, lo archiva un responsable del área con el motivo (en «⋯»).',
   array['Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Generar el certificado en «Emisión de Certificados de Ingresos» con el legajo, el período, ante quién se presenta y las observaciones del pedido']::text[],
   array['Formulario']::text[],
   array['Certificado de ingresos', 'Certificado de trabajo firmado']::text[], true, 'El/la agente descarga el certificado firmado (con QR) y el PDF de ingresos desde su trámite'),
  ('LIC-EXAMEN', 1, 'Recepción y control de requisitos', 'MESA', 'recepcion', 8, null,
   '{}'::text[],
   '{}'::text[],
   '{}'::text[], true, null),
  ('LIC-EXAMEN', 2, 'Control de días disponibles', 'LIC', 'analisis', 8, null,
   '{}'::text[],
   '{}'::text[],
   '{}'::text[], true, null),
  ('LIC-EXAMEN', 3, 'Proyecto de resolución', 'DESP', 'resolucion', 8, null,
   '{}'::text[],
   '{}'::text[],
   '{}'::text[], true, null),
  ('LIC-EXAMEN', 4, 'Firma de la resolución', 'DIR', 'firma', 8, null,
   '{}'::text[],
   '{}'::text[],
   '{}'::text[], true, null),
  ('LIC-EXAMEN', 5, 'Notificación y archivo', 'MESA', 'notificacion', 8, null,
   '{}'::text[],
   '{}'::text[],
   '{}'::text[], true, null),
  ('LIC-ENFERMEDAD', 1, 'Control médico, licencia y proyecto de resolución', 'MEDLAB', 'resolucion', 24, null,
   array['Controlar que el aviso haya sido en término (hasta 2 horas después del horario de ingreso; hoy lo controla el encargado de personal de la repartición)', 'Entrevistar al/a la agente con el certificado original', 'Verificar en Civitas que el/la agente tenga realizado el examen preocupacional: sin él no se emite la nota médica (Decreto N.º 374/79, art. 1º, inc. b)', 'Encuadrar la licencia (arts. 18, 19 o 23) y controlar los días usados en el año', 'Emitir la licencia médica (Formulario 16) en el sistema de licencias médicas', 'Si es prórroga, controlar la licencia anterior: cada expediente cubre hasta 30 días corridos', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Preparar el proyecto de resolución', 'El médico firma la aprobación (la licencia médica) y visa el proyecto de resolución antes de pasarlo a la Dirección']::text[],
   array['Formulario', 'Certificado médico']::text[],
   array['Licencia médica (Formulario 16)', 'Resolución']::text[], true, null),
  ('LIC-ENFERMEDAD', 2, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Licencia médica (Formulario 16)', 'Certificado médico']::text[],
   array['Resolución firmada']::text[], false, null),
  ('LIC-ENFERMEDAD', 3, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('LIC-ACCIDENTE', 1, 'Control médico, licencia y proyecto de resolución', 'MEDLAB', 'resolucion', 24, null,
   array['Recibir el certificado original para la ficha médica', 'Controlar la denuncia a la ART (solo en el expediente inicial) o, en los siguientes, que el certificado esté sellado y auditado por la ART; si fue en el trayecto, la denuncia policial', 'Encuadrar la licencia (arts. 28 y 29) y emitir la licencia médica (Formulario 16)', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Preparar el proyecto de resolución', 'El médico firma la aprobación (la licencia médica) y visa el proyecto de resolución antes de pasarlo a la Dirección']::text[],
   array['Formulario', 'Certificado médico']::text[],
   array['Licencia médica (Formulario 16)', 'Resolución']::text[], true, null),
  ('LIC-ACCIDENTE', 2, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Licencia médica (Formulario 16)', 'Certificado médico']::text[],
   array['Resolución firmada']::text[], false, null),
  ('LIC-ACCIDENTE', 3, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('LIC-FAMILIAR-ENFERMO', 1, 'Control médico e informe', 'MEDLAB', 'analisis', 24, null,
   array['Verificar en Civitas que el familiar esté declarado/a en el grupo familiar', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Controlar el certificado médico del familiar y la necesidad de atención personal', 'Informar los días usados en el año (hasta 10 días hábiles)', 'Emitir la licencia médica (Formulario 16)']::text[],
   array['Formulario', 'Certificado médico del familiar']::text[],
   array['Licencia médica (Formulario 16)', 'Informe de Medicina Laboral']::text[], true, null),
  ('LIC-FAMILIAR-ENFERMO', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la licencia y el cupo de días']::text[],
   array['Formulario', 'Certificado médico del familiar', 'Informe de Medicina Laboral']::text[],
   array['Dictamen']::text[], true, null),
  ('LIC-FAMILIAR-ENFERMO', 3, 'Proyecto de resolución', 'MEDLAB', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución en el sentido del dictamen']::text[],
   array['Dictamen', 'Informe de Medicina Laboral', 'Licencia médica (Formulario 16)']::text[],
   array['Resolución']::text[], true, null),
  ('LIC-FAMILIAR-ENFERMO', 4, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen', 'Informe de Medicina Laboral']::text[],
   array['Resolución firmada']::text[], false, null),
  ('LIC-FAMILIAR-ENFERMO', 5, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Tomar conocimiento del número y la fecha de la resolución', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('LIC-FAMILIAR-DISC', 1, 'Evaluación e informe médico', 'MEDLAB', 'analisis', 48, null,
   array['Verificar en Civitas que el familiar esté declarado/a en el grupo familiar', 'Verificar en Civitas que el/la agente tenga realizado el examen preocupacional: sin él no se emite la nota médica (Decreto N.º 374/79, art. 1º, inc. b)', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Controlar la documentación que acredita el parentesco', 'Controlar si el/la agente ya usó este beneficio', 'Evaluar al familiar y encuadrar el pedido (art. 4º; dentro o fuera de la provincia, con o sin goce) e informar con recomendación', 'Controlar el CUD y su vencimiento']::text[],
   array['Formulario', 'Certificado Único de Discapacidad (CUD)', 'Certificado médico', 'Historia clínica y plan de tratamiento']::text[],
   array['Informe de Medicina Laboral']::text[], true, null),
  ('LIC-FAMILIAR-DISC', 2, 'Dictamen', 'DICT', 'dictamen', 48, null,
   array['Controlar la documentación', 'Consultar en Civitas la situación de revista y la foja de servicios del/de la agente (ya no se adjuntan al expediente)', 'Dictaminar sobre la procedencia de la licencia especial']::text[],
   array['Formulario', 'Certificado Único de Discapacidad (CUD)', 'Certificado médico', 'Informe de Medicina Laboral']::text[],
   array['Dictamen']::text[], true, null),
  ('LIC-FAMILIAR-DISC', 3, 'Proyecto, control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Preparar el proyecto de resolución en el sentido del dictamen', 'Controlar y firmar (el número y la fecha se asignan al firmar)']::text[],
   array['Dictamen', 'Informe de Medicina Laboral', 'Certificado Único de Discapacidad (CUD)']::text[],
   array['Resolución', 'Resolución firmada']::text[], false, null),
  ('LIC-FAMILIAR-DISC', 4, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Registrar en Civitas el código de la licencia (D14 con goce, D16 sin goce)', 'Incorporar al expediente la documentación respaldatoria del tratamiento que presente el/la agente', 'Indicar al/a la agente que, al terminar la licencia, acredite los tratamientos para la constancia de conclusión', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('MAT-PREPARTO', 1, 'Control médico, licencia y proyecto de resolución', 'MEDLAB', 'resolucion', 24, null,
   array['Constatar el embarazo y la fecha probable de parto', 'Controlar la antigüedad (más de un mes en el municipio y más de seis meses en los doce anteriores al último empleo)', 'Emitir la licencia médica (Formulario 16)', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Preparar el proyecto de resolución', 'El médico firma la aprobación (la licencia médica) y visa el proyecto de resolución antes de pasarlo a la Dirección']::text[],
   array['Formulario', 'Certificado médico con fecha probable de parto']::text[],
   array['Licencia médica (Formulario 16)', 'Resolución']::text[], true, null),
  ('MAT-PREPARTO', 2, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Licencia médica (Formulario 16)', 'Certificado médico con fecha probable de parto']::text[],
   array['Resolución firmada']::text[], false, null),
  ('MAT-PREPARTO', 3, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('MAT-POSTPARTO', 1, 'Control médico, licencia y proyecto de resolución', 'MEDLAB', 'resolucion', 24, null,
   array['Controlar el certificado de nacido vivo, el acta de nacimiento y la resolución de preparto, si la hubo', 'Emitir la licencia médica (Formulario 16): 150 días de postparto, más los de preparto que no se gozaron y 10 días más si el parto fue múltiple', 'Revisar si la agente pidió la hora de lactancia: si la pidió, va en la misma resolución, en un artículo propio', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Preparar el proyecto de resolución', 'El médico firma la aprobación (la licencia médica) y visa el proyecto de resolución antes de pasarlo a la Dirección']::text[],
   array['Formulario', 'Certificado de nacido vivo', 'Acta de nacimiento del hijo/a']::text[],
   array['Licencia médica (Formulario 16)', 'Resolución']::text[], true, null),
  ('MAT-POSTPARTO', 2, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Licencia médica (Formulario 16)', 'Certificado de nacido vivo', 'Acta de nacimiento del hijo/a']::text[],
   array['Resolución firmada']::text[], false, null),
  ('MAT-POSTPARTO', 3, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Si se concedió la hora de lactancia, registrar en Civitas la reducción horaria por lactancia', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('MAT-LACTANCIA', 1, 'Control médico, licencia y proyecto de resolución', 'MEDLAB', 'resolucion', 24, null,
   array['Controlar las resoluciones de preparto y postparto, y que la de postparto no haya concedido ya la hora de lactancia', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Preparar el proyecto de resolución', 'El médico firma la aprobación (la licencia médica) y visa el proyecto de resolución antes de pasarlo a la Dirección']::text[],
   array['Formulario']::text[],
   array['Resolución']::text[], true, null),
  ('MAT-LACTANCIA', 2, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución']::text[],
   array['Resolución firmada']::text[], false, null),
  ('MAT-LACTANCIA', 3, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Registrar la reducción horaria por lactancia en Civitas', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('LIC-ADOPCION', 1, 'Control y proyecto de resolución', 'REG', 'resolucion', 24, null,
   array['Controlar la resolución judicial y la fecha de notificación', 'Calcular los días: 30 de vinculación, o 150 corridos de guarda desde la notificación; 10 más si son dos o más niños/as', 'Verificar en Civitas que el/la agente tenga «Liquida SÍ» en su legajo y no tenga una baja cargada ni en curso', 'Preparar el proyecto de resolución']::text[],
   array['Formulario', 'Resolución judicial']::text[],
   array['Resolución']::text[], true, null),
  ('LIC-ADOPCION', 2, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Resolución judicial']::text[],
   array['Resolución firmada']::text[], false, null),
  ('LIC-ADOPCION', 3, 'Carga en Civitas y cierre', 'REG', 'notificacion', 24, null,
   array['Tomar conocimiento del número y la fecha de la resolución', 'Cargar la licencia en Civitas (Ficha Legajo)']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('RECON-BONIF', 1, 'Dictamen sobre el recurso', 'DICT', 'dictamen', 48, null,
   array['Controlar que el recurso esté en término: 8 días hábiles desde la notificación (art. 25 de la OPA, Ordenanza N.º 731/82: hasta las 2 primeras horas del día hábil siguiente, es decir, hasta las 10)', 'Revisar el dictamen y la resolución recurridos (expediente de origen) y la documentación nueva', 'Analizar el fondo y dictaminar si se hace lugar o no, con el motivo']::text[],
   array['Formulario']::text[],
   array['Dictamen']::text[], true, null),
  ('RECON-BONIF', 2, 'Proyecto de resolución del recurso', 'BONIF', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución del recurso en el sentido del dictamen']::text[],
   array['Dictamen']::text[],
   array['Resolución']::text[], true, null),
  ('RECON-BONIF', 3, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen']::text[],
   array['Resolución firmada']::text[], false, null),
  ('RECON-BONIF', 4, 'Novedad a Liquidación (si se hace lugar) y cierre', 'BONIF', 'liquidacion', 24, null,
   array['Tomar conocimiento del número y la fecha de la resolución', 'Si se hace lugar, informar la novedad a Liquidación y registrarla en Civitas', 'Si no se hace lugar, no hay novedad: archivar']::text[],
   array['Resolución firmada']::text[],
   array['Novedad a Liquidación de Haberes']::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo'),
  ('RECON-MEDLAB', 1, 'Dictamen sobre el recurso', 'DICT', 'dictamen', 48, null,
   array['Controlar que el recurso esté en término: 8 días hábiles desde la notificación (art. 25 de la OPA, Ordenanza N.º 731/82: hasta las 2 primeras horas del día hábil siguiente, es decir, hasta las 10)', 'Revisar el dictamen y la resolución recurridos (expediente de origen) y la documentación nueva', 'Analizar el fondo y dictaminar si se hace lugar o no, con el motivo']::text[],
   array['Formulario']::text[],
   array['Dictamen']::text[], true, null),
  ('RECON-MEDLAB', 2, 'Proyecto de resolución del recurso', 'MEDLAB', 'resolucion', 24, null,
   array['Revisar el dictamen', 'Preparar el proyecto de resolución del recurso en el sentido del dictamen']::text[],
   array['Dictamen']::text[],
   array['Resolución']::text[], true, null),
  ('RECON-MEDLAB', 3, 'Control y firma de la resolución', 'DIR', 'firma', 24, null,
   array['Controlar el proyecto y la documentación', 'Firmar la resolución (el número y la fecha se asignan al firmar)']::text[],
   array['Resolución', 'Dictamen']::text[],
   array['Resolución firmada']::text[], false, null),
  ('RECON-MEDLAB', 4, 'Carga en Civitas y cierre', 'MEDLAB', 'notificacion', 24, null,
   array['Cargar la licencia en Civitas (Ficha Legajo) y en la foja de servicios', 'Tomar conocimiento del número y la fecha de la resolución', 'Si se hace lugar, cargar lo resuelto en Civitas', 'Si corresponde el 50 % de los haberes o se agotaron las licencias, informar a Liquidación de Haberes para los descuentos']::text[],
   array['Resolución firmada']::text[],
   '{}'::text[], false, 'Notificación electrónica al agente, incorporación al legajo digital y archivo')
) as p(codigo, orden, nombre, area, accion, plazo_horas, instrucciones, controles, revisa, genera, permite_subsanacion, destino_final)
join public.tipos_tramite t on t.codigo = p.codigo
join public.areas a on a.codigo = p.area;

-- (corte)

-- Modelos (se reemplazan completos)
delete from public.plantillas where tipo_tramite_id in (select id from public.tipos_tramite where codigo in ('BONIF-TIT-SEC', 'BONIF-TIT-TER', 'BONIF-TIT-UNI', 'BAJA-ESTUDIOS', 'BAJA-DIVORCIO', 'BAJA-FALLECIMIENTO', 'BAJA-PARTICULAR', 'ESC-FIN', 'ESC-FIN-EXT', 'ESC-INICIO', 'ESC-INICIO-EXT', 'ASIG-FAM-NUM', 'ASIG-HIJO', 'ASIG-HIJO-DISC', 'ASIG-HIJO-DISC-CUD', 'ASIG-MATRIMONIO', 'ASIG-NACIMIENTO', 'ASIG-PRENATAL', 'ASIG-PRENATAL-VARON', 'ASIG-CONYUGE', 'CAMBIO-DOMICILIO', 'CERT-TRABAJO', 'LIC-EXAMEN', 'LIC-ENFERMEDAD', 'LIC-ACCIDENTE', 'LIC-FAMILIAR-ENFERMO', 'LIC-FAMILIAR-DISC', 'MAT-PREPARTO', 'MAT-POSTPARTO', 'MAT-LACTANCIA', 'LIC-ADOPCION', 'RECON-BONIF', 'RECON-MEDLAB'));

-- (corte)

-- Modelos, 1 de 5
insert into public.plantillas (tipo_tramite_id, tipo_documento, nombre, cuerpo, instrucciones_ia)
select t.id, p.tipo::public.tipo_actuacion, p.nombre, p.cuerpo, p.instrucciones
from (values
(
  'BONIF-TIT-SEC', 'dictamen', 'Dictamen sobre adicional por título secundario',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO ADICIONAL POR TÍTULO

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen a dictamen los presentes autos por medio de los cuales el/la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita el pago del adicional por título secundario de "{{titulo_obtenido}}", expedido por {{institucion}}.

Se acompaña la siguiente documentación:
A fs. {{fs}}, solicitud de pago del adicional por título.
A fs. {{fs}}, copia certificada del certificado analítico de estudios secundarios.
A fs. {{fs}}, verificación del título realizada por {{verificador}}, en fecha {{fecha_verificacion}}.
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista con fecha de alta el {{fecha_alta}}, {{vinculo_laboral}}.

Las normas legales vigentes que regulan la materia de títulos y su pago, que resultan aplicables al caso son: Decreto N.º 82/77, Decreto N.º 1320/01, el Decreto N.º 143/79, artículo 5, y art. 1 de la Ordenanza N.º 3537/04.

El/la peticionante ha cumplido con los requisitos legales necesarios para acreditar título secundario.

Por lo expuesto, sugiero DISPONER EL PAGO DEL 17,5 % en concepto de adicional por título secundario, al/a la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. El adicional rige a partir del mes de la solicitud (fecha del expediente). Si se acompaña un título de posgrado, no se paga: indicá que deberá registrarse en los antecedentes laborales del/de la agente y agregarse la copia al legajo. {{titulo_obtenido}} es el nombre del título tal como figura en el diploma o en el certificado analítico (por ejemplo, «Perito Mercantil»). El formulario no lo pide: tomalo del dictamen o de otra foja del expediente que lo nombre; si no está, escribí [COMPLETAR: nombre del título según el diploma]. Nunca pongas en su lugar el tipo de título ni lo deduzcas del establecimiento. El porcentaje es 17,5 % de la categoría de revista.'
),
(
  'BONIF-TIT-SEC', 'resolucion', 'Resolución de adicional por título secundario',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago del adicional por Título Secundario de {{titulo_obtenido}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago del adicional por título efectuada por el/la agente;
Que a fs. {{fs}}, obra copia certificada del certificado analítico de estudios secundarios a favor del/de la agente, expedido por {{institucion}};
Que a fs. {{fs}}, el Área Bonificaciones de esta Dirección deja constancia de la verificación de su autenticidad;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pago del adicional por Título Secundario;

Por lo expuesto, y en virtud de lo establecido por los Decretos N.º 82/77, 23/81, 1320/01, 143/79, Art. 5º, y Ordenanza N.º 3537/04;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido de pago del adicional por título y otorgar al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, el pago del adicional por Título Secundario de {{titulo_obtenido}}, con porcentaje del 17,5 % de la categoría de revista, a partir de {{mes_anio_efecto}}, por los motivos expresados en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El adicional rige a partir del mes de la solicitud salvo que el dictamen diga otra cosa. {{titulo_obtenido}} es el nombre del título tal como figura en el diploma o en el certificado analítico (por ejemplo, «Perito Mercantil»). El formulario no lo pide: tomalo del dictamen o de otra foja del expediente que lo nombre; si no está, escribí [COMPLETAR: nombre del título según el diploma]. Nunca pongas en su lugar el tipo de título ni lo deduzcas del establecimiento. El porcentaje es 17,5 % de la categoría de revista.'
),
(
  'BONIF-TIT-TER', 'dictamen', 'Dictamen sobre adicional por título terciario',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO ADICIONAL POR TÍTULO

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen a dictamen los presentes autos por medio de los cuales el/la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita el pago del adicional por título terciario de "{{titulo_obtenido}}", expedido por {{institucion}}.

Se acompaña la siguiente documentación:
A fs. {{fs}}, solicitud de pago del adicional por título.
A fs. {{fs}}, copia certificada del certificado analítico y del diploma de estudios terciarios.
A fs. {{fs}}, verificación del título realizada por {{verificador}}, en fecha {{fecha_verificacion}}.
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista con fecha de alta el {{fecha_alta}}, {{vinculo_laboral}}.

Las normas legales vigentes que regulan la materia de títulos y su pago, que resultan aplicables al caso son: Decreto N.º 82/77, Decreto N.º 1320/01, el Decreto N.º 143/79, artículo 5, y art. 1 de la Ordenanza N.º 3537/04.

El/la peticionante ha cumplido con los requisitos legales necesarios para acreditar título terciario de {{duracion}} años de duración.

Por lo expuesto, sugiero DISPONER EL PAGO DEL 30 % en concepto de adicional por título terciario, al/a la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. El adicional rige a partir del mes de la solicitud (fecha del expediente). Si se acompaña un título de posgrado, no se paga: indicá que deberá registrarse en los antecedentes laborales del/de la agente y agregarse la copia al legajo. {{titulo_obtenido}} es el nombre del título tal como figura en el diploma o en el certificado analítico (por ejemplo, «Perito Mercantil»). El formulario no lo pide: tomalo del dictamen o de otra foja del expediente que lo nombre; si no está, escribí [COMPLETAR: nombre del título según el diploma]. Nunca pongas en su lugar el tipo de título ni lo deduzcas del establecimiento. El porcentaje es 30 % de la categoría de revista. Corresponde si la carrera dura al menos 3 años: si dura menos, no aconsejes hacer lugar y marcá [REVISAR: duración mínima de 3 años].'
),
(
  'BONIF-TIT-TER', 'resolucion', 'Resolución de adicional por título terciario',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago del adicional por Título Terciario de {{titulo_obtenido}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago del adicional por título efectuada por el/la agente;
Que a fs. {{fs}}, obra copia certificada del certificado analítico y del diploma de estudios terciarios a favor del/de la agente, expedido por {{institucion}};
Que a fs. {{fs}}, el Área Bonificaciones de esta Dirección deja constancia de la verificación de su autenticidad;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pago del adicional por Título Terciario;

Por lo expuesto, y en virtud de lo establecido por los Decretos N.º 82/77, 23/81, 1320/01, 143/79, Art. 5º, y Ordenanza N.º 3537/04;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido de pago del adicional por título y otorgar al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, el pago del adicional por Título Terciario de {{titulo_obtenido}}, con duración de {{duracion}} años, con porcentaje del 30 % de la categoría de revista{{minimo_categoria}}, a partir de {{mes_anio_efecto}}, por los motivos expresados en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El adicional rige a partir del mes de la solicitud salvo que el dictamen diga otra cosa. {{titulo_obtenido}} es el nombre del título tal como figura en el diploma o en el certificado analítico (por ejemplo, «Perito Mercantil»). El formulario no lo pide: tomalo del dictamen o de otra foja del expediente que lo nombre; si no está, escribí [COMPLETAR: nombre del título según el diploma]. Nunca pongas en su lugar el tipo de título ni lo deduzcas del establecimiento. El porcentaje es 30 % de la categoría de revista. Corresponde si la carrera dura al menos 3 años: si dura menos, no aconsejes hacer lugar y marcá [REVISAR: duración mínima de 3 años]. {{minimo_categoria}} es «, con un mínimo equivalente al [porcentaje] de la categoría 13» si la categoría de revista del/de la agente es menor que la 13 (Ordenanza N.º 3537/04, art. 1º); si es la 13 o mayor, queda vacío; si la categoría no surge del expediente, [REVISAR: mínimo sobre la categoría 13].'
),
(
  'BONIF-TIT-UNI', 'dictamen', 'Dictamen sobre adicional por título universitario',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO ADICIONAL POR TÍTULO

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen a dictamen los presentes autos por medio de los cuales el/la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita el pago del adicional por título universitario de "{{titulo_obtenido}}", expedido por {{institucion}}.

Se acompaña la siguiente documentación:
A fs. {{fs}}, solicitud de pago del adicional por título.
A fs. {{fs}}, copia certificada del diploma universitario.
A fs. {{fs}}, verificación del título realizada por {{verificador}}, en fecha {{fecha_verificacion}}.
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista con fecha de alta el {{fecha_alta}}, {{vinculo_laboral}}.

Las normas legales vigentes que regulan la materia de títulos y su pago, que resultan aplicables al caso son: Decreto N.º 82/77, Decreto N.º 1320/01, el Decreto N.º 143/79, artículo 5, y art. 1 de la Ordenanza N.º 3537/04.

El/la peticionante ha cumplido con los requisitos legales necesarios para acreditar título universitario de {{duracion}} años de duración.

Por lo expuesto, sugiero DISPONER EL PAGO DEL {{porcentaje}} en concepto de adicional por título universitario, al/a la agente {{agente}}, AF {{legajo}}, dependiente de {{dependencia}}, a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. El adicional rige a partir del mes de la solicitud (fecha del expediente). Si se acompaña un título de posgrado, no se paga: indicá que deberá registrarse en los antecedentes laborales del/de la agente y agregarse la copia al legajo. {{titulo_obtenido}} es el nombre del título tal como figura en el diploma o en el certificado analítico (por ejemplo, «Perito Mercantil»). El formulario no lo pide: tomalo del dictamen o de otra foja del expediente que lo nombre; si no está, escribí [COMPLETAR: nombre del título según el diploma]. Nunca pongas en su lugar el tipo de título ni lo deduzcas del establecimiento. {{porcentaje}} sale de la Ordenanza N.º 3537/04, art. 1º, con «Grado o pregrado» y la duración del formulario: de grado de 4 años o más, «50 %»; de pregrado de 4 años, «40 %»; universitario de 3 años, «30 %». Si no encaja en ninguno (por ejemplo, de menos de 3 años), no aconsejes hacer lugar y marcá [REVISAR: porcentaje según la Ordenanza N.º 3537/04].'
),
(
  'BONIF-TIT-UNI', 'resolucion', 'Resolución de adicional por título universitario',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago del adicional por Título Universitario de {{titulo_obtenido}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago del adicional por título efectuada por el/la agente;
Que a fs. {{fs}}, obra copia certificada del diploma universitario a favor del/de la agente, expedido por {{institucion}};
Que a fs. {{fs}}, el Área Bonificaciones de esta Dirección deja constancia de la verificación de su autenticidad;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pago del adicional por Título Universitario;

Por lo expuesto, y en virtud de lo establecido por los Decretos N.º 82/77, 23/81, 1320/01, 143/79, Art. 5º, y Ordenanza N.º 3537/04;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido de pago del adicional por título y otorgar al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, el pago del adicional por Título Universitario de {{titulo_obtenido}}, con duración de {{duracion}} años, con porcentaje del {{porcentaje}} de la categoría de revista{{minimo_categoria}}, a partir de {{mes_anio_efecto}}, por los motivos expresados en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El adicional rige a partir del mes de la solicitud salvo que el dictamen diga otra cosa. {{titulo_obtenido}} es el nombre del título tal como figura en el diploma o en el certificado analítico (por ejemplo, «Perito Mercantil»). El formulario no lo pide: tomalo del dictamen o de otra foja del expediente que lo nombre; si no está, escribí [COMPLETAR: nombre del título según el diploma]. Nunca pongas en su lugar el tipo de título ni lo deduzcas del establecimiento. {{porcentaje}} sale de la Ordenanza N.º 3537/04, art. 1º, con «Grado o pregrado» y la duración del formulario: de grado de 4 años o más, «50 %»; de pregrado de 4 años, «40 %»; universitario de 3 años, «30 %». Si no encaja en ninguno (por ejemplo, de menos de 3 años), no aconsejes hacer lugar y marcá [REVISAR: porcentaje según la Ordenanza N.º 3537/04]. {{minimo_categoria}} es «, con un mínimo equivalente al [porcentaje] de la categoría 13» si la categoría de revista del/de la agente es menor que la 13 (Ordenanza N.º 3537/04, art. 1º); si es la 13 o mayor, queda vacío; si la categoría no surge del expediente, [REVISAR: mínimo sobre la categoría 13].'
),
(
  'BAJA-ESTUDIOS', 'resolucion', 'Resolución de baja de asignación por hijo/a (interrupción de estudios)',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el cese del pago de la asignación familiar por {{asignaciones}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la solicitud de baja de la asignación familiar del/de la agente;
Que a fs. {{fs}}, obra la declaración jurada del/de la agente sobre la interrupción de los estudios de {{familiar}}, DNI {{dni_familiar}}, desde el {{fecha_interrupcion}};
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pedido de baja de la asignación familiar por {{asignaciones}} en relación a {{familiar}}, DNI {{dni_familiar}}, a partir de {{mes_anio_cese}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y disponer el cese del pago de la asignación familiar por {{asignaciones}} en relación a {{familiar}}, DNI {{dni_familiar}}, y a partir de {{mes_anio_cese}}, al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a lo citado en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. {{asignaciones}} enumera lo que el/la agente percibe por ese hijo/a, según Civitas o el dictamen: la baja de la asignación por hijo/a corta todas las de ese hijo/a (la escolaridad es accesoria: Ordenanza N.º 546/75, art. 14). Por ejemplo, «hijo/a y escolaridad» o «hijo/a, hijo/a con discapacidad y escolaridad»; si no surge, «hijo/a [REVISAR: demás asignaciones por ese hijo/a]». La familia numerosa se liquida mientras haya tres hijos/as a cargo (hasta que el/la mayor cumpla 21 años o alguno/a se dé de baja): si el/la agente la percibe y con esta baja le quedan menos de tres, cesa también (sumala, «... y familia numerosa»); si le quedan tres o más, o no surge, marcá [REVISAR: familia numerosa] para que el área lo analice.'
),
(
  'BAJA-DIVORCIO', 'resolucion', 'Resolución de baja de asignación por cónyuge (divorcio)',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el cese del pago de la asignación familiar por cónyuge; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la solicitud de baja de la asignación familiar del/de la agente;
Que a fs. {{fs}}, obra Acta de Matrimonio con sentencia de divorcio de fecha {{fecha_divorcio}}, en relación a {{familiar}}, DNI {{dni_familiar}};
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pedido de baja de la asignación familiar por cónyuge, a partir de {{mes_anio_cese}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y disponer el cese del pago de la asignación familiar por cónyuge, y a partir de {{mes_anio_cese}}, al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a lo citado en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El cese rige desde el mes que indique el dictamen (en general, el de la sentencia de divorcio); si es anterior al pedido, señalá con [REVISAR: períodos liquidados después del divorcio] para que el área defina el tratamiento.'
),
(
  'BAJA-FALLECIMIENTO', 'resolucion', 'Resolución de baja de asignación por fallecimiento',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el cese del pago de la asignación familiar por {{asignaciones}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la solicitud de baja de la asignación familiar del/de la agente;
Que a fs. {{fs}}, obra copia certificada del acta de defunción correspondiente a {{familiar}}, DNI {{dni_familiar}}, fallecido/a el {{fecha_fallecimiento}};
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pedido de baja de la asignación familiar por {{asignaciones}} en relación a {{familiar}}, DNI {{dni_familiar}}, a partir de {{mes_anio_cese}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y disponer el cese del pago de la asignación familiar por {{asignaciones}} en relación a {{familiar}}, DNI {{dni_familiar}}, y a partir de {{mes_anio_cese}}, al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a lo citado en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El vínculo sale del formulario: si es el/la cónyuge, {{asignaciones}} es «cónyuge»; si es un hijo/a, {{asignaciones}} enumera lo que el/la agente percibe por ese hijo/a, según Civitas o el dictamen: la baja de la asignación por hijo/a corta todas las de ese hijo/a (la escolaridad es accesoria: Ordenanza N.º 546/75, art. 14). Por ejemplo, «hijo/a y escolaridad» o «hijo/a, hijo/a con discapacidad y escolaridad»; si no surge, «hijo/a [REVISAR: demás asignaciones por ese hijo/a]». La familia numerosa se liquida mientras haya tres hijos/as a cargo (hasta que el/la mayor cumpla 21 años o alguno/a se dé de baja): si el/la agente la percibe y con esta baja le quedan menos de tres, cesa también (sumala, «... y familia numerosa»); si le quedan tres o más, o no surge, marcá [REVISAR: familia numerosa] para que el área lo analice. El cese rige desde el mes del fallecimiento. No transcribas la causa de muerte aunque figure en el acta.'
),
(
  'BAJA-PARTICULAR', 'resolucion', 'Resolución de baja de asignación o adicional por motivos particulares',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el cese del pago de {{concepto_baja}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la solicitud de baja del/de la agente;
Que a fs. {{fs}}, obra la manifestación del/de la agente sobre los motivos particulares de la baja;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando hacer lugar al pedido de baja de {{concepto_baja}}{{en_relacion_a}}, a partir de {{mes_anio_cese}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y disponer el cese del pago de {{concepto_baja}}{{en_relacion_a}}, y a partir de {{mes_anio_cese}}, al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a lo citado en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. {{concepto_baja}} sale de lo que eligió en el formulario: «la asignación familiar por [asignaciones]» si es la asignación por hijo/a ([asignaciones] enumera lo que el/la agente percibe por ese hijo/a, según Civitas o el dictamen: la baja de la asignación por hijo/a corta todas las de ese hijo/a (la escolaridad es accesoria: Ordenanza N.º 546/75, art. 14). Por ejemplo, «hijo/a y escolaridad» o «hijo/a, hijo/a con discapacidad y escolaridad»; si no surge, «hijo/a [REVISAR: demás asignaciones por ese hijo/a]». La familia numerosa se liquida mientras haya tres hijos/as a cargo (hasta que el/la mayor cumpla 21 años o alguno/a se dé de baja): si el/la agente la percibe y con esta baja le quedan menos de tres, cesa también (sumala, «... y familia numerosa»); si le quedan tres o más, o no surge, marcá [REVISAR: familia numerosa] para que el área lo analice.); «la asignación familiar por escolaridad» si es solo la escolaridad (la asignación por hijo/a sigue); «la asignación familiar por cónyuge»; «el adicional por título [nivel]», o lo que diga el campo «Cuál». {{en_relacion_a}} es « en relación a [familiar], DNI [dni]» si es por un familiar; si no, queda vacío. El motivo sale del formulario.'
),
(
  'ESC-FIN-EXT', 'resolucion', 'Resolución de certificado de fin de clases fuera de término',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, presenta en forma extemporánea el certificado escolar de finalización de clases del ciclo lectivo {{ciclo_lectivo}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra el pedido del/de la agente, solicitando admitir CFC/{{ciclo_lectivo}};
Que a fs. {{fs}}, obra certificado de finalización de clases correspondiente al ciclo lectivo {{ciclo_lectivo}}, perteneciente a {{hijos}}, hijos/as del/de la agente;
Que se consultó en el sistema Civitas la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando admitir la carga extemporánea del certificado de finalización de clases {{ciclo_lectivo}}, presentado por el/la agente;

Por ello y en uso de las facultades conferidas en el Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y admitir el certificado escolar de finalización de clases del ciclo lectivo {{ciclo_lectivo}}, presentado extemporáneamente por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, perteneciente a {{hijos}}, y liquidar a favor del/de la agente la asignación familiar por escolaridad {{nivel_escolaridad}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. En {{hijos}} poné, para cada hijo/a, "[apellido y nombre], DNI [dni], nacido/a el [fecha], con asistencia a [grado o año] [nivel]", unidos con "y". {{nivel_escolaridad}} es el nivel: "inicial", "primaria", "media" o "superior" (si hay varios, unidos con comas y "y"). Desde qué mes se liquida el fin de clases fuera de término está pendiente de Liquidación de Haberes: si el dictamen no lo indica, marcá [REVISAR: desde qué mes se liquida].'
),
(
  'ESC-INICIO-EXT', 'resolucion', 'Resolución de certificado de inicio de clases fuera de término',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, presenta en forma extemporánea el certificado escolar de inicio de clases del ciclo lectivo {{ciclo_lectivo}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra el pedido del/de la agente, solicitando admitir CIC/{{ciclo_lectivo}};
Que a fs. {{fs}}, obra certificado de inicio de clases correspondiente al ciclo lectivo {{ciclo_lectivo}}, perteneciente a {{hijos}}, hijos/as del/de la agente;
Que se consultó en el sistema Civitas la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando admitir la carga extemporánea del certificado de inicio de clases {{ciclo_lectivo}}, presentado por el/la agente;

Por ello y en uso de las facultades conferidas en el Anexo III del Decreto N.º 2118/SG/04 y su ampliatorio Decreto N.º 2683/SEH/08;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y admitir el certificado escolar de inicio de clases del ciclo lectivo {{ciclo_lectivo}}, presentado extemporáneamente por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, perteneciente a {{hijos}}, y liquidar a favor del/de la agente la asignación familiar por escolaridad {{nivel_escolaridad}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. En {{hijos}} poné, para cada hijo/a, "[apellido y nombre], DNI [dni], nacido/a el [fecha], con asistencia a [grado o año] [nivel]", unidos con "y". {{nivel_escolaridad}} es el nivel: "inicial", "primaria", "media" o "superior" (si hay varios, unidos con comas y "y"). Al final del Artículo 1º agregá "a partir de [mes y año]": marzo del ciclo lectivo si el hijo/a ya estaba declarado/a con la asignación por hijo/a vigente, o el mes en que se declaró si fue después (según el dictamen o Civitas; si no surge, [REVISAR: desde qué mes se liquida]).'
)
) as p(codigo, tipo, nombre, cuerpo, instrucciones)
join public.tipos_tramite t on t.codigo = p.codigo;

-- (corte)

-- Modelos, 2 de 5
insert into public.plantillas (tipo_tramite_id, tipo_documento, nombre, cuerpo, instrucciones_ia)
select t.id, p.tipo::public.tipo_actuacion, p.nombre, p.cuerpo, p.instrucciones
from (values
(
  'ASIG-FAM-NUM', 'dictamen', 'Dictamen sobre asignación por familia numerosa',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar por familia numerosa.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra consulta del grupo familiar en el sistema Civitas respecto de los hijos/as del/de la agente;
A fs. {{fs}}, obra copia del acta de nacimiento expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}};
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15, respecto del pago de asignación familiar por familia numerosa.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que respecto de la asignación por familia numerosa, de la consulta del grupo familiar en Civitas (fs. {{fs}}) surge que el/la agente tiene a su cargo {{cantidad_hijos}} hijos/as, entre ellos/as {{hijos}}, cuyo vínculo acredita con el acta de nacimiento (fs. {{fs}}). La asignación por familia numerosa corresponde desde el tercer hijo/a, siempre que ninguno de los tres sea mayor de 21 años y que los mayores de 15 perciban la asignación por escolaridad.

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar por familia numerosa.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO DE LA ASIGNACIÓN FAMILIAR POR FAMILIA NUMEROSA{{en_relacion_a}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Los hijos/as salen del campo "Hijos/as" del formulario. {{hijos}}: cada uno como "[apellido y nombre], DNI [dni], nacido/a el [fecha]", separados por punto y coma y con "y" antes del último. Si son varios, pasá a plural las frases que los nombran ("las actas de nacimiento ... correspondientes a", "sus hijos/as"). {{en_relacion_a}}: ", respecto de su hijo/a {{hijos}}" (con varios, ", respecto de sus hijos/as {{hijos}}"). Los artículos de la Ordenanza N.º 546/75 y del Decreto N.º 584/75 del modelo corresponden al pago por nacimiento y por hijo/a: para esta asignación escribí [COMPLETAR: artículos aplicables de la Ordenanza N.º 546/75 y del Decreto N.º 584/75]. Sin modelo propio de dictamen.'
),
(
  'ASIG-FAM-NUM', 'resolucion', 'Resolución de asignación por familia numerosa',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar por familia numerosa; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar por familia numerosa;
Que a fs. {{fs}}, obra la consulta del grupo familiar en el sistema Civitas respecto de los hijos/as del/de la agente;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que corresponde hacer lugar al pedido de pago de la asignación familiar por familia numerosa{{en_relacion_a}}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar por familia numerosa al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Los hijos/as salen del campo "Hijos/as" del formulario. {{hijos}}: cada uno como "[apellido y nombre], DNI [dni], nacido/a el [fecha]", separados por punto y coma y con "y" antes del último. Si son varios, pasá a plural las frases que los nombran ("las actas de nacimiento ... correspondientes a", "sus hijos/as"). {{en_relacion_a}}: ", en relación a {{hijos}}, en un único concepto liquidado sobre su hijo/a menor declarado/a, hasta que el/la mayor de los/as tres cumpla 21 años o alguno/a sea dado/a de baja". Modelo real del área.'
),
(
  'ASIG-HIJO', 'dictamen', 'Dictamen sobre asignación por hijo/a',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar por hijo/a{{y_familia_numerosa}}.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra copia del acta de nacimiento expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}};
A fs. {{fs}}, obra impresión de consulta de certificación negativa, correspondiente a {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}};
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15, respecto del pago de asignación familiar por hijo/a.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que respecto de la asignación por hijo/a, el/la agente acredita el hecho y el vínculo familiar con {{hijos}} a través del acta de nacimiento (fs. {{fs}}). De la constancia de certificación negativa correspondiente a {{progenitor}} (fs. {{fs}}), surge que no registra liquidación de asignaciones familiares.

{{analisis_familia_numerosa}}

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar por hijo/a{{y_familia_numerosa}}.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO DE LA ASIGNACIÓN FAMILIAR POR HIJO/A{{en_relacion_a}}{{y_familia_numerosa}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Los hijos/as salen del campo "Hijos/as" del formulario. {{hijos}}: cada uno como "[apellido y nombre], DNI [dni], nacido/a el [fecha]", separados por punto y coma y con "y" antes del último. Si son varios, pasá a plural las frases que los nombran ("las actas de nacimiento ... correspondientes a", "sus hijos/as"). {{en_relacion_a}}: ", respecto de su hijo/a {{hijos}}" (con varios, ", respecto de sus hijos/as {{hijos}}"). Si en el formulario pide también la asignación por familia numerosa ("Sí"): {{y_familia_numerosa}} es " y por familia numerosa" (en el párrafo que aconseja, en mayúsculas: " Y POR FAMILIA NUMEROSA"), y {{analisis_familia_numerosa}} es un párrafo que, con la consulta del grupo familiar en Civitas, analiza que se trata del tercer hijo/a o más, que ninguno de los tres pasa los 21 años y que los mayores de 15 perciben la asignación por escolaridad (si no surge del expediente, [REVISAR: grupo familiar en Civitas]). Si no la pide, {{y_familia_numerosa}} queda vacío y se borra el párrafo de {{analisis_familia_numerosa}}. El pago rige desde el mes de la solicitud (fecha del expediente).'
),
(
  'ASIG-HIJO', 'resolucion', 'Resolución de asignación por hijo/a',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar por hijo/a{{y_familia_numerosa}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar por hijo/a;
Que a fs. {{fs}}, obra acta de nacimiento expedida por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}};
Que a fs. {{fs}}, obra certificación negativa de ANSES de {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}, donde consta que no percibe asignaciones familiares;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
{{considerando_familia_numerosa}}
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que corresponde hacer lugar al pedido de pago de la asignación familiar por hijo/a{{en_relacion_a}}{{y_familia_numerosa}}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar por hijo/a al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

{{articulo_familia_numerosa}}

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Los hijos/as salen del campo "Hijos/as" del formulario. {{hijos}}: cada uno como "[apellido y nombre], DNI [dni], nacido/a el [fecha]", separados por punto y coma y con "y" antes del último. Si son varios, pasá a plural las frases que los nombran ("las actas de nacimiento ... correspondientes a", "sus hijos/as"). {{en_relacion_a}}: ", en relación a {{hijos}}". Si en el formulario pide también la asignación por familia numerosa ("Sí"): {{y_familia_numerosa}} es " y por familia numerosa"; {{considerando_familia_numerosa}} es "Que de la consulta del grupo familiar en el sistema Civitas surge que el/la agente tiene a su cargo tres o más hijos/as, ninguno de los tres mayor de 21 años, y que los mayores de 15 perciben la asignación por escolaridad;"; {{articulo_familia_numerosa}} es "**Artículo 2º:** Hacer lugar al pedido y otorgar el pago mensual de la asignación familiar por familia numerosa al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, en un único concepto liquidado sobre su hijo/a menor declarado/a, [apellido y nombre], DNI [dni], a partir de {{mes_anio_efecto}} y hasta que el/la mayor de los/as tres hijos/as cumpla 21 años o alguno/a sea dado/a de baja, en atención a las razones invocadas en los considerandos que anteceden.", y los artículos siguientes pasan a ser 3º y 4º. Si no la pide, {{y_familia_numerosa}} queda vacío y se borran las líneas de {{considerando_familia_numerosa}} y de {{articulo_familia_numerosa}}.'
),
(
  'ASIG-HIJO-DISC', 'dictamen', 'Dictamen sobre asignación por hijo/a con discapacidad',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar por hijo/a con discapacidad.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra Acta de Nacimiento certificada por el Registro del Estado Civil y Capacidad de las Personas, correspondiente a {{familiar}}, D.N.I. {{dni_familiar}}, nacido/a el {{fecha_nacimiento}};
A fs. {{fs}}, obra impresión de consulta negativa de A.N.S.E.S. correspondiente a {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}};
A fs. {{fs}}, obra copia de Certificado Único de Discapacidad, expedido por la Agencia Nacional de Discapacidad, correspondiente a {{familiar}}, D.N.I. {{dni_familiar}}, con fecha de actualización {{vencimiento_cud}}, e impresión de consulta de autenticidad;
A fs. {{fs}}, obra informe de competencia del Departamento de Medicina Laboral;
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 8 y 9, y el Decreto Reglamentario N.º 584/75, artículos N.º 7, 8 y 15, respecto del pago de asignación familiar por hijo/a con discapacidad.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que el/la agente acredita el vínculo invocado con su hijo/a (fs. {{fs}}), así como su discapacidad (fs. {{fs}}), cuyo certificado se encuentra en vigencia (con actualización en {{vencimiento_cud}}). De la constancia de certificación negativa correspondiente a {{progenitor}} (fs. {{fs}}), surge que no registra liquidación de asignaciones familiares.

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar por hijo/a con discapacidad.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO DE LA ASIGNACIÓN FAMILIAR POR HIJO/A CON DISCAPACIDAD{{en_relacion_a}}, con fecha de actualización del certificado único de discapacidad en {{vencimiento_cud}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". {{en_relacion_a}}: ", con respecto a su hijo/a [apellido y nombre], D.N.I. [dni], nacido/a el [fecha]". {{vencimiento_cud}} va como mes y año (por ejemplo, "12/2030"). Modelo de Asesoría Legal (02/12/2026).'
),
(
  'ASIG-HIJO-DISC', 'resolucion', 'Resolución de asignación por hijo/a con discapacidad',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar por hijo/a con discapacidad; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación por hijo/a con discapacidad;
Que a fs. {{fs}}, obra el Certificado Único de Discapacidad emitido por la Junta Evaluadora en relación a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}};
Que a fs. {{fs}}, obra acta de nacimiento expedida por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}};
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra informe de competencia del Departamento de Medicina Laboral;
Que a fs. {{fs}}, obra certificación negativa de ANSES de {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}, donde consta que no percibe asignación universal por hijo y/o embarazo;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que aconseja hacer lugar al pago de la asignación por hijo/a con discapacidad, solicitada por el/la agente, con respecto a su hijo/a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}. Dicho pago deberá efectuarse a partir de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar por hijo/a con discapacidad al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, en relación a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". {{progenitor}} y {{cuil_progenitor}} salen del formulario (el otro progenitor). Modelo del Área Bonificaciones (03/12/2026).'
),
(
  'ASIG-HIJO-DISC-CUD', 'dictamen', 'Dictamen sobre la actualización del CUD',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: RECEPCIÓN DEL CERTIFICADO ÚNICO DE DISCAPACIDAD ACTUALIZADO

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita la recepción del Certificado Único de Discapacidad actualizado de su hijo/a, para la continuidad del pago de la asignación familiar por hijo/a con discapacidad.

I. Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de continuidad del pago de la asignación familiar por hijo/a con discapacidad.
A fs. {{fs}}, obra el Certificado Único de Discapacidad en relación a {{familiar}}, D.N.I. {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y la impresión de la consulta sobre su autenticidad.
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, percibe la asignación familiar por hijo/a con discapacidad en relación a {{familiar}}.

La normativa aplicable es: la Ordenanza N.º 546/75, artículos N.º 2, 8 y 9, y el Decreto Reglamentario N.º 584/75, artículos N.º 7, 8 y 15.

II. Análisis.-
Entrando a analizar los presentes autos, surge que el/la agente acredita la vigencia del Certificado Único de Discapacidad de su hijo/a (fs. {{fs}}), cuya autenticidad consta en la consulta agregada, con validez hasta el {{vencimiento_cud}}.

Por ello y según lo considerado, se aconseja ADMITIR LA RECEPCIÓN del CERTIFICADO ÚNICO DE DISCAPACIDAD presentado por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, con respecto a su hijo/a {{familiar}}, D.N.I. {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y la continuidad del pago de la asignación a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". Sigue la estructura de los dictámenes de Asesoría Legal: no hay modelo propio.'
),
(
  'ASIG-HIJO-DISC-CUD', 'resolucion', 'Resolución de recepción del CUD actualizado',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita la recepción del Certificado Único de Discapacidad actualizado de su hijo/a; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la solicitud de continuidad del pago de la asignación familiar por hijo/a con discapacidad;
Que a fs. {{fs}}, obra el Certificado Único de Discapacidad emitido por la Junta Evaluadora en relación a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}};
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra impresión de la consulta sobre la autenticidad del Certificado Único de Discapacidad;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que aconseja admitir la recepción del Certificado Único de Discapacidad, solicitada por el/la agente, con respecto a su hijo/a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y admitir la recepción del Certificado Único de Discapacidad al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, perteneciente a {{familiar}}, DNI {{dni_familiar}}, nacido/a el {{fecha_nacimiento}}, con validez hasta el {{vencimiento_cud}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "hijo/a con discapacidad", nunca "discapacitado". Modelo del Área Bonificaciones (03/12/2026).'
),
(
  'ASIG-MATRIMONIO', 'dictamen', 'Dictamen sobre asignación por matrimonio',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar por matrimonio.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra copia del acta de matrimonio expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, de fecha {{fecha_matrimonio}}, con {{familiar}}, DNI {{dni_familiar}};
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15, respecto del pago de asignación familiar por matrimonio.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que respecto de la asignación por matrimonio, el/la agente acredita el hecho y el vínculo con {{familiar}} a través del acta de matrimonio (fs. {{fs}}), y la solicita dentro del año de la celebración.

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar por matrimonio.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO ÚNICO DE LA ASIGNACIÓN FAMILIAR POR MATRIMONIO{{en_relacion_a}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. {{en_relacion_a}}: ", respecto de su matrimonio con [cónyuge], DNI [dni]". Si entre la fecha del matrimonio y la del expediente pasó más de un año, no lo aconsejes: señalá [REVISAR: pedido fuera del plazo de un año]. Los artículos de la Ordenanza N.º 546/75 y del Decreto N.º 584/75 del modelo corresponden al pago por nacimiento y por hijo/a: para esta asignación escribí [COMPLETAR: artículos aplicables de la Ordenanza N.º 546/75 y del Decreto N.º 584/75].'
),
(
  'ASIG-MATRIMONIO', 'resolucion', 'Resolución de asignación por matrimonio',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar por matrimonio; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar por matrimonio;
Que a fs. {{fs}}, obra acta de matrimonio expedida por el Registro de Estado Civil y Capacidad de las Personas, de fecha {{fecha_matrimonio}}, con {{familiar}}, DNI {{dni_familiar}};
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que corresponde hacer lugar al pedido de pago único de la asignación familiar por matrimonio{{en_relacion_a}}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago único de la asignación familiar por matrimonio al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Es pago único. {{en_relacion_a}}: ", en relación a [cónyuge], DNI [dni]".'
)
) as p(codigo, tipo, nombre, cuerpo, instrucciones)
join public.tipos_tramite t on t.codigo = p.codigo;

-- (corte)

-- Modelos, 3 de 5
insert into public.plantillas (tipo_tramite_id, tipo_documento, nombre, cuerpo, instrucciones_ia)
select t.id, p.tipo::public.tipo_actuacion, p.nombre, p.cuerpo, p.instrucciones
from (values
(
  'ASIG-NACIMIENTO', 'dictamen', 'Dictamen sobre asignación por nacimiento',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar por nacimiento{{y_por_hijo}}{{y_familia_numerosa}}.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra copia del acta de nacimiento expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}};
A fs. {{fs}}, obra impresión de consulta de certificación negativa, correspondiente a {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}};
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15, respecto del pago de asignación familiar por nacimiento.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que respecto de la asignación por nacimiento, el/la agente acredita el hecho y el vínculo familiar con {{hijos}} a través del acta de nacimiento (fs. {{fs}}). Además, cumple con la antigüedad requerida para el pago de la asignación por nacimiento y se encuentra dentro del plazo legal para solicitarla (art. 6º Ord. N.º 546/75). De la constancia de certificación negativa correspondiente a {{progenitor}} (fs. {{fs}}), surge que no registra liquidación de asignaciones familiares.

{{analisis_por_hijo}}

{{analisis_familia_numerosa}}

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar por nacimiento{{y_por_hijo}}{{y_familia_numerosa}}.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO ÚNICO DE LA ASIGNACIÓN FAMILIAR POR NACIMIENTO{{en_relacion_a}}{{y_por_hijo}}{{y_familia_numerosa}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Los hijos/as salen del campo "Hijos/as" del formulario. {{hijos}}: cada uno como "[apellido y nombre], DNI [dni], nacido/a el [fecha]", separados por punto y coma y con "y" antes del último. Si son varios, pasá a plural las frases que los nombran ("las actas de nacimiento ... correspondientes a", "sus hijos/as"). {{en_relacion_a}}: ", respecto de su hijo/a {{hijos}}" (con varios, ", respecto de sus hijos/as {{hijos}}"); en un parto múltiple corresponde un pago único por cada hijo/a. Si la antigüedad o el plazo no surgen del expediente, no los afirmes: marcá [REVISAR: antigüedad y plazo del art. 6º Ord. N.º 546/75]. Si se acompaña CUD, mencionalo sin transcribir diagnóstico. Si en el formulario pide también la asignación mensual por hijo/a ("Sí"): {{y_por_hijo}} es " y por hijo/a" (en el párrafo que aconseja, en mayúsculas: " Y AL PAGO DE LA ASIGNACIÓN FAMILIAR POR HIJO/A"), y {{analisis_por_hijo}} es un párrafo que analiza que, con la misma acta de nacimiento (fs. {{fs}}), el/la agente acredita el vínculo con {{hijos}}, que de la consulta en Civitas no surge que perciba por él/ella la asignación por hijo/a (si no surge del expediente, [REVISAR: grupo familiar en Civitas]) y que su pago es mensual, desde el mes de la solicitud. Si no la pide ("No"), {{y_por_hijo}} queda vacío y se borra el párrafo de {{analisis_por_hijo}}. Si pide también la familia numerosa, enumerá las asignaciones con comas y una sola "y" ("por nacimiento, por hijo/a y por familia numerosa"). Si en el formulario pide también la asignación por familia numerosa ("Sí"): {{y_familia_numerosa}} es " y por familia numerosa" (en el párrafo que aconseja, en mayúsculas: " Y POR FAMILIA NUMEROSA"), y {{analisis_familia_numerosa}} es un párrafo que, con la consulta del grupo familiar en Civitas, analiza que se trata del tercer hijo/a o más, que ninguno de los tres pasa los 21 años y que los mayores de 15 perciben la asignación por escolaridad (si no surge del expediente, [REVISAR: grupo familiar en Civitas]). Si no la pide, {{y_familia_numerosa}} queda vacío y se borra el párrafo de {{analisis_familia_numerosa}}.'
),
(
  'ASIG-NACIMIENTO', 'resolucion', 'Resolución de asignación por nacimiento',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar por nacimiento{{y_por_hijo}}{{y_familia_numerosa}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar por nacimiento;
Que a fs. {{fs}}, obra acta de nacimiento expedida por el Registro de Estado Civil y Capacidad de las Personas, correspondiente a {{hijos}};
Que a fs. {{fs}}, obra certificación negativa de ANSES de {{progenitor}}, C.U.I.L. N.º {{cuil_progenitor}}, donde consta que no percibe asignaciones familiares;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
{{considerando_por_hijo}}
{{considerando_familia_numerosa}}
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que corresponde hacer lugar al pedido de pago único de la asignación familiar por nacimiento{{en_relacion_a}}{{y_por_hijo}}{{y_familia_numerosa}}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago único de la asignación familiar por nacimiento al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

{{articulo_por_hijo}}

{{articulo_familia_numerosa}}

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Mirá en <documentacion> cómo presentó el/la agente cada documento. Si en lugar de la negativa de ANSES presentó el recibo de sueldo del otro progenitor y la constancia de su empleador, citá esos dos documentos donde el modelo cita la certificación negativa ("recibo de sueldo de {{progenitor}} y constancia de su empleador, donde consta que no percibe asignaciones familiares"), con su foja. Si el acta de nacimiento se presentó en persona, citá la "copia del acta de nacimiento autenticada por el Registro de Estado Civil y Capacidad de las Personas, presentada en Capital Humano" y la foja del pase que deja constancia de la recepción ([COMPLETAR: fs.] si no surge). Los hijos/as salen del campo "Hijos/as" del formulario. {{hijos}}: cada uno como "[apellido y nombre], DNI [dni], nacido/a el [fecha]", separados por punto y coma y con "y" antes del último. Si son varios, pasá a plural las frases que los nombran ("las actas de nacimiento ... correspondientes a", "sus hijos/as"). Es pago único (uno por cada hijo/a). {{en_relacion_a}}: ", en relación a {{hijos}}". Si se acompaña CUD, mencionalo sin transcribir diagnóstico. Si en el formulario pide también la asignación mensual por hijo/a ("Sí"): {{y_por_hijo}} es " y por hijo/a"; {{considerando_por_hijo}} es "Que de la consulta del grupo familiar en el sistema Civitas surge que el/la agente no percibe la asignación familiar por hijo/a en relación a {{hijos}};"; {{articulo_por_hijo}} es "**Artículo 2º:** Hacer lugar al pedido y otorgar el pago mensual de la asignación familiar por hijo/a al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, en relación a {{hijos}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.". Si no la pide ("No"), {{y_por_hijo}} queda vacío y se borran las líneas de {{considerando_por_hijo}} y de {{articulo_por_hijo}}. Si en el formulario pide también la asignación por familia numerosa ("Sí"): {{y_familia_numerosa}} es " y por familia numerosa"; {{considerando_familia_numerosa}} es "Que de la consulta del grupo familiar en el sistema Civitas surge que el/la agente tiene a su cargo tres o más hijos/as, ninguno de los tres mayor de 21 años, y que los mayores de 15 perciben la asignación por escolaridad;"; {{articulo_familia_numerosa}} es "**Artículo [N]º:** Hacer lugar al pedido y otorgar el pago mensual de la asignación familiar por familia numerosa al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, en un único concepto liquidado sobre su hijo/a menor declarado/a, [apellido y nombre], DNI [dni], a partir de {{mes_anio_efecto}} y hasta que el/la mayor de los/as tres hijos/as cumpla 21 años o alguno/a sea dado/a de baja, en atención a las razones invocadas en los considerandos que anteceden.". Si no la pide, {{y_familia_numerosa}} queda vacío y se borran las líneas de {{considerando_familia_numerosa}} y de {{articulo_familia_numerosa}}. Numerá los artículos en orden y sin saltos: el 1º es el pago único por nacimiento; después, los que queden de la asignación por hijo/a y de la familia numerosa; al final, el registro y la notificación. Si pide también la familia numerosa, enumerá las asignaciones con comas y una sola "y" ("por nacimiento, por hijo/a y por familia numerosa").'
),
(
  'ASIG-PRENATAL', 'dictamen', 'Dictamen sobre asignación prenatal',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar prenatal.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra certificado médico con fecha probable de parto el {{fecha_probable_parto}};
A fs. {{fs}}, obra informe del Departamento de Medicina Laboral;
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15, respecto del pago de asignación familiar prenatal.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que respecto de la asignación prenatal, la agente acredita el embarazo y la fecha probable de parto mediante el certificado médico (fs. {{fs}}) y el informe del Departamento de Medicina Laboral (fs. {{fs}}).

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar prenatal.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO DE LA ASIGNACIÓN FAMILIAR PRENATAL{{en_relacion_a}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas datos de salud; referí a "la documentación médica obrante". {{en_relacion_a}} queda vacío. Los artículos de la Ordenanza N.º 546/75 y del Decreto N.º 584/75 del modelo corresponden al pago por nacimiento y por hijo/a: para esta asignación escribí [COMPLETAR: artículos aplicables de la Ordenanza N.º 546/75 y del Decreto N.º 584/75].'
),
(
  'ASIG-PRENATAL', 'resolucion', 'Resolución de asignación prenatal',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar prenatal; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar prenatal;
Que a fs. {{fs}}, obra certificado médico con fecha probable de parto el {{fecha_probable_parto}} de la agente e informe del Departamento de Medicina Laboral;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que corresponde hacer lugar al pedido de pago de la asignación familiar prenatal{{en_relacion_a}}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar prenatal al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Al final del Artículo 1º, después de la fecha, agregá ", por mensualidades completas y durante un máximo de nueve (9) meses" (Ordenanza N.º 546/75, art. 5º, y Decreto Reglamentario N.º 584/75, art. 4º). Expediente RESERVADO: no transcribas datos de salud; referí a "la documentación médica obrante". {{en_relacion_a}} queda vacío.'
),
(
  'ASIG-PRENATAL-VARON', 'dictamen', 'Dictamen sobre asignación prenatal (cónyuge o conviviente)',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar prenatal.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra certificado médico con fecha probable de parto el {{fecha_probable_parto}};
A fs. {{fs}}, obra copia del acta de {{vinculo_acta}} con {{familiar}}, DNI {{dni_familiar}};
A fs. {{fs}}, obra impresión de consulta de certificación negativa, correspondiente a {{familiar}}, C.U.I.L. N.º {{cuil_familiar}};
A fs. {{fs}}, obra informe del Departamento de Medicina Laboral;
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15, respecto del pago de asignación familiar prenatal.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que respecto de la asignación prenatal, el agente acredita el vínculo con {{familiar}} a través del acta (fs. {{fs}}), y el embarazo y la fecha probable de parto mediante el certificado médico (fs. {{fs}}) y el informe del Departamento de Medicina Laboral (fs. {{fs}}). De la constancia de certificación negativa correspondiente a {{familiar}} (fs. {{fs}}), surge que no registra liquidación de asignaciones familiares.

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar prenatal.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO DE LA ASIGNACIÓN FAMILIAR PRENATAL{{en_relacion_a}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas datos de salud; referí a "la documentación médica obrante". {{vinculo_acta}} es "matrimonio" o "unión convivencial" según el formulario. {{en_relacion_a}}: ", respecto del embarazo de su cónyuge o conviviente [apellido y nombre], DNI [dni]". Los artículos de la Ordenanza N.º 546/75 y del Decreto N.º 584/75 del modelo corresponden al pago por nacimiento y por hijo/a: para esta asignación escribí [COMPLETAR: artículos aplicables de la Ordenanza N.º 546/75 y del Decreto N.º 584/75].'
),
(
  'ASIG-PRENATAL-VARON', 'resolucion', 'Resolución de asignación prenatal (cónyuge o conviviente)',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar prenatal; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar prenatal;
Que a fs. {{fs}}, obra certificado médico con fecha probable de parto el {{fecha_probable_parto}} de la madre, su cónyuge o conviviente {{familiar}}, e informe del Departamento de Medicina Laboral;
Que a fs. {{fs}}, obra acta de {{vinculo_acta}} con {{familiar}}, DNI {{dni_familiar}}, y su certificación negativa de ANSES;
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que corresponde hacer lugar al pedido de pago de la asignación familiar prenatal{{en_relacion_a}}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar prenatal al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. Al final del Artículo 1º, después de la fecha, agregá ", por mensualidades completas y durante un máximo de nueve (9) meses" (Ordenanza N.º 546/75, art. 5º, y Decreto Reglamentario N.º 584/75, art. 4º). Expediente RESERVADO: no transcribas datos de salud; referí a "la documentación médica obrante". {{vinculo_acta}} es "matrimonio" o "unión convivencial". {{en_relacion_a}}: ", en relación al embarazo de [cónyuge o conviviente], DNI [dni]".'
),
(
  'ASIG-CONYUGE', 'dictamen', 'Dictamen sobre asignación por cónyuge',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: PAGO DE ASIGNACIÓN FAMILIAR

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, inicia expediente por pago de asignación familiar por cónyuge.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud de pago de asignación familiar;
A fs. {{fs}}, obra copia del acta de matrimonio expedida y certificada por el Registro de Estado Civil y Capacidad de las Personas, con {{familiar}}, DNI {{dni_familiar}};
A fs. {{fs}}, obra impresión de consulta de certificación negativa de A.N.S.E.S. correspondiente a {{familiar}};
Según los antecedentes laborales y la situación de revista del/de la agente consultados en el sistema Civitas, revista en planta {{planta}}, con fecha de alta el {{fecha_alta}}, dependiente de {{dependencia}}.

La normativa vigente que regula el caso planteado es, a saber: la Ordenanza N.º 546/75, artículos N.º 2, 6 y 8, y el Decreto Reglamentario N.º 584/75, artículos N.º 3, 5, 7 y 15, respecto del pago de asignación familiar por cónyuge.

Análisis.-
Entrando a analizar los presentes autos bajo la normativa vigente, resulta que respecto de la asignación por cónyuge, el/la agente acredita el vínculo con {{familiar}} a través del acta de matrimonio (fs. {{fs}}). De la certificación negativa de A.N.S.E.S. (fs. {{fs}}) surge que no registra liquidación de asignaciones familiares.

En consecuencia, de las presentes actuaciones surge que el/la agente acredita los requisitos establecidos por la normativa vigente a fin de poder acceder al pago de la asignación familiar por cónyuge.

Por ello, y conforme a lo considerado, se aconseja HACER LUGAR al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, al PAGO DE LA ASIGNACIÓN FAMILIAR POR CÓNYUGE{{en_relacion_a}}. El mismo deberá efectuarse a partir de {{mes_anio_efecto}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. {{en_relacion_a}}: ", respecto de su cónyuge [apellido y nombre], DNI [dni]". Si el/la cónyuge tiene discapacidad, mencioná el CUD sin transcribir diagnóstico. Si el/la cónyuge trabaja ("Sí" en el formulario), sumá el certificado de su empleador de que no percibe asignaciones familiares; si trabaja y no está, no aconsejes hacer lugar: [REVISAR: certificado del empleador]. Los artículos de la Ordenanza N.º 546/75 y del Decreto N.º 584/75 del modelo corresponden al pago por nacimiento y por hijo/a: para esta asignación escribí [COMPLETAR: artículos aplicables de la Ordenanza N.º 546/75 y del Decreto N.º 584/75].'
),
(
  'ASIG-CONYUGE', 'resolucion', 'Resolución de asignación por cónyuge',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, solicita el pago de la asignación familiar por cónyuge; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra solicitud de pago de la asignación familiar por cónyuge;
Que a fs. {{fs}}, obra acta de matrimonio expedida por el Registro de Estado Civil y Capacidad de las Personas, con {{familiar}}, DNI {{dni_familiar}};
Que se consultaron en el sistema Civitas la foja de servicios y la situación de revista del/de la agente;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, indicando que corresponde hacer lugar al pedido de pago de la asignación familiar por cónyuge{{en_relacion_a}}. Dicho pago debe efectuarse desde el mes de {{mes_anio_efecto}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar al pedido y otorgar el pago de la asignación familiar por cónyuge al/a la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}{{en_relacion_a}}, y a partir de {{mes_anio_efecto}}, en atención a las razones invocadas en los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. El pago rige desde el mes de la solicitud (fecha del expediente) salvo que el dictamen diga otra cosa. {{en_relacion_a}}: ", en relación a [cónyuge], DNI [dni]". Si el/la cónyuge tiene discapacidad, mencioná el CUD sin transcribir diagnóstico.'
),
(
  'CERT-TRABAJO', 'certificado', 'Certificado de trabajo e ingresos',
  'CERTIFICADO DE TRABAJO E INGRESOS N.º {{numero_certificado}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Registro
San Miguel de Tucumán, {{fecha_certificado}}

La Dirección de Capital Humano de la Municipalidad de San Miguel de Tucumán **CERTIFICA** que {{agente}}, C.U.I.L. N.º {{cuil}}, afiliado/a N.º {{legajo}}, presta servicios en esta Municipalidad{{desde_ingreso}}{{situacion_revista}}{{categoria}}{{dependencia}}{{reparticion}}, y que se acompaña su certificado de ingresos del período {{periodo}}, generado por el Departamento de Registro con el programa «Emisión de Certificados de Ingresos» (archivo {{archivo_certificado}}, huella SHA-256 {{huella_certificado}}).

Se extiende el presente a pedido del/de la interesado/a, para ser presentado ante {{presentar_ante}}.

Certificado emitido por el sistema Tramita Capital con la firma electrónica de la autoridad de la Dirección de Capital Humano, autorizada para estos certificados. Su autenticidad y la del archivo adjunto se verifican con el código y el QR de este documento.',
  'No se redacta con IA: lo completa el sistema al emitirlo (emitir_certificado), con los datos del perfil cargados desde Civitas y el PDF que adjuntó Registro. {{numero_certificado}} y {{fecha_certificado}} se asignan al emitir; {{agente}}, {{cuil}} y {{legajo}} salen del perfil; {{periodo}}, del pedido; {{archivo_certificado}} y {{huella_certificado}}, del PDF adjunto (nombre y SHA-256). Los opcionales traen su puntuación y desaparecen si falta el dato: {{desde_ingreso}} (", desde el dd/mm/aaaa"), {{situacion_revista}} (", en planta permanente"), {{categoria}}, {{dependencia}} y {{reparticion}}. {{presentar_ante}} sale del pedido ("quien corresponda" si no lo indica). A validar con el área: el texto.'
),
(
  'LIC-EXAMEN', 'resolucion', 'Resolución de licencia por examen',
  'RESOLUCIÓN N.º {{numero_resolucion}}
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, Legajo N.º {{legajo}}, solicita licencia por examen; y

**CONSIDERANDO:**
Que el/la agente acredita su inscripción para rendir la materia {{materia}} de la carrera {{carrera}}, en {{institucion}}, con fecha {{fecha_examen}};
Que la Sección Licencias informa que el/la agente cuenta con días disponibles en el período en curso;
Que corresponde hacer lugar a lo solicitado conforme {{normativa}};

Por ello,

**LA DIRECCIÓN DE CAPITAL HUMANO**
**RESUELVE:**

**ARTÍCULO 1º.-** CONCEDER al/la agente {{agente}}, Legajo N.º {{legajo}}, licencia por examen por el término de {{dias}} día(s) a partir del {{fecha_inicio}}.

**ARTÍCULO 2º.-** El/la agente deberá presentar el certificado de examen rendido dentro de los cinco (5) días hábiles posteriores.

**ARTÍCULO 3º.-** Comuníquese, notifíquese y archívese.',
  'Verificá que la fecha del examen y los días solicitados sean coherentes. Si en el expediente ya consta el certificado de examen rendido, eliminá el artículo 2º. No inventes normativa: dejá el marcador [COMPLETAR].'
),
(
  'LIC-ENFERMEDAD', 'resolucion', 'Resolución de licencia por enfermedad',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia por enfermedad a partir del {{fecha_desde}}; y

**CONSIDERANDO:**
Que la petición del/de la agente está regida por el Decreto N.º 337/77, arts. {{articulos_licencia}};
Que de las constancias de las actuaciones surge que se han cumplido todos los recaudos legales exigidos para la procedencia de la licencia por enfermedad solicitada. A saber:
a. Condición de agente municipal designado/a en {{planta}} (según la situación de revista consultada en el sistema Civitas).
b. {{derecho_licencia}}
c. Enfermedad del/de la agente constatada por la Dirección de Capital Humano (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).
d. Comunicación temporánea de la enfermedad por parte del/de la agente (véase la fecha y hora de inicio del expediente electrónico).

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por enfermedad conforme al Decreto N.º 337/77, art. {{articulo_encuadre}}, con percepción del {{porcentaje_haberes}} de su remuneración desde el {{fecha_desde}} hasta el {{fecha_hasta}}, a {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, según los considerandos.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante". Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR]. La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR]. Modelo del área para el art. 18 (afecciones o lesiones comunes): {{articulos_licencia}} es "18, 61 y 66"; {{articulo_encuadre}}, "18"; {{porcentaje_haberes}}, "100 %"; y {{derecho_licencia}}, "Derecho del/de la agente de treinta (30) días del año calendario para gozar de licencia por afecciones o lesiones comunes y/u operaciones quirúrgicas menores con percepción íntegra de haberes, de los cuales usó [días usados] días a la fecha de esta Resolución, con lo cual le restan [días restantes] días (véase informe del Departamento de Medicina Laboral a fs. [fs])." {{planta}} es "Planta Permanente", "Planta Interina" o lo que diga la situación de revista. Con otro encuadre (por ejemplo, el art. 19 de largo tratamiento, con el 50 % pasados los primeros 6 meses), mantené la estructura y adecuá los artículos, el derecho, el período y el porcentaje; si el goce no surge del expediente, [REVISAR: goce de haberes]. Cada expediente cubre hasta 30 días corridos: si es prórroga, citá la licencia anterior en el VISTO.'
)
) as p(codigo, tipo, nombre, cuerpo, instrucciones)
join public.tipos_tramite t on t.codigo = p.codigo;

-- (corte)

-- Modelos, 4 de 5
insert into public.plantillas (tipo_tramite_id, tipo_documento, nombre, cuerpo, instrucciones_ia)
select t.id, p.tipo::public.tipo_actuacion, p.nombre, p.cuerpo, p.instrucciones
from (values
(
  'LIC-ACCIDENTE', 'resolucion', 'Resolución de licencia por accidente de trabajo',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia por accidente de trabajo respecto de los días {{fecha_desde}} al {{fecha_hasta}}; y

**CONSIDERANDO:**
Que la petición del/de la agente está reglada por el Decreto N.º EH-337/77, arts. 28 y 29, la Ley Nacional N.º 24.557 de Riesgos del Trabajo, la Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/88;
Que de las constancias de las presentes actuaciones surge que se han cumplido todos los recaudos legales exigidos para la procedencia de la licencia solicitada. A saber:
a. Condición de agente municipal (según la situación de revista consultada en el sistema Civitas).
b. Accidente de trabajo denunciado por el/la agente, ocurrido el {{fecha_accidente}} ({{tipo_accidente}}) (véase la presentación a fs. {{fs}} y la denuncia a fs. {{fs}}).
c. Incapacidad laboral constatada por el médico auditor del Departamento de Medicina Laboral (véase licencia médica a fs. {{fs}}).

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia con goce íntegro de sueldo por accidente de trabajo respecto de los días {{fecha_desde}} al {{fecha_hasta}} a {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a los considerandos.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante". Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR]. La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR]. Si es in itinere y no consta la denuncia policial, señalalo con [REVISAR: denuncia policial dentro de las 24 h (art. 29)]. Si no es el expediente inicial, citá el expediente inicial en el VISTO. Sigue la estructura de las notas médicas: validar.'
),
(
  'LIC-FAMILIAR-ENFERMO', 'resolucion', 'Resolución de licencia por familiar enfermo',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia con goce de sueldo por atención de familiar enfermo respecto de los días {{fecha_desde}} al {{fecha_hasta}}; y

**CONSIDERANDO:**
Que la petición del/de la agente está reglada por el Decreto N.º EH-337/77, art. 50, la Ordenanza N.º 936/87 y su Decreto Reglamentario N.º 10/88;
Que de las constancias de las presentes actuaciones surge que se han cumplido todos los recaudos legales exigidos para la procedencia de la licencia solicitada. A saber:
a. Condición de agente municipal (según la situación de revista consultada en el sistema Civitas).
b. Derecho del/de la agente a diez días hábiles por año calendario para gozar de licencia por atención de familiar enfermo con percepción íntegra de haberes, de los cuales usó {{dias_usados}} días a la fecha del pedido que se tramita por el presente expediente, por lo que le restan {{dias_restantes}} días (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).
c. Enfermedad del familiar del/de la agente que requiere su atención personal (véase la declaración jurada del vínculo y la convivencia en la presentación a fs. {{fs}}, y el informe del Departamento de Medicina Laboral que acredita la enfermedad y la necesidad de asistencia a fs. {{fs}}).
d. Dictamen de Asesoría Legal de la Dirección de Capital Humano que aconseja hacer lugar a la licencia (véase fs. {{fs}}).
e. Solicitud temporánea por parte del/de la agente (véase la fecha y hora de inicio del expediente electrónico).

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia con goce de sueldo por atención de familiar enfermo respecto de los días {{fecha_desde}} al {{fecha_hasta}} a {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a los considerandos.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante". Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR]. La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR]. Si los días pedidos superan los que le restan en el año, señalalo con [REVISAR: cupo de 10 días hábiles]. Modelo real del área; el recaudo del dictamen se agrega porque el circuito digital pasa por la Asesoría, y los artículos de digitalizar, remitir y archivar se reemplazan por el registro y la notificación electrónica.'
),
(
  'LIC-FAMILIAR-DISC', 'informe', 'Informe de Medicina Laboral (familiar con discapacidad)',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha}}

A: Asesoría Legal
De: Departamento de Medicina Laboral

REF.: Expte. N.º {{numero_expediente}}.-

Atento al pedido solicitado y evaluado/a {{familiar}}, D.N.I. N.º {{dni_familiar}}, {{vinculo}} del/de la agente {{agente}}, N.º {{legajo}}, dependiente de {{dependencia}}, este Departamento de Medicina Laboral determina que existen las discapacidades descriptas en el certificado médico adjunto a las presentes actuaciones, las cuales son {{caracter_discapacidad}}.
A fs. {{fs}} consta informe (historia clínica, estudios y plan de tratamiento) emitido por los profesionales intervinientes.
Cabe destacar que el presente pedido debe encuadrarse, según nuestro criterio, en las disposiciones del artículo 4º inc. {{inciso}}; el tratamiento se realizará {{lugar_tratamiento}}, y a fs. {{fs}} consta CUD con fecha de actualización {{vencimiento_cud}}.
El/la agente hará uso de los días de licencia según necesidad; serán auditados y autorizados por el Departamento de Medicina Laboral a través del sistema de licencias médicas.
Al finalizar el período de licencia otorgado, el/la agente deberá acreditar ante este Departamento la documentación de las medidas de rehabilitación y prestaciones realizadas que justifiquen su uso para los fines invocados, a fin de emitir la constancia de conclusión del presente expediente.
Atentamente.-',
  'Expediente RESERVADO: no transcribas diagnósticos; el carácter de la discapacidad es "parcial" o "total" y "transitoria" o "permanente", según el certificado. Usá "con discapacidad", nunca "discapacitado". Si el inciso del art. 4º no surge de la evaluación, [COMPLETAR: inciso]. Modelo real del área.'
),
(
  'LIC-FAMILIAR-DISC', 'dictamen', 'Dictamen sobre licencia especial por familiar con discapacidad',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: LICENCIA ESPECIAL POR FAMILIAR CON DISCAPACIDAD

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen las presentes actuaciones a este servicio jurídico, por medio de las cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, solicita licencia especial por {{vinculo}} con discapacidad, {{familiar}}, DNI {{dni_familiar}}.

Documentación obrante en el expediente y normativa aplicable.-
A fs. {{fs}}, obra la solicitud del/de la agente;
A fs. {{fs}}, obran el Certificado Único de Discapacidad, el certificado médico y el plan de tratamiento;
A fs. {{fs}}, obra el informe del Departamento de Medicina Laboral;
Se consultó en el sistema Civitas la situación de revista del/de la agente.

La normativa aplicable es la Ordenanza N.º 5363/24, art. 4º.

Análisis.-
{{analisis}}

Por ello, y conforme a lo considerado, se aconseja {{conclusion}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos; referí a "la documentación médica obrante". Usá "con discapacidad", nunca "discapacitado". Priorizá la continuidad del tratamiento. Sin modelo del área: los dictámenes de discapacidad están en estandarización; validar.'
),
(
  'LIC-FAMILIAR-DISC', 'resolucion', 'Resolución de licencia especial por familiar con discapacidad',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia especial por {{vinculo}} con discapacidad, {{familiar}}, DNI {{dni_familiar}}; y

**CONSIDERANDO:**
Que la petición del/de la agente está reglada por la Ordenanza N.º 5363/24, art. 4º;
Que a fs. {{fs}}, obra el informe del Departamento de Medicina Laboral, que encuadra el pedido en el art. 4º inc. {{inciso}}, con tratamiento {{lugar_tratamiento}};
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando {{sentido_dictamen}};
Que se consultó en el sistema Civitas la situación de revista del/de la agente;

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia especial {{con_sin_goce}} por {{vinculo}} con discapacidad desde el {{fecha_desde}} hasta el {{fecha_hasta}} a {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a los considerandos.

**Artículo 2º:** Hacer saber al/a la agente que, al finalizar la licencia, deberá acreditar ante el Departamento de Medicina Laboral las prestaciones realizadas.

**Artículo 3º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 4º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante". Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR]. La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR]. Usá "con discapacidad", nunca "discapacitado". {{con_sin_goce}} sale del campo "Goce de haberes" ("con goce de haberes" o "sin goce de haberes"). Controlá que los días estén dentro del rango del lugar del tratamiento (con goce: de 30 a 90 días dentro de la provincia o de 30 a 180 fuera; sin goce: hasta 60 o 120); si no, [REVISAR: rango de días]. Si el pedido es el pago especial, [COMPLETAR: alcance del pago especial]. Sin modelo del área: hoy la resolución la redacta la Secretaría de dependencia; validar competencia.'
),
(
  'MAT-PREPARTO', 'resolucion', 'Resolución de licencia por maternidad (preparto)',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual la agente {{agente}}, afiliada N.º {{legajo}}, solicita licencia por maternidad a partir del {{fecha_desde}}{{opcion_reduccion}}; y

**CONSIDERANDO:**
Que la petición de la agente está reglada por el Decreto N.º 337/77, arts. 32 a 38, y su modificatoria, la Ordenanza N.º 223/84, art. 1º;
Que de las constancias de las presentes actuaciones surge que se han cumplido todos los recaudos legales exigidos para la procedencia de la licencia solicitada. A saber:
a. Condición de agente municipal (según la situación de revista consultada en el sistema Civitas).
b. Antigüedad mínima en el municipio superior a un mes (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).
c. Antigüedad mínima en cualquier actividad en relación de dependencia superior a seis meses en el transcurso de los doce meses anteriores a la fecha de iniciación del último empleo (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).
d. Embarazo constatado por la Dirección de Capital Humano (véase informe del Departamento de Medicina Laboral a fs. {{fs}}).

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por maternidad (preparto) con goce de sueldo a {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, a partir del {{fecha_desde}} hasta el {{fecha_hasta}}, conforme a los considerandos.

**Artículo 2º:** Hacer saber a la agente que, producido el parto, deberá iniciar la licencia por maternidad (postparto) con el acta de nacimiento.

**Artículo 3º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 4º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante". Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR]. La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR]. {{opcion_reduccion}}: si la agente opta por reducir el preparto, ", manifestando que opta por la reducción del período preparto en [N] días a fin de que sean adicionados al período postparto en la misma extensión"; si no, nada. Modelo real del área (lo firmaron la Coordinación de Medicina Laboral y la Directora).'
),
(
  'MAT-POSTPARTO', 'resolucion', 'Resolución de licencia por maternidad (postparto)',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual la agente {{agente}}, afiliada N.º {{legajo}}, solicita licencia postparto a partir del {{fecha_desde}} al {{fecha_hasta}}, con goce de sueldo{{y_lactancia}}; y

**CONSIDERANDO:**
Que la petición de la agente está reglada por el Decreto N.º E-H 337/77, artículo 32 y subsiguientes, y su modificatoria, la Ordenanza N.º 223/84;
Que la Dirección de Capital Humano emitió la Resolución N.º {{resolucion_preparto}} otorgando licencia por maternidad (preparto) a partir del {{desde_preparto}};
Que la agente adjuntó el acta de nacimiento de {{familiar}}, por lo cual corresponde conceder la licencia por maternidad (postparto) por el tiempo restante;
{{considerando_lactancia}}
Que se ha dado cumplimiento a los requisitos de tiempo y forma establecidos por la norma vigente;

Por ello, y de conformidad con las facultades conferidas por el artículo 64 del Decreto N.º E-H 337/77;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por maternidad (postparto) con goce de sueldo a {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, a partir del {{fecha_desde}} al {{fecha_hasta}}, por los considerandos que anteceden.

{{articulo_lactancia}}

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante". Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR]. La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR]. Si no hubo licencia preparto (parto anticipado), eliminá el considerando de la resolución de preparto. Si en el formulario pide también la hora de lactancia ("Sí"): {{y_lactancia}} es ", y permiso de lactancia de una (1) hora diaria"; {{considerando_lactancia}} es "Que la agente hizo uso de la opción legal de gozar del permiso de lactancia previsto en el Decreto N.º 337/77, art. 39 (véase su manifestación a fs. {{fs}});"; {{articulo_lactancia}} es "**Artículo 2º:** CONCEDER a la agente permiso de lactancia de una (1) hora diaria, al inicio o al final de la jornada laboral, durante un (1) año a partir de la finalización de la licencia postparto, por los considerandos que anteceden.", y los artículos siguientes pasan a ser 3º y 4º. Si no la pide ("No"), {{y_lactancia}} queda vacío y se borran las líneas de {{considerando_lactancia}} y de {{articulo_lactancia}}. Modelo real del área.'
),
(
  'MAT-LACTANCIA', 'resolucion', 'Resolución de permiso de lactancia',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual la agente {{agente}}, afiliada N.º {{legajo}}, solicita permiso por lactancia de una (1) hora diaria a partir del {{fecha_desde}}; y

**CONSIDERANDO:**
Que la petición de la agente está reglada por el Decreto N.º 337/77, art. 39;
Que la Dirección de Capital Humano otorgó licencia por maternidad preparto por Resolución N.º {{resolucion_preparto}} y postparto por Resolución N.º {{resolucion_postparto}};
Que la agente hizo uso de la opción legal de gozar del permiso de lactancia (véase su manifestación a fs. {{fs}});
Que se ha dado cumplimiento en tiempo y forma a los requisitos determinados por la normativa vigente;

Por ello, y en ejercicio de las facultades conferidas por el Decreto N.º E-H 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** CONCEDER permiso de lactancia de una (1) hora diaria, al inicio o al final de la jornada laboral, a partir del {{fecha_desde}} y durante un (1) año desde la finalización de la licencia postparto, a la agente {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, por los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Si no constan las resoluciones de preparto o postparto, eliminá lo que falte o marcá [COMPLETAR]. Modelo real del área.'
),
(
  'LIC-ADOPCION', 'resolucion', 'Resolución de licencia por adopción',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Registro
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, solicita licencia por adopción, en la etapa de {{etapa}}, a partir del {{fecha_desde}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra la resolución judicial de {{etapa}}, notificada al/a la agente el {{fecha_notificacion}};
Que corresponden {{dias}} días corridos de licencia{{dias_adicionales}};
Que se consultó en el sistema Civitas la situación de revista del/de la agente;

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** Hacer lugar a la licencia por adopción, en la etapa de {{etapa}}, por {{dias}} días corridos desde el {{fecha_desde}} hasta el {{fecha_hasta}}, a {{agente}}, afiliado/a N.º {{legajo}}, categoría {{categoria}}, agrupamiento {{agrupamiento}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, conforme a los considerandos.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Expediente RESERVADO: no transcribas diagnósticos ni datos de salud; referí a "la documentación médica obrante". Las fechas desde y hasta y la cantidad de días salen de la licencia médica (Formulario 16) que emitió el médico auditor; si no están, [COMPLETAR]. La categoría y el agrupamiento salen de la situación de revista de Civitas; si no están en el expediente, [COMPLETAR]. {{etapa}} es "vinculación" o "guarda con fines de adopción" según el formulario. {{dias}}: 30 en la vinculación; 150 en la guarda, corridos desde la notificación de la resolución judicial; {{dias_adicionales}} es ", más diez (10) días por tratarse de dos o más niños/as" si la cantidad es 2 o más (y {{dias}} suma esos 10); si no, queda vacío. {{fecha_hasta}} sale de sumar los días a {{fecha_desde}}. No transcribas datos de los niños/as más allá de lo necesario. Sin modelo del área: validar.'
),
(
  'RECON-BONIF', 'dictamen', 'Dictamen sobre el recurso de reconsideración',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: RECURSO DE RECONSIDERACIÓN

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen los presentes autos, por los cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, interpone Recurso de Reconsideración en fecha {{fecha_expediente}} en contra de la Resolución N.º {{resolucion_recurrida}}, dictada en el Expediente N.º {{expediente_origen}} ({{tramite_origen}}).

I. Documentación obrante en el expediente y normativa aplicable.-
{{documentacion}}

La normativa aplicable en el caso traído a estudio es: Ordenanza N.º 731/82{{normativa_aplicable}} y demás normativa concordante.

II. Análisis.-
Entrando a analizar la cuestión planteada, resulta que el/la agente interpone Recurso de Reconsideración (fs. {{fs}}) en contra del art. 1º de la Resolución N.º {{resolucion_recurrida}}, mediante el cual se dispone "{{dispositivo_recurrido}}". Dicha interposición se realiza {{en_termino}}, por lo que corresponde el tratamiento de la cuestión de fondo.

{{fundamentos}}

{{analisis}}

Por todo lo anteriormente expuesto y de conformidad a lo considerado, aconsejo {{conclusion}} al pedido de Reconsideración interpuesto por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}{{en_consecuencia}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Lo recurrido (los datos, el dictamen y la resolución del expediente de origen) está en <expediente_recurrido>; la resolución recurrida, el expediente de origen y el trámite salen de los datos del recurso. {{documentacion}}: una línea por cada foja que importa, del expediente de origen y del recurso, como "A fs. [n], obra [documento]." (formulario, informes, la resolución recurrida con su fecha, el recurso con su fecha y la documentación nueva). {{normativa_aplicable}}: las normas del trámite recurrido, precedidas de coma (por ejemplo, ", el Decreto N.º 337/77, en especial el artículo 18"); si no surgen, ", [COMPLETAR: normativa del trámite recurrido]". {{dispositivo_recurrido}}: lo que dispone el art. 1º de la resolución recurrida, citado textual y abreviado con "(…)". {{en_termino}} es "en término legal"; si se presentó en las dos primeras horas del día hábil siguiente al último, "dentro del plazo extraordinario del art. 25 de la Ordenanza N.º 731/82". {{fundamentos}}: un párrafo que empieza "En su descargo, el/la recurrente sostiene que" y resume los fundamentos sin agregar nada; si sumó documentación nueva, decí qué aporta. {{analisis}}: uno o más párrafos con los informes del área y la norma aplicada. {{conclusion}} es "HACER LUGAR" o "NO HACER LUGAR"; {{hacer_lugar}}, "Hacer lugar" o "No hacer lugar". Si se hace lugar, {{en_consecuencia}} es " y [lo que se otorga o se corrige, en mayúsculas el verbo, con la fecha y la norma]" (por ejemplo, " y JUSTIFICAR la inasistencia del día [fecha] por razones de enfermedad, conforme lo establecido en el artículo 18 del Decreto N.º 337/77"); si no, queda vacío. Si no se hace lugar, agregá antes del registro un artículo que haga saber al/a la agente que puede interponer el recurso jerárquico: [COMPLETAR: plazo y ante quién]. No inventes normas: lo que no esté en el expediente va como [COMPLETAR]. La resolución sigue la estructura de los demás modelos del área (no hay uno propio): adecuala al recurso y al dictamen.'
),
(
  'RECON-BONIF', 'resolucion', 'Resolución del recurso de reconsideración',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Área Bonificaciones
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, interpone recurso de reconsideración contra la Resolución N.º {{resolucion_recurrida}}, dictada en el Expediente N.º {{expediente_origen}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra el recurso de reconsideración interpuesto por el/la agente, con sus fundamentos;
Que el recurso fue interpuesto dentro del plazo de ocho (8) días hábiles desde la notificación de la resolución recurrida;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando {{sentido_dictamen}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 143/G/79, artículo 2º, y conforme a la Ordenanza N.º 731/82 de Procedimiento Administrativo;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** {{hacer_lugar}} al recurso de reconsideración interpuesto por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, contra la Resolución N.º {{resolucion_recurrida}}{{en_consecuencia}}, conforme a los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Lo recurrido (los datos, el dictamen y la resolución del expediente de origen) está en <expediente_recurrido>; la resolución recurrida, el expediente de origen y el trámite salen de los datos del recurso. {{documentacion}}: una línea por cada foja que importa, del expediente de origen y del recurso, como "A fs. [n], obra [documento]." (formulario, informes, la resolución recurrida con su fecha, el recurso con su fecha y la documentación nueva). {{normativa_aplicable}}: las normas del trámite recurrido, precedidas de coma (por ejemplo, ", el Decreto N.º 337/77, en especial el artículo 18"); si no surgen, ", [COMPLETAR: normativa del trámite recurrido]". {{dispositivo_recurrido}}: lo que dispone el art. 1º de la resolución recurrida, citado textual y abreviado con "(…)". {{en_termino}} es "en término legal"; si se presentó en las dos primeras horas del día hábil siguiente al último, "dentro del plazo extraordinario del art. 25 de la Ordenanza N.º 731/82". {{fundamentos}}: un párrafo que empieza "En su descargo, el/la recurrente sostiene que" y resume los fundamentos sin agregar nada; si sumó documentación nueva, decí qué aporta. {{analisis}}: uno o más párrafos con los informes del área y la norma aplicada. {{conclusion}} es "HACER LUGAR" o "NO HACER LUGAR"; {{hacer_lugar}}, "Hacer lugar" o "No hacer lugar". Si se hace lugar, {{en_consecuencia}} es " y [lo que se otorga o se corrige, en mayúsculas el verbo, con la fecha y la norma]" (por ejemplo, " y JUSTIFICAR la inasistencia del día [fecha] por razones de enfermedad, conforme lo establecido en el artículo 18 del Decreto N.º 337/77"); si no, queda vacío. Si no se hace lugar, agregá antes del registro un artículo que haga saber al/a la agente que puede interponer el recurso jerárquico: [COMPLETAR: plazo y ante quién]. No inventes normas: lo que no esté en el expediente va como [COMPLETAR]. La resolución sigue la estructura de los demás modelos del área (no hay uno propio): adecuala al recurso y al dictamen.'
),
(
  'RECON-MEDLAB', 'dictamen', 'Dictamen sobre el recurso de reconsideración',
  'Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Asesoría Legal
San Miguel de Tucumán, {{fecha}}

EXPEDIENTE: {{numero_expediente}}
FECHA: {{fecha_expediente}}
DEPENDENCIA: {{dependencia}}
CAUSANTE: {{agente}}, AF {{legajo}}
ASUNTO: RECURSO DE RECONSIDERACIÓN

A la Dirección de Capital Humano
S/D

**DICTAMEN**

Vienen los presentes autos, por los cuales el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, con prestación de servicios en {{reparticion}}, interpone Recurso de Reconsideración en fecha {{fecha_expediente}} en contra de la Resolución N.º {{resolucion_recurrida}}, dictada en el Expediente N.º {{expediente_origen}} ({{tramite_origen}}).

I. Documentación obrante en el expediente y normativa aplicable.-
{{documentacion}}

La normativa aplicable en el caso traído a estudio es: Ordenanza N.º 731/82{{normativa_aplicable}} y demás normativa concordante.

II. Análisis.-
Entrando a analizar la cuestión planteada, resulta que el/la agente interpone Recurso de Reconsideración (fs. {{fs}}) en contra del art. 1º de la Resolución N.º {{resolucion_recurrida}}, mediante el cual se dispone "{{dispositivo_recurrido}}". Dicha interposición se realiza {{en_termino}}, por lo que corresponde el tratamiento de la cuestión de fondo.

{{fundamentos}}

{{analisis}}

Por todo lo anteriormente expuesto y de conformidad a lo considerado, aconsejo {{conclusion}} al pedido de Reconsideración interpuesto por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}{{en_consecuencia}}.

Tal es mi dictamen.',
  'El dictamen no lleva número. {{fecha}} es la fecha de hoy. Las referencias "A fs." tomalas de la numeración de fojas del expediente; la planta, el vínculo y la fecha de alta salen de la consulta de Civitas (si no están en el expediente, [COMPLETAR]). Si la documentación no alcanza para hacer lugar, no lo aconsejes: señalá qué falta. Concordá el género (el/la agente) con los datos del agente. Lo recurrido (los datos, el dictamen y la resolución del expediente de origen) está en <expediente_recurrido>; la resolución recurrida, el expediente de origen y el trámite salen de los datos del recurso. {{documentacion}}: una línea por cada foja que importa, del expediente de origen y del recurso, como "A fs. [n], obra [documento]." (formulario, informes, la resolución recurrida con su fecha, el recurso con su fecha y la documentación nueva). {{normativa_aplicable}}: las normas del trámite recurrido, precedidas de coma (por ejemplo, ", el Decreto N.º 337/77, en especial el artículo 18"); si no surgen, ", [COMPLETAR: normativa del trámite recurrido]". {{dispositivo_recurrido}}: lo que dispone el art. 1º de la resolución recurrida, citado textual y abreviado con "(…)". {{en_termino}} es "en término legal"; si se presentó en las dos primeras horas del día hábil siguiente al último, "dentro del plazo extraordinario del art. 25 de la Ordenanza N.º 731/82". {{fundamentos}}: un párrafo que empieza "En su descargo, el/la recurrente sostiene que" y resume los fundamentos sin agregar nada; si sumó documentación nueva, decí qué aporta. {{analisis}}: uno o más párrafos con los informes del área y la norma aplicada. {{conclusion}} es "HACER LUGAR" o "NO HACER LUGAR"; {{hacer_lugar}}, "Hacer lugar" o "No hacer lugar". Si se hace lugar, {{en_consecuencia}} es " y [lo que se otorga o se corrige, en mayúsculas el verbo, con la fecha y la norma]" (por ejemplo, " y JUSTIFICAR la inasistencia del día [fecha] por razones de enfermedad, conforme lo establecido en el artículo 18 del Decreto N.º 337/77"); si no, queda vacío. Si no se hace lugar, agregá antes del registro un artículo que haga saber al/a la agente que puede interponer el recurso jerárquico: [COMPLETAR: plazo y ante quién]. No inventes normas: lo que no esté en el expediente va como [COMPLETAR]. La resolución sigue la estructura de los demás modelos del área (no hay uno propio): adecuala al recurso y al dictamen.'
)
) as p(codigo, tipo, nombre, cuerpo, instrucciones)
join public.tipos_tramite t on t.codigo = p.codigo;

-- (corte)

-- Modelos, 5 de 5
insert into public.plantillas (tipo_tramite_id, tipo_documento, nombre, cuerpo, instrucciones_ia)
select t.id, p.tipo::public.tipo_actuacion, p.nombre, p.cuerpo, p.instrucciones
from (values
(
  'RECON-MEDLAB', 'resolucion', 'Resolución del recurso de reconsideración',
  'RESOLUCIÓN N.º {{numero_resolucion}}
Municipalidad de San Miguel de Tucumán · Dirección de Capital Humano · Departamento de Medicina Laboral
San Miguel de Tucumán, {{fecha_resolucion}}

**VISTO:**
El Expediente N.º {{numero_expediente}}, de fecha {{fecha_expediente}}, por el cual el/la agente {{agente}}, afiliado/a N.º {{legajo}}, dependiente de {{dependencia}}, y con prestación de servicios en {{reparticion}}, interpone recurso de reconsideración contra la Resolución N.º {{resolucion_recurrida}}, dictada en el Expediente N.º {{expediente_origen}}; y

**CONSIDERANDO:**
Que a fs. {{fs}}, obra el recurso de reconsideración interpuesto por el/la agente, con sus fundamentos;
Que el recurso fue interpuesto dentro del plazo de ocho (8) días hábiles desde la notificación de la resolución recurrida;
Que a fs. {{fs}}, obra dictamen de Asesoría Legal de la Dirección de Capital Humano, aconsejando {{sentido_dictamen}};

Por lo expuesto y en ejercicio de la competencia que le acuerda el Decreto N.º 337/77, art. 64, y conforme a la Ordenanza N.º 731/82 de Procedimiento Administrativo;

**LA DIRECTORA DE CAPITAL HUMANO**
**R E S U E L V E:**

**Artículo 1º:** {{hacer_lugar}} al recurso de reconsideración interpuesto por el/la agente {{agente}}, afiliado/a N.º {{legajo}}, contra la Resolución N.º {{resolucion_recurrida}}{{en_consecuencia}}, conforme a los considerandos que anteceden.

**Artículo 2º:** Registrar la presente Resolución en el Registro de Resoluciones de la Dirección de Capital Humano.

**Artículo 3º:** Notificar al/a la agente por medio del sistema de expedientes electrónicos, con constancia de fecha en el expediente. Notificado/a, archívese.',
  'Las referencias "a fs." tomalas de la numeración de fojas del expediente. Si el sentido indicado es NO hacer lugar, el Artículo 1º dice "No hacer lugar al pedido..." con los fundamentos del dictamen, y se omite el porcentaje o la fecha de efecto. Concordá el género (el/la agente) con los datos del agente. Lo recurrido (los datos, el dictamen y la resolución del expediente de origen) está en <expediente_recurrido>; la resolución recurrida, el expediente de origen y el trámite salen de los datos del recurso. {{documentacion}}: una línea por cada foja que importa, del expediente de origen y del recurso, como "A fs. [n], obra [documento]." (formulario, informes, la resolución recurrida con su fecha, el recurso con su fecha y la documentación nueva). {{normativa_aplicable}}: las normas del trámite recurrido, precedidas de coma (por ejemplo, ", el Decreto N.º 337/77, en especial el artículo 18"); si no surgen, ", [COMPLETAR: normativa del trámite recurrido]". {{dispositivo_recurrido}}: lo que dispone el art. 1º de la resolución recurrida, citado textual y abreviado con "(…)". {{en_termino}} es "en término legal"; si se presentó en las dos primeras horas del día hábil siguiente al último, "dentro del plazo extraordinario del art. 25 de la Ordenanza N.º 731/82". {{fundamentos}}: un párrafo que empieza "En su descargo, el/la recurrente sostiene que" y resume los fundamentos sin agregar nada; si sumó documentación nueva, decí qué aporta. {{analisis}}: uno o más párrafos con los informes del área y la norma aplicada. {{conclusion}} es "HACER LUGAR" o "NO HACER LUGAR"; {{hacer_lugar}}, "Hacer lugar" o "No hacer lugar". Si se hace lugar, {{en_consecuencia}} es " y [lo que se otorga o se corrige, en mayúsculas el verbo, con la fecha y la norma]" (por ejemplo, " y JUSTIFICAR la inasistencia del día [fecha] por razones de enfermedad, conforme lo establecido en el artículo 18 del Decreto N.º 337/77"); si no, queda vacío. Si no se hace lugar, agregá antes del registro un artículo que haga saber al/a la agente que puede interponer el recurso jerárquico: [COMPLETAR: plazo y ante quién]. No inventes normas: lo que no esté en el expediente va como [COMPLETAR]. La resolución sigue la estructura de los demás modelos del área (no hay uno propio): adecuala al recurso y al dictamen.'
)
) as p(codigo, tipo, nombre, cuerpo, instrucciones)
join public.tipos_tramite t on t.codigo = p.codigo;

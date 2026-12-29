// Tipos de la base de datos.
// Escritos a mano a partir de supabase/migrations; regenerar con:
//   npx supabase gen types typescript --local > src/lib/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Rel<FK extends string, Col extends string, Ref extends string> = {
  foreignKeyName: FK
  columns: [Col]
  isOneToOne: false
  referencedRelation: Ref
  referencedColumns: ["id"]
}

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13.0.5" }
  public: {
    Tables: {
      areas: {
        Row: { id: string; codigo: string; nombre: string; descripcion: string | null; activa: boolean; created_at: string }
        Insert: { id?: string; codigo: string; nombre: string; descripcion?: string | null; activa?: boolean; created_at?: string }
        Update: { id?: string; codigo?: string; nombre?: string; descripcion?: string | null; activa?: boolean; created_at?: string }
        Relationships: []
      }
      perfiles: {
        Row: {
          id: string; email: string; nombre: string; apellido: string; cuil: string | null; legajo: string | null
          telefono: string | null; reparticion: string | null; categoria: string | null; dependencia: string | null
          es_admin: boolean; created_at: string; updated_at: string
          /** Datos de Civitas (migración 001900): «Liquida SÍ» y desde cuándo vale el dato, ingreso y situación de revista. */
          liquida: boolean | null; liquida_al: string | null; fecha_ingreso: string | null; situacion_revista: string | null
          /** Sexo según Civitas (migración 002100): "F", "M" o null. */
          sexo: string | null
        }
        Insert: {
          id: string; email: string; nombre?: string; apellido?: string; cuil?: string | null; legajo?: string | null
          telefono?: string | null; reparticion?: string | null; categoria?: string | null; dependencia?: string | null
          es_admin?: boolean; created_at?: string; updated_at?: string
        }
        Update: { nombre?: string; apellido?: string; telefono?: string | null }
        Relationships: []
      }
      miembros_area: {
        Row: { perfil_id: string; area_id: string; rol: Database["public"]["Enums"]["rol_area"]; ve_reservados: boolean; created_at: string }
        Insert: { perfil_id: string; area_id: string; rol?: Database["public"]["Enums"]["rol_area"]; ve_reservados?: boolean; created_at?: string }
        Update: { rol?: Database["public"]["Enums"]["rol_area"]; ve_reservados?: boolean }
        Relationships: [
          Rel<"miembros_area_perfil_id_fkey", "perfil_id", "perfiles">,
          Rel<"miembros_area_area_id_fkey", "area_id", "areas">,
        ]
      }
      tipos_tramite: {
        Row: {
          id: string; codigo: string; nombre: string; descripcion: string | null; categoria: string; icono: string | null
          normativa: string | null; requisitos: Json; formulario: Json; plazo_dias: number | null; linea_base_dias: number | null
          prioridad_base: Database["public"]["Enums"]["prioridad_expediente"]; reservado: boolean; activo: boolean
          version: number; codigo_relevamiento: string | null; oficina: string | null; pasos_actuales: number | null
          documentacion_final: string[]; created_at: string; updated_at: string
          /** Recurso de reconsideración (migración 001700): trámite de recurso, y el que usa este trámite (código; null = no admite). */
          es_recurso: boolean; reconsideracion: string | null
          /** Altas de otros trámites que se pueden pedir en el mismo expediente (migración 001800). */
          altas_adicionales: string[]
          /** El sistema emite el documento con una firma autorizada (migración 001900). */
          emision_automatica: boolean
          /** Solo para agentes de ese sexo según Civitas (migración 002100): "F", "M" o null. */
          solo_sexo: string | null
          /** Clave del documento que firma el certificado de emisión automática (migración 002300). */
          emision_adjunto: string | null
        }
        Insert: {
          id?: string; codigo: string; nombre: string; descripcion?: string | null; categoria?: string; icono?: string | null
          normativa?: string | null; requisitos?: Json; formulario?: Json; plazo_dias?: number | null; linea_base_dias?: number | null
          prioridad_base?: Database["public"]["Enums"]["prioridad_expediente"]; reservado?: boolean; activo?: boolean; version?: number
          codigo_relevamiento?: string | null; oficina?: string | null; pasos_actuales?: number | null; documentacion_final?: string[]
          es_recurso?: boolean; reconsideracion?: string | null; altas_adicionales?: string[]; emision_automatica?: boolean
          solo_sexo?: string | null
          emision_adjunto?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["tipos_tramite"]["Insert"]>
        Relationships: []
      }
      pasos_circuito: {
        Row: {
          id: string; tipo_tramite_id: string; orden: number; nombre: string; area_id: string
          accion: Database["public"]["Enums"]["accion_paso"]; plazo_horas: number | null; instrucciones: string | null
          controles: string[]; revisa: string[]; genera: string[]; permite_subsanacion: boolean; destino_final: string | null
        }
        Insert: {
          id?: string; tipo_tramite_id: string; orden: number; nombre: string; area_id: string
          accion: Database["public"]["Enums"]["accion_paso"]; plazo_horas?: number | null; instrucciones?: string | null
          controles?: string[]; revisa?: string[]; genera?: string[]; permite_subsanacion?: boolean; destino_final?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["pasos_circuito"]["Insert"]>
        Relationships: [
          Rel<"pasos_circuito_tipo_tramite_id_fkey", "tipo_tramite_id", "tipos_tramite">,
          Rel<"pasos_circuito_area_id_fkey", "area_id", "areas">,
        ]
      }
      plantillas: {
        Row: {
          id: string; tipo_tramite_id: string; tipo_documento: Database["public"]["Enums"]["tipo_actuacion"]; nombre: string
          cuerpo: string; instrucciones_ia: string | null; version: number; activa: boolean; created_at: string
        }
        Insert: {
          id?: string; tipo_tramite_id: string; tipo_documento: Database["public"]["Enums"]["tipo_actuacion"]; nombre: string
          cuerpo: string; instrucciones_ia?: string | null; version?: number; activa?: boolean
        }
        Update: Partial<Database["public"]["Tables"]["plantillas"]["Insert"]>
        Relationships: [Rel<"plantillas_tipo_tramite_id_fkey", "tipo_tramite_id", "tipos_tramite">]
      }
      expedientes: {
        Row: {
          id: string; numero: string; tipo_tramite_id: string; iniciador_id: string; asunto: string; datos: Json
          estado: Database["public"]["Enums"]["estado_expediente"]; prioridad: Database["public"]["Enums"]["prioridad_expediente"]
          prioridad_motivo: string | null; prioridad_origen: string; paso_actual: number; area_actual_id: string | null
          asignado_a: string | null; reservado: boolean; vence_at: string | null; resuelto_at: string | null
          resultado: "aprobado" | "rechazado" | null; instancia: number; created_at: string; updated_at: string
          /** Controles marcados por paso (migración 001400): {"<orden>": {"<índice>": {por, at}}}. */
          controles_hechos?: Json
          /** Recurso de reconsideración (migración 001700): el expediente cuya resolución se recurre. */
          origen_id: string | null
          /** Cuándo se archivó o rechazó (migración 002100; lo pone un trigger). */
          cerrado_at: string | null
        }
        Insert: {
          id?: string; numero: string; tipo_tramite_id: string; iniciador_id: string; asunto: string; datos?: Json
          estado?: Database["public"]["Enums"]["estado_expediente"]; prioridad?: Database["public"]["Enums"]["prioridad_expediente"]
          prioridad_motivo?: string | null; prioridad_origen?: string; paso_actual?: number; area_actual_id?: string | null
          asignado_a?: string | null; reservado?: boolean; vence_at?: string | null; resuelto_at?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["expedientes"]["Insert"]>
        Relationships: [
          Rel<"expedientes_tipo_tramite_id_fkey", "tipo_tramite_id", "tipos_tramite">,
          Rel<"expedientes_iniciador_id_fkey", "iniciador_id", "perfiles">,
          Rel<"expedientes_asignado_a_fkey", "asignado_a", "perfiles">,
          Rel<"expedientes_area_actual_id_fkey", "area_actual_id", "areas">,
        ]
      }
      actuaciones: {
        Row: {
          id: string; expediente_id: string; foja: number | null; tipo: Database["public"]["Enums"]["tipo_actuacion"]
          titulo: string; contenido: string | null; datos: Json; estado: Database["public"]["Enums"]["estado_actuacion"]
          autor_id: string | null; area_id: string | null; generada_por_ia: boolean; ia_generacion_id: string | null
          firmada_por: string | null; firmada_at: string | null; hash: string | null; hash_anterior: string | null
          created_at: string; updated_at: string
        }
        Insert: {
          id?: string; expediente_id: string; tipo: Database["public"]["Enums"]["tipo_actuacion"]; titulo: string
          contenido?: string | null; datos?: Json; autor_id?: string | null; area_id?: string | null
          generada_por_ia?: boolean; ia_generacion_id?: string | null
        }
        Update: { titulo?: string; contenido?: string | null; datos?: Json; tipo?: Database["public"]["Enums"]["tipo_actuacion"] }
        Relationships: [
          Rel<"actuaciones_expediente_id_fkey", "expediente_id", "expedientes">,
          Rel<"actuaciones_autor_id_fkey", "autor_id", "perfiles">,
          Rel<"actuaciones_firmada_por_fkey", "firmada_por", "perfiles">,
          Rel<"actuaciones_area_id_fkey", "area_id", "areas">,
        ]
      }
      documentos: {
        Row: {
          id: string; expediente_id: string; actuacion_id: string | null; requisito_clave: string | null; nombre_archivo: string
          storage_path: string; mime_type: string | null; tamano_bytes: number | null; sha256: string | null
          subido_por: string | null; created_at: string
          /** Migración 002400: documento del mismo expediente que este reemplaza (el observado). */
          reemplaza_id: string | null
        }
        Insert: {
          id?: string; expediente_id: string; actuacion_id?: string | null; requisito_clave?: string | null; nombre_archivo: string
          storage_path: string; mime_type?: string | null; tamano_bytes?: number | null; sha256?: string | null; subido_por?: string | null
          reemplaza_id?: string | null
        }
        Update: never
        Relationships: [Rel<"documentos_expediente_id_fkey", "expediente_id", "expedientes">]
      }
      movimientos: {
        Row: {
          id: string; expediente_id: string; desde_area_id: string | null; hacia_area_id: string | null
          desde_perfil_id: string | null; hacia_perfil_id: string | null; paso_desde: number | null; paso_hacia: number | null
          motivo: string | null; created_at: string
        }
        Insert: never
        Update: never
        Relationships: [
          Rel<"movimientos_expediente_id_fkey", "expediente_id", "expedientes">,
          Rel<"movimientos_desde_area_id_fkey", "desde_area_id", "areas">,
          Rel<"movimientos_hacia_area_id_fkey", "hacia_area_id", "areas">,
        ]
      }
      ia_generaciones: {
        Row: {
          id: string; expediente_id: string | null; tipo: string; modelo: string; solicitado_por: string | null
          entrada_tokens: number | null; salida_tokens: number | null; duracion_ms: number | null; resultado: string | null
          estado: string; aceptada: boolean | null; created_at: string; consulta: string | null
        }
        Insert: {
          id?: string; expediente_id?: string | null; tipo: string; modelo: string; solicitado_por?: string | null
          entrada_tokens?: number | null; salida_tokens?: number | null; duracion_ms?: number | null; resultado?: string | null
          estado?: string; aceptada?: boolean | null; consulta?: string | null
        }
        Update: { aceptada?: boolean | null }
        Relationships: []
      }
      novedades_haberes: {
        Row: {
          id: string; expediente_id: string; perfil_id: string; resolucion_id: string | null; actuacion_id: string | null
          numero_expediente: string; resolucion_numero: string | null; resolucion_fecha: string | null
          movimiento: "alta" | "baja" | "modificacion"; concepto: string; codigo_tramite: string
          vigencia_desde: string; vigencia_hasta: string | null; detalle: Json; observaciones: string | null
          estado: "pendiente" | "cargada" | "anulada"; registrada_por: string; created_at: string
          cargada_por: string | null; cargada_at: string | null; referencia_carga: string | null
          /** Línea dentro del expediente (migración 001800): '' si es la única; por ejemplo hijo:<dni> o familia_numerosa. */
          item: string
        }
        Insert: never
        Update: never
        Relationships: [
          Rel<"novedades_haberes_expediente_id_fkey", "expediente_id", "expedientes">,
          Rel<"novedades_haberes_perfil_id_fkey", "perfil_id", "perfiles">,
          Rel<"novedades_haberes_registrada_por_fkey", "registrada_por", "perfiles">,
          Rel<"novedades_haberes_cargada_por_fkey", "cargada_por", "perfiles">,
        ]
      }
      notificaciones: {
        Row: {
          id: string; perfil_id: string; expediente_id: string | null; titulo: string; cuerpo: string | null
          canal: Database["public"]["Enums"]["canal_notificacion"]; leida_at: string | null; enviada_at: string | null
          error: string | null; created_at: string
        }
        Insert: {
          id?: string; perfil_id: string; expediente_id?: string | null; titulo: string; cuerpo?: string | null
          canal?: Database["public"]["Enums"]["canal_notificacion"]; leida_at?: string | null; enviada_at?: string | null; error?: string | null
        }
        Update: { leida_at?: string | null; enviada_at?: string | null; error?: string | null }
        Relationships: [Rel<"notificaciones_expediente_id_fkey", "expediente_id", "expedientes">]
      }
      legajo_documentos: {
        Row: {
          id: string; perfil_id: string; expediente_id: string | null; actuacion_id: string | null; documento_id: string | null
          tipo: string; titulo: string; created_at: string
        }
        Insert: never
        Update: never
        Relationships: [
          Rel<"legajo_documentos_expediente_id_fkey", "expediente_id", "expedientes">,
          Rel<"legajo_documentos_actuacion_id_fkey", "actuacion_id", "actuaciones">,
          Rel<"legajo_documentos_documento_id_fkey", "documento_id", "documentos">,
        ]
      }
      firmas_registradas: {
        // pin_hash existe en la base pero nunca se expone (sin permiso de lectura).
        Row: {
          id: string; perfil_id: string; aclaracion: string; cargo: string; imagen_path: string | null; imagen_sha256: string | null
          activa: boolean; bloqueada_hasta: string | null; created_at: string; revocada_at: string | null
          // Versión 2: trazo visible de la última muestra; las muestras y su patrón nunca se exponen.
          version: number; visible: Json | null; dispositivo: string | null; tinta: string | null
        }
        Insert: never
        Update: never
        Relationships: []
      }
      // Importaciones de la planilla de Civitas (migración 002000).
      importaciones_civitas: {
        Row: {
          id: string; perfil_id: string; archivo: string; datos_al: string; filas: number; actualizados: number; sin_coincidencia: number
          created_at: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      // Autorización de la firma registrada para la emisión automática de un trámite (migración 001900).
      autorizaciones_firma: {
        Row: {
          id: string; perfil_id: string; registro_id: string; tipo_tramite_id: string; aclaracion: string; cargo: string
          created_at: string; revocada_at: string | null; revocada_por: string | null; motivo: string | null
        }
        Insert: never
        Update: never
        Relationships: []
      }
      intentos_firma: {
        Row: {
          id: number; perfil_id: string; actuacion_id: string | null; motivo: "clave" | "trazo" | "copia"; puntaje: number | null
          crudo: Json | null; dispositivo: string | null; created_at: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      // Evidencia pericial de cada resolución firmada: solo administración / auditoría.
      evidencias_firma: {
        Row: {
          id: string; actuacion_id: string; perfil_id: string; registro_id: string; crudo: Json; patron: Json
          dispositivo: string | null; contexto: Json; sha256: string; created_at: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      auditoria: {
        Row: { id: number; tabla: string; registro_id: string | null; accion: string; actor_id: string | null; datos: Json | null; created_at: string }
        Insert: never
        Update: never
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      crear_expediente: { Args: { p_tipo: string; p_asunto: string; p_datos: Json }; Returns: Database["public"]["Tables"]["expedientes"]["Row"] }
      registrar_documentos: { Args: { p_expediente: string; p_documentos: Json }; Returns: Database["public"]["Tables"]["actuaciones"]["Row"] }
      tomar_expediente: { Args: { p_expediente: string }; Returns: Database["public"]["Tables"]["expedientes"]["Row"] }
      marcar_control: { Args: { p_expediente: string; p_indice: number; p_hecho: boolean }; Returns: Json }
      pasar_expediente: {
        Args: { p_expediente: string; p_hacia_area?: string | null; p_hacia_perfil?: string | null; p_motivo?: string | null }
        Returns: Database["public"]["Tables"]["expedientes"]["Row"]
      }
      // Con una firma anterior pide su clave; si es incorrecta devuelve { rechazada: "clave" } (y cuenta como intento fallido).
      registrar_firma: {
        Args: {
          p_aclaracion: string
          p_cargo: string
          p_clave: string
          p_muestras: Json
          p_dispositivo: string
          p_tinta: string
          p_clave_anterior?: string | null
        }
        Returns: Json
      }
      firma_requiere_clave_anterior: { Args: Record<string, never>; Returns: boolean }
      liberar_registro_firma: { Args: { p_perfil: string; p_motivo: string }; Returns: undefined }
      revocar_firma: { Args: Record<string, never>; Returns: undefined }
      probar_firma: { Args: { p_trazo: Json }; Returns: Json }
      verificar_foja: { Args: { p_codigo: string }; Returns: Json }
      // Resoluciones: clave y trazo crudo. Devuelve null si la clave o la firma no coinciden (o es una copia).
      firmar_actuacion: {
        Args: { p_actuacion: string; p_clave?: string; p_trazo?: Json; p_dispositivo?: string; p_tinta?: string; p_contexto?: Json }
        Returns: Database["public"]["Tables"]["actuaciones"]["Row"] | null
      }
      // Migración 002400: observaciones por documento ([{documento_id, etiqueta, motivo}]).
      observar_expediente: { Args: { p_expediente: string; p_motivo: string; p_documentos?: Json }; Returns: Database["public"]["Tables"]["expedientes"]["Row"] }
      subsanar_expediente: { Args: { p_expediente: string; p_texto: string }; Returns: Database["public"]["Tables"]["expedientes"]["Row"] }
      archivar_expediente: { Args: { p_expediente: string; p_motivo?: string | null }; Returns: Database["public"]["Tables"]["expedientes"]["Row"] }
      // Recurso de reconsideración (migración 001700).
      interponer_reconsideracion: { Args: { p_origen: string; p_fundamentos: string }; Returns: Database["public"]["Tables"]["expedientes"]["Row"] }
      plazo_reconsideracion: { Args: { p_expediente: string }; Returns: Json }
      // Certificado de trabajo automático (migración 001900).
      autorizar_emision_automatica: { Args: { p_tipo: string; p_clave: string }; Returns: Json }
      revocar_emision_automatica: { Args: { p_tipo: string; p_motivo?: string | null }; Returns: undefined }
      emision_automatica_autorizada: { Args: { p_tipo: string }; Returns: Json }
      importar_datos_civitas: { Args: { p_filas: Json; p_datos_al: string; p_archivo: string }; Returns: Json }
      gestiona_civitas: { Args: Record<string, never>; Returns: boolean }
      emitir_certificado: { Args: { p_expediente: string; p_fecha_ingreso?: string | null; p_situacion_revista?: string | null }; Returns: Json }
      actualizar_datos_civitas: {
        Args: { p_perfil: string; p_liquida: boolean | null; p_fecha_ingreso?: string | null; p_situacion_revista?: string | null; p_sexo?: string | null }
        Returns: Database["public"]["Tables"]["perfiles"]["Row"]
      }
      fijar_prioridad: {
        Args: { p_expediente: string; p_prioridad: Database["public"]["Enums"]["prioridad_expediente"]; p_motivo: string }
        Returns: Database["public"]["Tables"]["expedientes"]["Row"]
      }
      verificar_integridad: { Args: { p_expediente: string }; Returns: { foja: number; hash_ok: boolean; cadena_ok: boolean }[] }
      perfiles_basicos: { Args: { p_ids: string[] }; Returns: { id: string; nombre: string; apellido: string }[] }
      metricas_resumen: { Args: Record<string, never>; Returns: Json }
      dias_habiles_entre: { Args: { p_desde: string; p_hasta: string }; Returns: number }
      metricas_impacto: { Args: { p_dias?: number }; Returns: Json }
      metricas_por_tipo: {
        Args: Record<string, never>
        Returns: {
          tipo_id: string; codigo: string; nombre: string; total: number; activos: number; resueltos: number; cerrados: number
          /** Días hábiles desde el ingreso hasta el cierre (migración 002100). */
          promedio_dias: number | null; linea_base_dias: number | null; plazo_dias: number | null
        }[]
      }
      metricas_carga: { Args: Record<string, never>; Returns: { perfil_id: string; nombre: string; area: string; asignados: number; fojas_30d: number }[] }
      metricas_por_etapa: { Args: { p_dias?: number }; Returns: { area: string; estadias: number; horas_promedio: number; horas_maximo: number }[] }
      metricas_serie: { Args: { p_dias?: number }; Returns: { dia: string; ingresados: number; resueltos: number }[] }
      registrar_novedad: {
        Args: {
          p_expediente: string; p_movimiento: string; p_vigencia_desde: string; p_vigencia_hasta?: string | null
          p_detalle?: Json; p_observaciones?: string | null; p_texto?: string | null
        }
        Returns: Database["public"]["Tables"]["novedades_haberes"]["Row"]
      }
      // Varias líneas de novedad con una sola foja (migración 001800).
      registrar_novedades: {
        Args: { p_expediente: string; p_lineas: Json; p_texto: string }
        Returns: Database["public"]["Tables"]["novedades_haberes"]["Row"][]
      }
      marcar_novedades_cargadas: { Args: { p_ids: string[]; p_referencia?: string | null }; Returns: number }
      anular_novedad: { Args: { p_id: string; p_motivo: string }; Returns: Database["public"]["Tables"]["novedades_haberes"]["Row"] }
      es_interno: { Args: Record<string, never>; Returns: boolean }
      es_admin: { Args: Record<string, never>; Returns: boolean }
    }
    Enums: {
      estado_expediente: "iniciado" | "en_tramite" | "observado" | "resuelto" | "archivado" | "rechazado"
      prioridad_expediente: "baja" | "normal" | "alta" | "urgente"
      rol_area: "operador" | "dictaminante" | "firmante" | "jefe"
      tipo_actuacion:
        | "presentacion" | "documento" | "providencia" | "informe" | "dictamen" | "resolucion"
        | "notificacion" | "observacion" | "subsanacion" | "pase" | "nota" | "certificado"
      estado_actuacion: "borrador" | "firmada" | "anulada"
      accion_paso: "recepcion" | "analisis" | "dictamen" | "resolucion" | "firma" | "liquidacion" | "notificacion" | "archivo"
      canal_notificacion: "sistema" | "email" | "migue"
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type Publico = Database["public"]
export type Fila<T extends keyof Publico["Tables"]> = Publico["Tables"][T]["Row"]
export type Enum<T extends keyof Publico["Enums"]> = Publico["Enums"][T]

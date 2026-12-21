
    (function () {
      "use strict";

      let STORAGE_KEY = "roles:none";

      // Calendario nacional publicado/reproducido para 2026-2028.
      // Ajustar por disposiciones extraordinarias o feriados locales en config.js.
      const FERIADOS_EC = {
        "2026-01-01":"Año Nuevo","2026-02-16":"Carnaval","2026-02-17":"Carnaval","2026-04-03":"Viernes Santo",
        "2026-05-01":"Día del Trabajo","2026-05-25":"Batalla del Pichincha","2026-08-10":"Independencia",
        "2026-10-09":"Independencia de Guayaquil","2026-11-02":"Difuntos","2026-11-03":"Independencia de Cuenca","2026-12-25":"Navidad",
        "2027-01-01":"Año Nuevo","2027-02-08":"Carnaval","2027-02-09":"Carnaval","2027-03-26":"Viernes Santo",
        "2027-04-30":"Día del Trabajo","2027-05-24":"Batalla del Pichincha","2027-08-09":"Independencia",
        "2027-10-08":"Independencia de Guayaquil","2027-11-01":"Descanso de noviembre","2027-11-02":"Descanso de noviembre","2027-12-25":"Navidad",
        "2028-01-01":"Año Nuevo","2028-02-28":"Carnaval","2028-02-29":"Carnaval","2028-04-14":"Viernes Santo",
        "2028-05-01":"Día del Trabajo","2028-05-26":"Batalla del Pichincha","2028-08-11":"Independencia",
        "2028-10-09":"Independencia de Guayaquil","2028-11-02":"Difuntos","2028-11-03":"Independencia de Cuenca","2028-12-25":"Navidad"
      };
      const extraHoliday = day => Array.isArray(window.COBIT_CONFIG?.feriadosAdicionales) && window.COBIT_CONFIG.feriadosAdicionales.includes(day);

      const INITIAL_DOC_DEFS = [
        { key: "carta_encargo", title: "Carta de Encargo", desc: "Oficio o mandato formal que autoriza el inicio y alcance de la auditoría." },
        { key: "estatutos", title: "Estatutos Institucionales", desc: "Normativa constitutiva, reglamentos internos y marco de gobernanza." }
      ];

      // -----------------------------------------------------------------------
      // CATÁLOGO OFICIAL COBIT 2019: 5 DOMINIOS Y 40 OBJETIVOS (EN ORDEN 1..40)
      // CON PLANTILLA / CÉDULA ESPECÍFICA POR OBJETIVO
      // -----------------------------------------------------------------------
      const COBIT_DOMAINS = [
        {
          code: "EDM",
          num: 1,
          title: "EDM – Evaluar, Dirigir y Monitorizar",
          count: 5,
          badgeColor: "bg-indigo-600",
          description: "Este dominio corresponde al gobierno de TI. Se enfoca en evaluar las necesidades, dirigir las decisiones y supervisar los resultados.",
          objectives: [
            { id: "EDM01", name: "Asegurar el establecimiento y mantenimiento del marco de gobierno.", principle: "Principio 1 de Gobierno: Satisfacer las necesidades de las partes interesadas", purpose: "Articular principios de gobierno de TI, mantener estructuras de toma de decisiones y alinear el marco de gobierno con los objetivos corporativos.", practices: ["EDM01.01 Evaluar el sistema de gobierno", "EDM01.02 Dirigir el sistema de gobierno", "EDM01.03 Monitorear el sistema de gobierno"], templateCode: "CED-GOV-EDM01", templateTitle: "Cédula de Diseño y Operación del Marco de Gobierno de I&T", expectedArtifacts: "Estatuto de Gobierno TI, Actas de Comité Directivo de TI, Matriz de Autoridad RACI", metricLabel: "Porcentaje de decisiones críticas de TI aprobadas por el Comité de Gobierno (%)" },
            { id: "EDM02", name: "Asegurar la entrega de beneficios.", principle: "Principio 1 de Gobierno: Optimización de la entrega de valor empresarial", purpose: "Optimizar la contribución de valor al negocio derivada de los procesos empresariales, servicios de TI e inversiones tecnológicas.", practices: ["EDM02.01 Establecer el modelo de evaluación de valor", "EDM02.02 Evaluar la optimización del valor", "EDM02.03 Dirigir y monitorear la entrega de beneficios"], templateCode: "CED-GOV-EDM02", templateTitle: "Cédula de Evaluación de Valor y Retorno de Inversiones TI (ROI)", expectedArtifacts: "Casos de Negocio aprobados, Informes de realización de beneficios, Presupuesto de inversión TI", metricLabel: "Porcentaje de inversiones TI con caso de negocio y seguimiento de beneficios (%)" },
            { id: "EDM03", name: "Asegurar la optimización del riesgo.", principle: "Principio 2 de Gobierno: Enfoque holístico y gestión del apetito de riesgo", purpose: "Asegurar que el apetito y la tolerancia al riesgo de la empresa sean comprendidos, articulados y comunicados.", practices: ["EDM03.01 Evaluar la gestión de riesgos", "EDM03.02 Dirigir la gestión de riesgos", "EDM03.03 Monitorear la gestión de riesgos"], templateCode: "CED-GOV-EDM03", templateTitle: "Cédula de Apetito de Riesgo Tecnológico y Tolerancia Corporativa", expectedArtifacts: "Declaración de Apetito de Riesgo TI, Mapa de Riesgos Ejecutivos, Actas de Comité de Riesgos", metricLabel: "Porcentaje de riesgos tecnológicos críticos dentro de tolerancia aprobada (%)" },
            { id: "EDM04", name: "Asegurar la optimización de los recursos.", principle: "Principio 3 de Gobierno: Sistema de gobierno dinámico y asignación eficiente", purpose: "Garantizar capacidades adecuadas y suficientes relacionadas con I&T (personas, procesos y tecnología) para respaldar los objetivos.", practices: ["EDM04.01 Evaluar la gestión de recursos", "EDM04.02 Dirigir la gestión de recursos", "EDM04.03 Monitorear la gestión de recursos"], templateCode: "CED-GOV-EDM04", templateTitle: "Cédula de Capacidad y Asignación Óptima de Recursos de I&T", expectedArtifacts: "Plan de Capacidad de Recursos TI, Presupuesto Operativo, Plan de Talento y Sourcing", metricLabel: "Índice de utilización óptima de infraestructura y talento especializado (%)" },
            { id: "EDM05", name: "Asegurar la participación y transparencia de las partes interesadas.", principle: "Principio 1 de Gobierno: Transparencia y reporte hacia partes interesadas", purpose: "Garantizar que los informes de desempeño y conformidad de TI sean transparentes y oportunos para las partes interesadas.", practices: ["EDM05.01 Evaluar requisitos de reporte", "EDM05.02 Dirigir comunicación con interesados", "EDM05.03 Monitorear eficacia de los reportes"], templateCode: "CED-GOV-EDM05", templateTitle: "Cédula de Transparencia Ejecutiva y Reporte a Partes Interesadas", expectedArtifacts: "Cuadro de Mando Integral de TI, Reportes trimestrales a Directorio, Encuestas de satisfacción", metricLabel: "Porcentaje de reportes ejecutivos entregados oportunamente y sin observaciones (%)" }
          ]
        },
        {
          code: "APO",
          num: 2,
          title: "APO – Alinear, Planificar y Organizar",
          count: 14,
          badgeColor: "bg-sky-600",
          description: "Se enfoca en la planificación estratégica, organización y alineación de TI con los objetivos empresariales.",
          objectives: [
            { id: "APO01", name: "Gestionar el marco de gestión de I&T.", principle: "Principio 4 de Gobierno: Distinción clara entre Gobierno y Gestión", purpose: "Implementar y mantener políticas, estructuras organizativas, roles y matriz de responsabilidades RACI de TI.", practices: ["APO01.01 Diseñar estructura organizativa", "APO01.02 Establecer roles y responsabilidades", "APO01.05 Optimizar ubicación de la función TI"], templateCode: "CED-APO-APO01", templateTitle: "Cédula de Estructura Organizativa, Políticas y Roles de I&T", expectedArtifacts: "Manual de Funciones TI, Catálogo de Políticas TI vigentes, Matriz RACI", metricLabel: "Porcentaje de políticas TI actualizadas y difundidas al personal (%)" },
            { id: "APO02", name: "Gestionar la estrategia.", principle: "Principio 5 de Gobierno: Adaptado a las necesidades empresariales", purpose: "Proporcionar una visión holística del entorno actual y futuro de negocio y TI para definir la hoja de ruta estratégica.", practices: ["APO02.01 Comprender dirección empresarial", "APO02.02 Evaluar capacidades actuales", "APO02.04 Definir plan estratégico y hoja de ruta"], templateCode: "CED-APO-APO02", templateTitle: "Cédula de Planificación Estratégica de TI (PETI) y Roadmap", expectedArtifacts: "Plan Estratégico de TI (PETI), Análisis de Brechas As-Is/To-Be, Hoja de Ruta Digital", metricLabel: "Porcentaje de objetivos estratégicos de TI alineados al Plan Estratégico Institucional (%)" },
            { id: "APO03", name: "Gestionar la arquitectura empresarial.", principle: "Principio 2 de Gobierno: Enfoque holístico de componentes tecnológicos", purpose: "Establecer arquitecturas comunes compuestas por capas de negocio, información, datos, aplicaciones y tecnología.", practices: ["APO03.01 Desarrollar visión de arquitectura", "APO03.02 Definir arquitectura de referencia", "APO03.04 Proporcionar servicios de arquitectura"], templateCode: "CED-APO-APO03", templateTitle: "Cédula de Arquitectura Empresarial y Estándares Tecnológicos", expectedArtifacts: "Diagramas de Arquitectura de Negocio/Datos/Aplicaciones/Infraestructura, Estándares", metricLabel: "Porcentaje de sistemas que cumplen los estándares de arquitectura empresarial (%)" },
            { id: "APO04", name: "Gestionar la innovación.", principle: "Principio 3 de Gobierno: Sistema de gobierno dinámico e innovación", purpose: "Mantener vigilancia tecnológica e identificar oportunidades de innovación alineadas al negocio.", practices: ["APO04.01 Crear entorno propicio para innovación", "APO04.03 Monitorear tendencias emergentes", "APO04.05 Evaluar viabilidad de pruebas de concepto"], templateCode: "CED-APO-APO04", templateTitle: "Cédula de Vigilancia Tecnológica e Iniciativas de Innovación", expectedArtifacts: "Informes de vigilancia tecnológica, Registro de Pruebas de Concepto (PoC)", metricLabel: "Porcentaje de iniciativas de innovación evaluadas con viabilidad técnica (%)" },
            { id: "APO05", name: "Gestionar el portafolio.", principle: "Principio 1 de Gobierno: Optimización del portafolio de inversiones", purpose: "Ejecutar el conjunto estratégico de inversiones y programas necesarios para alcanzar los objetivos empresariales.", practices: ["APO05.01 Determinar disponibilidad de fondos", "APO05.02 Evaluar y seleccionar programas", "APO05.03 Monitorear desempeño del portafolio"], templateCode: "CED-APO-APO05", templateTitle: "Cédula de Gestión y Priorización del Portafolio de Programas TI", expectedArtifacts: "Portafolio priorizado de proyectos TI, Matriz de criterios de priorización, Reportes PMO", metricLabel: "Porcentaje de proyectos del portafolio ejecutados dentro de presupuesto (%)" },
            { id: "APO06", name: "Gestionar el presupuesto y los costos.", principle: "Principio 1 de Gobierno: Transparencia financiera de I&T", purpose: "Gestionar las actividades financieras relacionadas con TI tanto en el negocio como en las funciones tecnológicas.", practices: ["APO06.01 Gestionar finanzas y contabilidad TI", "APO06.02 Priorizar asignación de recursos", "APO06.05 Monitorear costos reales vs presupuesto"], templateCode: "CED-APO-APO06", templateTitle: "Cédula de Control Presupuestario y Contabilidad de Costos TI", expectedArtifacts: "Presupuesto anual CAPEX/OPEX TI, Ejecución presupuestaria mensual, Modelo de costos", metricLabel: "Porcentaje de ejecución presupuestaria controlada sin desviaciones mayores al 10% (%)" },
            { id: "APO07", name: "Gestionar los recursos humanos.", principle: "Principio 2 de Gobierno: Componente Personas, Habilidades y Competencias", purpose: "Optimizar las capacidades del talento humano y garantizar segregación de funciones y evaluación de competencias.", practices: ["APO07.01 Mantener dotación adecuada", "APO07.03 Mantener habilidades y competencias", "APO07.06 Gestionar personal contratado"], templateCode: "CED-APO-APO07", templateTitle: "Cédula de Talento Humano, Capacitación y Segregación de Funciones", expectedArtifacts: "Matriz de Segregación de Funciones (SoD), Plan de Capacitación TI, Evaluaciones de desempeño", metricLabel: "Porcentaje de roles críticos de TI con segregación de funciones verificada (%)" },
            { id: "APO08", name: "Gestionar las relaciones.", principle: "Principio 1 de Gobierno: Alineamiento colaborativo Negocio - TI", purpose: "Fomentar relaciones transparentes y constructivas entre las áreas usuarias y la dirección de TI.", practices: ["APO08.01 Comprender expectativas del negocio", "APO08.03 Gestionar relación con áreas usuarias", "APO08.05 Proporcionar retroalimentación continua"], templateCode: "CED-APO-APO08", templateTitle: "Cédula de Relacionamiento y Satisfacción de Áreas Usuarias", expectedArtifacts: "Actas de reuniones Negocio-TI, Encuestas de satisfacción interna, Acuerdos de demanda", metricLabel: "Nivel de satisfacción de las áreas de negocio con los servicios de TI (%)" },
            { id: "APO09", name: "Gestionar los acuerdos de servicio.", principle: "Principio 6 de Gobierno: Sistema de gobierno de extremo a extremo", purpose: "Alinear los servicios habilitados por TI y los niveles de servicio (SLA) con las necesidades actuales y futuras.", practices: ["APO09.01 Identificar servicios de I&T", "APO09.03 Definir y preparar acuerdos de servicio", "APO09.04 Monitorear y reportar niveles de servicio"], templateCode: "CED-APO-APO09", templateTitle: "Cédula de Catálogo de Servicios y Acuerdos de Nivel de Servicio (SLA)", expectedArtifacts: "Catálogo de Servicios TI, Acuerdos SLA/OLA firmados, Reportes mensuales de cumplimiento SLA", metricLabel: "Porcentaje de servicios críticos con SLA formalizado y monitoreado (%)" },
            { id: "APO10", name: "Gestionar los proveedores.", principle: "Principio 6 de Gobierno: Cobertura de terceros y cadena de suministro", purpose: "Gestionar servicios prestados por proveedores externos y mitigar riesgos contractuales y operativos.", practices: ["APO10.01 Identificar y evaluar proveedores", "APO10.03 Gestionar relaciones y contratos", "APO10.05 Monitorear desempeño y riesgos de terceros"], templateCode: "CED-APO-APO10", templateTitle: "Cédula de Evaluación de Proveedores, Contratos y Terceros TI", expectedArtifacts: "Registro de Proveedores Críticos, Contratos con cláusulas SLA/Seguridad, Evaluaciones periódicas", metricLabel: "Porcentaje de proveedores críticos auditados en cumplimiento contractual y seguridad (%)" },
            { id: "APO11", name: "Gestionar la calidad.", principle: "Principio 2 de Gobierno: Cultura, procesos y estándares de calidad", purpose: "Definir y comunicar requisitos de calidad en todos los procesos, procedimientos y resultados de TI.", practices: ["APO11.01 Establecer sistema de gestión de calidad", "APO11.03 Enfocar gestión de calidad en clientes", "APO11.05 Integrar calidad en desarrollo y entrega"], templateCode: "CED-APO-APO11", templateTitle: "Cédula del Sistema de Gestión de Calidad de Servicios y Software", expectedArtifacts: "Manual de Calidad TI, Estándares QA, Registros de revisión de calidad en entregables", metricLabel: "Porcentaje de entregables tecnológicos que superan controles de aseguramiento de calidad (%)" },
            { id: "APO12", name: "Gestionar el riesgo.", principle: "Principio 2 de Gobierno: Gestión integral de riesgos operativos", purpose: "Identificar, evaluar y reducir continuamente los riesgos relacionados con TI dentro de los niveles de tolerancia.", practices: ["APO12.01 Recopilar datos de riesgos", "APO12.02 Analizar riesgos TI", "APO12.04 Articular riesgos y planes de respuesta"], templateCode: "CED-APO-APO12", templateTitle: "Cédula de Matriz de Riesgos Operativos de TI y Planes de Mitigación", expectedArtifacts: "Matriz de Riesgos de TI actualizada, Metodología de evaluación, Planes de tratamiento", metricLabel: "Porcentaje de riesgos altos de TI con plan de mitigación en ejecución (%)" },
            { id: "APO13", name: "Gestionar la seguridad.", principle: "Principio 2 de Gobierno: Seguridad de la información empresarial", purpose: "Definir, operar y monitorear un Sistema de Gestión de Seguridad de la Información (SGSI).", practices: ["APO13.01 Establecer y mantener un SGSI", "APO13.02 Definir plan de tratamiento de riesgos", "APO13.03 Monitorear y revisar el SGSI"], templateCode: "CED-APO-APO13", templateTitle: "Cédula del Sistema de Gestión de Seguridad de la Información (SGSI)", expectedArtifacts: "Política General de Seguridad de la Información, Alcance SGSI, Plan de Tratamiento de Riesgos", metricLabel: "Porcentaje de controles del SGSI implementados y verificados periódicamente (%)" },
            { id: "APO14", name: "Gestionar los datos.", principle: "Principio 2 de Gobierno: Flujos de información, ciclo de vida y privacidad", purpose: "Lograr y mantener una gestión eficaz de los activos de datos empresariales durante todo su ciclo de vida.", practices: ["APO14.01 Definir estrategia de gestión de datos", "APO14.04 Asegurar calidad e integridad de datos", "APO14.09 Respaldar y archivar datos protegidos"], templateCode: "CED-APO-APO14", templateTitle: "Cédula de Gobernanza, Calidad, Privacidad y Ciclo de Vida de Datos", expectedArtifacts: "Política de Clasificación y Protección de Datos (LOPDP), Diccionario de Datos, Política de Retención", metricLabel: "Porcentaje de bases de datos críticas clasificadas y con controles de integridad (%)" }
          ]
        },
        {
          code: "BAI",
          num: 3,
          title: "BAI – Construir, Adquirir e Implementar",
          count: 11,
          badgeColor: "bg-emerald-600",
          description: "Se encarga de la adquisición, desarrollo, implementación y mantenimiento de soluciones tecnológicas.",
          objectives: [
            { id: "BAI01", name: "Gestionar los programas.", principle: "Principio 4 de Gobierno: Gestión estructurada de programas", purpose: "Gestionar todos los programas del portafolio de inversiones alineados con la estrategia corporativa.", practices: ["BAI01.01 Mantener enfoque estándar de programas", "BAI01.03 Gestionar compromiso de interesados", "BAI01.06 Monitorear y controlar desempeño"], templateCode: "CED-BAI-BAI01", templateTitle: "Cédula de Gobernanza y Control de Programas Tecnológicos", expectedArtifacts: "Acta de Constitución de Programas, Cronogramas maestros, Informes de estado ejecutivo", metricLabel: "Porcentaje de programas tecnológicos que cumplen hitos y beneficios previstos (%)" },
            { id: "BAI02", name: "Gestionar la definición de requisitos.", principle: "Principio 5 de Gobierno: Alineamiento de requisitos funcionales", purpose: "Identificar soluciones y analizar requisitos antes de adquirir o construir para asegurar alineación con el negocio.", practices: ["BAI02.01 Definir requisitos funcionales y técnicos", "BAI02.02 Realizar estudio de viabilidad", "BAI02.04 Obtener aprobación formal de requisitos"], templateCode: "CED-BAI-BAI02", templateTitle: "Cédula de Especificación de Requisitos y Estudios de Viabilidad", expectedArtifacts: "Documentos de Especificación de Requisitos (SRS), Estudios de Factibilidad, Actas de aprobación", metricLabel: "Porcentaje de desarrollos/adquisiciones con requisitos aprobados antes de construir (%)" },
            { id: "BAI03", name: "Gestionar la identificación y construcción de soluciones.", principle: "Principio 2 de Gobierno: Servicios, infraestructura y aplicaciones", purpose: "Establecer y mantener soluciones oportunas y rentables bajo estándares de ingeniería y calidad.", practices: ["BAI03.01 Diseñar soluciones de alto nivel", "BAI03.03 Desarrollar componentes de solución", "BAI03.05 Realizar pruebas integrales y QA"], templateCode: "CED-BAI-BAI03", templateTitle: "Cédula de Diseño, Desarrollo Seguro y Pruebas de Soluciones", expectedArtifacts: "Documentos de Diseño Técnico, Repositorio de Código, Evidencias de Pruebas Unitarias/Integrales", metricLabel: "Porcentaje de soluciones desarrolladas bajo estándares de codificación segura y QA (%)" },
            { id: "BAI04", name: "Gestionar la disponibilidad y capacidad.", principle: "Principio 6 de Gobierno: Continuidad y capacidad operativa", purpose: "Equilibrar las necesidades actuales y futuras de disponibilidad, rendimiento y capacidad con costos rentables.", practices: ["BAI04.01 Evaluar disponibilidad y capacidad actual", "BAI04.03 Planificar recursos futuros", "BAI04.04 Monitorear y revisar disponibilidad"], templateCode: "CED-BAI-BAI04", templateTitle: "Cédula de Planificación de Capacidad y Disponibilidad de Infraestructura", expectedArtifacts: "Plan de Capacidad TI, Reportes de monitoreo de CPU/Memoria/Storage, Umbrales de alerta", metricLabel: "Porcentaje de disponibilidad real de servicios críticos frente al SLA comprometido (%)" },
            { id: "BAI05", name: "Gestionar la habilitación del cambio organizacional.", principle: "Principio 2 de Gobierno: Cultura, ética y adopción humana", purpose: "Maximizar la probabilidad de implementar con éxito el cambio organizacional derivado de proyectos TI.", practices: ["BAI05.01 Establecer deseo de cambio", "BAI05.04 Empoderar roles y transferir conocimiento", "BAI05.07 Sostener el cambio en la operación"], templateCode: "CED-BAI-BAI05", templateTitle: "Cédula de Gestión del Cambio Organizacional y Adopción de Usuarios", expectedArtifacts: "Plan de Gestión del Cambio, Registros de capacitación a usuarios finales, Manuales de usuario", metricLabel: "Porcentaje de usuarios capacitados antes de la salida en vivo de nuevos sistemas (%)" },
            { id: "BAI06", name: "Gestionar los cambios de TI.", principle: "Principio 3 de Gobierno: Control dinámico de cambios tecnológicos", purpose: "Gestionar de forma controlada todos los cambios estándar, normales y de emergencia minimizando riesgos.", practices: ["BAI06.01 Evaluar, priorizar y autorizar cambios", "BAI06.02 Gestionar cambios de emergencia", "BAI06.03 Rastrear e informar estado de cambios"], templateCode: "CED-BAI-BAI06", templateTitle: "Cédula de Control de Cambios en Producción y Comité CAB", expectedArtifacts: "Procedimiento de Gestión de Cambios, Tickets RFC aprobados, Actas CAB, Planes de rollback", metricLabel: "Porcentaje de cambios en producción con aprobación previa y plan de reversión (%)" },
            { id: "BAI07", name: "Gestionar la aceptación y transición de cambios de TI.", principle: "Principio 6 de Gobierno: Transición segura a producción", purpose: "Aceptar formalmente e implementar nuevas soluciones en producción asegurando soporte operativo.", practices: ["BAI07.01 Establecer plan de implementación", "BAI07.04 Realizar pruebas de aceptación (UAT)", "BAI07.06 Promover a producción y revisar post-pase"], templateCode: "CED-BAI-BAI07", templateTitle: "Cédula de Pruebas de Aceptación (UAT) y Paso a Producción", expectedArtifacts: "Actas de Aceptación de Usuario (UAT), Checklist de paso a producción, Revisión post-implementación", metricLabel: "Porcentaje de pases a producción respaldados por acta UAT firmada por el negocio (%)" },
            { id: "BAI08", name: "Gestionar el conocimiento.", principle: "Principio 2 de Gobierno: Flujos de información y capital intelectual", purpose: "Mantener la disponibilidad de conocimiento relevante, actual, validado y confiable para el personal.", practices: ["BAI08.01 Identificar y clasificar fuentes de conocimiento", "BAI08.03 Utilizar y compartir conocimiento", "BAI08.04 Evaluar y retirar información obsoleta"], templateCode: "CED-BAI-BAI08", templateTitle: "Cédula de Base de Conocimiento Técnico y Documentación Operativa", expectedArtifacts: "Base de Conocimiento / Wiki TI, Manuales de operación y arquitectura actualizados", metricLabel: "Porcentaje de sistemas críticos con documentación técnica actualizada en repositorio (%)" },
            { id: "BAI09", name: "Gestionar los activos.", principle: "Principio 2 de Gobierno: Control del ciclo de vida de activos", purpose: "Gestionar los activos de TI durante todo su ciclo de vida, inventario físico/lógico y licenciamiento.", practices: ["BAI09.01 Identificar y registrar activos actuales", "BAI09.02 Gestionar activos críticos", "BAI09.05 Gestionar licencias de software"], templateCode: "CED-BAI-BAI09", templateTitle: "Cédula de Inventario de Activos Tecnológicos y Cumplimiento de Licencias", expectedArtifacts: "Inventario físico y lógico de activos TI, Registro de licencias de software vigentes, Actas de baja", metricLabel: "Porcentaje de conciliación entre inventario físico/lógico y licenciamiento legal (%)" },
            { id: "BAI10", name: "Gestionar la configuración.", principle: "Principio 2 de Gobierno: Integridad de líneas base y CMDB", purpose: "Definir y mantener descripciones y relaciones de elementos clave de configuración de TI.", practices: ["BAI10.01 Establecer modelo de configuración", "BAI10.02 Establecer repositorio y líneas base", "BAI10.04 Verificar integridad del repositorio CMDB"], templateCode: "CED-BAI-BAI10", templateTitle: "Cédula de Gestión de la Configuración y Base de Datos CMDB", expectedArtifacts: "Repositorio CMDB, Líneas base de configuración segura (hardening), Auditorías de configuración", metricLabel: "Porcentaje de elementos de configuración (CI) críticos registrados y verificados en CMDB (%)" },
            { id: "BAI11", name: "Gestionar los proyectos.", principle: "Principio 4 de Gobierno: Ejecución disciplinada de proyectos", purpose: "Gestionar todos los proyectos iniciados dentro de la empresa cumpliendo alcance, tiempo y presupuesto.", practices: ["BAI11.01 Mantener enfoque estándar de proyectos", "BAI11.03 Gestionar calidad y riesgos del proyecto", "BAI11.09 Cerrar formalmente el proyecto"], templateCode: "CED-BAI-BAI11", templateTitle: "Cédula de Metodología de Dirección y Cierre de Proyectos TI", expectedArtifacts: "Metodología PMO, Cronogramas y matrices de riesgos de proyecto, Actas de cierre formal", metricLabel: "Porcentaje de proyectos TI gestionados bajo metodología formal y cerrados con acta (%)" }
          ]
        },
        {
          code: "DSS",
          num: 4,
          title: "DSS – Entregar, Dar Servicio y Soporte",
          count: 6,
          badgeColor: "bg-amber-600",
          description: "Se enfoca en la prestación de servicios tecnológicos, operaciones, seguridad y atención de incidentes.",
          objectives: [
            { id: "DSS01", name: "Gestionar las operaciones.", principle: "Principio 6 de Gobierno: Operación confiable y continua de servicios", purpose: "Coordinar y ejecutar actividades operativas, monitoreo de infraestructura, respaldos y entorno físico.", practices: ["DSS01.01 Realizar procedimientos operativos", "DSS01.03 Monitorear infraestructura de TI", "DSS01.04 Gestionar entorno físico y respaldos"], templateCode: "CED-DSS-DSS01", templateTitle: "Cédula de Operaciones de Centro de Datos, Respaldos y Monitoreo", expectedArtifacts: "Bitácoras de operación diaria, Logs de ejecución de backups, Control de acceso físico a Data Center", metricLabel: "Porcentaje de copias de respaldo ejecutadas exitosamente y verificadas (%)" },
            { id: "DSS02", name: "Gestionar las solicitudes e incidentes de servicio.", principle: "Principio 1 de Gobierno: Soporte oportuno y restauración de servicio", purpose: "Proporcionar una respuesta oportuna y efectiva a las peticiones de usuarios y restaurar incidentes.", practices: ["DSS02.01 Definir esquemas de clasificación", "DSS02.02 Registrar, clasificar y priorizar", "DSS02.06 Cerrar incidentes y confirmar satisfacción"], templateCode: "CED-DSS-DSS02", templateTitle: "Cédula de Mesa de Servicios, Escalamiento y Resolución de Incidentes", expectedArtifacts: "Sistema ITSM / Mesa de Ayuda, Matriz de priorización, Reportes de tiempos de respuesta (MTTR)", metricLabel: "Porcentaje de incidentes resueltos dentro de los tiempos acordados en SLA (%)" },
            { id: "DSS03", name: "Gestionar los problemas.", principle: "Principio 3 de Gobierno: Prevención de recurrencia y causa raíz", purpose: "Identificar y clasificar problemas y sus causas raíz para evitar la recurrencia de incidentes.", practices: ["DSS03.01 Identificar y clasificar problemas", "DSS03.02 Investigar y diagnosticar causa raíz", "DSS03.04 Resolver y cerrar problemas"], templateCode: "CED-DSS-DSS03", templateTitle: "Cédula de Análisis de Causa Raíz (RCA) y Base de Errores Conocidos", expectedArtifacts: "Informes de Análisis de Causa Raíz (RCA), Base de Errores Conocidos (KEDB), Registro de problemas", metricLabel: "Porcentaje de incidentes recurrentes con análisis de causa raíz documentado (%)" },
            { id: "DSS04", name: "Gestionar la continuidad.", principle: "Principio 6 de Gobierno: Resiliencia y continuidad del negocio", purpose: "Establecer y mantener un plan BCP/DRP para responder ante disrupciones críticas del negocio.", practices: ["DSS04.01 Definir política y objetivos de continuidad", "DSS04.03 Desarrollar e implementar plan BCP/DRP", "DSS04.04 Ejercitar, probar y revisar el plan"], templateCode: "CED-DSS-DSS04", templateTitle: "Cédula de Continuidad del Negocio (BCP) y Recuperación ante Desastres (DRP)", expectedArtifacts: "Análisis de Impacto BIA, Planes BCP y DRP vigentes, Actas de simulacros y pruebas de restauración", metricLabel: "Porcentaje de sistemas críticos con pruebas DRP exitosas dentro de RTO/RPO (%)" },
            { id: "DSS05", name: "Gestionar los servicios de seguridad.", principle: "Principio 2 de Gobierno: Protección técnica y control de accesos", purpose: "Proteger la información empresarial mediante controles de red, malware, identidad y acceso lógico.", practices: ["DSS05.01 Proteger contra malware", "DSS05.02 Gestionar seguridad de red y conectividad", "DSS05.04 Gestionar identidad y acceso lógico"], templateCode: "CED-DSS-DSS05", templateTitle: "Cédula de Seguridad Perimetral, Antimalware y Control de Accesos (IAM)", expectedArtifacts: "Política de Control de Accesos, Revisión de cuentas privilegiadas, Reglas Firewall/EDR/MFA", metricLabel: "Porcentaje de cuentas privilegiadas y accesos remotos protegidos con MFA y revisión (%)" },
            { id: "DSS06", name: "Gestionar los controles de procesos de negocio.", principle: "Principio 6 de Gobierno: Controles integrados de extremo a extremo", purpose: "Definir y mantener controles apropiados sobre los procesos de negocio automatizados y trazabilidad.", practices: ["DSS06.01 Alinear actividades de control en procesos", "DSS06.03 Gestionar roles y privilegios de acceso", "DSS06.06 Asegurar trazabilidad de información"], templateCode: "CED-DSS-DSS06", templateTitle: "Cédula de Controles de Aplicación, Integridad Transaccional y Pistas de Auditoría", expectedArtifacts: "Matriz de controles aplicativos (entrada/procesamiento/salida), Logs de auditoría transaccional", metricLabel: "Porcentaje de procesos críticos de negocio con pistas de auditoría inalterables (%)" }
          ]
        },
        {
          code: "MEA",
          num: 5,
          title: "MEA – Monitorizar, Evaluar y Valorar",
          count: 4,
          badgeColor: "bg-purple-600",
          description: "Se encarga de supervisar el desempeño de TI, evaluar los controles internos y verificar el cumplimiento de requisitos.",
          objectives: [
            { id: "MEA01", name: "Gestionar la monitorización del rendimiento y la conformidad.", principle: "Principio 4 de Gobierno: Supervisión del desempeño mediante métricas", purpose: "Recopilar, validar y evaluar métricas KPI/KGI de desempeño y conformidad respecto a objetivos.", practices: ["MEA01.01 Establecer enfoque de monitoreo", "MEA01.03 Recopilar y procesar datos de desempeño", "MEA01.04 Analizar e informar métricas"], templateCode: "CED-MEA-MEA01", templateTitle: "Cédula de Indicadores de Desempeño (KPI/KGI) y Tablero de Control TI", expectedArtifacts: "Definición de métricas KPI/KGI, Informes periódicos de desempeño y acciones correctivas", metricLabel: "Porcentaje de procesos de TI monitoreados con indicadores KPI/KGI vigentes (%)" },
            { id: "MEA02", name: "Gestionar el sistema de control interno.", principle: "Principio 4 de Gobierno: Aseguramiento continuo del control interno", purpose: "Supervisar continuamente el entorno de control interno de TI y remediar deficiencias de control.", practices: ["MEA02.01 Monitorear controles internos", "MEA02.02 Revisar eficacia de controles de negocio", "MEA02.04 Identificar y reportar deficiencias"], templateCode: "CED-MEA-MEA02", templateTitle: "Cédula de Evaluación de Eficacia del Sistema de Control Interno TI", expectedArtifacts: "Matriz de Controles Internos de TI, Autoevaluaciones de control, Seguimiento de hallazgos", metricLabel: "Porcentaje de controles internos clave evaluados como eficaces (%)" },
            { id: "MEA03", name: "Gestionar el cumplimiento de los requisitos externos.", principle: "Principio 5 de Gobierno: Cumplimiento normativo, legal y contractual", purpose: "Asegurar que la empresa cumple con todas las leyes, regulaciones y requisitos contractuales externos.", practices: ["MEA03.01 Identificar requisitos legales externos", "MEA03.03 Confirmar cumplimiento normativo", "MEA03.04 Obtener aseguramiento de cumplimiento"], templateCode: "CED-MEA-MEA03", templateTitle: "Cédula de Cumplimiento Legal, Regulatorio (LOPDP / Normativa Sectorial)", expectedArtifacts: "Matriz de Obligaciones Legales y Regulatorias, Evidencias de cumplimiento LOPDP/Organismos", metricLabel: "Porcentaje de requisitos legales y regulatorios aplicables a TI cumplidos sin sanciones (%)" },
            { id: "MEA04", name: "Gestionar el aseguramiento.", principle: "Principio 4 de Gobierno: Revisión independiente y aseguramiento", purpose: "Planificar, delimitar y ejecutar iniciativas de aseguramiento e independencia de auditoría.", practices: ["MEA04.01 Asegurar independencia del evaluador", "MEA04.03 Planificar iniciativas de aseguramiento", "MEA04.07 Proporcionar informe de aseguramiento"], templateCode: "CED-MEA-MEA04", templateTitle: "Cédula de Planificación de Aseguramiento Independiente y Cierre de Auditoría", expectedArtifacts: "Plan Anual de Auditoría / Aseguramiento, Declaración de independencia, Informes de cierre", metricLabel: "Porcentaje de recomendaciones de auditorías previas implementadas y verificadas (%)" }
          ]
        }
      ];

      // Lista plana ordenada del 1 al 40 (EDM01 .. MEA04)
      const FLAT_40_OBJECTIVES = [];
      COBIT_DOMAINS.forEach(dom => {
        dom.objectives.forEach(obj => {
          FLAT_40_OBJECTIVES.push({
            ...obj,
            index: FLAT_40_OBJECTIVES.length,
            domainCode: dom.code,
            domainTitle: dom.title,
            badgeColor: dom.badgeColor
          });
        });
      });
      const ALL_COBIT_OBJECTIVES = FLAT_40_OBJECTIVES.map(o => ({...o}));
      const ALL_OBJECTIVES_BY_DOMAIN = Object.fromEntries(COBIT_DOMAINS.map(d => [d.code, d.objectives.slice()]));
      const SUGGESTED_SMALL = ["EDM01","EDM03","EDM05","APO01","APO07","APO09","APO12","APO13","BAI06","BAI10","DSS01","DSS02","DSS04","DSS05","MEA01","MEA03"];
      const SUGGESTED_MEDIUM = [...SUGGESTED_SMALL,"EDM02","EDM04","APO02","APO03","APO06","APO08","APO10","APO11","BAI01","BAI03","BAI07","DSS03","DSS06","MEA02","MEA04"];
      function suggestedScope(size) {
        if (size === "Micro" || size === "Pequeña") return SUGGESTED_SMALL.slice();
        if (size === "Mediana") return SUGGESTED_MEDIUM.slice();
        return ALL_COBIT_OBJECTIVES.map(o => o.id);
      }
      // Propuesta académica editable: los principios son transversales, los objetivos se priorizan.
      const SCOPE_SECTORS={
        "Educación":["APO07","APO08","APO14","DSS04","DSS05"],
        "Gobierno y administración pública":["EDM05","APO01","APO12","MEA03","MEA04"],
        "Industria y manufactura":["BAI04","BAI09","DSS01","DSS04","DSS05"],
        "Servicios financieros":["EDM03","APO12","APO13","DSS04","DSS05","MEA03"],
        "Salud":["APO13","APO14","BAI04","DSS04","DSS05","MEA03"],
        "Comercio":["APO09","APO14","BAI04","DSS01","DSS02","DSS05"],
        "Tecnología y telecomunicaciones":["APO03","APO04","BAI04","BAI06","BAI10","DSS04","DSS05"],
        "Servicios profesionales":["APO07","APO08","APO09","APO13","DSS05"],
        "Transporte y logística":["BAI04","BAI09","DSS01","DSS04","DSS05"],
        "Energía y recursos naturales":["EDM03","APO12","BAI04","DSS04","DSS05","MEA03"],
        "Agropecuario":["APO09","BAI09","DSS01","DSS04"],
        "Organización sin fines de lucro":["EDM05","APO06","APO07","MEA01","MEA03"]
      };
      const SCOPE_CORE=["EDM01","EDM03","APO12","APO13","BAI06","DSS01","DSS05","MEA03"];
      function scopeRecommendation(e){
        const base=suggestedScope(e.tamano||"Pequeña"),f=e.factoresAlcance||{};
        const weights=ALL_COBIT_OBJECTIVES.map(o=>({id:o.id,score:base.includes(o.id)?3:0,reasons:base.includes(o.id)?["Tamaño"]:[]}));
        const add=(ids,points,reason)=>weights.forEach(w=>{if(ids.includes(w.id)){w.score+=points;w.reasons.push(reason)}});
        add(SCOPE_CORE,100,"Cobertura de los cinco dominios");
        add(SCOPE_SECTORS[e.sector]||[],8,"Sector");
        if(e.tipo==="Pública")add(["EDM05","APO06","APO10","MEA03","MEA04"],6,"Entidad pública");
        if(e.modalidad==="Auditoría Externa")add(["APO09","MEA02","MEA03","MEA04"],4,"Auditoría externa");
        if(e.modalidad==="Auditoría Interna")add(["APO01","APO07","DSS01","MEA02"],4,"Auditoría interna");
        if(f.riesgo==="Alto")add(["EDM03","APO12","APO13","DSS04","DSS05","MEA02"],8,"Riesgo alto");
        if(f.rolTI==="Crítico"||f.rolTI==="Estratégico")add(["EDM02","APO02","APO03","BAI04","DSS04","APO14"],7,"TI crítica o estratégica");
        if(f.cumplimiento==="Alto")add(["EDM05","APO13","APO14","MEA02","MEA03","MEA04"],8,"Exigencia de cumplimiento alta");
        const extension=(f.riesgo==="Alto"||f.cumplimiento==="Alto")?(base.length<20?4:2):0;
        weights.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
        const ids=weights.slice(0,Math.min(40,base.length+extension)).map(w=>w.id);
        return {ids,weights};
      }
      function rbScopeInputs(){
        return {...state.entity,tamano:rbEl("ent-tamano")?.value||state.entity.tamano,sector:rbEl("ent-sector")?.value||state.entity.sector,
          factoresAlcance:{riesgo:rbEl("scope-risk")?.value||"Por evaluar",rolTI:rbEl("scope-ti")?.value||"Por evaluar",cumplimiento:rbEl("scope-compliance")?.value||"Por evaluar",justificacion:rbEl("scope-note")?.value||""}};
      }
      function applyObjectiveScope() {
        const selected = Array.isArray(state.scopeIds) && state.scopeIds.length ? new Set(state.scopeIds) : new Set(ALL_COBIT_OBJECTIVES.map(o => o.id));
        FLAT_40_OBJECTIVES.splice(0, FLAT_40_OBJECTIVES.length, ...ALL_COBIT_OBJECTIVES.filter(o => selected.has(o.id)).map((o,index) => ({...o,index})));
        COBIT_DOMAINS.forEach(dom => {dom.objectives = ALL_OBJECTIVES_BY_DOMAIN[dom.code].filter(o => selected.has(o.id));dom.count = dom.objectives.length;});
      }

      // -----------------------------------------------------------------------
      // MÓDULO ENCAPSULADO DE SUPABASE (SIN EXPONER CREDENCIALES EN LA INTERFAZ)
      // -----------------------------------------------------------------------
      // -----------------------------------------------------------------------
      // ESTADO GLOBAL DE LA APLICACIÓN
      // -----------------------------------------------------------------------
      const SESSION_STORAGE_KEY = "cobit2019_active_session_v1";

      let authSession = {
        authenticated: false,
        role: null, // "admin" | "auditor"
        user: "",
        displayName: "",
        cargo: ""
      };

      let state = {
        theme: "light",
        activeView: "sec1", // "sec1" | "sec2" | "obj" | "sec4"
        activeObjectiveId: "EDM01",
        openDomains: { EDM: true, APO: false, BAI: false, DSS: false, MEA: false },
        sec1Completed: false,
        scheduleValidated: false,
        actaPdfDownloaded: false,
        actaSigned: false,
        actaFile: null,
        entity: {
          ruc: "",
          nombre: "",
          tipo: "",
          sector: "",
          area: "",
          otraArea: "",
          gerente: "",
          cargo: "",
          email: "",
          alcance: "",
          modalidad: "Auditoría Interna",
          intUnidad: "",
          intLider: "",
          intCodigo: "",
          intMembers: [""],
          extFirma: "",
          extRuc: "",
          extLider: "",
          extRegistro: "",
          extContrato: "",
          extMembers: [""]
        },
        docs: {
          carta_encargo: { status: "pending", name: "", size: "", date: "", url: "" },
          estatutos: { status: "pending", name: "", size: "", date: "", url: "" },
        },
        schedule: {
          globalStart: "",
          globalEnd: "",
          workingDays: 0,
          phases: [
            { id: "PH-1", code: "FASE 1", name: "Planificación y Comprensión del Contexto", start: "", end: "" },
            { id: "PH-2", code: "FASE 2", name: "Evaluación del Diseño de Controles (APO / BAI)", start: "", end: "" },
            { id: "PH-3", code: "FASE 3", name: "Pruebas de Cumplimiento y Operación (DSS / MEA)", start: "", end: "" },
            { id: "PH-4", code: "FASE 4", name: "Informe Final, Dictamen y Plan de Acción", start: "", end: "" }
          ],
          activities: [],
          changelog: []
        },
        objectivesData: {}, // { EDM01: { completed, capability, compliance, effectiveness, metricValue, criteriaChecks, evidence, actionPlan, fileName, fileUrl, evidenceLinks }, ... }
        dictamen: {
          opinion: "Favorable con salvedades",
          conclusion: ""
        }
      };

      const ORIGINAL_AUDIT_STATE = JSON.parse(JSON.stringify(state));
      function suggestedDuration(size) { return ({Micro:1, "Pequeña":3, Mediana:9, Grande:12})[size] || 1; }
      function addCalendarMonths(start,months){
        const date=parseLocalISO(start),day=date.getDate();date.setDate(1);date.setMonth(date.getMonth()+months);
        date.setDate(Math.min(day,new Date(date.getFullYear(),date.getMonth()+1,0).getDate()));
        return formatLocalISO(date);
      }
      function suggestedEnd(start, months) {
        let end = addCalendarMonths(start,months);
        while (!isBusinessDay(end) && end > start) end = addCalDays(end,-1);
        const days = getBusinessDaysList(start,end); return days.length > 260 ? days[259] : end;
      }
      function updateEstimate() {
        const size = document.getElementById("welcome-size").value, target = document.getElementById("welcome-estimate");
        target.textContent = size ? `Plazo orientativo: ${suggestedDuration(size)} ${suggestedDuration(size) === 1 ? "mes" : "meses"}. Podrás ajustar las fechas y los objetivos según el alcance y los riesgos.` : "Los plazos y objetivos son sugerencias ajustables según el alcance y los riesgos de la auditoría.";
      }
      let auditSelectedThisSession = false;
      function renderScopeSelector(ids) {
        const host=rbEl("scope-objectives");host.replaceChildren();const selected=new Set(ids||state.scopeIds||ALL_COBIT_OBJECTIVES.map(o=>o.id));
        const {weights}=scopeRecommendation(rbScopeInputs());
        for(const w of weights){
          const o=ALL_COBIT_OBJECTIVES.find(x=>x.id===w.id),label=document.createElement("label"),input=document.createElement("input"),span=document.createElement("span");
          label.className="flex items-start gap-2 text-xs p-2 rounded-lg bg-slate-50 text-slate-900";input.type="checkbox";input.className="scope-checkbox mt-0.5";input.value=o.id;input.checked=selected.has(o.id);
          span.textContent=o.id+" · "+o.name+" — "+(w.score>=8?"Prioridad alta":w.score>=3?"Prioridad media":"Complementario")+(w.reasons.length?" ("+w.reasons.join("; ")+")":"");label.append(input,span);host.append(label);
        }
        updateScopeCount();
      }
      function updateScopeCount(){const n=document.querySelectorAll(".scope-checkbox:checked").length;rbEl("scope-count").textContent="("+n+" de 40)";}
      window.applySizeSuggestion=function(){if(!rbEl("ent-tamano").value){toast("Selecciona el tamaño de la organización.","warning");return;}renderScopeSelector(scopeRecommendation(rbScopeInputs()).ids);rbCacheInstitutional();};
      window.selectAllScope=function(){renderScopeSelector(ALL_COBIT_OBJECTIVES.map(o=>o.id));rbCacheInstitutional();};
      function updateEntityDuration() {
        const start=document.getElementById("ent-fecha-inicio").value,end=document.getElementById("ent-fecha-fin").value;
        const days=getBusinessDaysList(start,end),valid=!!start&&!!end&&end>=start;
        document.getElementById("entity-working-days").textContent=valid?`${days.length} días hábiles`:"—";
        document.getElementById("entity-working-weeks").textContent=valid?`${(days.length/5).toLocaleString("es-EC",{maximumFractionDigits:1})} equivalentes · ${calendarWeeks(days).length} calendario`:"—";
        const size=document.getElementById("ent-tamano").value;
        document.getElementById("size-advice").textContent=size?`Plazo orientativo para ${size.toLowerCase()}: ${suggestedDuration(size)} ${suggestedDuration(size)===1?"mes":"meses"}. Las fechas y los objetivos se ajustan según el alcance y los riesgos.`:"Los plazos y objetivos sugeridos son orientativos. El auditor debe ajustarlos al alcance, los riesgos y los recursos disponibles.";
      }
      window.applySuggestedDeadline = function () {
        const size = document.getElementById("ent-tamano").value, start = document.getElementById("ent-fecha-inicio").value;
        if (!size || !start || !isBusinessDay(start)) { toast("Selecciona un tamaño y una fecha de inicio hábil.", "warning"); return; }
        const end = document.getElementById("ent-fecha-fin");
        end.min = start; end.max = addCalendarMonths(start,12); end.value = suggestedEnd(start, suggestedDuration(size));
        updateEntityDuration();rbCacheInstitutional();
        toast("Plazo orientativo aplicado. Guarda los datos para confirmar el período.", "info");
      };

      let radarChartInstance = null;
      let complianceChartInstance = null;
      let tourIndex = 0;
      let draggedActivityId = null;

      const TOUR_STEPS = [
        { target: "tour-step-header", title: "1. Barra Ejecutiva COBIT® 2019", desc: "Supervisa el avance de los objetivos seleccionados, verifica el estado de conexión con Supabase y accede al Manual o al Modo Oscuro." },
        { target: "form-sec-1", title: "2. Bloque A: Datos Institucionales", desc: "Completa el RUC (13 dígitos), área auditada, fechas hábiles, integrantes del equipo auditor y los documentos iniciales." },
        { target: "nav-btn-sec2", title: "3. Bloque A: Cronograma Scrum & Gantt", desc: "Define fases y actividades (mínimo 1 por semana), arrastra tarjetas en el tablero Scrum, valida, descarga el PDF con Gantt y Scrum y súbelo firmado." },
        { target: "cobit-domains-accordion", title: "4. Bloque B: Objetivos seleccionados", desc: "Consulta los objetivos incluidos en el alcance. Cada uno tiene su propia cédula y se desbloquea secuencialmente." },
        { target: "nav-btn-sec4", title: "5. Bloque A: Resultados y 2 Reportes PDF", desc: "Analiza los gráficos Chart.js por dominio, emite el dictamen final y descarga los 2 reportes ejecutivos en PDF." }
      ];

      // -----------------------------------------------------------------------
      // UTILIDADES DE FECHAS HÁBILES
      // -----------------------------------------------------------------------
      function todayLocalISO() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      }

      function parseLocalISO(iso) {
        const [y, m, d] = iso.split("-").map(Number);
        return new Date(y, m - 1, d, 12, 0, 0, 0);
      }

      function formatLocalISO(dt) {
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      }

      function addCalDays(iso, days) {
        const d = parseLocalISO(iso);
        d.setDate(d.getDate() + days);
        return formatLocalISO(d);
      }

      function isBusinessDay(iso) {
        if (!iso) return false;
        const day = parseLocalISO(iso).getDay();
        if (day === 0 || day === 6) return false;
        if (FERIADOS_EC[iso] || extraHoliday(iso)) return false;
        return true;
      }

      function nextBusinessDay(iso) {
        let curr = iso;
        let guard = 0;
        while (!isBusinessDay(curr) && guard < 30) {
          curr = addCalDays(curr, 1);
          guard++;
        }
        return curr;
      }

      function addBusinessDays(startIso, count) {
        let curr = startIso;
        const step = count >= 0 ? 1 : -1;
        let rem = Math.abs(count);
        let guard = 0;
        while (rem > 0 && guard < 1000) {
          curr = addCalDays(curr, step);
          if (isBusinessDay(curr)) rem--;
          guard++;
        }
        return nextBusinessDay(curr);
      }

      function getBusinessDaysList(startIso, endIso) {
        if (!startIso || !endIso || endIso < startIso) return [];
        const res = [];
        let curr = parseLocalISO(startIso);
        const end = parseLocalISO(endIso);
        while (curr <= end) {
          const s = formatLocalISO(curr);
          if (isBusinessDay(s)) res.push(s);
          curr.setDate(curr.getDate() + 1);
        }
        return res;
      }

      // Agrupación por semana calendario (lunes a domingo), sin desplazar días
      // cuando hay festivos o una semana parcial.
      function calendarWeeks(days){
        const groups=[];
        for(const d of days){
          const weekday=parseLocalISO(d).getDay(),monday=addCalDays(d,-((weekday+6)%7));
          let w=groups[groups.length-1];
          if(!w||w.monday!==monday){w={num:groups.length+1,monday,days:[]};groups.push(w);}
          w.days.push(d);
        }
        return groups.map(w=>({...w,range:w.days[0].slice(5)+" al "+w.days[w.days.length-1].slice(5)}));
      }
      // -----------------------------------------------------------------------
      // PERSISTENCIA Y NOTIFICACIONES
      // -----------------------------------------------------------------------
      function toast(msg, type = "info") {
        try {
          const box = document.getElementById("toast-container");
          if (!box) return;
          const styles = {
            success: "bg-emerald-600 text-white",
            error: "bg-rose-600 text-white",
            warning: "bg-amber-500 text-slate-950",
            info: "bg-slate-800 text-white dark:bg-indigo-600"
          };
          const div = document.createElement("div");
          div.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-xs font-semibold transition-all ${styles[type] || styles.info}`;
          div.textContent = msg;
          box.appendChild(div);
          setTimeout(() => {
            div.style.opacity = "0";
            setTimeout(() => div.remove(), 250);
          }, 3600);
        } catch (e) {
          console.error(e);
        }
      }

      // -----------------------------------------------------------------------
      // LÓGICA SECUENCIAL DE LOS 40 OBJETIVOS Y BARRA LATERAL IZQUIERDA
      // -----------------------------------------------------------------------
      function getCompletedObjectivesCount() {
        return FLAT_40_OBJECTIVES.filter(o => state.objectivesData[o.id] && state.objectivesData[o.id].completed).length;
      }

      function getFirstActiveOrLastObjectiveId() {
        const pending = FLAT_40_OBJECTIVES.find(o => !(state.objectivesData[o.id] && state.objectivesData[o.id].completed));
        return pending ? pending.id : (FLAT_40_OBJECTIVES.at(-1)?.id || "EDM01");
      }
      window.startEvaluation = function () { window.navigateToObjective(getFirstActiveOrLastObjectiveId()); };

      function getObjectiveStatus(objId) {
        if (!auditSelectedThisSession || !state.sec1Completed || !state.actaSigned) return "locked";
        if (state.objectivesData[objId] && state.objectivesData[objId].completed) return "completed";
        const idx = FLAT_40_OBJECTIVES.findIndex(o => o.id === objId);
        if (idx === 0) return "unlocked";
        if (idx > 0) {
          const prevId = FLAT_40_OBJECTIVES[idx - 1].id;
          if (state.objectivesData[prevId] && state.objectivesData[prevId].completed) return "unlocked";
        }
        return "locked";
      }

      window.toggleDomainAccordion = function (domCode) {
        state.openDomains[domCode] = !state.openDomains[domCode];
        renderLeftSidebar();
      };

      function renderLeftSidebar() {
        try {
          const doneCount = getCompletedObjectivesCount();
          const counterEl = document.getElementById("sidebar-obj-counter");
          if (counterEl) counterEl.textContent = `${doneCount}/${FLAT_40_OBJECTIVES.length}`;

          const gkBanner = document.getElementById("gatekeeper-banner");
          const gkIcon = document.getElementById("gatekeeper-icon");
          const gkTitle = document.getElementById("gatekeeper-title");
          const gkText = document.getElementById("gatekeeper-text");

          if (gkBanner && gkIcon && gkTitle && gkText) {
            if (!auditSelectedThisSession) {
              gkBanner.className = "p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70";
              gkIcon.className = "fa-solid fa-lock text-amber-600";
              gkTitle.className = "text-amber-800 dark:text-amber-300";
              gkTitle.textContent = "Selecciona una auditoría";
              gkText.className = "text-[11px] text-amber-700 dark:text-amber-400 mt-1 leading-relaxed";
              gkText.textContent = "Crea una auditoría en Bienvenida o abre una guardada para continuar.";
            } else if (state.sec1Completed && state.actaSigned) {
              gkBanner.className = "p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70";
              gkIcon.className = "fa-solid fa-unlock text-emerald-600";
              gkTitle.className = "text-emerald-800 dark:text-emerald-300";
              gkTitle.textContent = "Auditoría Habilitada";
              gkText.className = "text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 leading-relaxed";
              gkText.textContent = `Evaluación secuencial activa (${doneCount}/${FLAT_40_OBJECTIVES.length} objetivos completados).`;
            } else if (state.sec1Completed) {
              gkBanner.className = "p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70";
              gkIcon.className = "fa-solid fa-file-signature text-indigo-600";
              gkTitle.className = "text-indigo-800 dark:text-indigo-300";
              gkTitle.textContent = "Cronograma y Firma Pendientes";
              gkText.className = "text-[11px] text-indigo-700 dark:text-indigo-400 mt-1 leading-relaxed";
              gkText.textContent = "Valide el cronograma, descargue el PDF y súbalo firmado para habilitar EDM01.";
            } else {
              gkBanner.className = "p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70";
              gkIcon.className = "fa-solid fa-lock";
              gkTitle.textContent = "Datos institucionales pendientes";
              gkText.textContent = "Complete la ficha institucional y el acta firmada para habilitar los objetivos seleccionados de COBIT 2019.";
            }
          }

          // Estilos botones Bloque A
          const btn1 = document.getElementById("nav-btn-sec1");
          const bdg1 = document.getElementById("nav-badge-sec1");
          const btn2 = document.getElementById("nav-btn-sec2");
          const bdg2 = document.getElementById("nav-badge-sec2");
          const btn4 = document.getElementById("nav-btn-sec4");
          const bdg4 = document.getElementById("nav-badge-sec4");

          const activeCls = "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition bg-indigo-600 text-white shadow-xs";
          const normalCls = "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800";
          const lockedCls = "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition text-slate-400 dark:text-slate-500 opacity-75 cursor-not-allowed";

          const btnWelcome = document.getElementById("nav-btn-welcome"), bdgWelcome = document.getElementById("nav-badge-welcome");
          if (btnWelcome && bdgWelcome) {
            btnWelcome.className = state.activeView === "welcome" ? activeCls : normalCls;
            bdgWelcome.textContent = state.activeView === "welcome" ? "ACTIVA" : "";
            if (state.activeView === "welcome") btnWelcome.setAttribute("aria-current", "page"); else btnWelcome.removeAttribute("aria-current");
          }
          if (btn1 && bdg1) {
            btn1.disabled = !auditSelectedThisSession;
            btn1.className = !auditSelectedThisSession ? lockedCls : (state.activeView === "sec1" ? activeCls : normalCls);
            bdg1.innerHTML = !auditSelectedThisSession ? `<i class="fa-solid fa-lock text-xs"></i>` : (state.activeView === "sec1" ? "ACTIVA" : (state.sec1Completed ? `<i class="fa-solid fa-circle-check text-emerald-500"></i>` : ""));
          }
          if (btn2 && bdg2) {
            if (!auditSelectedThisSession || !state.sec1Completed) {
              btn2.className = lockedCls;
              bdg2.innerHTML = `<i class="fa-solid fa-lock text-xs"></i>`;
            } else {
              btn2.className = state.activeView === "sec2" ? activeCls : normalCls;
              bdg2.innerHTML = state.activeView === "sec2" ? "ACTIVA" : (state.actaSigned ? `<i class="fa-solid fa-circle-check text-emerald-500"></i>` : `<i class="fa-solid fa-unlock text-indigo-500"></i>`);
            }
          }
          const btn3 = document.getElementById("nav-btn-sec3"), bdg3 = document.getElementById("nav-badge-sec3");
          if (btn3 && bdg3) { btn3.className = (!auditSelectedThisSession || !state.sec1Completed || !state.actaSigned) ? lockedCls : (state.activeView === "sec3" ? activeCls : normalCls); bdg3.textContent = state.activeView === "sec3" && auditSelectedThisSession ? "ACTIVA" : ((!auditSelectedThisSession || !state.sec1Completed || !state.actaSigned) ? "🔒" : ""); }
          if (btn4 && bdg4) {
            if (!auditSelectedThisSession || !state.sec1Completed || !state.actaSigned) {
              btn4.className = lockedCls;
              bdg4.innerHTML = `<i class="fa-solid fa-lock text-xs"></i>`;
            } else {
              btn4.className = state.activeView === "sec4" ? activeCls : normalCls;
              bdg4.innerHTML = state.activeView === "sec4" ? "ACTIVA" : `<i class="fa-solid fa-chart-pie text-indigo-500"></i>`;
            }
          }

          // Renderizar Acordeones de los 5 Dominios y 40 Objetivos
          const accContainer = document.getElementById("cobit-domains-accordion");
          if (!accContainer) return;

          accContainer.innerHTML = COBIT_DOMAINS.filter(dom => dom.objectives.length).map(dom => {
            const isOpen = Boolean(state.openDomains[dom.code]);
            const domDone = dom.objectives.filter(o => state.objectivesData[o.id] && state.objectivesData[o.id].completed).length;

            return `
              <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 overflow-hidden">
                <button type="button" onclick="window.toggleDomainAccordion('${dom.code}')" class="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white ${dom.badgeColor} shrink-0">${dom.num}. ${dom.code}</span>
                    <span class="text-xs font-bold truncate">${dom.title.split("–")[1] ? dom.title.split("–")[1].trim() : dom.title}</span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="text-[10px] font-mono font-bold text-slate-500">${domDone}/${dom.count}</span>
                    <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}"></i>
                  </div>
                </button>

                ${isOpen ? `
                  <div class="px-2.5 pb-2.5 pt-1 space-y-1.5 border-t border-slate-200/70 dark:border-slate-800">
                    <p class="text-[10px] text-slate-500 dark:text-slate-400 leading-snug px-1 py-1">${dom.description}</p>
                    ${dom.objectives.map(obj => {
                      const st = getObjectiveStatus(obj.id);
                      const isCurrent = state.activeView === "obj" && state.activeObjectiveId === obj.id;
                      if (st === "locked") {
                        return `
                          <button type="button" onclick="window.navigateToObjective('${obj.id}')" class="w-full p-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 text-left opacity-65 hover:opacity-85 transition">
                            <div class="flex items-center justify-between gap-1">
                              <span class="font-mono text-[11px] font-bold text-slate-500"><i class="fa-solid fa-lock mr-1 text-[10px]"></i>${obj.id}</span>
                              <span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-500">BLOQUEADO</span>
                            </div>
                            <p class="text-[11px] text-slate-500 truncate mt-0.5">${obj.name}</p>
                            <p class="text-[9px] font-bold text-rose-500/90 mt-0.5">BLOQUEADO HASTA COMPLETAR EL ANTERIOR</p>
                          </button>
                        `;
                      }
                      const isDone = st === "completed";
                      return `
                        <button type="button" onclick="window.navigateToObjective('${obj.id}')" class="w-full p-2 rounded-lg border text-left transition ${isCurrent ? "border-indigo-600 bg-indigo-600 text-white shadow-xs" : isDone ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 hover:bg-emerald-100/60" : "border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 hover:bg-indigo-50/50"}">
                          <div class="flex items-center justify-between gap-1">
                            <span class="font-mono text-[11px] font-bold ${isCurrent ? "text-white" : isDone ? "text-emerald-700 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"}">${obj.id}</span>
                            <span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${isCurrent ? "bg-white/20 text-white" : isDone ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"}">
                              ${isDone ? "COMPLETADO ✓" : "DISPONIBLE"}
                            </span>
                          </div>
                          <p class="text-[11px] font-medium truncate mt-0.5 ${isCurrent ? "text-indigo-50" : "text-slate-700 dark:text-slate-200"}">${obj.name}</p>
                        </button>
                      `;
                    }).join("")}
                  </div>
                ` : ""}
              </div>
            `;
          }).join("");
        } catch (err) {
          console.error(err);
        }
      }

      // -----------------------------------------------------------------------
      // VISTA DEDICADA PARA CADA UNO DE LOS 40 OBJETIVOS (PLANTILLA PROPIA + EVIDENCIAS/ENLACES)
      // -----------------------------------------------------------------------
      function objectiveEscape(value) {return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
      function objectiveSafeUrl(value){try{const parsed=new URL(String(value||""));return parsed.protocol==="http:"||parsed.protocol==="https:"?parsed.href:"";}catch(_){return "";}}
      function practiceHelp(practice, meta) {
        const name=practice.replace(/^\S+\s+/, ""), v=name.toLowerCase();
        let prompt="Comprueba cómo se realiza y quién es responsable de esta actividad";
        if (/evalu|analiz|valor/.test(v)) prompt="Revisa los criterios utilizados, los resultados del análisis y quién los aprueba";
        else if (/monitore|supervis|medir|medici/.test(v)) prompt="Revisa indicadores, reportes periódicos y cómo se actúa ante desviaciones";
        else if (/defin|establec|planific|diseñ/.test(v)) prompt="Revisa si existe una definición o plan vigente, con responsables y aprobación";
        else if (/implement|ejecut|gestion|administr/.test(v)) prompt="Revisa los procedimientos y registros que demuestren que la actividad se ejecuta";
        else if (/comunic|inform|report/.test(v)) prompt="Revisa qué se comunica, a quién, con qué frecuencia y qué registros quedan";
        return `${prompt} para «${name}». Referencias posibles para este objetivo: ${meta.expectedArtifacts}.`;
      }
      function objectiveSuggestedStatus(values) {
        if (!values.length || values.some(v => !v)) return "";
        const applicable=values.filter(v=>v!=="N/A");
        if (!applicable.length) return "No Aplica Justificado";
        if (applicable.every(v=>v==="Cumple")) return "Cumple Totalmente";
        if (applicable.every(v=>v==="No Cumple")) return "No Cumple / Brecha Crítica";
        return "Cumple Parcialmente";
      }
      function objectiveStatusLabel(value){return value==="No Cumple / Brecha Crítica"?"No cumple":value==="No Aplica Justificado"?"No aplica":value;}
      function objectivePractices(meta, saved) {return meta.practices.concat(Array.isArray(saved.extraPractices)?saved.extraPractices:[]);}
      function objectiveValidationSignature(id,d){const meta=FLAT_40_OBJECTIVES.find(o=>o.id===id);if(!meta||!d)return "";const keys=["criteriaChecks","criteriaReasons","extraPractices","statusMode","compliance","globalReason","capability","effectiveness","metricValue","interviewName","interviewRole","evidence","finding","recommendation","priority","rootCause","actionPlan","actionOwner","actionRole","targetDate","evidenceFiles","evidenceLinks"];const content={id,points:objectivePractices(meta,d),entity:state.entity,start:state.schedule.globalStart,end:state.schedule.globalEnd};keys.forEach(k=>content[k]=d[k]??null);return JSON.stringify(content);}
      function objectivePendingInput(){const point=document.getElementById("obj-extra-check"),label=document.getElementById("obj-link-label"),url=document.getElementById("obj-link-url");if(point&&point.value.trim())return {id:"obj-extra-check",message:"Agrega o borra el punto de verificación que escribiste."};if((label&&label.value.trim())||(url&&url.value.trim()))return {id:"obj-link-url",message:"Agrega o limpia el enlace de evidencia pendiente."};return null;}
      let objectiveFileBusy=false, objectivePackageBusy=false, objectiveValidationBusy=false;
      function updateObjectiveValidationUi(){const d=state.objectivesData[state.activeObjectiveId],download=document.getElementById("obj-download-btn"),next=document.getElementById("obj-continue-btn"),validate=document.getElementById("obj-validate-btn"),msg=document.getElementById("obj-validation-message");if(!download||!next||!validate||!msg)return;const pending=objectivePendingInput(),valid=!!(d&&d.validatedSignature&&d.validatedSignature===objectiveValidationSignature(state.activeObjectiveId,d)&&!pending),busy=objectiveFileBusy||objectivePackageBusy||objectiveValidationBusy;download.disabled=!valid||busy;next.disabled=!valid||busy;validate.disabled=busy;msg.textContent=objectiveFileBusy?"Guardando archivos de evidencia…":objectivePackageBusy?"Preparando PDF y paquete de evidencias…":objectiveValidationBusy?"Comprobando la información…":pending?pending.message:valid?"Información validada. Ya puedes descargar el PDF y continuar.":"Valida la información para habilitar la descarga y la continuación. Si haces cambios, vuelve a validar.";}
      function renderObjectiveDedicatedView(objId) {
        try {
          const meta = FLAT_40_OBJECTIVES.find(o => o.id === objId);
          if (!meta) return;

          const existingObjective = state.objectivesData[objId];
          const saved = existingObjective || {
            completed: false,
            capability: "",
            compliance: "",
            statusMode: "auto",
            effectiveness: 50,
            metricValue: "",
            criteriaChecks: meta.practices.map(() => ""),
            evidence: "",
            actionPlan: "",
            fileName: "",
            fileUrl: "",
            evidenceLinks: []
          };

          if (!Array.isArray(saved.extraPractices)) saved.extraPractices = [];
          const points = objectivePractices(meta,saved);
          if (!Array.isArray(saved.criteriaChecks)) saved.criteriaChecks = [];
          saved.criteriaChecks = points.map((_,i) => saved.criteriaChecks[i] || (saved.completed ? "Cumple" : ""));
          if (saved.statusMode !== "auto" && saved.statusMode !== "manual") saved.statusMode = existingObjective ? "manual" : "auto";
          if (saved.statusMode === "auto") saved.compliance = objectiveSuggestedStatus(saved.criteriaChecks);
          if (!Array.isArray(saved.evidenceLinks)) {
            saved.evidenceLinks = [];
          }
          if (!Array.isArray(saved.evidenceFiles)) saved.evidenceFiles = saved.fileName ? [{id:"legacy",name:saved.fileName,url:saved.fileUrl || "",local:!!saved.fileLocal}] : [];
          if (!Array.isArray(saved.criteriaReasons)) saved.criteriaReasons = [];
          state.objectivesData[objId] = saved;

          const doneCount = getCompletedObjectivesCount();
          const pct = ((doneCount / FLAT_40_OBJECTIVES.length) * 100).toFixed(1);
          const prevMeta = meta.index > 0 ? FLAT_40_OBJECTIVES[meta.index - 1] : null;
          const nextMeta = meta.index < FLAT_40_OBJECTIVES.length - 1 ? FLAT_40_OBJECTIVES[meta.index + 1] : null;

          const container = document.getElementById("objective-detail-container");
          container.innerHTML = `
            <!-- Encabezado con Cédula Propia y Progreso Global -->
            <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-white ${meta.badgeColor}">${meta.domainTitle}</span>
                  <span class="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-800 text-white dark:bg-slate-700">${meta.templateCode}</span>
                  <span class="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400">Objetivo ${meta.index + 1} de ${FLAT_40_OBJECTIVES.length} — ${pct}% completado</span>
                  ${saved.completed ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Completado ✓</span>` : `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">En Evaluación</span>`}
                </div>
                <h1 class="text-lg sm:text-xl font-extrabold mt-1">
                  <span class="font-mono text-indigo-600 dark:text-indigo-400">${meta.id}</span> — ${meta.name}
                </h1>
                <p class="text-xs font-semibold text-slate-600 dark:text-slate-300">${meta.templateTitle}</p>
              </div>

              ${prevMeta ? `
                <button type="button" onclick="window.navigateToObjective('${prevMeta.id}')" class="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition shrink-0">
                  <i class="fa-solid fa-arrow-left"></i>
                  <span>Anterior (${prevMeta.id})</span>
                </button>
              ` : ""}
            </div>

            <!-- Ficha Normativa Automática Específica del Objetivo -->
            <div class="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 space-y-2.5">
              <div class="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <i class="fa-solid fa-compass"></i>
                <span>${meta.principle}</span>
              </div>
              <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong>Propósito Oficial COBIT® 2019:</strong> ${meta.purpose}
              </p>
              <div class="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-indigo-200/70 dark:border-indigo-800/60 text-[11px]">
                <span class="font-bold text-indigo-700 dark:text-indigo-300"><i class="fa-solid fa-file-contract mr-1"></i> Artefactos / Documentos Esperados en esta Cédula:</span>
                <span class="text-slate-600 dark:text-slate-300 ml-1">${meta.expectedArtifacts}</span>
              </div>
            </div>

            <!-- Ficha de evaluación adaptada a los objetivos COBIT 2019 -->
            <form id="form-objective-eval" class="objective-form" onsubmit="window.validateObjective(event, '${meta.id}')">
              <div class="obj-grid">
                <section class="obj-panel" aria-labelledby="obj-points-title">
                  <div class="obj-title-row"><h2 class="obj-section-title" id="obj-points-title">1 · Puntos de verificación</h2><span class="obj-count" id="obj-points-count">0 / ${points.length} valorados</span></div>
                  <p class="obj-section-sub">Marca la casilla cuando el punto cumple; también puedes elegir Parcial, No cumple o No aplica en la lista. Valora cada punto antes de completar la ficha.</p>
                  <div class="obj-checks">
                    ${points.map((prac,pIdx) => `
                      <div class="obj-check">
                        <div class="obj-check-top"><input type="checkbox" id="obj-check-${pIdx}" data-check-index="${pIdx}" aria-label="Marcar como cumple: ${objectiveEscape(prac)}" ${saved.criteriaChecks[pIdx] === "Cumple" ? "checked" : ""}><label class="obj-check-title" for="obj-check-${pIdx}">${objectiveEscape(prac)}${pIdx >= meta.practices.length ? ' <span class="obj-hint">· Punto añadido</span>' : ''}</label></div>
                        <p class="obj-check-help">${objectiveEscape(pIdx < meta.practices.length ? practiceHelp(prac,meta) : 'Revisa cómo se realiza este punto adicional y registra los documentos o entrevistas que sustentan tu valoración.')}</p>
                        <div class="obj-check-controls"><label for="obj-prac-${pIdx}">Valoración<select id="obj-prac-${pIdx}" data-prac-idx="${pIdx}" class="obj-practice-select"><option value="" ${!saved.criteriaChecks[pIdx] ? 'selected' : ''}>Pendiente de valorar</option><option value="Cumple" ${saved.criteriaChecks[pIdx] === 'Cumple' ? 'selected' : ''}>Cumple</option><option value="Parcial" ${saved.criteriaChecks[pIdx] === 'Parcial' ? 'selected' : ''}>Parcial</option><option value="No Cumple" ${saved.criteriaChecks[pIdx] === 'No Cumple' ? 'selected' : ''}>No cumple</option><option value="N/A" ${saved.criteriaChecks[pIdx] === 'N/A' ? 'selected' : ''}>No aplica</option></select></label>${pIdx >= meta.practices.length ? `<button type="button" class="obj-remove" data-remove-point="${pIdx}" aria-label="Quitar punto adicional">Quitar</button>` : ''}</div>
                        <div class="obj-status-reason" data-reason-wrap="${pIdx}" ${saved.criteriaChecks[pIdx] === 'N/A' ? '' : 'hidden'}><div class="obj-field"><label for="reason-${pIdx}">Justificación de No aplica <span class="obj-required">*</span></label><textarea id="reason-${pIdx}" data-reason-idx="${pIdx}" class="obj-practice-reason" rows="2" placeholder="Explica por qué no corresponde y qué respalda esa decisión.">${objectiveEscape(saved.criteriaReasons[pIdx] || '')}</textarea></div></div>
                      </div>
                    `).join('')}
                  </div>
                  <div class="obj-add"><input id="obj-extra-check" maxlength="300" placeholder="Escribe un punto adicional de verificación" aria-label="Nuevo punto de verificación"><button type="button" class="obj-btn" id="obj-add-point">＋ Agregar punto</button></div>
                  <div class="obj-row-actions"><button type="button" class="obj-btn" id="obj-mark-all">Marcar todos como cumple</button><button type="button" class="obj-btn" id="obj-clear-all">Limpiar valoraciones</button></div>
                </section>

                <section class="obj-panel soft obj-stack" aria-labelledby="obj-result-title">
                  <h2 class="obj-section-title" id="obj-result-title">2 · Resultado del objetivo</h2>
                  <div class="obj-field"><label for="obj-status-mode">Forma de asignar el estado</label><select id="obj-status-mode"><option value="auto" ${saved.statusMode === 'auto' ? 'selected' : ''}>Automática · sugerencia de la ficha</option><option value="manual" ${saved.statusMode === 'manual' ? 'selected' : ''}>Manual · criterio del auditor</option></select><span class="obj-hint">La sugerencia simplifica las valoraciones y no sustituye la evaluación profesional COBIT.</span></div>
                  <div class="obj-field"><label for="obj-compliance">Estado global <span class="obj-required">*</span></label><select id="obj-compliance"><option value="" ${!saved.compliance ? 'selected' : ''}>Pendiente de valoración</option><option value="Cumple Totalmente" ${saved.compliance === 'Cumple Totalmente' ? 'selected' : ''}>Cumple totalmente</option><option value="Cumple Parcialmente" ${saved.compliance === 'Cumple Parcialmente' ? 'selected' : ''}>Cumple parcialmente</option><option value="No Cumple / Brecha Crítica" ${saved.compliance === 'No Cumple / Brecha Crítica' ? 'selected' : ''}>No cumple</option><option value="No Aplica Justificado" ${saved.compliance === 'No Aplica Justificado' ? 'selected' : ''}>No aplica</option></select></div>
                  <div id="obj-result-note" class="obj-status" role="status"></div>
                  <div id="obj-global-reason-wrap" ${saved.compliance === 'No Aplica Justificado' ? '' : 'hidden'}><div class="obj-field"><label for="obj-global-reason">Justificación de No aplica <span class="obj-required">*</span></label><textarea id="obj-global-reason" rows="2" placeholder="Explica por qué el objetivo queda fuera del alcance.">${objectiveEscape(saved.globalReason || '')}</textarea></div></div>
                  <div class="obj-field"><label for="obj-capability">Nivel de capacidad estimado <span class="obj-required">*</span></label><select id="obj-capability"><option value="" ${saved.capability === '' || saved.capability == null ? 'selected' : ''}>Seleccionar nivel...</option>${[['0','Nivel 0: incompleto'],['1','Nivel 1: inicial'],['2','Nivel 2: gestionado'],['3','Nivel 3: definido'],['4','Nivel 4: medido y controlado'],['5','Nivel 5: optimizado']].map(([v,label])=>`<option value="${v}" ${String(saved.capability) === v ? 'selected' : ''}>${label}</option>`).join('')}</select><span class="obj-hint">Estímalo con evidencia; el nivel 5 supone mejora continua. Es diferente del estado de cumplimiento.</span></div>
                  <div class="obj-two"><div class="obj-field"><label for="obj-interview-name">Persona entrevistada <span class="obj-hint">(opcional)</span></label><input id="obj-interview-name" maxlength="100" value="${objectiveEscape(saved.interviewName || '')}" placeholder="Nombre y apellido"></div><div class="obj-field"><label for="obj-interview-role">Cargo <span class="obj-hint">(opcional)</span></label><input id="obj-interview-role" maxlength="100" value="${objectiveEscape(saved.interviewRole || '')}" placeholder="Ej.: responsable de TI"></div></div>
                </section>
              </div>

              <section class="obj-panel" aria-labelledby="obj-evidence-title"><h2 id="obj-evidence-title" class="obj-section-title">3 · Evidencia y observaciones</h2><p class="obj-section-sub">Registra la referencia revisada y, cuando corresponda, explica el hallazgo y tu recomendación.</p>
                <div class="obj-notes" style="margin-top:14px"><div class="obj-field"><label for="obj-evidence">Evidencia revisada / referencia <span class="obj-required">*</span></label><textarea id="obj-evidence" rows="4" placeholder="Documento, ticket, enlace o ubicación de la evidencia.">${objectiveEscape(saved.evidence || '')}</textarea><span class="obj-hint">Puedes escribir una referencia o adjuntar un archivo de evidencia.</span></div><div class="obj-field"><label for="obj-finding">Hallazgo o comentario del auditor</label><textarea id="obj-finding" rows="4" placeholder="Qué se encontró y cuál es su impacto.">${objectiveEscape(saved.finding || '')}</textarea><span class="obj-hint">Obligatorio cuando el resultado es parcial o no cumple.</span></div><div class="obj-field"><label for="obj-recommendation">Recomendación <span class="obj-hint">(opcional)</span></label><textarea id="obj-recommendation" rows="4" placeholder="Orientación para corregir o mejorar.">${objectiveEscape(saved.recommendation || '')}</textarea></div></div>
                <div class="obj-evidence-grid" style="margin-top:15px"><div class="obj-panel soft obj-stack"><div><h3 class="obj-section-title">Archivos adjuntos</h3><p id="obj-file-status" class="obj-section-sub">PDF, Word, Excel, JPG, PNG, TXT o CSV · máximo 20 archivos de 25 MB cada uno.</p></div><div class="obj-file-buttons"><label class="obj-btn" style="cursor:pointer" for="obj-evidence-file">＋ Adjuntar archivos</label><input type="file" id="obj-evidence-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.csv" multiple hidden onchange="window.handleObjectiveEvidenceFile(this, '${meta.id}')"></div><div class="obj-stack">${saved.evidenceFiles.length ? saved.evidenceFiles.map(file=>`<div class="obj-check"><strong class="obj-check-title" style="overflow-wrap:anywhere">${objectiveEscape(file.name)}</strong><div class="obj-file-buttons" style="margin-top:7px">${file.local ? `<button type="button" class="obj-btn" data-download-obj-file="${objectiveEscape(file.id)}">Descargar</button>` : ''}${file.url && /^https?:\/\//i.test(file.url) ? `<a class="obj-btn" href="${objectiveEscape(file.url)}" target="_blank" rel="noopener noreferrer">Abrir archivo</a>` : ''}<button type="button" class="obj-remove" data-remove-obj-file="${objectiveEscape(file.id)}">Quitar</button></div>${!file.local && !/^https?:\/\//i.test(file.url || '') ? '<p class="obj-hint" style="margin-top:7px">Esta referencia antigua no tiene una copia persistente disponible; vuelve a adjuntar el archivo.</p>' : ''}</div>`).join('') : '<span class="obj-hint">Aún no hay archivos adjuntos.</span>'}</div></div>
                  <div class="obj-panel soft obj-stack"><h3 class="obj-section-title">Enlaces de evidencia</h3><div class="obj-field"><label for="obj-link-label">Descripción</label><input id="obj-link-label" maxlength="100" placeholder="Ej.: acta del comité"></div><div class="obj-field"><label for="obj-link-url">Enlace</label><input type="url" id="obj-link-url" placeholder="https://..."></div><div><button type="button" class="obj-btn" onclick="window.addObjectiveEvidenceLink('${meta.id}')">＋ Agregar enlace</button></div><div id="obj-links-list" class="obj-stack">${saved.evidenceLinks.length ? saved.evidenceLinks.map((lnk,lIdx)=>`<div class="obj-check-actions">${objectiveSafeUrl(lnk.url) ? `<a href="${objectiveEscape(objectiveSafeUrl(lnk.url))}" target="_blank" rel="noopener noreferrer" class="obj-hint" style="color:var(--obj-brand);overflow-wrap:anywhere">${objectiveEscape(lnk.label)}</a>` : `<span class="obj-hint">Enlace no válido: ${objectiveEscape(lnk.label || lnk.url)}</span>`}<button type="button" class="obj-remove" onclick="window.removeObjectiveEvidenceLink('${meta.id}', ${lIdx})" aria-label="Quitar enlace">Quitar</button></div>`).join('') : '<span class="obj-hint">Sin enlaces registrados.</span>'}</div></div></div>
              </section>

              <section id="obj-plan" class="obj-panel soft" hidden aria-labelledby="obj-plan-title"><h2 id="obj-plan-title" class="obj-section-title">4 · Plan de acción</h2><p class="obj-section-sub">Completa estos datos cuando el resultado global sea parcial o no cumpla. Se mantienen guardados si cambias temporalmente el resultado.</p><div class="obj-plan-fields"><div class="obj-field"><label for="obj-priority">Prioridad <span class="obj-required">*</span></label><select id="obj-priority"><option value="">Seleccionar...</option>${['Alta','Media','Baja'].map(v=>`<option value="${v}" ${saved.priority === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="obj-field"><label for="obj-action-owner">Nombre del responsable <span class="obj-required">*</span></label><input id="obj-action-owner" maxlength="100" placeholder="Nombre y apellido" value="${objectiveEscape(saved.actionOwner || '')}"></div><div class="obj-field"><label for="obj-action-role">Cargo del responsable <span class="obj-required">*</span></label><input id="obj-action-role" maxlength="100" placeholder="Ej.: jefe de TI" value="${objectiveEscape(saved.actionRole || '')}"></div><div class="obj-field"><label for="obj-target-date">Fecha objetivo <span class="obj-required">*</span></label><input id="obj-target-date" type="date" min="${objectiveEscape(state.schedule.globalStart || '')}" value="${objectiveEscape(saved.targetDate || '')}"></div><div class="obj-field"><label for="obj-root-cause">Causa raíz <span class="obj-required">*</span></label><textarea id="obj-root-cause" rows="2" placeholder="Por qué ocurrió el hallazgo.">${objectiveEscape(saved.rootCause || '')}</textarea></div><div class="obj-field"><label for="obj-action-plan">Acción correctiva o de mejora <span class="obj-required">*</span></label><textarea id="obj-action-plan" rows="2" placeholder="Actividad concreta para atender el hallazgo.">${objectiveEscape(saved.actionPlan || '')}</textarea></div></div></section>

              <section class="obj-panel" aria-labelledby="obj-metrics-title"><h2 id="obj-metrics-title" class="obj-section-title">5 · Indicador y efectividad</h2><p class="obj-section-sub">Registra los datos que correspondan al objetivo. La capacidad y la efectividad son evaluaciones distintas del resultado global.</p><div class="obj-metrics" style="margin-top:14px"><div class="obj-field"><label for="obj-metric-val">${objectiveEscape(meta.metricLabel)} <span class="obj-required">*</span></label><input type="text" id="obj-metric-val" value="${objectiveEscape(saved.metricValue || '')}" placeholder="Ej.: 85 % / referencia del indicador"></div><div class="obj-field"><label for="obj-effectiveness">Efectividad del control: <span id="obj-eff-label">${saved.effectiveness ?? 50}%</span></label><input type="range" id="obj-effectiveness" min="0" max="100" step="5" value="${saved.effectiveness ?? 50}"><span class="obj-hint">Estima el porcentaje con base en las pruebas realizadas.</span></div></div></section>

              <div class="obj-footer"><div><strong class="obj-section-title">Finalizar esta ficha</strong><p id="obj-validation-message" class="obj-hint" aria-live="polite">Valida la información para habilitar la descarga y la continuación.</p></div><div class="obj-row-actions"><button type="submit" class="obj-btn primary" id="obj-validate-btn">1 · Validar información</button><button type="button" class="obj-btn" id="obj-download-btn" disabled onclick="window.downloadObjectivePackage('${meta.id}')">2 · Descargar PDF de ${meta.id} + ZIP</button><button type="button" class="obj-btn primary" id="obj-continue-btn" disabled onclick="window.continueValidatedObjective('${meta.id}')">${nextMeta ? `3 · Continuar a ${nextMeta.id} →` : '3 · Ver resultados →'}</button></div></div>
            </form>
          `;
          refreshObjectiveForm();
        } catch (e) {
          console.error(e);
        }
      }

      function refreshObjectiveForm() {
        const form=document.getElementById("form-objective-eval");if(!form)return;
        const choices=Array.from(form.querySelectorAll(".obj-practice-select")), values=choices.map(s=>s.value), suggestion=objectiveSuggestedStatus(values);
        choices.forEach((sel,i)=>{const check=document.getElementById(`obj-check-${i}`),wrap=form.querySelector(`[data-reason-wrap="${i}"]`);if(check){check.checked=sel.value==="Cumple";check.indeterminate=sel.value==="Parcial";}if(wrap)wrap.hidden=sel.value!=="N/A";});
        document.getElementById("obj-points-count").textContent=`${values.filter(Boolean).length} / ${values.length} valorados`;
        const mode=document.getElementById("obj-status-mode"), status=document.getElementById("obj-compliance"), note=document.getElementById("obj-result-note");
        status.disabled=mode.value==="auto";
        if(mode.value==="auto")status.value=suggestion;
        const suggestedText=suggestion ? objectiveStatusLabel(suggestion) : "Pendiente: valora todos los puntos";
        note.textContent=mode.value==="auto" ? (suggestion ? `Resultado sugerido: ${suggestedText}.` : suggestedText+".") : `Estado manual. Sugerencia de la ficha: ${suggestedText}.`;
        document.getElementById("obj-global-reason-wrap").hidden=status.value!=="No Aplica Justificado";
        document.getElementById("obj-plan").hidden=!["Cumple Parcialmente","No Cumple / Brecha Crítica"].includes(status.value);
        const noAplica=status.value==="No Aplica Justificado";
        ["obj-capability","obj-metric-val","obj-effectiveness"].forEach(id=>{document.getElementById(id).disabled=noAplica;});
        document.getElementById("obj-eff-label").textContent=document.getElementById("obj-effectiveness").value+"%";
        updateObjectiveValidationUi();
      }
      function collectObjectiveDraft() {
        const form=document.getElementById("form-objective-eval"), d=state.objectivesData[state.activeObjectiveId];if(!form||!d)return null;
        const val=id=>document.getElementById(id).value;
        d.criteriaChecks=Array.from(form.querySelectorAll(".obj-practice-select")).map(s=>s.value);
        d.criteriaReasons=Array.from(form.querySelectorAll(".obj-practice-reason")).map(s=>s.value);
        d.statusMode=val("obj-status-mode");d.compliance=val("obj-compliance");d.globalReason=val("obj-global-reason");d.capability=val("obj-capability");d.effectiveness=Number(val("obj-effectiveness"));d.metricValue=val("obj-metric-val");d.interviewName=val("obj-interview-name");d.interviewRole=val("obj-interview-role");d.evidence=val("obj-evidence");d.finding=val("obj-finding");d.recommendation=val("obj-recommendation");d.priority=val("obj-priority");d.actionOwner=val("obj-action-owner");d.actionRole=val("obj-action-role");d.targetDate=val("obj-target-date");d.rootCause=val("obj-root-cause");d.actionPlan=val("obj-action-plan");return d;
      }
      let objectiveDraftTimer=null;
      function saveObjectiveDraft() {
        const d=collectObjectiveDraft();if(!d)return;d.completed=false;d.validatedSignature="";updateObjectiveValidationUi();
        persistState(false, true);
        clearTimeout(objectiveDraftTimer);objectiveDraftTimer=setTimeout(()=>persistState(false),600);
      }
      function objectiveEvidenceKey(ruc,id,fileId){return [STORAGE_KEY,ruc,id,fileId].join("|");}
      async function getObjectiveEvidence(){return null}
      function syncLegacyEvidence(d){const first=(d.evidenceFiles||[])[0];d.fileName=first?first.name:"";d.fileUrl=first?first.url||"":"";d.fileLocal=!!(first&&first.local);}
      async function isValidObjectiveEvidence(file){
        const ext=(file.name.split(".").pop()||"").toLowerCase();if(!["pdf","doc","docx","xls","xlsx","jpg","jpeg","png","txt","csv"].includes(ext)||!file.size||file.size>25*1024*1024)return false;
        try{const b=new Uint8Array(await file.slice(0,512).arrayBuffer());if(ext==="pdf")return b[0]===0x25&&b[1]===0x50&&b[2]===0x44&&b[3]===0x46&&b[4]===0x2d;if(ext==="jpg"||ext==="jpeg")return b[0]===0xff&&b[1]===0xd8&&b[2]===0xff;if(ext==="png")return b[0]===0x89&&b[1]===0x50&&b[2]===0x4e&&b[3]===0x47;if(ext==="doc"||ext==="xls")return b[0]===0xd0&&b[1]===0xcf&&b[2]===0x11&&b[3]===0xe0;if(ext==="docx"||ext==="xlsx")return b[0]===0x50&&b[1]===0x4b&&b[2]===0x03&&b[3]===0x04;return !b.some(n=>n===0)&&!(b[0]===0x4d&&b[1]===0x5a);}catch(_){return false;}
      }
      window.downloadObjectiveEvidence=async function(objId,fileId){try{const f=state.objectivesData[objId]?.evidenceFiles?.find(x=>x.id===fileId);if(!f)throw new Error("Archivo no registrado.");const blob=await rbDownload(f.url);if(!blob)throw new Error("Archivo privado no disponible.");objectiveStartDownload(f.name,blob);}catch(e){toast(e.message,"error")}};
      window.removeObjectiveEvidence=async function(objId,fileId){const prev=collectObjectiveDraft()||state.objectivesData[objId],meta=prev?.evidenceFiles?.find(f=>f.id===fileId);if(!meta||!confirm("¿Quitar esta evidencia?"))return;try{await rbDeleteEvidence(meta.url);prev.evidenceFiles=prev.evidenceFiles.filter(f=>f.id!==fileId);prev.validatedSignature="";prev.completed=false;syncLegacyEvidence(prev);persistState(false);renderObjectiveDedicatedView(objId)}catch(e){toast(e.message,"error")}};
      window.addObjectiveEvidenceLink = function (objId) {
        const lblInp = document.getElementById("obj-link-label");
        const urlInp = document.getElementById("obj-link-url");
        const url = urlInp ? urlInp.value.trim() : "";
        const label = (lblInp ? lblInp.value.trim() : "") || url;
        if (!objectiveSafeUrl(url)) {
          toast("Ingrese una URL válida que inicie con http:// o https://", "error");
          return;
        }
        const prev = collectObjectiveDraft() || state.objectivesData[objId] || {};
        if (!Array.isArray(prev.evidenceLinks)) prev.evidenceLinks = [];
        prev.evidenceLinks.push({ label, url });
        prev.completed = false;
        prev.validatedSignature = "";
        state.objectivesData[objId] = prev;
        persistState(false);
        renderObjectiveDedicatedView(objId);
        toast("Enlace de evidencia agregado.", "success");
      };

      window.removeObjectiveEvidenceLink = function (objId, linkIdx) {
        const prev = collectObjectiveDraft() || state.objectivesData[objId];
        if (!prev || !Array.isArray(prev.evidenceLinks)) return;
        prev.evidenceLinks.splice(linkIdx, 1);
        prev.completed = false;
        prev.validatedSignature = "";
        persistState(false);
        renderObjectiveDedicatedView(objId);
      };

      window.handleObjectiveEvidenceFile = async function (inputEl, objId) {
        const files=Array.from(inputEl.files||[]);
        if (!files.length) return;
        const prev = collectObjectiveDraft() || state.objectivesData[objId] || {}, ruc=state.entity.ruc;
        prev.validatedSignature="";objectiveFileBusy=true;inputEl.disabled=true;updateObjectiveValidationUi();
        try {
        if(!Array.isArray(prev.evidenceFiles))prev.evidenceFiles=[];
        const statusLbl = document.getElementById("obj-file-status");
        let added=0, problems=[];
        for(const file of files){
          if(prev.evidenceFiles.length>=20){problems.push("Máximo 20 archivos por objetivo.");break;}
          if(prev.evidenceFiles.some(f=>f.name===file.name&&Number(f.size)===file.size)){problems.push(`«${file.name}» ya está adjunto.`);continue;}
          if(!(await isValidObjectiveEvidence(file))){problems.push(`«${file.name}» no tiene un formato permitido válido o supera 25 MB.`);continue;}
          if(statusLbl)statusLbl.textContent=`Guardando ${file.name}...`;
          const fileId=rbUuid(),localSaved=false;let remoteUrl="";
          try {const res=await CloudRepo.uploadFile(ruc,`obj_${objId}`,file);remoteUrl=res.url || "";}catch(_e){}
          if(!remoteUrl){problems.push(`No se pudo guardar «${file.name}».`);continue;}
          if(state.entity.ruc!==ruc||state.objectivesData[objId]!==prev)return;
          prev.evidenceFiles.push({id:fileId,name:file.name,size:file.size,type:file.type,url:remoteUrl,local:localSaved});added++;
        }
        inputEl.value="";syncLegacyEvidence(prev);if(added)prev.completed=false;
        state.objectivesData[objId] = prev;
        persistState(false);
        if(state.activeView==="obj"&&state.activeObjectiveId===objId)renderObjectiveDedicatedView(objId);
        if(problems.length)toast((added?`${added} archivo(s) guardado(s). `:"")+problems.join(" "),"warning");else if(added)toast(`${added} archivo(s) de evidencia guardado(s).`,"success");
        } finally {objectiveFileBusy=false;inputEl.disabled=false;updateObjectiveValidationUi();}
      };

      async function validateObjectiveData(objId) {
        try {
          if(objectiveFileBusy){toast("Espera a que terminen de guardarse las evidencias.","warning");return null;}
          refreshObjectiveForm();const d=collectObjectiveDraft();if(!d)return;
          const selectInvalid=(id,msg)=>{toast(msg,"error");const el=document.getElementById(id);if(el){el.focus();el.scrollIntoView({block:"center",behavior:"smooth"});}};
          const pending=objectivePendingInput();if(pending){selectInvalid(pending.id,pending.message);return null;}
          const missingPoint=d.criteriaChecks.findIndex(v=>!v);
          if(missingPoint>=0){selectInvalid(`obj-prac-${missingPoint}`,"Valora todos los puntos de verificación antes de continuar.");return;}
          const missingReason=d.criteriaChecks.findIndex((v,i)=>v==="N/A"&&(d.criteriaReasons[i]||"").trim().length<10);
          if(missingReason>=0){selectInvalid(`reason-${missingReason}`,"Explica por qué no aplica el punto indicado (mínimo 10 caracteres).");return;}
          if(!d.compliance){selectInvalid("obj-compliance","Selecciona un estado global para este objetivo.");return;}
          const allNA=d.criteriaChecks.every(v=>v==="N/A"), noAplica=d.compliance==="No Aplica Justificado";
          if(noAplica&&!allNA){selectInvalid("obj-global-reason","Para marcar todo el objetivo como No aplica, sus puntos también deben estar fuera del alcance.");return;}
          if(allNA&&!noAplica){selectInvalid("obj-compliance","Todos los puntos están marcados No aplica; revisa el estado global.");return;}
          if(noAplica&&(d.globalReason||"").trim().length<10){selectInvalid("obj-global-reason","Explica por qué no aplica el objetivo (mínimo 10 caracteres).");return;}
          if(!noAplica&&(d.capability===""||d.capability==null||!/^([0-5])$/.test(String(d.capability)))){selectInvalid("obj-capability","Selecciona el nivel de capacidad estimado de 0 a 5.");return;}
          if(!noAplica&&!(d.metricValue||"").trim()){selectInvalid("obj-metric-val","Completa el indicador específico del objetivo.");return;}
          const interviewed=(d.interviewName||"").trim(),role=(d.interviewRole||"").trim();
          if((interviewed&&!role)||(!interviewed&&role)){selectInvalid(interviewed?"obj-interview-role":"obj-interview-name","Si registras una persona entrevistada, indica su nombre y cargo.");return;}
          const snapshot=JSON.stringify(d),evidenceRuc=state.entity.ruc;let hasFile=false;
          for(const file of (d.evidenceFiles||[])){
            const localFile=file.local?await getObjectiveEvidence(objectiveEvidenceKey(evidenceRuc,objId,file.id)):null,remote=objectiveSafeUrl(file.url);
            if(!localFile&&!remote){toast(`No se puede recuperar «${file.name}». Vuelve a adjuntarlo o elimina su referencia antes de validar.`,"error");return null;}
            hasFile=true;
          }
          if(state.activeObjectiveId!==objId||state.entity.ruc!==evidenceRuc||state.objectivesData[objId]!==d)return;
          if(JSON.stringify(d)!==snapshot){toast("La ficha cambió durante la validación. Revísala y vuelve a completar el objetivo.","warning");return;}
          if((d.evidence||"").trim().length<8&&!hasFile&&!(d.evidenceLinks||[]).some(link=>link&&objectiveSafeUrl(link.url))){selectInvalid("obj-evidence","Escribe una referencia de evidencia de al menos 8 caracteres o adjunta un archivo o enlace disponible.");return;}
          const needsPlan=["Cumple Parcialmente","No Cumple / Brecha Crítica"].includes(d.compliance);
          if(needsPlan){
            if((d.finding||"").trim().length<20){selectInvalid("obj-finding","Describe el hallazgo y su impacto (mínimo 20 caracteres).");return;}
            if(!["Alta","Media","Baja"].includes(d.priority)){selectInvalid("obj-priority","Selecciona la prioridad del plan de acción.");return;}
            if((d.rootCause||"").trim().length<15){selectInvalid("obj-root-cause","Describe la causa raíz (mínimo 15 caracteres).");return;}
            if((d.actionPlan||"").trim().length<15){selectInvalid("obj-action-plan","Describe la acción correctiva o de mejora (mínimo 15 caracteres).");return;}
            if((d.actionOwner||"").trim().length<3){selectInvalid("obj-action-owner","Indica el nombre del responsable de la acción.");return;}
            if((d.actionRole||"").trim().length<2){selectInvalid("obj-action-role","Indica el cargo del responsable de la acción.");return;}
            if(!d.targetDate||!/^\d{4}-\d{2}-\d{2}$/.test(d.targetDate)||(state.schedule.globalStart&&d.targetDate<state.schedule.globalStart)){selectInvalid("obj-target-date","Indica una fecha objetivo igual o posterior al inicio de la auditoría.");return;}
          }
          if(state.activeObjectiveId!==objId || state.objectivesData[objId]!==d)return;
          return d;
        } catch(err){console.error(err);toast("No se pudo validar el objetivo; revisa los datos e inténtalo de nuevo.","error");return null;}
      }
      window.validateObjective=async function(e,objId){e.preventDefault();if(objectiveValidationBusy||objectiveFileBusy||objectivePackageBusy)return;objectiveValidationBusy=true;updateObjectiveValidationUi();try{const d=await validateObjectiveData(objId);if(!d)return;d.validatedSignature=objectiveValidationSignature(objId,d);clearTimeout(objectiveDraftTimer);if(!persistState(false)){d.validatedSignature="";toast("No se pudo guardar la validación en este navegador.","error");return;}toast("Información validada. Ya puedes descargar el PDF y continuar.","success");}finally{objectiveValidationBusy=false;updateObjectiveValidationUi();}};
      window.continueValidatedObjective=async function(objId){const original=state.objectivesData[objId];if(!original||!original.validatedSignature||original.validatedSignature!==objectiveValidationSignature(objId,original)||objectivePendingInput()||objectiveFileBusy||objectivePackageBusy||objectiveValidationBusy){toast("Valida la información de este objetivo antes de continuar.","warning");return;}objectiveValidationBusy=true;updateObjectiveValidationUi();try{const d=await validateObjectiveData(objId);if(!d||!d.validatedSignature||d.validatedSignature!==objectiveValidationSignature(objId,d))return;if(objectivePendingInput()){toast("Agrega o limpia la información pendiente antes de continuar.","warning");return;}const wasCompleted=d.completed;d.completed=true;clearTimeout(objectiveDraftTimer);if(!persistState(false)){d.completed=wasCompleted;toast("No se pudo guardar el avance en este navegador.","error");return;}const idx=FLAT_40_OBJECTIVES.findIndex(o=>o.id===objId);if(idx!==-1&&idx+1<FLAT_40_OBJECTIVES.length){const next=FLAT_40_OBJECTIVES[idx+1];state.openDomains[next.domainCode]=true;toast(`${objId} completado. Se desbloqueó ${next.id}.`,"success");window.navigateToObjective(next.id);}else{toast("Se han completado los objetivos seleccionados de COBIT 2019.","success");window.navigateTo("sec4");}}finally{objectiveValidationBusy=false;updateObjectiveValidationUi();}};

      function objectivePdfBytes(meta,d){
        if(!window.jspdf||typeof window.jspdf.jsPDF!=="function")throw new Error("No se cargó la librería PDF. Comprueba tu conexión e inténtalo nuevamente.");
        const doc=new window.jspdf.jsPDF();if(typeof doc.autoTable!=="function")throw new Error("No se cargó la librería de tablas PDF.");
        const navy=[19,38,69],ink=[30,41,59],muted=[87,105,130],border=[219,229,240], pageW=doc.internal.pageSize.getWidth(),pageH=doc.internal.pageSize.getHeight(),margin=14,e=state.entity;
        const value=v=>String(v==null||v===""?"No registrado":v),formatDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")?v.split("-").reverse().join("/"):value(v);
        const base={theme:"grid",margin:{left:margin,right:margin,top:18,bottom:18},styles:{font:"helvetica",fontSize:8.5,cellPadding:2.5,textColor:ink,lineColor:border,lineWidth:.15,overflow:"linebreak",valign:"middle"},headStyles:{fillColor:navy,textColor:255,fontStyle:"bold"},alternateRowStyles:{fillColor:[247,249,253]}};
        let y=39;
        doc.setFillColor(...navy);doc.rect(0,0,pageW,31,"F");doc.setFillColor(79,70,229);doc.rect(0,30,pageW,1,"F");doc.setTextColor(194,211,247);doc.setFont("helvetica","bold");doc.setFontSize(8);doc.text("COBIT 2019  /  AUDITORÍA DE TI",margin,9);doc.setTextColor(255);doc.setFontSize(14);doc.text("Ficha individual de evaluación",margin,17);doc.setFont("helvetica","normal");doc.setFontSize(9);doc.text(`Objetivo ${meta.id} · Dominio ${meta.domainCode}`,margin,24);
        function heading(label){if(y>pageH-38){doc.addPage();y=20;}doc.setFont("helvetica","bold");doc.setTextColor(...navy);doc.setFontSize(10);doc.text(label,margin,y);y+=4;}
        function table(options){doc.autoTable({...base,...options,startY:y});y=doc.lastAutoTable.finalY+10;}
        heading("1. DATOS DE LA AUDITORÍA Y DEL OBJETIVO");
        table({body:[["Organización",value(e.nombre)],["Identificación / RUC",value(e.ruc)],["Área auditada",value(e.area)],["Modalidad",value(e.modalidad)],["Período de auditoría",`${formatDate(state.schedule.globalStart)} al ${formatDate(state.schedule.globalEnd)}`],["Objetivo",`${meta.id} · ${meta.name}`],["Dominio",value(meta.domainTitle)],["Plantilla",`${meta.templateCode} · ${meta.templateTitle}`],["Propósito",value(meta.purpose)],["Documentos sugeridos",value(meta.expectedArtifacts)]],columnStyles:{0:{cellWidth:46,fontStyle:"bold",textColor:muted},1:{cellWidth:136}}});
        heading("2. PUNTOS DE VERIFICACIÓN");
        const points=objectivePractices(meta,d);table({head:[["Punto de verificación","Valoración y justificación"]],body:points.map((point,i)=>{const status=(d.criteriaChecks||[])[i]||"Pendiente",reason=(d.criteriaReasons||[])[i]||"";return [(i>=meta.practices.length?"Punto adicional · ":"")+point,(status==="N/A"?"No aplica":status)+(status==="N/A"&&reason?"\nJustificación: "+reason:"")];}),columnStyles:{0:{cellWidth:102},1:{cellWidth:80}}});
        heading("3. RESULTADO E INDICADORES");
        const isNA=d.compliance==="No Aplica Justificado", mode=d.statusMode==="auto"?"Automática (sugerencia de la ficha)":"Manual (criterio del auditor)",metric=isNA?(d.metricValue?`${d.metricValue} (dato conservado; no aplica)`:'No aplica'):value(d.metricValue),cap=isNA?(d.capability!==""&&d.capability!=null?`Nivel ${d.capability} (dato conservado; no aplica)`:'No aplica'):`Nivel ${value(d.capability)}`;
        const resultRows=[["Modo de asignación",mode],["Estado global",objectiveStatusLabel(d.compliance)],["Nivel de capacidad estimado",cap],["Indicador · "+meta.metricLabel,metric],["Efectividad del control",isNA?"No aplica":`${d.effectiveness} %`]];
        if(d.globalReason)resultRows.push(["Justificación global de No aplica",d.globalReason]);if(d.interviewName||d.interviewRole){resultRows.push(["Persona entrevistada",value(d.interviewName)],["Cargo",value(d.interviewRole)]);}
        table({body:resultRows,columnStyles:{0:{cellWidth:65,fontStyle:"bold",textColor:muted},1:{cellWidth:117}}});
        heading("4. EVIDENCIAS Y OBSERVACIONES");
        const evidenceRows=[["Evidencia revisada / referencia",value(d.evidence)],["Hallazgo o comentario",value(d.finding)],["Recomendación",value(d.recommendation)]];
        if((d.evidenceFiles||[]).length)evidenceRows.push(["Archivos adjuntos",d.evidenceFiles.map((f,i)=>`${i+1}. ${f.name}`).join("\n")]);else evidenceRows.push(["Archivos adjuntos","Sin archivos adjuntos"]);
        if((d.evidenceLinks||[]).length)evidenceRows.push(["Enlaces de evidencia",d.evidenceLinks.map((l,i)=>`${i+1}. ${l.label || 'Enlace'}: ${l.url || ''}`).join("\n")]);else evidenceRows.push(["Enlaces de evidencia","Sin enlaces registrados"]);
        table({body:evidenceRows,columnStyles:{0:{cellWidth:55,fontStyle:"bold",textColor:muted},1:{cellWidth:127}}});
        heading("5. PLAN DE ACCIÓN");
        const planExists=[d.priority,d.rootCause,d.actionPlan,d.actionOwner,d.actionRole,d.targetDate].some(v=>String(v||"").trim());
        if(planExists)table({body:[["Prioridad",value(d.priority)],["Causa raíz",value(d.rootCause)],["Acción correctiva o de mejora",value(d.actionPlan)],["Responsable",value(d.actionOwner)],["Cargo del responsable",value(d.actionRole)],["Fecha objetivo",d.targetDate?formatDate(d.targetDate):"No registrada"]],columnStyles:{0:{cellWidth:55,fontStyle:"bold",textColor:muted},1:{cellWidth:127}}});
        else table({body:[["Sin plan de acción registrado para este objetivo."]]});
        heading("6. FIRMAS");
        const signers=[];if(e.intLider)signers.push({name:e.intLider,role:"AUDITORÍA INTERNA · LÍDER"});if(e.extLider)signers.push({name:e.extLider,role:"AUDITORÍA EXTERNA · LÍDER"});if(!signers.length)signers.push({name:"Auditor líder",role:"EQUIPO AUDITOR"});signers.push({name:e.gerente||"Representante de la organización",role:(e.cargo||"REPRESENTANTE DE LA ORGANIZACIÓN")+" · ÁREA AUDITADA"});if((d.interviewName||"").trim())signers.push({name:d.interviewName,role:(d.interviewRole||"")+" · PERSONA ENTREVISTADA"});
        const signatureRows=[];for(let i=0;i<signers.length;i+=2)signatureRows.push([signers[i],signers[i+1]||null]);
        const signatureCells=signatureRows.map(row=>row.map(person=>person?{content:`\n\n${person.name}\n${person.role}`,styles:{halign:"center",fontSize:8,minCellHeight:34}}:{content:"",styles:{minCellHeight:34}}));
        doc.autoTable({...base,theme:"plain",startY:y,body:signatureCells,rowPageBreak:"avoid",styles:{...base.styles,minCellHeight:34,halign:"center"},columnStyles:{0:{cellWidth:91},1:{cellWidth:91}},didDrawCell(data){if(data.section!=="body"||!signatureRows[data.row.index][data.column.index])return;doc.setDrawColor(110,128,154);doc.setLineWidth(.25);doc.line(data.cell.x+9,data.cell.y+11,data.cell.x+data.cell.width-9,data.cell.y+11);}});
        const total=doc.getNumberOfPages();for(let i=1;i<=total;i++){doc.setPage(i);doc.setDrawColor(...border);doc.line(margin,pageH-13,pageW-margin,pageH-13);doc.setFont("helvetica","normal");doc.setTextColor(...muted);doc.setFontSize(7);doc.text(`COBIT 2019 · Ficha ${meta.id}`,margin,pageH-8);doc.text(`Página ${i} de ${total}`,pageW-margin,pageH-8,{align:"right"});}
        return doc.output("arraybuffer");
      }
      const objectiveZipCRC=(function(){const table=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xedb88320:c>>>1;table[i]=c>>>0;}return table;})();
      function objectiveCrc32(bytes){let c=0xffffffff;for(const b of bytes)c=objectiveZipCRC[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
      function objectiveZipPut16(a,o,v){a[o]=v&255;a[o+1]=(v>>>8)&255;}
      function objectiveZipPut32(a,o,v){a[o]=v&255;a[o+1]=(v>>>8)&255;a[o+2]=(v>>>16)&255;a[o+3]=(v>>>24)&255;}
      async function objectiveMakeZip(entries){
        const enc=new TextEncoder(),local=[],central=[];let offset=0,centralSize=0;const now=new Date(),year=Math.max(1980,Math.min(2107,now.getFullYear())),time=(now.getHours()<<11)|(now.getMinutes()<<5)|Math.floor(now.getSeconds()/2),date=((year-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
        for(const entry of entries){const name=enc.encode(entry.name),bytes=typeof entry.data==="string"?enc.encode(entry.data):entry.data instanceof Uint8Array?entry.data:entry.data instanceof ArrayBuffer?new Uint8Array(entry.data):new Uint8Array(await entry.data.arrayBuffer()),crc=objectiveCrc32(bytes),lh=new Uint8Array(30+name.length),ch=new Uint8Array(46+name.length);
          objectiveZipPut32(lh,0,0x04034b50);objectiveZipPut16(lh,4,20);objectiveZipPut16(lh,6,0x0800);objectiveZipPut16(lh,8,0);objectiveZipPut16(lh,10,time);objectiveZipPut16(lh,12,date);objectiveZipPut32(lh,14,crc);objectiveZipPut32(lh,18,bytes.length);objectiveZipPut32(lh,22,bytes.length);objectiveZipPut16(lh,26,name.length);lh.set(name,30);
          objectiveZipPut32(ch,0,0x02014b50);objectiveZipPut16(ch,4,20);objectiveZipPut16(ch,6,20);objectiveZipPut16(ch,8,0x0800);objectiveZipPut16(ch,10,0);objectiveZipPut16(ch,12,time);objectiveZipPut16(ch,14,date);objectiveZipPut32(ch,16,crc);objectiveZipPut32(ch,20,bytes.length);objectiveZipPut32(ch,24,bytes.length);objectiveZipPut16(ch,28,name.length);objectiveZipPut32(ch,42,offset);ch.set(name,46);
          local.push(lh,bytes);central.push(ch);offset+=lh.length+bytes.length;centralSize+=ch.length;
        }
        const end=new Uint8Array(22);objectiveZipPut32(end,0,0x06054b50);objectiveZipPut16(end,8,entries.length);objectiveZipPut16(end,10,entries.length);objectiveZipPut32(end,12,centralSize);objectiveZipPut32(end,16,offset);return new Blob([...local,...central,end],{type:"application/zip"});
      }
      function objectiveSafeFileName(name){let clean=String(name||"evidencia").replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g,"_").replace(/^\.+/,"_").trim()||"evidencia";if(clean.length>150){const dot=clean.lastIndexOf("."),ext=dot>0&&clean.length-dot<=20?clean.slice(dot):"";clean=clean.slice(0,150-ext.length)+ext;}return clean;}
      function objectiveStartDownload(name,blob){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.style.display="none";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},60000);}
      async function objectivePackageFiles(objId,d,ruc){
        const files=[];for(const meta of (d.evidenceFiles||[])){let file=await rbDownload(meta.url);if(!file&&objectiveSafeUrl(meta.url)){try{const response=await fetch(objectiveSafeUrl(meta.url));if(response.ok)file=await response.blob();}catch(_){}}
          if(!file)throw new Error(`No se pudo recuperar «${meta.name}». Vuelve a adjuntarlo o elimina su referencia y valida de nuevo.`);
          if(meta.size&&file.size!==Number(meta.size))throw new Error(`El archivo recuperado «${meta.name}» no coincide con el adjunto registrado. Vuelve a adjuntarlo.`);
          if(file.size>25*1024*1024)throw new Error(`«${meta.name}» supera el límite de 25 MB.`);files.push({meta,file});
        }return files;
      }
      window.downloadObjectivePackage=async function(objId){
        const initial=state.objectivesData[objId];if(!initial||!initial.validatedSignature||initial.validatedSignature!==objectiveValidationSignature(objId,initial)||objectivePendingInput()||objectiveFileBusy||objectiveValidationBusy||objectivePackageBusy){toast("Valida la información de este objetivo antes de descargar.","warning");return;}
        objectivePackageBusy=true;updateObjectiveValidationUi();try{
          const current=await validateObjectiveData(objId);if(!current||!current.validatedSignature||current.validatedSignature!==objectiveValidationSignature(objId,current))return;
          const signature=current.validatedSignature,ruc=state.entity.ruc,meta=FLAT_40_OBJECTIVES.find(o=>o.id===objId),files=await objectivePackageFiles(objId,current,ruc);
          if(!meta||state.activeObjectiveId!==objId||state.entity.ruc!==ruc||current.validatedSignature!==signature||objectiveValidationSignature(objId,current)!==signature||objectivePendingInput()){toast("La ficha cambió durante la preparación. Revísala y valídala de nuevo.","warning");return;}
          const pdfName=`COBIT2019-${objId}-${state.schedule.globalStart||todayLocalISO()}.pdf`,pdf=objectivePdfBytes(meta,current),entries=[{name:"LEEME.txt",data:`Ficha ${objId} · COBIT 2019\r\nEl paquete incluye el PDF del objetivo y ${files.length} archivo(s) adjunto(s).\r\nLos enlaces externos aparecen en el PDF y no se descargan como archivos.\r\n`},{name:`01-Informe/${pdfName}`,data:pdf}];
          files.forEach((item,i)=>entries.push({name:`02-Evidencias/${String(i+1).padStart(2,"0")}-${objectiveSafeFileName(item.meta.name)}`,data:item.file}));
          const zip=await objectiveMakeZip(entries);
          if(state.activeObjectiveId!==objId||current.validatedSignature!==signature||objectiveValidationSignature(objId,current)!==signature||objectivePendingInput()){toast("La ficha cambió durante la preparación. Revísala y valídala de nuevo.","warning");return;}
          objectiveStartDownload(pdfName,new Blob([pdf],{type:"application/pdf"}));objectiveStartDownload(`COBIT2019-${objId}-evidencias.zip`,zip);toast("PDF y paquete preparados. Si el navegador bloquea descargas múltiples, permítelas.","success");
        }catch(err){console.error(err);toast(err&&err.message?err.message:"No se pudo preparar el PDF y el paquete de evidencias.","error");}finally{objectivePackageBusy=false;updateObjectiveValidationUi();}
      };

      // -----------------------------------------------------------------------
      // SECCIÓN 1: DATOS INSTITUCIONALES, INTEGRANTES DINÁMICOS Y 4 DOCUMENTOS
      // -----------------------------------------------------------------------
      const RB_INST_FIELDS=["ent-ruc","ent-nombre","ent-sector","ent-tamano","ent-gerente","ent-cargo","ent-email","ent-alcance","ent-fecha-inicio","ent-fecha-fin","privacy-reviewed","aud-int-unidad","aud-int-codigo","aud-ext-firma","aud-ext-ruc","aud-ext-registro","aud-ext-contrato","aud-confirmar-nombre","scope-risk","scope-ti","scope-compliance","scope-note"];
      const RB_NEW_FIELDS=["rb-audit-type","rb-audit-sector","rb-audit-name","rb-audit-size","rb-audit-place","rb-audit-modality","rb-audit-start","rb-audit-end","rb-new-ruc","rb-new-privacy"];
      const RB_TASK_FIELDS=["rb-act-name","rb-act-helper","rb-act-phase","rb-act-start","rb-act-end","rb-act-priority","rb-act-place","rb-act-desc"];
      const RB_MODAL_FIELDS=["act-name","act-helper","act-phase","act-start","act-end","act-priority","act-place","act-desc","act-reason"];
      const rbDraftMemory=new Map();
      let rbModalDraftId=null;
      function rbCacheActivityModal(){if(currentAudit&&rbModalDraftId&&!rbEl("modal-activity").classList.contains("hidden"))rbDraftWrite("activity",rbModalDraftId,{values:rbDraftFields(RB_MODAL_FIELDS)});}
      function rbDraftPrefix(){return "cobit-draft:"+String(window.COBIT_CONFIG?.supabaseUrl||"project")+":"+authSession.userId+":"}
      function rbDraftKey(kind,id=""){return rbDraftPrefix()+kind+":"+id}
      function rbDraftRead(kind,id){const k=rbDraftKey(kind,id);try{return JSON.parse(sessionStorage.getItem(k)||"null")||rbDraftMemory.get(k)||null}catch{return rbDraftMemory.get(k)||null}}
      function rbDraftWrite(kind,id,value){if(!authSession.userId)return;const k=rbDraftKey(kind,id);rbDraftMemory.set(k,value);try{sessionStorage.setItem(k,JSON.stringify(value))}catch{}}
      function rbDraftClear(kind,id){const k=rbDraftKey(kind,id);rbDraftMemory.delete(k);try{sessionStorage.removeItem(k)}catch{}}
      function rbDraftClearUser(){const prefix=rbDraftPrefix();for(const k of rbDraftMemory.keys())if(k.startsWith(prefix))rbDraftMemory.delete(k);try{for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i);if(k?.startsWith(prefix))sessionStorage.removeItem(k)}}catch{}}
      function rbDraftFields(ids){return Object.fromEntries(ids.filter(id=>rbEl(id)).map(id=>{const el=rbEl(id);return [id,el.type==="checkbox"?el.checked:el.value]}))}
      function rbRestoreFields(values){for(const [id,value] of Object.entries(values||{})){const el=rbEl(id);if(!el)continue;if(el.type==="checkbox")el.checked=value===true;else el.value=value}}
      function rbCacheInstitutional(){if(!currentAudit||!rbManager()||!rbEl("roles-panel").hidden||state.activeView!=="sec1")return;rbDraftWrite("institution",currentAudit.id,{values:rbDraftFields(RB_INST_FIELDS),scope:Array.from(document.querySelectorAll(".scope-checkbox:checked"),el=>el.value),ruc:rbRucDraft,lead:rbAuditorDraft,owner:currentAudit.auditor_id});}
      function rbRestoreInstitutionalDraft(){const d=rbDraftRead("institution",currentAudit.id);if(!d)return;rbRestoreFields(d.values);if(d.ruc?.ruc===rbEl("ent-ruc").value){rbRucDraft=d.ruc;rbRenderRucMeta("ent-ruc",d.ruc)}else{rbRucDraft=null;rbRenderRucMeta("ent-ruc",null)}if(d.owner===currentAudit.auditor_id&&d.lead?.perfilId===currentAudit.auditor_id)rbApplyAuditorDraft(d.lead,d.values["aud-confirmar-nombre"]===true);else rbApplyAuditorDraft(null);renderScopeSelector(d.scope);const start=rbEl("ent-fecha-inicio").value;rbEl("ent-fecha-fin").min=start||todayLocalISO();rbEl("ent-fecha-fin").max=start?addCalendarMonths(start,12):addCalendarMonths(todayLocalISO(),12);updateEntityDuration();toast("Borrador local recuperado. Revísalo antes de guardar.","info");}
      function rbCacheDashboard(){if(rbEl("roles-panel").hidden)return;if(rbTab==="newaudit"&&rbEl("rb-audit-name"))rbDraftWrite("newaudit","",{values:rbDraftFields(RB_NEW_FIELDS),ruc:rbNewRucDraft});if(rbTab==="newtask"&&rbAuditId&&rbEl("rb-act-name"))rbDraftWrite("newtask",rbAuditId,{values:rbDraftFields(RB_TASK_FIELDS)});}
      function rbRenderAssignment(){const wrap=rbEl("aud-assign-wrap");if(!wrap)return;wrap.hidden=!(authSession.role==="admin"&&currentAudit&&!currentAudit.auditor_id&&currentAudit.estado==="Borrador");if(!wrap.hidden)rbEl("aud-assign-owner").innerHTML='<option value="">Seleccionar auditor...</option>'+rbPersonOptions(rbPeople.filter(p=>p.activo&&p.rol==="auditor"));}
      window.rbAssignInstitutionalAuditor=async function(){const id=currentAudit?.id,owner=rbVal("aud-assign-owner"),btn=rbEl("aud-assign-btn");if(!id||authSession.role!=="admin"||currentAudit.auditor_id||!owner)return;btn.disabled=true;try{const {data,error}=await rbClient.rpc("asignar_auditor_institucional",{p_auditoria_id:id,p_auditor_id:owner});if(error)throw error;if(data!==true)throw new Error("No se pudo asignar; verifica el auditor y el estado.");if(currentAudit?.id!==id)return;currentAudit.auditor_id=owner;rbApplyAuditorDraft(null);await rbRefreshInstitutionalTeam();rbCacheInstitutional();toast("Auditor asignado.","success")}catch(e){toast(e.message||"No se pudo asignar.","error")}finally{btn.disabled=false}};
      function renderTeamMembersLists(){
        for(const type of ["int","ext"]){
          const host=rbEl(type+"-members-list");if(!host)continue;
          const members=state.entity[type+"Members"].filter(Boolean);
          host.innerHTML=members.length?members.map(name=>'<div class="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">'+rbEscape(name)+'</div>').join(""):'<p class="text-xs text-slate-500">No hay ayudantes activos asignados. Gestiona el equipo de esta auditoría.</p>';
          rbEl("aud-"+type+"-lider").value=state.entity[type+"Lider"]||"";
        }
      }
      async function rbRefreshInstitutionalTeam(){
        if(!currentAudit||!rbManager())return;
        const id=currentAudit.id;
        const [team,people]=await Promise.all([
          rbQuery(rbClient.from("equipo_auditoria").select("ayudante_id").eq("auditoria_id",id)),
          rbQuery(rbClient.from("perfiles").select("id,nombre,rol,activo").order("nombre"))
        ]);
        if(currentAudit?.id!==id)throw new Error("La auditoría cambió. Vuelve a abrirla.");
        rbPeople=people;
        const profile=people.find(p=>p.id===currentAudit.auditor_id&&p.activo&&p.rol==="auditor")?.nombre||"";
        const previousLookup=state.entity.auditorConsulta;
        if(previousLookup && (previousLookup.perfilId!==currentAudit.auditor_id||!rbNameMatches(profile,previousLookup.nombre)))state.entity.auditorConsulta=null;
        const lead=state.entity.auditorConsulta?.nombre||profile;
        if(rbEl("aud-cuenta-asignada"))rbEl("aud-cuenta-asignada").textContent=profile||"Sin auditor activo asignado";
        const members=people.filter(p=>p.activo&&p.rol==="ayudante"&&team.some(t=>t.ayudante_id===p.id)).map(p=>p.nombre);
        const before=JSON.stringify([state.entity.intLider,state.entity.extLider,state.entity.intMembers,state.entity.extMembers]);
        Object.assign(state.entity,{intLider:lead,extLider:lead,intMembers:members.slice(),extMembers:members.slice()});
        if(before!==JSON.stringify([lead,lead,members,members])&&state.actaSigned)invalidateScheduleWorkflow();
        renderTeamMembersLists();
        rbRenderAssignment();
      }

      // -----------------------------------------------------------------------
      // NAVEGACIÓN ENTRE VISTAS SEPARADAS (BLOQUE A Y BLOQUE B)
      // -----------------------------------------------------------------------
      window.navigateTo = function (viewName) {
        if(viewName !== "sec1") rbResetCedula();
        if(!rbManager()||!currentAudit||!rbEl("roles-panel").hidden)return;
        try {
          if (!auditSelectedThisSession) {
            if (authSession.authenticated) toast("Crea o abre una auditoría en Bienvenida para continuar.", "warning");
            return;
          }
          if ((viewName === "sec2" || viewName === "sec3") && (!state.sec1Completed||!currentAudit.auditor_id)) {
            toast("Complete primero los Datos Institucionales.", "warning");
            return;
          }
          if (viewName === "sec3" && !state.actaSigned) {
            toast("Suba el acta firmada en Cronograma y Gantt para habilitar Seguimiento.", "warning");
            return;
          }
          if (viewName === "sec4" && (!state.sec1Completed || !state.actaSigned)) {
            toast("Suba el Acta Firmada en la Sección 2 para habilitar los Resultados y Reportes PDF.", "warning");
            return;
          }

          state.activeView = viewName;
          document.querySelectorAll(".workspace-view").forEach(el => el.classList.add("hidden"));

          if (viewName === "sec1") {
            document.getElementById("view-sec1").classList.remove("hidden");
          } else if (viewName === "sec2") {
            document.getElementById("view-sec2").classList.remove("hidden");
            renderSection2();
          } else if (viewName === "sec3") {
            document.getElementById("view-sec3").classList.remove("hidden");
            renderJiraBoard();
          } else if (viewName === "sec4") {
            document.getElementById("view-sec4").classList.remove("hidden");
            renderSection4();
          }

          renderLeftSidebar();
          window.closeMobileSidebar();
        } catch (e) {
          console.error(e);
        }
      };

      window.navigateToObjective = function (objId) {
        if(!rbManager()||!currentAudit||!rbEl("roles-panel").hidden)return;
        try {
          if (!auditSelectedThisSession) {
            if (authSession.authenticated) toast("Crea o abre una auditoría en Bienvenida para continuar.", "warning");
            return;
          }
          if (!state.sec1Completed || !state.actaSigned) {
            toast("Complete los Datos Institucionales y suba el Acta Firmada para evaluar los objetivos COBIT 2019.", "warning");
            return;
          }

          const idx = FLAT_40_OBJECTIVES.findIndex(o => o.id === objId);
          if (idx === -1) return;

          const st = getObjectiveStatus(objId);
          if (st === "locked") {
            const prevObj = FLAT_40_OBJECTIVES[idx - 1];
            toast(`Acceso bloqueado: Debe completar primero el objetivo anterior (${prevObj.id} - ${prevObj.name}).`, "error");
            return;
          }

          const meta = FLAT_40_OBJECTIVES[idx];
          state.openDomains[meta.domainCode] = true;
          state.activeView = "obj";
          state.activeObjectiveId = objId;

          document.querySelectorAll(".workspace-view").forEach(el => el.classList.add("hidden"));
          document.getElementById("view-objective").classList.remove("hidden");

          renderObjectiveDedicatedView(objId);
          renderLeftSidebar();
          window.closeMobileSidebar();
        } catch (e) {
          console.error(e);
        }
      };

      // -----------------------------------------------------------------------
      // SECCIÓN 1: DATOS INSTITUCIONALES, MODALIDAD CONDICIONAL Y 4 DOCUMENTOS
      // -----------------------------------------------------------------------
      function rbValidCedula(value) {
        if (!/^\d{10}$/.test(value)) return false;
        const prov = Number(value.slice(0, 2));
        if (!((prov >= 1 && prov <= 24) || prov === 30) || Number(value[2]) > 5) return false;
        const sum = [...value.slice(0, 9)].reduce((total, digit, i) => {
          const n = Number(digit) * (i % 2 === 0 ? 2 : 1);
          return total + (n > 9 ? n - 9 : n);
        }, 0);
        return (10 - sum % 10) % 10 === Number(value[9]);
      }

      // Las cédulas nunca se persisten. Los resultados se aplican al guardar.
      let rbCedulaSeq=0, rbRucSeq=0, rbAuditorDraft=null, rbRucDraft=null, rbNewRucDraft=null;
      const rbCedulaDefault="Consulta opcional. El auditor asignado conserva su cuenta en Supabase.";
      function rbResetCedula(){
        ++rbCedulaSeq; ++rbRucSeq;
        const input=rbEl("ent-cedula");
        if(input)input.value="";
        for(const id of ["btn-consultar-cedula","btn-consultar-ruc","rb-new-ruc-btn"]){if(rbEl(id))rbEl(id).disabled=false}
        if(rbEl("cedula-status"))rbEl("cedula-status").textContent=rbCedulaDefault;
      }
      function rbNameMatches(profile,name){
        const tokens=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().match(/[a-z0-9]+/g)||[];
        const a=tokens(profile), b=tokens(name);
        return a.length>=2 && b.length>=2 && a.every(t=>b.includes(t));
      }
      function rbAssignedLead(){
        return rbPeople.find(p=>p.id===currentAudit?.auditor_id && p.activo && p.rol==="auditor")?.nombre||"";
      }
      function rbApplyAuditorDraft(draft,confirmed=false){
        rbAuditorDraft=draft;
        rbEl("aud-nombre-consultado").value=draft?.nombre||"";
        const check=rbEl("aud-confirmar-nombre");
        check.disabled=!(draft?.perfilId && draft.perfilId===currentAudit?.auditor_id && rbNameMatches(rbAssignedLead(),draft.nombre));
        check.checked=!check.disabled&&confirmed;
        rbEl("aud-cuenta-asignada").textContent=rbAssignedLead()||"Sin auditor activo asignado";
      }
      async function rbLookupError(error){
        try{const body=await error.context.json();if(typeof body?.error==="string")return body.error}catch{}
        return "No se pudo consultar. Revisa la función en Supabase o completa los datos manualmente.";
      }
      async function rbConsultarCedula(){
        const input=rbEl("ent-cedula"), button=rbEl("btn-consultar-cedula"), status=rbEl("cedula-status");
        if(button.disabled)return;
        if(!rbClient||!rbManager()||!currentAudit||!rbEl("roles-panel").hidden||["Archivada","Finalizada"].includes(currentAudit.estado)||!rbAssignedLead()){
          status.textContent="Abre una auditoría activa con un auditor asignado.";return;
        }
        if(!rbEl("privacy-reviewed").checked){status.textContent="Marca primero la revisión de protección de datos en Identificación Institucional.";return;}
        const cedula=input.value.trim();
        if(!rbValidCedula(cedula)){status.textContent="La cédula debe tener 10 dígitos y un verificador válido.";return;}
        const audit=currentAudit.id, owner=currentAudit.auditor_id,user=authSession.userId,seq=++rbCedulaSeq;
        const active=()=>seq===rbCedulaSeq&&rbManager()&&authSession.userId===user&&currentAudit?.id===audit&&currentAudit?.auditor_id===owner&&rbEl("roles-panel").hidden;
        button.disabled=true;status.textContent="Consultando auditor…";
        try{
          const {data,error}=await rbClient.functions.invoke(window.COBIT_CONFIG?.consultarCedulaFuncion||"consultar-cedula",{body:{auditoria_id:audit,cedula,base_legal_confirmada:true}});
          if(!active())return;
          if(error){const msg=await rbLookupError(error);if(active())status.textContent=msg;return;}
          if(input.value.trim()!==cedula||!rbEl("privacy-reviewed").checked){status.textContent="El formulario cambió. No se aplicó el nombre.";return;}
          if(typeof data?.nombre!=="string"||data.nombre.trim().length<2||data.nombre.length>250){status.textContent="No se recibió un nombre válido.";return;}
          rbApplyAuditorDraft({perfilId:owner,nombre:data.nombre.trim()});rbCacheInstitutional();
          input.value="";
          status.textContent=rbEl("aud-confirmar-nombre").disabled?"Nombre recuperado, pero no coincide con la cuenta asignada. No se guardará; revisa el perfil con el administrador.":"Nombre recuperado. Confirma que corresponde al auditor asignado y guarda los datos.";
        }catch{if(active())status.textContent="No se pudo realizar la consulta."}
        finally{if(active())button.disabled=false}
      }
      const rbRucKeys={tipo:"tipo_contribuyente",estado:"estado_contribuyente",regimen:"regimen",comercial:"nombre_comercial",direccion:"direccion_matriz"};
      function rbRenderRucMeta(prefix,draft){
        const host=rbEl(prefix+"-meta");if(!host)return;
        host.hidden=!draft;
        for(const [id,key] of Object.entries(rbRucKeys)){const el=rbEl(prefix+"-"+id);if(el)el.textContent=draft?.[key]||"No disponible";}
      }
      function rbRucChanged(isNew){
        const id=isNew?"rb-new-ruc":"ent-ruc",p=isNew?"rb-new-ruc":"ent-ruc",draft=isNew?rbNewRucDraft:rbRucDraft;
        if(draft&&draft.ruc!==rbVal(id)){
          if(isNew)rbNewRucDraft=null;else rbRucDraft=null;
          rbRenderRucMeta(p,null);
          const status=rbEl(isNew?"rb-new-ruc-status":"ruc-status");if(status)status.textContent="El RUC cambió; revisa la razón social antes de guardar.";
        }
      }
      async function rbConsultarRuc(isNew=false){
        const prefix=isNew?"rb-new-ruc":"ent-ruc", input=rbEl(prefix), button=rbEl(isNew?"rb-new-ruc-btn":"btn-consultar-ruc"), status=rbEl(isNew?"rb-new-ruc-status":"ruc-status"), name=rbEl(isNew?"rb-audit-name":"ent-nombre"), privacy=rbEl(isNew?"rb-new-privacy":"privacy-reviewed");
        if(!button||button.disabled||!rbManager()||!rbClient)return;
        if(isNew?(rbEl("roles-panel").hidden||rbTab!=="newaudit"||rbEl("rb-audit-fields").disabled):(!currentAudit||!rbEl("roles-panel").hidden||["Archivada","Finalizada"].includes(currentAudit.estado))){status.textContent="Abre una auditoría activa o el formulario de nueva auditoría.";return;}
        if(!privacy.checked){status.textContent="Confirma primero la revisión de protección de datos.";return;}
        const ruc=input.value.trim(),v=validateEcuadorRuc(ruc);
        if(!v.ok){status.textContent=v.msg;return;}
        const audit=isNew?null:currentAudit.id,user=authSession.userId,seq=++rbRucSeq,previous=name.value;
        const active=()=>seq===rbRucSeq&&rbManager()&&authSession.userId===user&&rbEl(prefix)===input&&(isNew?rbTab==="newaudit"&&!rbEl("roles-panel").hidden:rbEl("roles-panel").hidden&&currentAudit?.id===audit);
        button.disabled=true;status.textContent="Consultando RUC…";
        try{
          const {data,error}=await rbClient.functions.invoke(window.COBIT_CONFIG?.consultarRucFuncion||"consultar-ruc",{body:{auditoria_id:audit,ruc,base_legal_confirmada:true}});
          if(!active())return;
          if(error){const msg=await rbLookupError(error);if(active())status.textContent=msg;return;}
          if(input.value.trim()!==ruc||!privacy.checked||name.value!==previous){status.textContent="El formulario cambió. No se sobrescribieron los datos.";return;}
          if(typeof data?.nombre!=="string"||data.nombre.trim().length<2||data.nombre.length>250){status.textContent="No se recibió una razón social válida.";return;}
          const draft={ruc};
          for(const key of Object.values(rbRucKeys))draft[key]=typeof data[key]==="string"?data[key].slice(0,500):"";
          if(isNew)rbNewRucDraft=draft;else rbRucDraft=draft;
          name.value=data.nombre.trim();rbRenderRucMeta(prefix,draft);
          status.textContent="Datos recuperados. Revisa la razón social y los datos tributarios antes de guardar.";if(isNew)rbCacheDashboard();else rbCacheInstitutional();
        }catch{if(active())status.textContent="No se pudo consultar el RUC. Completa los datos manualmente."}
        finally{if(active())button.disabled=false}
      }

      function validateEcuadorRuc(ruc) {
        if (!/^\d{13}$/.test(ruc)) return { ok: false, msg: "Debe contener exactamente 13 dígitos numéricos." };
        const prov = parseInt(ruc.slice(0, 2), 10);
        if (!((prov >= 1 && prov <= 24) || prov === 30)) return { ok: false, msg: "Código de provincia inválido (01-24 o 30)." };
        const third = parseInt(ruc[2], 10);
        if (![0, 1, 2, 3, 4, 5, 6, 9].includes(third)) return { ok: false, msg: "Tercer dígito de RUC no válido." };
        if (ruc.slice(10, 13) === "000") return { ok: false, msg: "Los últimos 3 dígitos no pueden ser 000." };
        return { ok: true, msg: "Formato de RUC correcto ✓" };
      }

      function updateModalidadPanels() {
        const checked = document.querySelector('input[name="aud-modalidad"]:checked');
        const mod = currentAudit?.modalidad_auditoria || (checked ? checked.value : "Auditoría Interna");
        state.entity.modalidad = mod;

        const pInt = document.getElementById("panel-aud-interna");
        const pExt = document.getElementById("panel-aud-externa");
        const grid = document.getElementById("modalidad-panels-grid");

        if (mod === "Auditoría Interna") {
          pInt.classList.remove("hidden");
          pExt.classList.add("hidden");
          grid.className = "grid grid-cols-1 gap-4";
        } else if (mod === "Auditoría Externa") {
          pInt.classList.add("hidden");
          pExt.classList.remove("hidden");
          grid.className = "grid grid-cols-1 gap-4";
        }
      }

      function renderInitialDocsCards() {
        const container = document.getElementById("initial-docs-cards");
        if (!container) return;

        let uploadedCount = 0;
        container.innerHTML = INITIAL_DOC_DEFS.map(def => {
          const doc = state.docs[def.key] || { status: "pending", name: "", size: "", date: "", url: "" };
          if (doc.status === "cloud" || doc.status === "local") uploadedCount++;

          let badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400">Pendiente</span>`;
          if (doc.status === "uploading") badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 animate-pulse">Subiendo...</span>`;
          else if (doc.status === "cloud") badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Cargado en Supabase ✓</span>`;
          else if (doc.status === "local") badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">Respaldado Localmente ✓</span>`;
          else if (doc.status === "error") badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">Formato inválido</span>`;

          const hasFile = Boolean(doc.name);
          return `
            <div class="p-4 rounded-2xl border ${hasFile ? "border-indigo-300 dark:border-indigo-800 bg-indigo-50/20 dark:bg-indigo-950/20" : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40"} flex flex-col justify-between gap-3">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <h4 class="text-xs font-bold">${def.title}</h4>
                  ${badge}
                </div>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">${def.desc}</p>
              </div>

              ${hasFile ? `
                <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0">
                    <p class="font-semibold truncate text-indigo-600 dark:text-indigo-400">${objectiveEscape(doc.name)}</p>
                    <p class="text-[10px] text-slate-400">${doc.size} · ${doc.date}</p>
                  </div>
                  ${doc.storageKey ? `<button type="button" onclick="window.downloadInitialDocument('${def.key}')" class="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0" title="Descargar archivo"><i class="fa-solid fa-download"></i></button>` : doc.url && /^https?:\/\//i.test(doc.url) ? `<a href="${objectiveEscape(doc.url)}" target="_blank" rel="noopener noreferrer" class="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0" title="Abrir archivo"><i class="fa-solid fa-up-right-from-square"></i></a>` : ""}
                </div>
              ` : ""}

              <label class="cursor-pointer w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${hasFile ? "bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700" : "bg-indigo-600 hover:bg-indigo-700 text-white"}">
                <i class="fa-solid ${hasFile ? "fa-arrows-rotate" : "fa-upload"}"></i>
                <span>${hasFile ? "Reemplazar Archivo" : "Seleccionar Archivo"}</span>
                <input type="file" data-doc-key="${def.key}" accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg" class="doc-file-input hidden" />
              </label>
            </div>
          `;
        }).join("");

        const pill = document.getElementById("docs-progress-pill");
        if (pill) pill.textContent = `${uploadedCount} / ${INITIAL_DOC_DEFS.length} Cargados`;
      }

      async function handleInitialDocChange(docKey,file){
        if(!file)return;const prior=state.docs[docKey],aid=currentAudit?.id;
        if(!aid||!rbManager())return;
        try{if(!(await isValidObjectiveEvidence(file)))throw new Error("Archivo no válido o supera 25 MB.");
          const up=await CloudRepo.uploadFile(state.entity.ruc,docKey,file);
          if(currentAudit?.id!==aid)return;
          state.docs[docKey]={status:"cloud",name:file.name,size:(file.size/1024).toFixed(1)+" KB",date:new Date().toLocaleDateString("es-EC"),url:up.url,storageKey:up.path};
          renderInitialDocsCards();persistState(false);toast("Documento cargado en Supabase.","success");
        }catch(e){state.docs[docKey]=prior;renderInitialDocsCards();toast(e.message,"error")}
      }
      window.downloadInitialDocument=async function(docKey){try{const d=state.docs[docKey],f=await rbDownload(d?.url);if(!f)throw new Error("No hay un archivo disponible.");objectiveStartDownload(d.name,f)}catch(e){toast(e.message,"error")}};
      async function handleSubmitSection1(e) {
        e.preventDefault();
        rbResetCedula();
        try {
          const ruc = document.getElementById("ent-ruc").value.trim();
          const nombre = document.getElementById("ent-nombre").value.trim();
          const tipo = currentAudit?.tipo_entidad || document.getElementById("ent-tipo").value;
          const sector = document.getElementById("ent-sector").value;
          const areaSel = "TICs", otraArea = "";
          const gerente = document.getElementById("ent-gerente").value.trim();
          const cargo = document.getElementById("ent-cargo").value.trim();
          const email = document.getElementById("ent-email").value.trim();
          const fInicio = document.getElementById("ent-fecha-inicio").value;
          const fFin = document.getElementById("ent-fecha-fin").value;
          const alcance = document.getElementById("ent-alcance").value.trim();
          const privacyReviewed = document.getElementById("privacy-reviewed").checked;
          const tamano = document.getElementById("ent-tamano").value;
          const scopeIds = Array.from(document.querySelectorAll(".scope-checkbox:checked"), el => el.value);
          if (!tamano || !scopeIds.length) { toast("Selecciona el tamaño y al menos un objetivo de auditoría.", "warning"); return; }

          const rucCheck = validateEcuadorRuc(ruc);
          if (!rucCheck.ok) {
            toast(`RUC inválido: ${rucCheck.msg}`, "error");
            document.getElementById("ent-ruc").focus();
            return;
          }
          if (nombre.length < 3 || !tipo || !sector || !areaSel || (areaSel === "Otra" && otraArea.length < 2) || gerente.length < 3 || cargo.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || alcance.length < 8) {
            toast("Complete todos los campos obligatorios de la entidad y el alcance.", "error");
            return;
          }

          const today = todayLocalISO();
          if (!fInicio || !fFin || (fInicio < today && fInicio !== state.schedule.globalStart)) {
            toast("Seleccione fechas válidas a partir de hoy.", "error");
            return;
          }
          if (fInicio > addCalendarMonths(today,12) || fFin > addCalendarMonths(fInicio,12)) { toast("El inicio debe estar dentro del próximo año y el fin no puede superar un año desde el inicio.", "error"); return; }
          if (fFin < fInicio) { toast("La fecha de fin no puede ser anterior al inicio.", "error"); return; }
          if (!isBusinessDay(fInicio) || !isBusinessDay(fFin)) {
            toast("Las fechas de inicio y fin deben ser días hábiles (Lunes a Viernes, sin feriados).", "error");
            return;
          }
          const bDays = getBusinessDaysList(fInicio, fFin);
          if (bDays.length < 10 || bDays.length > 260) {
            toast(`El período debe tener entre 10 y 260 días hábiles (actual: ${bDays.length} días hábiles).`, "error");
            return;
          }

          const mod = currentAudit?.modalidad_auditoria || document.querySelector('input[name="aud-modalidad"]:checked')?.value;
          if(!["Auditoría Interna","Auditoría Externa"].includes(mod)){toast("Selecciona auditoría interna o externa.","warning");return;}
          await rbRefreshInstitutionalTeam();
          const intUnidad = document.getElementById("aud-int-unidad").value.trim();
          const consulta=rbEl("aud-confirmar-nombre").checked&&privacyReviewed&&rbAuditorDraft?.perfilId===currentAudit?.auditor_id&&rbNameMatches(rbAssignedLead(),rbAuditorDraft.nombre)?rbClone(rbAuditorDraft):null;
          const intLider = consulta?.nombre||rbAssignedLead();
          const intCodigo = document.getElementById("aud-int-codigo").value.trim();
          const cleanIntMembers = state.entity.intMembers.map(m => m.trim()).filter(Boolean);

          const extFirma = document.getElementById("aud-ext-firma").value.trim();
          const extRuc = document.getElementById("aud-ext-ruc").value.trim();
          const extLider = consulta?.nombre||rbAssignedLead();
          const extRegistro = document.getElementById("aud-ext-registro").value.trim();
          const extContrato = document.getElementById("aud-ext-contrato").value.trim();
          const cleanExtMembers = state.entity.extMembers.map(m => m.trim()).filter(Boolean);

          if (mod === "Auditoría Interna") {
            if (!intUnidad || !intLider || !intCodigo || cleanIntMembers.length === 0 || cleanIntMembers.length !== state.entity.intMembers.length) {
              toast("Complete todos los campos e integrantes del equipo de Auditoría Interna.", "error");
              return;
            }
          }
          if (mod === "Auditoría Externa") {
            if (!extFirma || !validateEcuadorRuc(extRuc).ok || !extLider || !extRegistro || !extContrato || cleanExtMembers.length === 0 || cleanExtMembers.length !== state.entity.extMembers.length) {
              toast("Complete todos los campos e integrantes de la Firma Auditora Externa.", "error");
              return;
            }
          }

          if (state.schedule.globalStart && (state.schedule.globalStart !== fInicio || state.schedule.globalEnd !== fFin)) {
            const reason = await askChangeReason("Cambiar las fechas de auditoría", "La modificación obligará a validar nuevamente el cronograma y el acta.");
            if (!reason) return;
            auditChangeReason = reason;
          }

          const priorEntity=rbClone(state.entity),priorScope=JSON.stringify(state.scopeIds||[]);
          state.entity = {
            ruc,
            nombre,
            tipo,
            tamano,
            sector,
            area: "TICs",
            otraArea,
            gerente,
            cargo,
            email,
            alcance,
            privacyReviewed,
            factoresAlcance:rbScopeInputs().factoresAlcance,
            auditorConsulta:consulta,
            registroRuc:privacyReviewed&&rbRucDraft?.ruc===ruc?rbClone(rbRucDraft):null,
            modalidad: mod,
            intUnidad,
            intLider,
            intCodigo,
            intMembers: cleanIntMembers.length ? cleanIntMembers : [""],
            extFirma,
            extRuc,
            extLider,
            extRegistro,
            extContrato,
            extMembers: cleanExtMembers.length ? cleanExtMembers : [""]
          };

          state.scopeIds = scopeIds;
          if(JSON.stringify(priorEntity)!==JSON.stringify(state.entity)||priorScope!==JSON.stringify(scopeIds))invalidateScheduleWorkflow();
          applyObjectiveScope();
          const datesChanged = state.schedule.globalStart !== fInicio || state.schedule.globalEnd !== fFin;
          state.schedule.globalStart = fInicio;
          state.schedule.globalEnd = fFin;
          if (datesChanged || !state.schedule.phases.length || !state.schedule.phases[0].start) {
            distributePhasesEvenly(fInicio, fFin);
            invalidateScheduleWorkflow();
          }

          state.sec1Completed = true;
          document.getElementById("header-entity-subtitle").textContent = `${state.entity.nombre} · ${state.entity.area}`;

          persistState(false);
          if(!(await rbFlushSave())){state.sec1Completed=false;return;}
          rbDraftClear("institution",currentAudit.id);
          toast("Datos institucionales validados. Cronograma Scrum & Gantt desbloqueado.", "success");
          window.navigateTo("sec2");
        } catch (err) {
          console.error(err);
        }
      }

      function restoreSection1Form() {
        rbResetCedula();
        const today = todayLocalISO();
        const max1Yr = addCalendarMonths(today,12);
        const fStartEl = document.getElementById("ent-fecha-inicio");
        const fEndEl = document.getElementById("ent-fecha-fin");
        fStartEl.min = state.schedule.globalStart&&state.schedule.globalStart<today?state.schedule.globalStart:today;
        fStartEl.max = max1Yr;
        fEndEl.min = today;
        fEndEl.max = max1Yr;

        const e = state.entity;
        document.getElementById("ent-ruc").value = e.ruc || "";
        document.getElementById("ent-nombre").value = e.nombre || "";
        document.getElementById("ent-tipo").value = e.tipo || "";
        document.getElementById("ent-tipo").disabled=!!currentAudit?.tipo_entidad;
        document.getElementById("ent-tamano").value = e.tamano || "";
        document.getElementById("ent-sector").value = e.sector || "";
        for(const [id,key] of [["scope-risk","riesgo"],["scope-ti","rolTI"],["scope-compliance","cumplimiento"],["scope-note","justificacion"]])rbEl(id).value=e.factoresAlcance?.[key]||(key==="justificacion"?"":"Por evaluar");
        renderScopeSelector(state.scopeIds);
        document.getElementById("ent-gerente").value = e.gerente || "";
        document.getElementById("ent-cargo").value = e.cargo || "";
        document.getElementById("ent-email").value = e.email || "";
        document.getElementById("ent-alcance").value = e.alcance || "";
        document.getElementById("privacy-reviewed").checked = e.privacyReviewed === true;
        rbRucDraft=e.registroRuc?.ruc===e.ruc?rbClone(e.registroRuc):null;
        rbRenderRucMeta("ent-ruc",rbRucDraft);
        rbApplyAuditorDraft(e.auditorConsulta||null,!!e.auditorConsulta);
        updateEntityDuration();

        const defStart = state.schedule.globalStart || nextBusinessDay(today);
        const defEnd = state.schedule.globalEnd || addBusinessDays(defStart, 14);
        fStartEl.value = defStart;
        fEndEl.min = defStart || today;
        fEndEl.max = addCalendarMonths(defStart,12);
        fEndEl.value = defEnd;
        updateEntityDuration();

        e.area="TICs";
        document.getElementById("ent-area").value="TICs";
        document.getElementById("wrap-ent-otra-area").classList.add("hidden");
        if(!["Auditoría Interna","Auditoría Externa"].includes(e.modalidad)){
          e.modalidad="Auditoría Interna";invalidateScheduleWorkflow();
        }

        document.getElementById("aud-int-unidad").value = e.intUnidad || "";
        document.getElementById("aud-int-lider").value = e.intLider || "";
        document.getElementById("aud-int-codigo").value = e.intCodigo || "";

        document.getElementById("aud-ext-firma").value = e.extFirma || "";
        document.getElementById("aud-ext-ruc").value = e.extRuc || "";
        document.getElementById("aud-ext-lider").value = e.extLider || "";
        document.getElementById("aud-ext-registro").value = e.extRegistro || "";
        document.getElementById("aud-ext-contrato").value = e.extContrato || "";

        renderTeamMembersLists();

        const rad = document.querySelector(`input[name="aud-modalidad"][value="${e.modalidad}"]`);
        if (rad) rad.checked = true;
        document.querySelectorAll('input[name="aud-modalidad"]').forEach(r=>{r.disabled=!!currentAudit?.modalidad_auditoria;r.closest("label")?.classList.toggle("hidden",!!currentAudit?.modalidad_auditoria&&r.value!==e.modalidad)});
        updateModalidadPanels();
        renderInitialDocsCards();

        if (e.nombre) {
          document.getElementById("header-entity-subtitle").textContent = `${e.nombre} · ${e.area}`;
        }
      }

      // -----------------------------------------------------------------------
      // SECCIÓN 2: CRONOGRAMA SCRUM ARRASTRABLE, FASES DINÁMICAS Y 4 BOTONES
      // -----------------------------------------------------------------------
      function invalidateScheduleWorkflow() {
        state.scheduleValidated = false;
        state.actaPdfDownloaded = false;
        state.actaSigned = false;
        state.actaFile = null;
      }

      function distributePhasesEvenly(startIso, endIso) {
        const days = getBusinessDaysList(startIso, endIso);
        state.schedule.workingDays = days.length;
        const count = state.schedule.phases.length;
        if (count === 0 || days.length < count) return;
        const chunk = Math.floor(days.length / count);
        let cursor = 0;
        for (let i = 0; i < count; i++) {
          const pStart = days[cursor];
          const endIdx = (i === count - 1) ? days.length - 1 : Math.min(days.length - 1, cursor + chunk - 1);
          const pEnd = days[endIdx];
          state.schedule.phases[i].code = `FASE ${i + 1}`;
          state.schedule.phases[i].start = pStart;
          state.schedule.phases[i].end = pEnd;
          cursor = Math.min(days.length - 1, endIdx + 1);
        }
      }

      window.addCustomPhase = async function () {
        const reason = await askChangeReason("Agregar fase", "Indica por qué se agrega una fase al cronograma.");
        if (!reason) return;
        auditChangeReason = reason;
        const nextNum = state.schedule.phases.length + 1;
        const lastPhase = state.schedule.phases[state.schedule.phases.length - 1];
        let defStart = state.schedule.globalStart;
        if (lastPhase && lastPhase.end < state.schedule.globalEnd) {
          defStart = addBusinessDays(lastPhase.end, 1);
          if (defStart > state.schedule.globalEnd) defStart = state.schedule.globalEnd;
        }
        state.schedule.phases.push({
          id: "PH-" + Date.now(),
          code: `FASE ${nextNum}`,
          name: `Fase ${nextNum}: Nueva Fase de Auditoría`,
          start: defStart,
          end: state.schedule.globalEnd
        });
        invalidateScheduleWorkflow();
        persistState(false);
        renderSection2();
        toast(`Fase ${nextNum} agregada. Ajuste su nombre y fechas.`, "info");
      };

      window.deleteCustomPhase = async function (idx) {
        if (state.schedule.phases.length <= 1) {
          toast("Debe existir al menos 1 fase en el cronograma.", "error");
          return;
        }
        const reason = await askChangeReason("Eliminar fase", "Se eliminarán también las actividades de esta fase. Indica el motivo.");
        if (!reason) return;
        auditChangeReason = reason;
        state.schedule.phases.splice(idx, 1);
        state.schedule.phases.forEach((p, i) => { p.code = `FASE ${i + 1}`; });
        state.schedule.activities = state.schedule.activities
          .filter(a => Number(a.phaseIdx) !== idx)
          .map(a => ({
            ...a,
            phaseIdx: Number(a.phaseIdx) > idx ? Number(a.phaseIdx) - 1 : Number(a.phaseIdx)
          }));
        invalidateScheduleWorkflow();
        persistState(false);
        renderSection2();
        toast("Fase eliminada del cronograma.", "info");
      };

      window.updatePhaseNameInline = async function (idx, val) {
        const phase = state.schedule.phases[idx];
        if (!phase || phase.name === val.trim()) return;
        if (!val.trim()) { renderSection2(); toast("El nombre de la fase es obligatorio.", "error"); return; }
        const reason = await askChangeReason("Cambiar nombre de fase", "Indica el motivo de la modificación.");
        if (!reason) { renderSection2(); return; }
        auditChangeReason = reason;
        phase.name = val.trim(); invalidateScheduleWorkflow(); persistState(false); renderSection2();
      };

      window.applyGlobalScheduleDates = async function () {
        const sInp = document.getElementById("sched-global-start").value;
        const eInp = document.getElementById("sched-global-end").value;
        const errEl = document.getElementById("sched-date-error");
        const today = todayLocalISO();

        errEl.classList.add("hidden");
        if (!sInp || !eInp || (sInp < today && sInp !== state.schedule.globalStart)) {
          errEl.textContent = "Seleccione fechas válidas a partir de hoy.";
          errEl.classList.remove("hidden");
          return;
        }
        if (sInp > addCalendarMonths(today,12) || eInp > addCalendarMonths(sInp,12)) {errEl.textContent = "El inicio debe estar dentro del próximo año y el fin dentro de un año desde el inicio.";errEl.classList.remove("hidden");return;}
        if (!isBusinessDay(sInp) || !isBusinessDay(eInp)) {
          errEl.textContent = "Las fechas deben corresponder a días hábiles (Lunes a Viernes, sin feriados).";
          errEl.classList.remove("hidden");
          return;
        }
        const bDays = getBusinessDaysList(sInp, eInp);
        if (bDays.length < 10 || bDays.length > 260) {
          errEl.textContent = `Período fuera de rango (${bDays.length} días hábiles). Debe estar entre 10 y 260 días hábiles.`;
          errEl.classList.remove("hidden");
          return;
        }

        if (sInp === state.schedule.globalStart && eInp === state.schedule.globalEnd) return;
        const reason = await askChangeReason("Cambiar período de auditoría", "Las fases se redistribuirán y el cronograma deberá validarse de nuevo.");
        if (!reason) { renderSection2(); return; }
        auditChangeReason = reason;
        const prevSpan = `${state.schedule.globalStart} al ${state.schedule.globalEnd}`;
        state.schedule.globalStart = sInp;
        state.schedule.globalEnd = eInp;
        distributePhasesEvenly(sInp, eInp);
        invalidateScheduleWorkflow();

        if (prevSpan !== `${sInp} al ${eInp}`) {
          state.schedule.changelog.unshift({
            date: new Date().toLocaleString("es-EC"),
            item: "Período Global de Auditoría",
            detail: `${prevSpan} → ${sInp} al ${eInp} (${bDays.length} días hábiles)`
          });
        }

        persistState(false);
        renderSection2();
        toast(`Período actualizado (${bDays.length} días hábiles). Vuelva a validar el cronograma.`, "info");
      };

      async function handlePhaseDateChange(phaseIdx, field, newVal) {
        if(!state.sec1Completed||!currentAudit?.auditor_id){toast("Completa primero los Datos Institucionales.","warning");return;}
        if (!isBusinessDay(newVal)) {
          toast("Seleccione un día hábil (Lunes a Viernes, excluyendo feriados).", "error");
          renderSection2();
          return;
        }
        const phases = state.schedule.phases;
        const p = phases[phaseIdx];
        if (!p || newVal < state.schedule.globalStart || newVal > state.schedule.globalEnd) {
          toast("Las fechas de fase deben estar dentro del período global de auditoría.", "error");
          renderSection2();
          return;
        }

        if (p[field] === newVal) return;
        if (field === "end" && newVal < p.start) { toast("La fecha de fin no puede ser anterior al inicio de la fase.", "error"); renderSection2(); return; }
        const reason = await askChangeReason("Cambiar fecha de la fase", "Indica el motivo de esta modificación.");
        if (!reason) { renderSection2(); return; }
        auditChangeReason = reason;
        if (field === "start") {
          if (newVal > p.end) p.end = newVal;
          p.start = newVal;
        } else {
          if (newVal < p.start) {
            toast("La fecha de fin no puede ser anterior al inicio de la fase.", "error");
            renderSection2();
            return;
          }
          p.end = newVal;
        }

        invalidateScheduleWorkflow();
        state.schedule.changelog.unshift({
          date: new Date().toLocaleString("es-EC"),
          item: `${p.code}: ${p.name}`,
          detail: `Fechas actualizadas (${p.start} al ${p.end})`
        });

        persistState(false);
        renderSection2();
        toast("Fechas de fase actualizadas.", "info");
      }

      // -----------------------------------------------------------------------
      // VALIDACIÓN INTEGRAL DEL CRONOGRAMA (FECHAS + MÍNIMO 1 ACTIVIDAD POR SEMANA)
      // -----------------------------------------------------------------------
      function evaluateScheduleValidity() {
        const errors = [];
        const gStart = state.schedule.globalStart;
        const gEnd = state.schedule.globalEnd;
        const allDays = getBusinessDaysList(gStart, gEnd);

        if (!gStart || !gEnd || allDays.length < 10) {
          errors.push("El período global debe tener al menos 10 días hábiles.");
          return { ok: false, errors, weeksStatus: [] };
        }

        if (state.schedule.phases.length === 0) {
          errors.push("Debe definir al menos una fase en el cronograma.");
        }

        state.schedule.phases.forEach((p, idx) => {
          if (!p.name || p.name.trim().length < 3) {
            errors.push(`La Fase ${idx + 1} requiere un nombre descriptivo.`);
          }
          if (!p.start || !p.end || !isBusinessDay(p.start) || !isBusinessDay(p.end)) {
            errors.push(`${p.code}: las fechas de inicio y fin deben ser días hábiles.`);
          } else if (p.start < gStart || p.end > gEnd || p.end < p.start) {
            errors.push(`${p.code} (${p.start} al ${p.end}) está fuera del rango global (${gStart} al ${gEnd}).`);
          }
        });

        if (state.schedule.activities.length === 0) {
          errors.push("Debe registrar actividades en el tablero Scrum.");
        }

        state.schedule.activities.forEach(act => {
          const ph = state.schedule.phases[Number(act.phaseIdx)];
          if (!ph) {
            errors.push(`La actividad "${act.name}" no tiene una fase válida asignada.`);
            return;
          }
          if (!act.start || !act.end || !isBusinessDay(act.start) || !isBusinessDay(act.end) || act.end < act.start) {
            errors.push(`La actividad "${act.name}" tiene fechas hábiles inválidas.`);
          } else if (act.start < gStart || act.end > gEnd) {
            errors.push(`La actividad "${act.name}" (${act.start} al ${act.end}) sale del rango global de auditoría (${gStart} al ${gEnd}).`);
          } else if (act.start < ph.start || act.end > ph.end) {
            errors.push(`La actividad "${act.name}" (${act.start} al ${act.end}) debe estar dentro de ${ph.code} (${ph.start} al ${ph.end}).`);
          }
        });

        // Verificar que CADA semana tenga mínimo 1 actividad
        const weeksStatus = [];
        for (const week of calendarWeeks(allDays)) {
          const chunk = week.days;
          const wNum = week.num;
          const wStart = chunk[0];
          const wEnd = chunk[chunk.length - 1];
          const countInWeek = state.schedule.activities.filter(act =>
            act.start && act.end && act.start <= wEnd && act.end >= wStart
          ).length;
          weeksStatus.push({ num: wNum, start: wStart, end: wEnd, count: countInWeek });
          if (countInWeek === 0) {
            errors.push(`La Semana ${wNum} (${wStart} al ${wEnd}) no tiene ninguna actividad programada (mínimo 1 por semana).`);
          }
        }

        return { ok: errors.length === 0, errors, weeksStatus };
      }

      window.validateFullSchedule = function () {
        const res = evaluateScheduleValidity();
        const fb = document.getElementById("schedule-validation-feedback");

        if (!res.ok) {
          state.scheduleValidated = false;
          state.actaPdfDownloaded = false;
          state.actaSigned = false;
          if (fb) {
            fb.className = "p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs space-y-1";
            fb.innerHTML = `<p class="font-extrabold"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Validación con observaciones (${res.errors.length}):</p><ul class="list-disc pl-5 space-y-0.5">${res.errors.map(er => `<li>${er}</li>`).join("")}</ul>`;
          }
          toast("Corrija las observaciones del cronograma antes de descargar el PDF.", "error");
        } else {
          state.scheduleValidated = true;
          if (fb) {
            fb.className = "p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold";
            fb.innerHTML = `<i class="fa-solid fa-circle-check mr-1"></i> Cronograma validado correctamente: todas las fases y actividades están dentro del período hábil y todas las semanas tienen al menos 1 actividad. Ya puede descargar el PDF.`;
          }
          toast("¡Información del cronograma validada! Botón DESCARGAR PDF habilitado.", "success");
        }

        persistState(false);
        updateActaStatusUI();
        renderLeftSidebar();
      };

      function renderSection2() {
        const today = todayLocalISO();
        const max1Yr = addCalendarMonths(today,12);
        const sInp = document.getElementById("sched-global-start");
        const eInp = document.getElementById("sched-global-end");
        sInp.min = today;
        sInp.max = max1Yr;
        eInp.min = today;
        eInp.max = state.schedule.globalStart ? addCalendarMonths(state.schedule.globalStart,12) : max1Yr;
        sInp.value = state.schedule.globalStart || "";
        eInp.value = state.schedule.globalEnd || "";

        const bDays = getBusinessDaysList(state.schedule.globalStart, state.schedule.globalEnd);
        state.schedule.workingDays = bDays.length;
        document.getElementById("sched-working-days-lbl").textContent = `${bDays.length} días hábiles`;
        document.getElementById("changelog-badge").textContent = state.schedule.changelog.length;

        const borderColors = ["border-indigo-500", "border-sky-500", "border-emerald-500", "border-amber-500", "border-purple-500", "border-rose-500"];
        document.getElementById("phases-config-grid").innerHTML = state.schedule.phases.map((p, idx) => {
          const pDays = getBusinessDaysList(p.start, p.end).length;
          return `
            <div class="p-3.5 rounded-2xl border-l-4 ${borderColors[idx % borderColors.length]} border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">FASE ${idx + 1}</span>
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">${pDays} días háb.</span>
                  ${state.schedule.phases.length > 1 ? `
                    <button type="button" onclick="window.deleteCustomPhase(${idx})" class="p-1 rounded text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/60" title="Eliminar fase">
                      <i class="fa-solid fa-trash-can text-[11px]"></i>
                    </button>
                  ` : ""}
                </div>
              </div>
              <input type="text" value="${objectiveEscape(p.name)}" onchange="window.updatePhaseNameInline(${idx}, this.value)" placeholder="Nombre de la fase..." class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500" />
              <div class="grid grid-cols-2 gap-2 pt-0.5">
                <div>
                  <label class="block text-[10px] text-slate-400 mb-0.5">Inicio Fase</label>
                  <input type="date" value="${p.start}" min="${state.schedule.globalStart}" max="${state.schedule.globalEnd}" data-phase-idx="${idx}" data-phase-field="start" class="phase-date-input w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono" />
                </div>
                <div>
                  <label class="block text-[10px] text-slate-400 mb-0.5">Fin Fase</label>
                  <input type="date" value="${p.end}" min="${state.schedule.globalStart}" max="${state.schedule.globalEnd}" data-phase-idx="${idx}" data-phase-field="end" class="phase-date-input w-full px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono" />
                </div>
              </div>
            </div>
          `;
        }).join("");

        renderJiraBoard();
        renderDynamicGantt();
        renderPlanningCalendar();
        updateActaStatusUI();
      }

      let planningCalendar = null, planningPhase = null;
      const planningColors = ["#4f46e5", "#0284c7", "#059669", "#d97706", "#9333ea", "#e11d48"];
      function renderPlanningCalendar() {
        const host = document.getElementById("activities-by-phase"), calendarHost = document.getElementById("audit-calendar");
        if(planningPhase !== null && !state.schedule.phases[planningPhase]) planningPhase=null;
        const summary=document.getElementById("planning-summary"), filterLabel=document.getElementById("calendar-filter-label");
        summary.replaceChildren();
        [[state.schedule.phases.length,"fases"],[state.schedule.activities.length,"actividades"]].forEach(([number,label])=>{const item=document.createElement("span"),count=document.createElement("strong");item.className="planning-stat";count.textContent=number;item.append(count,document.createTextNode(" "+label));summary.append(item);});
        filterLabel.textContent=planningPhase===null?"Mostrando todas las fases":`Mostrando ${state.schedule.phases[planningPhase].code}`;
        host.replaceChildren();
        const editablePhases=Array.from(document.querySelectorAll("#phases-config-grid > div"));
        state.schedule.phases.forEach((phase, index) => {
          const row=document.createElement("article"),top=document.createElement("div"),heading=document.createElement("div"),code=document.createElement("div"),title=document.createElement("h3"),dates=document.createElement("div"),count=document.createElement("span"),actions=document.createElement("div"),add=document.createElement("button"),filter=document.createElement("button"),list=document.createElement("ul");
          row.className="phase-card"+(planningPhase===index?" is-filtered":"");row.style.setProperty("--phase-color",planningColors[index%planningColors.length]);top.className="phase-top";code.className="phase-code";code.textContent=phase.code;title.className="phase-name";title.textContent=phase.name;dates.className="phase-dates";
          const readable=d=>d?d.split("-").reverse().join("/"):"Sin fecha";dates.textContent=readable(phase.start)+" — "+readable(phase.end);heading.append(code,title,dates);top.append(heading,count);row.append(top);if(editablePhases[index])row.append(editablePhases[index].cloneNode(true));
          const items=state.schedule.activities.filter(a=>a.phaseIdx===index);
          count.className="phase-count";count.textContent=items.length+(items.length===1?" actividad":" actividades");list.className="phase-activities";
          if (!items.length) {const li=document.createElement("li");li.className="phase-empty";li.textContent="Aún no hay actividades en esta fase.";list.append(li);}
          items.forEach(a=>{const li=document.createElement("li"),button=document.createElement("button"),name=document.createElement("strong"),detail=document.createElement("span");button.type="button";button.className="phase-activity";name.textContent=a.name;detail.textContent=readable(a.start)+" — "+readable(a.end)+" · "+a.status;button.append(name,detail);button.onclick=()=>window.openActivityModal(a.id);li.append(button);list.append(li);});
          add.type="button";add.className="phase-action add";add.textContent="＋ Agregar actividad";add.onclick=()=>window.openActivityModal(null,index,true);
          filter.type="button";filter.className="phase-action";filter.textContent=planningPhase===index?"Mostrar todas":"Ver en calendario";filter.setAttribute("aria-pressed",planningPhase===index?"true":"false");filter.onclick=()=>{planningPhase=planningPhase===index?null:index;renderPlanningCalendar();};actions.className="phase-actions";actions.append(add,filter);row.append(list,actions);host.append(row);
        });
        if (!window.FullCalendar) {calendarHost.textContent="No se pudo cargar el calendario; usa la lista y el diagrama de Gantt.";return;}
        if (!planningCalendar) {planningCalendar=new FullCalendar.Calendar(calendarHost,{locale:"es",initialView:"dayGridMonth",firstDay:1,height:"auto",headerToolbar:{left:"prev,next today",center:"title",right:"dayGridMonth,timeGridWeek"},buttonText:{today:"Hoy",month:"Mes",week:"Semana"},dateClick:info=>{const i=state.schedule.phases.findIndex(p=>p.start<=info.dateStr&&p.end>=info.dateStr);if(i<0){toast("Selecciona una fecha dentro de una fase.","warning");return;}window.openActivityModal(null,i);document.getElementById("act-start").value=info.dateStr;document.getElementById("act-end").value=info.dateStr;},eventClick:info=>window.openActivityModal(info.event.id)}); planningCalendar.render();if(state.schedule.globalStart)planningCalendar.gotoDate(state.schedule.globalStart);}
        planningCalendar.removeAllEvents();state.schedule.activities.filter(a=>planningPhase===null||a.phaseIdx===planningPhase).forEach(a=>planningCalendar.addEvent({id:a.id,title:a.name,start:a.start,end:addCalDays(a.end,1),allDay:true,backgroundColor:planningColors[a.phaseIdx%planningColors.length]}));
        if(state.activeView==="sec2")requestAnimationFrame(()=>planningCalendar.updateSize());
      }
      window.renderSection2Safe = function () {
        persistState(false);
        renderJiraBoard();
        renderDynamicGantt();
        renderPlanningCalendar();
      };

      // -----------------------------------------------------------------------
      // TABLERO SCRUM ARRASTRABLE ENTRE FASES Y ESTADOS + COBERTURA SEMANAL
      // -----------------------------------------------------------------------
      let trackingFilter="all",trackingListOpen=false;
      const trackingCategories=[
        {key:"ok",label:"Cumple",color:"var(--tr-ok)"},
        {key:"partial",label:"Parcial",color:"var(--tr-partial)"},
        {key:"no",label:"No cumple",color:"var(--tr-no)"},
        {key:"na",label:"No aplica",color:"var(--tr-na)"},
        {key:"other",label:"Sin clasificar",color:"var(--tr-other)"},
        {key:"pending",label:"Pendientes",color:"var(--tr-pending)"}
      ];
      function trackingCategory(data){if(!data||!data.completed)return "pending";if(data.compliance==="Cumple Totalmente")return "ok";if(data.compliance==="Cumple Parcialmente")return "partial";if(data.compliance==="No Cumple / Brecha Crítica")return "no";if(data.compliance==="No Aplica Justificado")return "na";return "other";}
      function renderObjectiveTracking(){
        const root=document.getElementById("objective-tracking");if(!root)return;
        const objectives=FLAT_40_OBJECTIVES.map(meta=>({meta,data:state.objectivesData[meta.id],category:trackingCategory(state.objectivesData[meta.id])}));
        const counts={ok:0,partial:0,no:0,na:0,other:0,pending:0};objectives.forEach(o=>counts[o.category]++);
        const total=objectives.length,done=total-counts.pending,pct=total?Math.round(done/total*1000)/10:0,formatPct=Number.isInteger(pct)?String(pct):pct.toFixed(1).replace(".",",");
        document.getElementById("tracking-percent").textContent=formatPct+" %";document.getElementById("tracking-progress").textContent=`${done} de ${total}`;document.getElementById("tracking-pending").textContent=`${counts.pending} ${counts.pending===1?'pendiente':'pendientes'}`;
        const segments=[];let position=0;trackingCategories.forEach(c=>{const start=position;position+=total?counts[c.key]/total*100:0;if(counts[c.key])segments.push(`${c.color} ${start}% ${position}%`);});
        const donut=document.getElementById("tracking-donut");donut.style.background=segments.length?`conic-gradient(${segments.join(", ")})`:"var(--tr-pending)";donut.setAttribute("aria-label",`${done} de ${total} objetivos evaluados. `+trackingCategories.filter(c=>counts[c.key]).map(c=>`${c.label}: ${counts[c.key]}`).join(", ")+".");
        const filters=document.getElementById("tracking-filters");filters.replaceChildren();
        trackingCategories.filter(c=>c.key!=="other"||counts.other>0).forEach(category=>{
          const btn=document.createElement("button"),line=document.createElement("span"),dot=document.createElement("span"),label=document.createElement("span"),count=document.createElement("span");
          btn.type="button";btn.className="tracking-filter";btn.style.setProperty("--tr-color",category.color);btn.dataset.trackingFilter=category.key;btn.setAttribute("aria-pressed",trackingFilter===category.key?"true":"false");
          line.className="tracking-filter-line";dot.className="tracking-dot";dot.setAttribute("aria-hidden","true");label.textContent=category.label;line.append(dot,label);count.className="tracking-filter-count";count.textContent=counts[category.key];btn.append(line,count);
          btn.setAttribute("aria-label",`${category.label}: ${counts[category.key]} objetivos`);btn.addEventListener("click",()=>{trackingFilter=category.key;trackingListOpen=true;renderObjectiveTracking();document.querySelector(`[data-tracking-filter="${category.key}"]`)?.focus({preventScroll:true});});filters.append(btn);
        });
        const results=document.getElementById("tracking-results"),toggle=document.getElementById("tracking-toggle-list");results.hidden=!trackingListOpen;toggle.textContent=trackingListOpen?"Ocultar listado":"Ver listado de objetivos";toggle.setAttribute("aria-expanded",trackingListOpen?"true":"false");
        const selected=trackingCategories.find(c=>c.key===trackingFilter);document.getElementById("tracking-list-title").textContent=selected?`${selected.label} · ${counts[selected.key]}`:`Todos los objetivos · ${total}`;
        const list=document.getElementById("tracking-list");list.replaceChildren();const shown=objectives.filter(o=>trackingFilter==="all"||o.category===trackingFilter);
        if(!shown.length){const empty=document.createElement("p");empty.className="tracking-empty";empty.textContent="No hay objetivos en esta categoría.";list.append(empty);return;}
        shown.forEach(o=>{
          const category=trackingCategories.find(c=>c.key===o.category),btn=document.createElement("button"),dot=document.createElement("span"),body=document.createElement("span"),code=document.createElement("span"),name=document.createElement("span"),status=document.createElement("span"),locked=getObjectiveStatus(o.meta.id)==="locked";
          btn.type="button";btn.className="tracking-objective";btn.dataset.trackingObjective=o.meta.id;btn.style.setProperty("--tr-color",category.color);btn.disabled=locked;btn.title=locked?"Este objetivo todavía está bloqueado.":"Abrir ficha del objetivo";
          dot.className="tracking-dot";dot.setAttribute("aria-hidden","true");code.className="tracking-objective-code";code.textContent=o.meta.id;name.className="tracking-objective-name";name.textContent=o.meta.name;body.append(code,name);status.className="tracking-objective-status";status.textContent=category.label;btn.append(dot,body,status);btn.addEventListener("click",()=>window.navigateToObjective(o.meta.id));list.append(btn);
        });
      }
      function renderJiraBoard() {
        renderObjectiveTracking();
        const validity = evaluateScheduleValidity();
        const covBanner = document.getElementById("weekly-coverage-banner");
        if (covBanner) {
          if (validity.weeksStatus.length === 0) {
            covBanner.className = "hidden";
          } else {
            const missingWeeks = validity.weeksStatus.filter(w => w.count === 0);
            covBanner.className = missingWeeks.length > 0
              ? "p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex flex-wrap items-center gap-2"
              : "p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex flex-wrap items-center gap-2";

            covBanner.innerHTML = `
              <span class="font-bold"><i class="fa-solid ${missingWeeks.length > 0 ? "fa-calendar-xmark" : "fa-calendar-check"} mr-1"></i> Cobertura Semanal:</span>
              ${validity.weeksStatus.map(w => `
                <span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold ${w.count > 0 ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}">
                  Sem ${w.num}: ${w.count} act.
                </span>
              `).join("")}
            `;
          }
        }

        const cols = ["Por Hacer", "En Progreso", "En Revisión", "Completado"];
        const colIcons = {
          "Por Hacer": "fa-regular fa-circle text-slate-400",
          "En Progreso": "fa-solid fa-spinner text-indigo-500",
          "En Revisión": "fa-solid fa-clock text-amber-500",
          "Completado": "fa-solid fa-circle-check text-emerald-500"
        };
        const phaseBadges = ["bg-indigo-600", "bg-sky-600", "bg-emerald-600", "bg-amber-600", "bg-purple-600", "bg-rose-600"];

        document.getElementById("jira-board-columns").innerHTML = state.schedule.phases.map((ph, pIdx) => {
          const badgeCls = phaseBadges[pIdx % phaseBadges.length];
          return `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-3.5 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold text-white ${badgeCls} shrink-0">FASE ${pIdx + 1}</span>
                  <span class="text-xs font-extrabold truncate">${objectiveEscape(ph.name)}</span>
                  <span class="text-[10px] font-mono text-slate-400 shrink-0">(${ph.start} → ${ph.end})</span>
                </div>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-4 gap-3">
                ${cols.map(col => {
                  const items = state.schedule.activities.filter(a => Number(a.phaseIdx) === pIdx && a.status === col);
                  return `
                    <div
                      ondragover="window.onScrumDragOver(event)"
                      ondragleave="window.onScrumDragLeave(event)"
                      ondrop="window.onScrumDrop(event, ${pIdx}, '${col}')"
                      class="scrum-dropzone p-3 rounded-xl bg-white/80 dark:bg-slate-900/70 border-2 border-dashed border-slate-200 dark:border-slate-700/80 flex flex-col gap-2 min-h-[120px] transition-colors"
                    >
                      <div class="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
                        <span class="text-[11px] font-bold flex items-center gap-1.5"><i class="${colIcons[col]}"></i> ${col}</span>
                        <span class="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800">${items.length}</span>
                      </div>

                      <div class="space-y-2 flex-1">
                        ${items.length === 0 ? `<p class="text-[10px] text-slate-400 text-center py-4 select-none">Arrastre una actividad aquí</p>` : items.map(act => `
                          <div
                            draggable="true"
                            ondragstart="window.onScrumDragStart(event, '${act.id}')"
                            class="cursor-grab active:cursor-grabbing p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-indigo-400 space-y-1.5 transition"
                          >
                            <div class="flex items-start justify-between gap-2">
                              <span class="text-[10px] font-mono text-slate-400 flex items-center gap-1"><i class="fa-solid fa-grip-vertical"></i> ${act.priority}</span>
                            </div>
                            <p class="text-xs font-semibold leading-snug">${objectiveEscape(act.name)}</p>
                            <div class="text-[10px] font-mono text-slate-500">${act.start} → ${act.end}</div>
                            <label class="text-[10px] font-semibold">Estado <select aria-label="Cambiar estado de la actividad" class="text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" onchange="window.setScrumStatus('${act.id}',this.value)">${cols.map(option=>`<option value="${option}" ${act.status===option?'selected':''}>${option}</option>`).join('')}</select></label>
                          </div>
                        `).join("")}
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `;
        }).join("");
      }

      window.onScrumDragStart = function (e, actId) {
        draggedActivityId = actId;
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", actId);
        }
      };

      window.onScrumDragOver = function (e) {
        e.preventDefault();
        const zone = e.currentTarget;
        if (zone) zone.classList.add("border-indigo-500", "bg-indigo-50/40", "dark:bg-indigo-950/30");
      };

      window.onScrumDragLeave = function (e) {
        const zone = e.currentTarget;
        if (zone) zone.classList.remove("border-indigo-500", "bg-indigo-50/40", "dark:bg-indigo-950/30");
      };

      window.onScrumDrop = async function (e, targetPhaseIdx, targetStatus) {
        e.preventDefault();
        if(!currentAudit||!state.actaSigned){toast("Sube el acta firmada antes de cambiar estados.","warning");return;}
        try{await rbRequirePlan(currentAudit.id);}catch(err){toast(err.message,"error");return;}
        const zone = e.currentTarget;
        if (zone) zone.classList.remove("border-indigo-500", "bg-indigo-50/40", "dark:bg-indigo-950/30");

        const actId = draggedActivityId || (e.dataTransfer ? e.dataTransfer.getData("text/plain") : null);
        draggedActivityId = null;
        if (!actId) return;

        const idx = state.schedule.activities.findIndex(a => a.id === actId);
        if (idx === -1) return;

        const act = state.schedule.activities[idx];
        const targetPhase = state.schedule.phases[targetPhaseIdx];
        if (!targetPhase) return;

        const oldPhaseIdx = Number(act.phaseIdx);
        const oldStatus = act.status;
        if(oldPhaseIdx !== targetPhaseIdx){toast("La fase se modifica desde Cronograma y Gantt; aquí puedes actualizar el estado.","warning");return;}
        if (oldPhaseIdx === targetPhaseIdx && oldStatus === targetStatus) return;

        const reason = await askChangeReason("Cambiar estado de actividad", "Indica por qué se actualiza el estado de seguimiento.");
        if (!reason) { renderSection2(); return; }
        auditChangeReason = reason;

        act.phaseIdx = targetPhaseIdx;
        act.status = targetStatus;

        // Si cambió de fase y sus fechas quedan fuera de la nueva fase, ajustarlas dentro de la nueva fase
        if (act.start < targetPhase.start || act.end > targetPhase.end) {
          const dur = Math.max(1, getBusinessDaysList(act.start, act.end).length);
          act.start = targetPhase.start;
          const proposedEnd = addBusinessDays(targetPhase.start, dur - 1);
          act.end = proposedEnd > targetPhase.end ? targetPhase.end : proposedEnd;
        }

        state.schedule.changelog.unshift({
          date: new Date().toLocaleString("es-EC"),
          item: `Scrum Drag & Drop: ${act.name}`,
          detail: `Fase ${oldPhaseIdx + 1} (${oldStatus}) → Fase ${targetPhaseIdx + 1} (${targetStatus})`
        });

        persistState(false);
        renderSection2();
        toast(`Actividad movida a Fase ${targetPhaseIdx + 1} · ${targetStatus}.`, "info");
      };

      window.setScrumStatus = async function(id,status){if(!currentAudit||!state.actaSigned){toast("Sube el acta firmada antes de cambiar estados.","warning");return;}try{await rbRequirePlan(currentAudit.id)}catch(err){toast(err.message,"error");return;}const act=state.schedule.activities.find(a=>a.id===id);if(!act||!["Por Hacer","En Progreso","En Revisión","Completado"].includes(status)||act.status===status)return;const reason=await askChangeReason("Cambiar estado de actividad","Indica el motivo de la actualización.");if(!reason){renderSection2();return;}auditChangeReason=reason;const previous=act.status;act.status=status;state.schedule.changelog.unshift({date:new Date().toLocaleString("es-EC"),item:`Seguimiento: ${act.name}`,detail:`${previous} → ${status}`});persistState(false);renderSection2();toast(`Estado actualizado: ${status}.`,"success");};

      function renderDynamicGantt() {
        const wrap = document.getElementById("gantt-wrapper");
        const legend = document.getElementById("gantt-legend-bar");
        const allDays = getBusinessDaysList(state.schedule.globalStart, state.schedule.globalEnd);

        if (allDays.length === 0) {
          wrap.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">Defina el período de auditoría para visualizar el Diagrama de Gantt.</div>`;
          return;
        }

        const weeks=calendarWeeks(allDays),totalWeeks=weeks.length;
        const phaseColors = [
          { bar: "bg-indigo-600", soft: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300" },
          { bar: "bg-sky-600", soft: "bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300" },
          { bar: "bg-emerald-600", soft: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300" },
          { bar: "bg-amber-600", soft: "bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300" },
          { bar: "bg-purple-600", soft: "bg-purple-50 dark:bg-purple-950/50 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300" },
          { bar: "bg-rose-600", soft: "bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300" }
        ];

        if (legend) {
          legend.innerHTML = `
            <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono">${totalWeeks} Semana(s) · ${allDays.length} Días Hábiles</span>
            ${state.schedule.phases.map((p, i) => `
              <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded ${phaseColors[i % phaseColors.length].bar}"></span> Fase ${i + 1}</span>
            `).join("")}
          `;
        }

        const dayWidth = totalWeeks <= 3 ? 38 : totalWeeks <= 6 ? 28 : 22;
        const timelineWidth = allDays.length * dayWidth;
        const dayNames = ["D", "L", "M", "X", "J", "V", "S"];

        const weekBoundaries=weeks.map((w,i)=>weeks.slice(0,i+1).reduce((n,x)=>n+x.days.length,0)*dayWidth);
        const weekLines=weekBoundaries.map(x=>'<span aria-hidden="true" style="position:absolute;left:'+x+'px;top:0;bottom:0;border-left:1px solid #94a3b840;pointer-events:none"></span>').join("");

        let html = `
          <div style="width: ${250 + timelineWidth}px;">
            <div class="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/90">
              <div class="w-[250px] shrink-0 px-4 py-3 border-r border-slate-200 dark:border-slate-700 flex flex-col justify-center">
                <span class="text-xs font-extrabold uppercase tracking-wider">Fases y Actividades</span>
                <span class="text-[10px] text-slate-400">Escala proporcional en días hábiles</span>
              </div>
              <div class="flex flex-1">
                ${weeks.map((w, wIdx) => `
                  <div style="width: ${w.days.length * dayWidth}px;" class="shrink-0 border-r-2 border-slate-300 dark:border-slate-700 ${wIdx % 2 === 1 ? "bg-slate-200/40 dark:bg-slate-900/40" : ""}">
                    <div class="gantt-week-head text-center border-b border-slate-200 dark:border-slate-700" title="Semana ${w.num} · ${w.range}">
                      <span class="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 block">${w.days.length>=4?"Semana ":"S"}${w.num}</span>
                      ${w.days.length>=3?'<span class="text-[9px] font-mono text-slate-500">'+w.range+'</span>':''}
                    </div>
                    <div class="flex">
                      ${w.days.map(dIso => {
                        const dt = parseLocalISO(dIso);
                        return `<div style="width: ${dayWidth}px;" title="${dIso}" class="py-1 text-center text-[10px] font-mono text-slate-600 dark:text-slate-300 border-r border-slate-200/70 dark:border-slate-800 last:border-r-0">${dayNames[dt.getDay()]}<br><span class="text-[9px] text-slate-400">${dIso.slice(8)}</span></div>`;
                      }).join("")}
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>

            <div class="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
        `;

        state.schedule.phases.forEach((p, idx) => {
          const pal = phaseColors[idx % phaseColors.length];
          const sIdx=allDays.indexOf(p.start), eIdx=allDays.indexOf(p.end);
          const pDays=sIdx>=0&&eIdx>=sIdx?eIdx-sIdx+1:0;
          const leftPx = sIdx * dayWidth + 4;
          const widthPx = Math.max(dayWidth - 8, pDays * dayWidth - 8);

          html += `
            <div class="flex items-stretch min-h-[56px] hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
              <div class="w-[250px] shrink-0 px-4 py-2.5 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-center">
                <div class="flex items-center gap-1.5">
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white ${pal.bar}">FASE ${idx + 1}</span>
                  <span class="text-xs font-bold truncate" title="${rbEscape(p.name)}">${rbEscape(p.name)}</span>
                </div>
                <span class="text-[10px] font-mono text-slate-400 mt-0.5">${p.start} → ${p.end} (${pDays?pDays+"d":"fechas fuera de rango"})</span>
              </div>
              <div class="relative flex-1 flex items-center">${weekLines}
                <div style="left: ${leftPx}px; width: ${widthPx}px;${pDays?"":"display:none;"}" title="FASE ${idx + 1}: ${rbEscape(p.name)}" class="absolute h-8 rounded-lg ${pal.bar} text-white px-3 flex items-center justify-between gap-2 shadow-xs">
                  <span class="text-[11px] font-bold truncate">${rbEscape(p.name)}</span>
                  <span class="text-[10px] font-mono bg-black/20 px-1.5 py-0.5 rounded shrink-0">${pDays}d</span>
                </div>
              </div>
            </div>
          `;

          const phaseActs = state.schedule.activities.filter(a => Number(a.phaseIdx) === idx);
          phaseActs.forEach(act => {
            const aS=allDays.indexOf(act.start), aE=allDays.indexOf(act.end);
            const aDays=aS>=0&&aE>=aS?aE-aS+1:0;
            const aLeft = aS * dayWidth + 6;
            const aWidth = Math.max(dayWidth - 12, aDays * dayWidth - 12);

            html += `
              <div class="flex items-stretch min-h-[42px] bg-slate-50/50 dark:bg-slate-950/40">
                <div class="w-[250px] shrink-0 pl-8 pr-3 py-1.5 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-center">
                  <span class="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate" title="${rbEscape(act.name)}">↳ ${rbEscape(act.name)}</span>
                  <span class="text-[9px] font-mono text-slate-400">${rbEscape((act.start||"").slice(5))} → ${rbEscape((act.end||"").slice(5))} · ${act.status}</span>
                </div>
                <div class="relative flex-1 flex items-center">${weekLines}
                  <div style="left: ${aLeft}px; width: ${aWidth}px;${aDays?"":"display:none;"}" title="${rbEscape(act.name)}" class="absolute h-6 rounded-md border ${pal.soft} px-2.5 flex items-center text-[10px] font-semibold truncate">
                    <span class="truncate">${rbEscape(act.name)} (${aDays}d)</span>
                  </div>
                </div>
              </div>
            `;
          });
        });

        html += `</div></div>`;
        wrap.innerHTML = html;
      }

      let fixedActivityPhase = null, allowActivityStatusEdit = false;
      window.openActivityModal = async function (editId, defaultPhaseIdx = 0, lockPhase = false) {
        if(!rbManager()||!currentAudit||!state.sec1Completed||!currentAudit.auditor_id){toast("Completa primero los Datos Institucionales.","warning");return;}
        try {const team=await rbQuery(rbClient.from("equipo_auditoria").select("ayudante_id").eq("auditoria_id",currentAudit.id));const people=await rbQuery(rbClient.from("perfiles").select("id,nombre,rol,activo"));const current=state.schedule.activities.find(a=>a.id===editId);rbEl("act-helper").innerHTML='<option value="">Sin asignar</option>'+rbPersonOptions(people.filter(p=>p.rol==="ayudante"&&(p.activo||p.id===current?.assignee)&&team.some(t=>t.ayudante_id===p.id)));rbEl("act-helper").value=current?.assignee||"";rbEl("act-desc").value=current?.description||"";rbEl("act-place").value=current?.place||currentAudit.lugar||"";} catch(e){toast(e.message,"error");return;}
        if(state.activeView==="sec3"){toast("Agrega o edita las actividades desde Cronograma y Gantt.","warning");return;}
        const modal = document.getElementById("modal-activity");
        const title = document.getElementById("modal-act-title");
        const reasonWrap = document.getElementById("act-reason-wrap");
        const reasonInp = document.getElementById("act-reason");
        const phaseSel = document.getElementById("act-phase");
        const deleteButton=document.getElementById("act-delete-btn");deleteButton.classList.toggle("hidden",!editId);deleteButton.onclick=async()=>{if(editId && await window.deleteActivityById(editId))window.closeAllModals();};
        const statusSel = document.getElementById("act-status"), statusNote = document.getElementById("act-status-note");
        allowActivityStatusEdit = !!editId && state.activeView === "sec3";
        statusSel.disabled = !allowActivityStatusEdit;
        statusNote.classList.toggle("hidden", allowActivityStatusEdit);
        statusNote.textContent = editId ? "Cambia el estado desde Seguimiento (Scrum)." : "Las actividades nuevas empiezan en Por hacer. Actualiza su estado en Seguimiento (Scrum).";
        fixedActivityPhase = !editId && lockPhase ? defaultPhaseIdx : null;
        phaseSel.disabled = fixedActivityPhase !== null;
        document.getElementById("act-phase-locked-note").classList.toggle("hidden", fixedActivityPhase === null);

        phaseSel.innerHTML = state.schedule.phases.map((p, idx) =>
          `<option value="${idx}">Fase ${idx + 1}: ${p.name} (${p.start} al ${p.end})</option>`
        ).join("");

        document.getElementById("act-start").min = state.schedule.globalStart;
        document.getElementById("act-start").max = state.schedule.globalEnd;
        document.getElementById("act-end").min = state.schedule.globalStart;
        document.getElementById("act-end").max = state.schedule.globalEnd;

        if (editId) {
          const act = state.schedule.activities.find(a => a.id === editId);
          if (!act) return;
          title.textContent = "Editar / Reprogramar Actividad";
          document.getElementById("act-edit-id").value = act.id;
          document.getElementById("act-name").value = act.name;
          phaseSel.value = act.phaseIdx;
          document.getElementById("act-status").value = act.status;
          document.getElementById("act-start").value = act.start;
          document.getElementById("act-end").value = act.end;
          document.getElementById("act-priority").value = act.priority;
          reasonWrap.classList.add("hidden");
          reasonInp.required = false;
          reasonInp.value = "";
        } else {
          const safeIdx = Math.min(defaultPhaseIdx, state.schedule.phases.length - 1);
          const targetPh = state.schedule.phases[safeIdx] || { start: state.schedule.globalStart, end: state.schedule.globalEnd };
          title.textContent = "Registrar Actividad en Cronograma";
          document.getElementById("act-edit-id").value = "";
          document.getElementById("act-name").value = "";
          phaseSel.value = safeIdx;
          document.getElementById("act-status").value = "Por Hacer";
          document.getElementById("act-start").value = targetPh.start || state.schedule.globalStart;
          document.getElementById("act-end").value = targetPh.end || state.schedule.globalEnd;
          document.getElementById("act-priority").value = "Media";
          reasonWrap.classList.add("hidden");
          reasonInp.required = false;
        }
        rbModalDraftId=currentAudit.id+":"+(editId||"new:"+(fixedActivityPhase??"any"));
        const draft=rbDraftRead("activity",rbModalDraftId);if(draft){const values={...draft.values};if(fixedActivityPhase!==null)delete values["act-phase"];rbRestoreFields(values);}
        modal.classList.remove("hidden");
      };

      async function handleSaveActivity(e) {
        e.preventDefault();
        if(!state.sec1Completed||!currentAudit?.auditor_id){toast("Completa primero los Datos Institucionales.","warning");return;}
        const editId = document.getElementById("act-edit-id").value;
        const name = document.getElementById("act-name").value.trim();
        const phaseIdx = fixedActivityPhase !== null ? fixedActivityPhase : Number(document.getElementById("act-phase").value);
        const currentActivity = editId ? state.schedule.activities.find(a => a.id === editId) : null;
        const status = !editId ? "Por Hacer" : (allowActivityStatusEdit ? document.getElementById("act-status").value : (currentActivity ? currentActivity.status : "Por Hacer"));
        const start = document.getElementById("act-start").value;
        const end = document.getElementById("act-end").value;
        const priority = document.getElementById("act-priority").value;
        const assignee=rbVal("act-helper")||null,description=rbVal("act-desc"),place=rbVal("act-place");
        let reason = "";

        const targetPh = state.schedule.phases[phaseIdx];
        if (!name || !start || !end || !targetPh) {
          toast("Complete los campos obligatorios.", "error");
          return;
        }
        if (!isBusinessDay(start) || !isBusinessDay(end) || end < start || start < state.schedule.globalStart || end > state.schedule.globalEnd) {
          toast("Las fechas de la actividad deben ser días hábiles dentro del período de auditoría.", "error");
          return;
        }
        if (start < targetPh.start || end > targetPh.end) {
          toast(`Las fechas de la actividad deben estar dentro de Fase ${phaseIdx + 1} (${targetPh.start} al ${targetPh.end}).`, "error");
          return;
        }

        if (!editId) {
          state.schedule.activities.push({ id: rbUuid(), name, phaseIdx, status, start, end, priority, assignee, description, place });
          toast("Actividad agregada al tablero Scrum y Gantt.", "success");
        } else {
          const idx = state.schedule.activities.findIndex(a => a.id === editId);
          if (idx !== -1) {
            const old = state.schedule.activities[idx];
            if (old.name === name && Number(old.phaseIdx) === phaseIdx && old.start === start && old.end === end && old.priority === priority && old.status === status && (old.assignee||null)===assignee && (old.description||"")===description && (old.place||"")===place) { if(rbModalDraftId)rbDraftClear("activity",rbModalDraftId);rbModalDraftId=null;window.closeAllModals(); return; }
            reason = await askChangeReason("Modificar actividad", "Indica por qué se cambia la actividad o sus fechas.");
            if (!reason) return;
            auditChangeReason = reason;
            state.schedule.changelog.unshift({
              date: new Date().toLocaleString("es-EC"),
              item: `Actividad: ${name}`,
              detail: `${old.start}..${old.end} → ${start}..${end} | Motivo: ${reason}`
            });
            state.schedule.activities[idx] = { ...old, name, phaseIdx, status, start, end, priority, assignee, description, place };
            toast("Actividad actualizada.", "success");
          }
        }

        invalidateScheduleWorkflow();
        if(rbModalDraftId)rbDraftClear("activity",rbModalDraftId);rbModalDraftId=null;
        window.closeAllModals();
        persistState(false);
        renderSection2();
      }

      window.deleteActivityById = async function (id) {
        if (!state.schedule.activities.some(a => a.id === id)) return false;
        const reason = await askChangeReason("Eliminar actividad", "Indica por qué se elimina del cronograma.");
        if (!reason) return false;
        auditChangeReason = reason;
        state.schedule.activities = state.schedule.activities.filter(a => a.id !== id);
        invalidateScheduleWorkflow();
        persistState(false);
        renderSection2();
        toast("Actividad eliminada.", "info");
        return true;
      };

      window.openChangelogModal = function () {
        const body = document.getElementById("changelog-list-body");
        body.innerHTML = state.schedule.changelog.length === 0
          ? `<p class="py-6 text-center text-slate-400">No se han registrado modificaciones en el cronograma.</p>`
          : state.schedule.changelog.map(c => `
            <div class="py-2.5">
              <div class="flex justify-between font-bold">
                <span class="text-indigo-600 dark:text-indigo-400">${objectiveEscape(c.item)}</span>
                <span class="font-mono text-[10px] text-slate-400">${c.date}</span>
              </div>
              <p class="text-slate-600 dark:text-slate-300 mt-0.5">${objectiveEscape(c.detail)}</p>
            </div>
          `).join("");
        document.getElementById("modal-changelog").classList.remove("hidden");
      };

      window.generateActaCronogramaPdf = function () {
        try {
          if (!window.jspdf) {
            toast("Librería PDF cargando, intente en un segundo.", "warning");
            return;
          }
          const { jsPDF } = window.jspdf;
          const doc = new jsPDF();
          const e = state.entity;

          doc.setFillColor(15, 23, 42);
          doc.rect(0, 0, 210, 34, "F");
          doc.setTextColor(255, 255, 255);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(13);
          doc.text("ACTA DE APROBACIÓN Y CRONOGRAMA DE AUDITORÍA TI", 14, 14);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.text(`Marco Normativo COBIT® 2019 | Entidad: ${e.nombre} (RUC: ${e.ruc})`, 14, 22);
          doc.text(`Área Auditada: ${e.area} | Modalidad: ${e.modalidad}`, 14, 28);

          doc.setTextColor(30, 41, 59);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(10);
          doc.text("1. DATOS GENERALES Y EQUIPO AUDITOR", 14, 43);

          doc.autoTable({
            startY: 46,
            theme: "grid",
            styles: { fontSize: 8, cellPadding: 2.3 },
            body: [
              ["Razón Social:", e.nombre, "RUC:", e.ruc],
              ["Tipo Entidad:", e.tipo, "Área Auditada:", e.area],
              ["Encargado / Gerente:", `${e.gerente} (${e.cargo})`, "Correo:", e.email],
              ["Período Global:", `${state.schedule.globalStart} al ${state.schedule.globalEnd}`, "Días Hábiles:", `${state.schedule.workingDays} días laborables`],
              ["Auditor Líder Interno:", e.intLider || "N/A", "Auditor Líder Externo:", e.extLider || "N/A"]
            ]
          });

          let y = doc.lastAutoTable.finalY + 9;
          doc.setFont("helvetica", "bold");
          doc.text("2. CRONOGRAMA DE FASES COBIT® 2019", 14, y);
          doc.autoTable({
            startY: y + 3,
            theme: "striped",
            styles: { fontSize: 8, cellPadding: 2.3 },
            headStyles: { fillColor: [79, 70, 229] },
            head: [["Fase", "Descripción", "Fecha Inicio", "Fecha Fin", "Días Hábiles"]],
            body: state.schedule.phases.map(p => [p.code, p.name, p.start, p.end, getBusinessDaysList(p.start, p.end).length])
          });

          y = doc.lastAutoTable.finalY + 14;
          if (y > 235) { doc.addPage(); y = 25; }
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          doc.text("En señal de conformidad con el alcance y cronograma establecidos, suscriben las partes:", 14, y);

          const sigY = y + 26;
          doc.line(20, sigY, 92, sigY);
          doc.line(118, sigY, 190, sigY);
          doc.setFont("helvetica", "bold");
          doc.text(e.extLider || e.intLider || "Auditor Líder", 56, sigY + 5, { align: "center" });
          doc.text(e.gerente, 154, sigY + 5, { align: "center" });
          doc.setFont("helvetica", "normal");
          doc.text("AUDITOR LÍDER", 56, sigY + 10, { align: "center" });
          doc.text(`${e.cargo.toUpperCase()} - ÁREA AUDITADA`, 154, sigY + 10, { align: "center" });

          doc.save(`Acta_Cronograma_COBIT2019_${e.ruc}.pdf`);
          toast("Acta y Cronograma PDF descargados. Súbalo firmado para habilitar EDM01.", "success");
        } catch (err) {
          console.error(err);
          toast("No se pudo generar el PDF del acta.", "error");
        }
      };

      // -----------------------------------------------------------------------
      // PDF CON DIAGRAMA DE GANTT VECTORIAL + TABLERO SCRUM DE FASES Y TAREAS
      // -----------------------------------------------------------------------
      window.generateActaCronogramaPdf = function () {
        try {
          if (!state.scheduleValidated) { toast("Primero presione el botón VALIDAR INFORMACIÓN.", "error"); return; }
          if (!window.jspdf) { toast("La librería PDF no está disponible. Compruebe su conexión e inténtelo de nuevo.", "warning"); return; }
          const { jsPDF } = window.jspdf, doc = new jsPDF(), e = state.entity, sch = state.schedule;
          if (typeof doc.autoTable !== "function") { toast("No se cargó la librería de tablas PDF.", "error"); return; }
          const navy=[19,38,69], blue=[48,72,139], ink=[30,41,59], muted=[93,109,130], pale=[239,244,251], border=[220,229,240];
          const palette=[[79,70,229],[2,132,199],[5,150,105],[217,119,6],[147,51,234],[225,29,72]];
          const pageW=doc.internal.pageSize.getWidth(), pageH=doc.internal.pageSize.getHeight(), margin=14;
          const text=v=>String(v==null?"":v), date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")?v.split("-").reverse().join("/"):(v||"—");
          function title(n,label,y){doc.setFillColor(79,70,229);doc.roundedRect(margin,y-4,7,7,1.7,1.7,"F");doc.setTextColor(255);doc.setFont("helvetica","bold");doc.setFontSize(8);doc.text(String(n),margin+3.5,y+0.7,{align:"center"});doc.setTextColor(...navy);doc.setFontSize(10);doc.text(label,margin+10,y+0.5);return y+5;}
          function pageBreak(y,needed){if(y+needed>pageH-19){doc.addPage();return 21;}return y;}
          const base={theme:"grid",margin:{left:margin,right:margin,top:19,bottom:19},styles:{font:"helvetica",fontSize:8,cellPadding:2.5,textColor:ink,lineColor:border,lineWidth:0.15,overflow:"linebreak",valign:"middle"},headStyles:{fillColor:navy,textColor:255,fontStyle:"bold",fontSize:7.6},alternateRowStyles:{fillColor:[247,249,253]}};
          doc.setFillColor(...navy);doc.rect(0,0,pageW,36,"F");doc.setFillColor(99,102,241);doc.rect(0,35,pageW,1,"F");
          doc.setTextColor(194,211,247);doc.setFont("helvetica","bold");doc.setFontSize(8);doc.text("COBIT 2019  /  AUDITORÍA DE TI",margin,10);
          doc.setTextColor(255);doc.setFontSize(14);doc.text("Acta de aprobación del cronograma",margin,19);
          doc.setFont("helvetica","normal");doc.setFontSize(9);doc.text("Fases, diagrama de Gantt y seguimiento Scrum",margin,26);
          const intTeam=(e.intMembers||[]).filter(Boolean).join(", ")||"N/A",extTeam=(e.extMembers||[]).filter(Boolean).join(", ")||"N/A";
          let y=45;y=title(1,"DATOS GENERALES Y EQUIPO AUDITOR",y);
          doc.autoTable({...base,startY:y,body:[
            ["Razón social",text(e.nombre),"RUC",text(e.ruc)],
            ["Tipo de entidad",text(e.tipo),"Área auditada",text(e.area)],
            ["Encargado / gerente",`${e.gerente || ""} (${e.cargo || ""})`,"Correo",text(e.email)],
            ["Período global",`${date(sch.globalStart)} al ${date(sch.globalEnd)}`,"Días hábiles",`${sch.workingDays} días laborables`],
            ["Líder interno",e.intLider||"N/A","Integrantes internos",intTeam],
            ["Líder externo",e.extLider||"N/A","Integrantes externos",extTeam],
            ["Marco", "COBIT 2019", "Modalidad",text(e.modalidad)]
          ],columnStyles:{0:{fontStyle:"bold",textColor:muted,cellWidth:32},1:{cellWidth:59},2:{fontStyle:"bold",textColor:muted,cellWidth:34},3:{cellWidth:57}}});
          y=pageBreak(doc.lastAutoTable.finalY+12,22);y=title(2,"FASES DEFINIDAS DE AUDITORÍA",y);
          doc.autoTable({...base,startY:y,head:[["Fase","Nombre de la fase","Inicio","Fin","Días hábiles"]],body:sch.phases.map((p,i)=>[`FASE ${i+1}`,p.name,date(p.start),date(p.end),String(getBusinessDaysList(p.start,p.end).length)]),columnStyles:{0:{cellWidth:19,fontStyle:"bold"},1:{cellWidth:85},2:{cellWidth:23},3:{cellWidth:23},4:{cellWidth:32,halign:"center"}}});
          y=pageBreak(doc.lastAutoTable.finalY+13,40);y=title(3,"DIAGRAMA DE GANTT · DÍAS HÁBILES Y SEMANAS",y);
          const days=getBusinessDaysList(sch.globalStart,sch.globalEnd), weekGroups=calendarWeeks(days),weeks=weekGroups.length, perPage=8;
          const ganttRows=[];sch.phases.forEach((p,i)=>{ganttRows.push({label:`FASE ${i+1}: ${p.name}`,start:p.start,end:p.end,phase:i,isPhase:true});sch.activities.filter(a=>Number(a.phaseIdx)===i).forEach(a=>ganttRows.push({label:`  ${a.name}`,start:a.start,end:a.end,phase:i,isPhase:false}));});
          for(let offset=0;offset<weeks;offset+=perPage){
            let count=Math.min(perPage,weeks-offset);y=pageBreak(y,28);
            doc.setFont("helvetica","normal");doc.setTextColor(...muted);doc.setFontSize(8);doc.text(`Semanas ${offset+1} a ${offset+count} · barras por día hábil`,margin,y+2);y+=5;
            const cols=[{header:"Fase / actividad",dataKey:"label"}];for(let i=0;i<count;i++)cols.push({header:`S${offset+i+1}\n${weekGroups[offset+i].range}`,dataKey:`w${i}`});
            const body=ganttRows.map(row=>{const obj={label:row.label};for(let i=0;i<count;i++)obj[`w${i}`]="";return obj;});
            doc.autoTable({...base,startY:y,columns:cols,body,styles:{...base.styles,fontSize:7.2,cellPadding:2.2,minCellHeight:7},columnStyles:{label:{cellWidth:70}},didParseCell(data){if(data.section==="body"&&data.column.dataKey==="label"&&ganttRows[data.row.index].isPhase){data.cell.styles.fontStyle="bold";data.cell.styles.fillColor=pale;}},didDrawCell(data){if(data.section!=="body"||data.column.dataKey==="label")return;const row=ganttRows[data.row.index],w=Number(String(data.column.dataKey).slice(1))+offset,weekDays=weekGroups[w].days;if(!weekDays.length)return;const positions=weekDays.map((d,i)=>d>=row.start&&d<=row.end?i:-1).filter(i=>i>=0);if(!positions.length)return;const x=data.cell.x+0.8+(data.cell.width-1.6)*positions[0]/weekDays.length, width=(data.cell.width-1.6)*(positions[positions.length-1]-positions[0]+1)/weekDays.length;doc.setFillColor(...palette[row.phase%palette.length]);doc.roundedRect(x,data.cell.y+data.cell.height/2-1.25,Math.max(.7,width),2.5,0.7,0.7,"F");}});
            y=doc.lastAutoTable.finalY+8;
          }
          y=pageBreak(y+3,30);y=title(4,"TABLERO SCRUM · ACTIVIDADES Y TAREAS",y);
          const scrum=[];sch.phases.forEach((p,i)=>{const acts=sch.activities.filter(a=>Number(a.phaseIdx)===i);if(!acts.length)scrum.push([`FASE ${i+1}: ${p.name}`,"Sin tareas","-","-","-","-"]);else acts.forEach(a=>scrum.push([`FASE ${i+1}: ${p.name}`,a.name,a.status,a.priority,date(a.start),date(a.end)]));});
          doc.autoTable({...base,startY:y,head:[["Fase Scrum","Actividad / tarea","Estado","Prioridad","Inicio","Fin"]],body:scrum,styles:{...base.styles,fontSize:7.2,cellPadding:2},columnStyles:{0:{cellWidth:48},1:{cellWidth:45},2:{cellWidth:25},3:{cellWidth:20},4:{cellWidth:22},5:{cellWidth:22}}});
          y=pageBreak(doc.lastAutoTable.finalY+15,55);doc.setFont("helvetica","normal");doc.setTextColor(...ink);doc.setFontSize(8.5);
          const consent=doc.splitTextToSize("En señal de conformidad con el alcance, diagrama de Gantt y tablero Scrum establecidos, suscriben las partes:",182);doc.text(consent,margin,y);y+=consent.length*4+22;
          doc.setDrawColor(...muted);doc.setLineWidth(.25);doc.line(20,y,92,y);doc.line(118,y,190,y);doc.setFont("helvetica","bold");doc.setFontSize(8.5);
          doc.text(doc.splitTextToSize(e.extLider||e.intLider||"Auditor Líder",70),56,y+5,{align:"center"});doc.text(doc.splitTextToSize(e.gerente||"",70),154,y+5,{align:"center"});
          doc.setFont("helvetica","normal");doc.setFontSize(7.5);doc.text("AUDITOR LÍDER",56,y+13,{align:"center"});doc.text(doc.splitTextToSize(`${text(e.cargo).toUpperCase()} - ÁREA AUDITADA`,70),154,y+13,{align:"center"});
          const total=doc.getNumberOfPages();for(let i=1;i<=total;i++){doc.setPage(i);doc.setDrawColor(...border);doc.line(margin,pageH-13,pageW-margin,pageH-13);doc.setFont("helvetica","normal");doc.setFontSize(7);doc.setTextColor(...muted);doc.text("COBIT 2019 · Acta de cronograma de auditoría",margin,pageH-8);doc.text(`Página ${i} de ${total}`,pageW-margin,pageH-8,{align:"right"});}
          doc.save(`Acta_Gantt_Scrum_COBIT2019_${e.ruc}.pdf`);state.actaPdfDownloaded=true;persistState(false);updateActaStatusUI();toast("PDF con Gantt y Scrum descargado. Botón SUBIR PDF habilitado.","success");
        } catch(err) {console.error(err);toast("No se pudo generar el PDF del acta.","error");}
      };

      async function handleActaSignedUpload(file){
        if(!file)return;
        if(!state.actaPdfDownloaded){toast("Primero valida y descarga el cronograma.","error");return}
        if(!/\.(pdf|png|jpe?g)$/i.test(file.name)||!(await isValidObjectiveEvidence(file))){toast("Selecciona un PDF, PNG o JPG válido de hasta 25 MB.","error");return}
        const aid=currentAudit?.id;
        try{if(!await rbFlushSave()||currentAudit?.id!==aid)return;
          const up=await CloudRepo.uploadFile(state.entity.ruc,"acta_firmada",file);
          if(currentAudit?.id!==aid)return;
          state.actaFile={storageKey:up.path,url:up.url,name:file.name,size:(file.size/1024).toFixed(1)+" KB",date:new Date().toLocaleString("es-EC")};
          state.actaSigned=true;state.openDomains.EDM=true;persistState(false);
          if(!await rbFlushSave()){invalidateScheduleWorkflow();persistState(false);updateActaStatusUI();renderLeftSidebar();throw new Error("El acta se cargó pero no se confirmó la aprobación. Valida y carga nuevamente.");}
          if(!await rbPlanApproved(aid)){invalidateScheduleWorkflow();persistState(false);updateActaStatusUI();renderLeftSidebar();throw new Error("No se pudo confirmar la aprobación en Supabase.");}
          updateActaStatusUI();renderLeftSidebar();toast("Acta cargada en Supabase.","success");
        }catch(e){toast(e.message,"error")}
      }

      function updateActaStatusUI() {
        const btnValidate = document.getElementById("btn-validate-schedule");
        const btnDownload = document.getElementById("btn-download-acta-pdf");
        const lblUpload = document.getElementById("lbl-upload-acta-pdf");
        const inpUpload = document.getElementById("input-acta-firmada");
        const btnGo = document.getElementById("btn-go-edm01");
        const box = document.getElementById("acta-status-icon-box");
        const title = document.getElementById("acta-status-title");
        const desc = document.getElementById("acta-status-desc");
        const btnTxt = document.getElementById("acta-upload-btn-text");

        // 1. Validar siempre activo
        if (btnValidate) btnValidate.disabled = false;

        // 2. Descargar PDF solo luego de validar
        if (btnDownload) btnDownload.disabled = !state.scheduleValidated;

        // 3. Subir PDF solo luego de descargar
        if (lblUpload && inpUpload) {
          if (state.actaPdfDownloaded) {
            lblUpload.classList.remove("opacity-45", "pointer-events-none", "cursor-not-allowed");
            lblUpload.classList.add("cursor-pointer");
            inpUpload.disabled = false;
          } else {
            lblUpload.classList.add("opacity-45", "pointer-events-none", "cursor-not-allowed");
            lblUpload.classList.remove("cursor-pointer");
            inpUpload.disabled = true;
          }
        }

        // 4. Iniciar Evaluación solo luego de subir el comprobante firmado
        if (btnGo) btnGo.disabled = !state.actaSigned;

        if (state.actaSigned && state.actaFile) {
          if (box) box.className = "w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0";
          if (title) title.textContent = `Paso 4 Listo · Acta subida: ${state.actaFile.name}`;
          if (desc) desc.textContent = `Cargada el ${state.actaFile.date}. Presione INICIAR EVALUACIÓN para comenzar en EDM01.`;
          if (btnTxt) btnTxt.textContent = "3. REEMPLAZAR PDF";
        } else if (state.actaPdfDownloaded) {
          if (box) box.className = "w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0";
          if (title) title.textContent = "Paso 3: Suba el Acta y Cronograma Firmado";
          if (desc) desc.textContent = "El PDF fue descargado. Una vez firmado por el encargado, súbalo en el botón 3. SUBIR PDF.";
          if (btnTxt) btnTxt.textContent = "3. SUBIR PDF";
        } else if (state.scheduleValidated) {
          if (box) box.className = "w-11 h-11 rounded-2xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0";
          if (title) title.textContent = "Paso 2: Descargue el PDF del Cronograma (Gantt + Scrum)";
          if (desc) desc.textContent = "La planificación está validada. Presione 2. DESCARGAR PDF para generar el documento oficial.";
          if (btnTxt) btnTxt.textContent = "3. SUBIR PDF";
        } else {
          if (box) box.className = "w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0";
          if (title) title.textContent = "Paso 1: Valide la Información del Cronograma";
          if (desc) desc.textContent = "Presione 1. VALIDAR INFORMACIÓN para verificar fechas y cobertura semanal antes de descargar el PDF.";
          if (btnTxt) btnTxt.textContent = "3. SUBIR PDF";
        }
      }

      // -----------------------------------------------------------------------
      // SECCIÓN 4: RESULTADOS, MÉTRICAS, GRÁFICOS CHART.JS Y 2 REPORTES PDF
      // -----------------------------------------------------------------------
      function computeDomainAndGlobalMetrics() {
        let totalDone = 0;
        let totalApplicable = 0;
        let sumCap = 0;
        let sumEff = 0;
        let breaches = 0;
        let countTotal = 0;
        let countParcial = 0;
        let countNoCumple = 0;
        let countNA = 0;

        const domStats = COBIT_DOMAINS.map(dom => {
          let dDone = 0;
          let dApplicable = 0;
          let dCap = 0;
          let dEff = 0;

          dom.objectives.forEach(obj => {
            const d = state.objectivesData[obj.id];
            if (d && d.completed) {
              totalDone++;
              dDone++;
              if (d.compliance === "No Aplica Justificado") { countNA++; return; }
              totalApplicable++;
              dApplicable++;
              sumCap += Number(d.capability || 0);
              sumEff += Number(d.effectiveness || 0);
              dCap += Number(d.capability || 0);
              dEff += Number(d.effectiveness || 0);

              if (d.compliance === "Cumple Totalmente") countTotal++;
              else if (d.compliance === "Cumple Parcialmente") countParcial++;
              else if (d.compliance === "No Cumple / Brecha Crítica") {
                countNoCumple++;
                breaches++;
              }
            }
          });

          return {
            code: dom.code,
            title: dom.title,
            total: dom.count,
            done: dDone,
            avgCap: dApplicable > 0 ? dCap / dApplicable : 0,
            avgEff: dApplicable > 0 ? Math.round(dEff / dApplicable) : 0
          };
        });

        return {
          totalDone,
          totalApplicable,
          avgCap: totalApplicable > 0 ? (sumCap / totalApplicable).toFixed(2) : "0.00",
          avgEff: totalApplicable > 0 ? Math.round(sumEff / totalApplicable) : 0,
          breaches,
          countTotal,
          countParcial,
          countNoCumple,
          countNA,
          domStats
        };
      }

      function renderSection4() {
        try {
          const m = computeDomainAndGlobalMetrics();
          document.getElementById("kpi-obj-done").textContent = `${m.totalDone} / ${FLAT_40_OBJECTIVES.length}`;
          document.getElementById("kpi-avg-cap").textContent = m.totalApplicable ? m.avgCap : "N/D";
          document.getElementById("kpi-avg-eff").textContent = m.totalApplicable ? `${m.avgEff}%` : "N/D";
          document.getElementById("kpi-breaches").textContent = m.breaches;

          const radOpinion = document.querySelector(`input[name="dictamen-opinion"][value="${state.dictamen.opinion}"]`);
          if (radOpinion) radOpinion.checked = true;
          const conclEl = document.getElementById("dictamen-conclusion");
          if (conclEl) conclEl.value = state.dictamen.conclusion || "";

          const isAdmin = authSession.role === "admin";
          const noteEl = document.getElementById("dictamen-role-note");
          const wrapEl = document.getElementById("dictamen-field-wrapper");
          if (noteEl) {
            noteEl.textContent = isAdmin
              ? "Modo Administrador: Edición de dictamen habilitada"
              : "Solo lectura: El dictamen oficial es emitido por el Administrador";
          }
          if (wrapEl) {
            wrapEl.classList.toggle("opacity-75", !isAdmin);
            wrapEl.classList.toggle("pointer-events-none", !isAdmin);
          }

          const tbody = document.getElementById("summary-objectives-tbody");
          if (tbody) {
            tbody.innerHTML = FLAT_40_OBJECTIVES.map(obj => {
              const d = state.objectivesData[obj.id];
              if (!d || !d.completed) {
                return `
                  <tr class="text-slate-400">
                    <td class="px-3 py-2 font-mono font-bold">${obj.id}</td>
                    <td class="px-3 py-2">${obj.domainCode}</td>
                    <td class="px-3 py-2">${obj.name}</td>
                    <td class="px-3 py-2">—</td>
                    <td class="px-3 py-2">Pendiente</td>
                    <td class="px-3 py-2">—</td>
                    <td class="px-3 py-2">—</td>
                  </tr>
                `;
              }
              const badgeCls = d.compliance === "Cumple Totalmente"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                : d.compliance === "Cumple Parcialmente"
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  : d.compliance === "No Cumple / Brecha Crítica"
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

              const linksCount = Array.isArray(d.evidenceLinks) ? d.evidenceLinks.length : 0;
              return `
                <tr>
                  <td class="px-3 py-2 font-mono font-bold text-indigo-600 dark:text-indigo-400">${obj.id}</td>
                  <td class="px-3 py-2 font-mono">${obj.domainCode}</td>
                  <td class="px-3 py-2 font-medium">${obj.name}</td>
                  <td class="px-3 py-2 font-mono">${d.compliance === "No Aplica Justificado" ? "No aplica" : `Nivel ${d.capability}`}</td>
                  <td class="px-3 py-2"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}">${objectiveStatusLabel(d.compliance)}</span></td>
                  <td class="px-3 py-2 font-mono font-bold">${d.compliance === "No Aplica Justificado" ? "—" : `${d.effectiveness}%`}</td>
                  <td class="px-3 py-2 max-w-xs truncate" title="${d.evidence}">
                    ${d.evidence}
                    ${d.fileName ? ` <span class="text-[10px] font-bold text-indigo-600">[Archivo]</span>` : ""}
                    ${linksCount > 0 ? ` <span class="text-[10px] font-bold text-sky-600">[${linksCount} Enlace(s)]</span>` : ""}
                  </td>
                </tr>
              `;
            }).join("");
          }

          if (window.Chart) {
            const isDark = state.theme === "dark";
            const gridColor = isDark ? "rgba(148, 163, 184, 0.15)" : "rgba(100, 116, 139, 0.15)";
            const textColor = isDark ? "#cbd5e1" : "#334155";

            const radarCtx = document.getElementById("chart-domains-radar");
            if (radarCtx) {
              if (radarChartInstance) radarChartInstance.destroy();
              radarChartInstance = new Chart(radarCtx, {
                type: "radar",
                data: {
                  labels: m.domStats.map(d => d.code),
                  datasets: [{
                    label: "Capacidad estimada (0 - 5)",
                    data: m.domStats.map(d => Number(d.avgCap.toFixed(2))),
                    backgroundColor: "rgba(79, 70, 229, 0.22)",
                    borderColor: "#4f46e5",
                    pointBackgroundColor: "#4f46e5",
                    borderWidth: 2
                  }]
                },
                options: {
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    r: {
                      min: 0,
                      max: 5,
                      ticks: { stepSize: 1, color: textColor, backdropColor: "transparent" },
                      grid: { color: gridColor },
                      pointLabels: { color: textColor, font: { weight: "bold", size: 11 } }
                    }
                  },
                  plugins: { legend: { labels: { color: textColor, font: { size: 11 } } } }
                }
              });
            }

            const barCtx = document.getElementById("chart-compliance-bar");
            if (barCtx) {
              if (complianceChartInstance) complianceChartInstance.destroy();
              complianceChartInstance = new Chart(barCtx, {
                type: "bar",
                data: {
                  labels: ["Cumple Total", "Parcial", "No Cumple", "No Aplica"],
                  datasets: [{
                    label: "Objetivos",
                    data: [m.countTotal, m.countParcial, m.countNoCumple, m.countNA],
                    backgroundColor: ["#10b981", "#f59e0b", "#ef4444", "#64748b"],
                    borderRadius: 8
                  }]
                },
                options: {
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1, color: textColor }, grid: { color: gridColor } },
                    x: { ticks: { color: textColor }, grid: { display: false } }
                  },
                  plugins: { legend: { display: false } }
                }
              });
            }
          }
        } catch (err) {
          console.error(err);
        }
      }

      function syncDictamenFields() {
        const checked = document.querySelector('input[name="dictamen-opinion"]:checked');
        if (checked) state.dictamen.opinion = checked.value;
        state.dictamen.conclusion = document.getElementById("dictamen-conclusion").value.trim();
        persistState(false);
      }

      function objectiveEvidenceReport(obj,d){
        const lines=[],points=objectivePractices(obj,d);
        if(d.evidence)lines.push("Evidencia: "+d.evidence);
        if(Array.isArray(d.evidenceFiles)&&d.evidenceFiles.length)d.evidenceFiles.forEach(file=>lines.push("Archivo: "+file.name));else if(d.fileName)lines.push("Archivo: "+d.fileName);
        (d.evidenceLinks||[]).forEach(link=>lines.push("Enlace: "+link.label+" · "+link.url));
        if(d.interviewName||d.interviewRole)lines.push("Entrevista: "+(d.interviewName||"")+" · "+(d.interviewRole||""));
        if(d.finding)lines.push("Hallazgo: "+d.finding);
        if(d.recommendation)lines.push("Recomendación: "+d.recommendation);
        points.forEach((point,i)=>{const rating=(d.criteriaChecks||[])[i];if(rating){let line=(i>=obj.practices.length?"Punto adicional · ":"")+point+": "+(rating==="N/A"?"No aplica":rating);if(rating==="N/A")line+=" · "+(((d.criteriaReasons||[])[i])||"Sin justificación registrada");lines.push(line);}});
        if(d.compliance==="No Aplica Justificado"&&d.globalReason)lines.push("Objetivo no aplica: "+d.globalReason);
        return lines.join("\n")||"Sin referencia registrada";
      }
      function objectiveActionReport(d){const lines=[];if(d.actionPlan)lines.push("Acción: "+d.actionPlan);if(d.priority)lines.push("Prioridad: "+d.priority);if(d.rootCause)lines.push("Causa raíz: "+d.rootCause);if(d.actionOwner||d.actionRole)lines.push("Responsable: "+(d.actionOwner||"")+" · "+(d.actionRole||""));if(d.targetDate)lines.push("Fecha objetivo: "+d.targetDate);return lines.join("\n")||"Sin acción registrada";}
      // Los dos informes se generan por separado a partir del estado de la auditoría.
      function reportValue(value) {
        return value === null || value === undefined || String(value).trim() === "" ? "No registrado" : String(value).trim();
      }
      function reportDate(value) {
        if (!value) return "No registrada";
        const parts = String(value).split("-");
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(value);
      }
      function reportDocument(title, subtitle) {
        if (!window.jspdf || typeof window.jspdf.jsPDF !== "function") throw new Error("No se cargó la biblioteca de PDF.");
        const doc = new window.jspdf.jsPDF();
        if (typeof doc.autoTable !== "function") throw new Error("No se cargó la biblioteca de tablas PDF.");
        doc.setFillColor(22, 34, 72); doc.rect(0, 0, 210, 38, "F");
        doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.text(title, 14, 16);
        doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text(subtitle, 14, 25);
        doc.setTextColor(25, 38, 62);
        return { doc, y: 45 };
      }
      function reportSection(report, title, head, body, columnStyles) {
        const doc = report.doc;
        if (report.y > 230) { doc.addPage(); report.y = 20; }
        doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(35, 48, 94);
        doc.text(title, 14, report.y);
        const config = {
          startY: report.y + 4, margin: { top: 18, right: 14, bottom: 19, left: 14 },
          theme: "striped", headStyles: { fillColor: [70, 63, 170], textColor: 255, fontStyle: "bold" },
          styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.5, overflow: "linebreak", textColor: [31, 42, 61] },
          alternateRowStyles: { fillColor: [245, 247, 252] }, body: body.length ? body : [["Sin información registrada"]],
          rowPageBreak: "auto"
        };
        if (head) config.head = [head];
        if (columnStyles) config.columnStyles = columnStyles;
        doc.autoTable(config);
        report.y = doc.lastAutoTable.finalY + 10;
      }
      function reportSigners() {
        const e = state.entity, list = [], seen = new Map();
        const add = (name, role) => {
          const trimmed = String(name || "").trim();
          if (!trimmed) return;
          const key = trimmed.toLocaleLowerCase();
          if (seen.has(key)) {
            const previous = list[seen.get(key)];
            if (!previous.role.includes(role)) previous.role += " / " + role;
            return;
          }
          seen.set(key, list.length); list.push({ name: trimmed, role });
        };
        const internal = e.modalidad === "Auditoría Interna";
        const external = e.modalidad === "Auditoría Externa";
        if (internal) add(e.intLider, "Auditor líder interno");
        if (external) add(e.extLider, "Auditor líder externo");
        if (!list.length) add("Auditor responsable", "Auditoría");
        add(e.gerente || "Representante de la entidad", e.cargo || "Representante de la entidad auditada");
        if (internal) (e.intMembers || []).forEach(name => add(name, "Integrante del equipo auditor interno"));
        if (external) (e.extMembers || []).forEach(name => add(name, "Integrante del equipo auditor externo"));
        return list;
      }
      function reportFinish(report, filename) {
        const doc = report.doc, signers = reportSigners();
        doc.addPage();
        let y = 22;
        const heading = continuation => {
          doc.setTextColor(35,48,94); doc.setFont("helvetica", "bold"); doc.setFontSize(13);
          doc.text(continuation ? "Firmas (continuación)" : "Firmas de la auditoría", 14, y);
          doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(85,97,116);
          doc.text("Espacios para la firma de las personas registradas en los datos iniciales.", 14, y + 7);
          y += 18;
        };
        heading(false);
        for (let i = 0; i < signers.length; i += 2) {
          const row = signers.slice(i, i + 2).map(person => ({
            ...person,
            nameLines: doc.splitTextToSize(person.name, 80),
            roleLines: doc.splitTextToSize(person.role, 80)
          }));
          const rowHeight = Math.max(48, ...row.map(person => 29 + 4 * (person.nameLines.length + person.roleLines.length)));
          if (y + rowHeight > 275) { doc.addPage(); y = 22; heading(true); }
          row.forEach((person, col) => {
            const x = col ? 112 : 15;
            doc.setDrawColor(121,135,157); doc.line(x, y + 18, x + 80, y + 18);
            doc.setTextColor(27,39,62); doc.setFont("helvetica", "bold"); doc.setFontSize(9);
            doc.text(person.nameLines, x, y + 23);
            doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(85,97,116);
            doc.text(person.roleLines, x, y + 23 + person.nameLines.length * 4);
          });
          y += rowHeight;
        }
        const pages = doc.getNumberOfPages();
        for (let i = 1; i <= pages; i++) {
          doc.setPage(i); doc.setDrawColor(220,226,236); doc.line(14, 283, 196, 283);
          doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(105,117,135);
          doc.text("COBIT 2019 · Auditoría de TI", 14, 289);
          doc.text(`Página ${i} de ${pages}`, 196, 289, { align: "right" });
        }
        doc.save(filename);
      }
      function reportSafeFilename(value) { return String(value || "auditoria").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40); }
      function reportDomainRows(metrics) {
        return metrics.domStats.map(d => {
          const domain = COBIT_DOMAINS.find(item => item.code === d.code);
          const applicable = domain && domain.objectives.some(obj => {
            const entry = state.objectivesData[obj.id];
            return entry && entry.completed && entry.compliance !== "No Aplica Justificado";
          });
          return [d.title, `${d.done} / ${d.total}`, applicable ? `${d.avgCap.toFixed(2)} / 5` : "No disponible", applicable ? `${d.avgEff}%` : "No disponible"];
        });
      }
      function reportSimulationNotice(report) {
      }
      function reportGeneralIdentification(report, entity, schedule) {
        reportSection(report, "1. Datos principales", null, [
          ["Entidad", reportValue(entity.nombre), "Identificación", reportValue(entity.ruc)],
          ["Área auditada", reportValue(entity.area), "Modalidad", reportValue(entity.modalidad)],
          ["Tamaño", reportValue(entity.tamano), "Objetivos en alcance", String(FLAT_40_OBJECTIVES.length)],
          ["Período", `${reportDate(schedule.globalStart)} al ${reportDate(schedule.globalEnd)}`, "Responsable", reportValue(entity.gerente)],
          ["Alcance", reportValue(entity.alcance), "Cargo", reportValue(entity.cargo)]
        ], { 0: { cellWidth: 31, fontStyle: "bold" }, 1: { cellWidth: 60 }, 2: { cellWidth: 31, fontStyle: "bold" }, 3: { cellWidth: 60 } });
      }
      function reportSummaryMetrics(report, metrics, sectionNumber) {
        reportSection(report, `${sectionNumber}. Resultados principales`, ["Indicador", "Resultado"], [
          ["Objetivos completados", `${metrics.totalDone} de ${FLAT_40_OBJECTIVES.length}`],
          ["Cumple / Parcial / No cumple / No aplica / Pendiente", `${metrics.countTotal} / ${metrics.countParcial} / ${metrics.countNoCumple} / ${metrics.countNA} / ${FLAT_40_OBJECTIVES.length - metrics.totalDone}`],
          ["Capacidad promedio de objetivos aplicables", metrics.totalApplicable ? `${metrics.avgCap} / 5` : "No disponible"],
          ["Efectividad promedio de objetivos aplicables", metrics.totalApplicable ? `${metrics.avgEff}%` : "No disponible"],
          ["Criterio de cálculo", "Los promedios incluyen únicamente objetivos completados y aplicables; se excluyen pendientes y no aplica."]
        ], { 0: { cellWidth: 82, fontStyle: "bold" } });
      }
      function reportDictamen(report, number) {
        reportSection(report, `${number}. Dictamen y conclusión`, null, [["Dictamen", reportValue(state.dictamen.opinion)], ["Conclusión", reportValue(state.dictamen.conclusion)]], { 0: { cellWidth: 35, fontStyle: "bold" } });
      }
      window.exportPdfGeneral = function () {
        try {
          syncDictamenFields();
          const e = state.entity, sch = state.schedule, m = computeDomainAndGlobalMetrics();
          const report = reportDocument("INFORME GENERAL DE AUDITORÍA", "COBIT 2019 · Resumen ejecutivo");
          reportSimulationNotice(report);
          reportGeneralIdentification(report, e, sch);
          const phaseSummary = (sch.phases || []).map((phase, index) => {
            const activities = (sch.activities || []).filter(a => Number(a.phaseIdx) === index);
            const done = activities.filter(a => a.status === "Completado").length;
            return [`${reportValue(phase.code)} · ${reportValue(phase.name)}`, `${reportDate(phase.start)} - ${reportDate(phase.end)}`, `${done} de ${activities.length} completadas`];
          });
          reportSection(report, "2. Resumen de las etapas", ["Etapa", "Período", "Actividades"], phaseSummary, { 0: { cellWidth: 78 }, 1: { cellWidth: 53 }, 2: { cellWidth: 51 } });
          reportSummaryMetrics(report, m, "3");
          reportSection(report, "4. Resultados por dominio", ["Dominio", "Completados", "Capacidad media", "Efectividad media"], reportDomainRows(m));
          reportDictamen(report, "5");
          reportFinish(report, `Informe_general_COBIT2019_${reportSafeFilename(e.ruc)}.pdf`);
          toast("Informe general descargado.", "success");
        } catch (err) { console.error(err); toast(err.message || "No se pudo generar el informe general.", "error"); }
      };
      function reportFullEntity(report, e, sch) {
        const valueRows = [
          ["Entidad", reportValue(e.nombre)], ["Identificación / RUC", reportValue(e.ruc)],
          ["Tipo de entidad", reportValue(e.tipo)], ["Sector", reportValue(e.sector)], ["Tamaño de la organización", reportValue(e.tamano)], ["Objetivos en alcance", String(FLAT_40_OBJECTIVES.length)],
          ["Área auditada", reportValue(e.area)], ["Otra área especificada", reportValue(e.otraArea)],
          ["Encargado de la entidad", reportValue(e.gerente)], ["Cargo del encargado", reportValue(e.cargo)],
          ["Correo corporativo", reportValue(e.email)], ["Inicio de auditoría", reportDate(sch.globalStart)],
          ["Revisión de protección de datos", e.privacyReviewed ? "Marcada por el auditor" : "No marcada"],
          ["Fin de auditoría", reportDate(sch.globalEnd)], ["Días hábiles", sch.workingDays == null ? "No registrado" : String(sch.workingDays)],
          ["Alcance de auditoría", reportValue(e.alcance)], ["Modalidad", reportValue(e.modalidad)]
        ];
        if(e.registroRuc?.ruc===e.ruc){
          for(const [label,key] of [["Tipo de contribuyente","tipo_contribuyente"],["Estado tributario","estado_contribuyente"],["Régimen tributario","regimen"],["Nombre comercial","nombre_comercial"],["Dirección registrada de matriz","direccion_matriz"]]){
            if(e.registroRuc[key])valueRows.push([label,reportValue(e.registroRuc[key])]);
          }
        }
        reportSection(report, "1. Datos institucionales completos", null, valueRows, { 0: { cellWidth: 61, fontStyle: "bold" }, 1: { cellWidth: 121 } });
        const internal = e.modalidad === "Auditoría Interna";
        const external = e.modalidad === "Auditoría Externa";
        const people = [];
        if (internal) {
          people.push(["Unidad de auditoría interna", reportValue(e.intUnidad)], ["Auditor líder interno", reportValue(e.intLider)], ["Credencial interna", reportValue(e.intCodigo)]);
          people.push(["Integrantes internos", (e.intMembers || []).filter(Boolean).join("\n") || "Sin integrantes registrados"]);
        }
        if (external) {
          people.push(["Firma auditora externa", reportValue(e.extFirma)], ["RUC de la firma", reportValue(e.extRuc)], ["Auditor líder externo", reportValue(e.extLider)], ["Registro profesional", reportValue(e.extRegistro)], ["Contrato u orden", reportValue(e.extContrato)]);
          people.push(["Integrantes externos", (e.extMembers || []).filter(Boolean).join("\n") || "Sin integrantes registrados"]);
        }
        people.push(["Representante de la entidad", `${reportValue(e.gerente)} · ${reportValue(e.cargo)}`]);
        reportSection(report, "2. Equipo auditor y representante", null, people, { 0: { cellWidth: 61, fontStyle: "bold" }, 1: { cellWidth: 121 } });
        const docs = INITIAL_DOC_DEFS.map(def => {
          const d = (state.docs || {})[def.key] || {};
          const labels = { pending: "Pendiente", local: "Referencia local", cloud: "En la nube", error: "Error" };
          const name = reportValue(d.name) + (/^https?:\/\//i.test(d.url || "") ? `\nEnlace: ${d.url}` : "");
          return [def.title, labels[d.status] || reportValue(d.status), name, `${reportValue(d.size)}\n${reportValue(d.date)}`];
        });
        const acta = state.actaFile || {};
        const actaName = reportValue(acta.name) + (/^https?:\/\//i.test(acta.url || "") ? `\nEnlace: ${acta.url}` : "");
        docs.push(["Acta del cronograma", state.actaSigned ? "Archivo subido" : "Pendiente de carga", actaName, `${reportValue(acta.size)}\n${reportValue(acta.date)}`]);
        reportSection(report, "3. Documentos iniciales y acta", ["Documento", "Estado", "Archivo registrado", "Tamaño / registro"], docs, { 0: { cellWidth: 47 }, 1: { cellWidth: 31 }, 2: { cellWidth: 68 }, 3: { cellWidth: 36 } });
        reportSection(report, "Nota sobre los archivos", null, [["Este PDF enumera los documentos, archivos adjuntos y enlaces registrados. No incorpora dentro del PDF el contenido de los archivos originales. La carga del acta no verifica por sí sola la autenticidad de las firmas."]]);
      }
      function reportFullSchedule(report, sch) {
        const rows = [];
        (sch.phases || []).forEach((phase, index) => {
          const activities = (sch.activities || []).filter(a => Number(a.phaseIdx) === index);
          const title = `${reportValue(phase.code)} · ${reportValue(phase.name)}`;
          const period = `${reportDate(phase.start)} - ${reportDate(phase.end)}`;
          if (!activities.length) rows.push([title, period, "Sin actividades registradas", "No registrado"]);
          activities.forEach((act, i) => {
            const details = [`${reportValue(act.name)}`, `Inicio: ${reportDate(act.start)} · Fin: ${reportDate(act.end)}`, `Prioridad: ${reportValue(act.priority)}`];
            if (act.description || act.descripcion) details.push(`Descripción: ${act.description || act.descripcion}`);
            if (act.responsible || act.responsable) details.push(`Responsable: ${act.responsible || act.responsable}`);
            rows.push([i ? "" : title, i ? "" : period, details.join("\n"), reportValue(act.status)]);
          });
        });
        (sch.activities || []).filter(act => !Number.isInteger(Number(act.phaseIdx)) || !sch.phases[Number(act.phaseIdx)]).forEach(act => {
          rows.push(["Sin fase válida", "No registrado", `${reportValue(act.name)}\nInicio: ${reportDate(act.start)} · Fin: ${reportDate(act.end)}\nPrioridad: ${reportValue(act.priority)}`, reportValue(act.status)]);
        });
        reportSection(report, "4. Cronograma detallado", ["Fase", "Período de fase", "Actividad y datos registrados", "Estado"], rows, { 0: { cellWidth: 43 }, 1: { cellWidth: 31 }, 2: { cellWidth: 82 }, 3: { cellWidth: 26 } });
      }
      function reportObjectiveDetail(report, meta, index) {
        const d = state.objectivesData[meta.id];
        const hasData = !!d;
        const data = d || {};
        const na = data.compliance === "No Aplica Justificado";
        const mode = data.statusMode === "auto" ? "Automática · sugerencia de la ficha" : data.statusMode === "manual" ? "Manual · criterio del auditor" : "No registrado";
        const result = hasData && data.compliance ? objectiveStatusLabel(data.compliance) : "Pendiente de valoración";
        const capability = data.capability === "" || data.capability == null ? (na ? "No aplica" : "No registrado") : `Nivel ${data.capability} / 5${na ? " (dato conservado; no aplica)" : ""}`;
        const effectiveness = data.effectiveness === "" || data.effectiveness == null ? (na ? "No aplica" : "No registrado") : `${data.effectiveness}%${na ? " (dato conservado; no aplica)" : ""}`;
        const metadata = [
          ["Objetivo", `${meta.id} · ${meta.name}`], ["Dominio", reportValue(meta.domainTitle)],
          ["Cédula / plantilla", `${reportValue(meta.templateCode)} · ${reportValue(meta.templateTitle)}`],
          ["Principio", reportValue(meta.principle)], ["Propósito", reportValue(meta.purpose)],
          ["Documentos sugeridos", reportValue(meta.expectedArtifacts)],
          ["Situación de la ficha", !hasData ? "Sin iniciar" : data.completed ? "Completada" : "En borrador / pendiente"],
          ["Forma de asignación", mode], ["Resultado global", result],
          ["Justificación global de no aplica", reportValue(data.globalReason)],
          ["Capacidad", capability], ["Efectividad", effectiveness],
          ["Indicador", reportValue(meta.metricLabel)], ["Valor del indicador", reportValue(data.metricValue)],
          ["Persona entrevistada", reportValue(data.interviewName)], ["Cargo de la persona entrevistada", reportValue(data.interviewRole)]
        ];
        reportSection(report, `7.${index + 1} Ficha ${meta.id}`, null, metadata, { 0: { cellWidth: 58, fontStyle: "bold" }, 1: { cellWidth: 124 } });
        const points = objectivePractices(meta, data).map((point, i) => {
          const rating = (data.criteriaChecks || [])[i];
          const reason = (data.criteriaReasons || [])[i];
          const description = `${i >= meta.practices.length ? "Punto adicional · " : ""}${point}`;
          const status = rating === "N/A" ? "No aplica" : rating || "Pendiente";
          return [description, reason ? `${status}\nJustificación: ${reason}` : status];
        });
        reportSection(report, `${meta.id} · Puntos de verificación`, ["Punto", "Valoración y justificación"], points, { 0: { cellWidth: 105 }, 1: { cellWidth: 77 } });
        const attachments = (data.evidenceFiles || []).map((file, i) => {
          const parts = [`${i + 1}. ${reportValue(file.name)}`];
          if (file.size != null && file.size !== "") parts.push(`Tamaño: ${file.size} bytes`);
          if (file.local) parts.push("Registrado en el navegador");
          if (/^https?:\/\//i.test(file.url || "")) parts.push(`Enlace: ${file.url}`);
          if (!file.local && !/^https?:\/\//i.test(file.url || "")) parts.push("Sin copia accesible registrada");
          return parts.join(" · ");
        });
        if (!attachments.length && data.fileName) attachments.push(`Referencia anterior: ${data.fileName}${/^https?:\/\//i.test(data.fileUrl || "") ? ` · Enlace: ${data.fileUrl}` : ""}`);
        const links = (data.evidenceLinks || []).map((link, i) => `${i + 1}. ${reportValue(link.label)}: ${reportValue(link.url)}`);
        const detailRows = [
          ["Evidencia revisada / referencia", reportValue(data.evidence)], ["Archivos adjuntos registrados", attachments.length ? attachments.join("\n") : "Sin archivos registrados"],
          ["Enlaces de evidencia", links.length ? links.join("\n") : "Sin enlaces registrados"],
          ["Hallazgo o comentario", reportValue(data.finding)], ["Recomendación", reportValue(data.recommendation)],
          ["Prioridad", reportValue(data.priority)], ["Causa raíz", reportValue(data.rootCause)],
          ["Acción correctiva o de mejora", reportValue(data.actionPlan)], ["Responsable de la acción", reportValue(data.actionOwner)],
          ["Cargo del responsable", reportValue(data.actionRole)], ["Fecha objetivo", reportDate(data.targetDate)]
        ];
        reportSection(report, `${meta.id} · Evidencias y plan de acción`, null, detailRows, { 0: { cellWidth: 58, fontStyle: "bold" }, 1: { cellWidth: 124 } });
      }
      function reportHistory(report) {
        const entries = Array.isArray(state.auditHistory) ? state.auditHistory : [];
        const display = value => value === null || value === undefined || value === "" ? "(vacío)" : typeof value === "object" ? JSON.stringify(value) : String(value);
        const rows = entries.map(entry => {
          const date = new Date(entry.date);
          const readable = Number.isNaN(date.getTime()) ? reportValue(entry.date) : date.toLocaleString("es-EC");
          return [`${readable}\n${reportValue(entry.actor)}`, auditFieldLabel(entry.field || "Cambio"), `Antes: ${display(entry.before)}\nDespués: ${display(entry.after)}${entry.reason ? `\nMotivo: ${entry.reason}` : ""}`];
        });
        reportSection(report, "9. Historial de cambios guardados", ["Fecha / usuario", "Campo", "Valores y motivo"], rows, { 0: { cellWidth: 38 }, 1: { cellWidth: 48 }, 2: { cellWidth: 96 } });
        const legacy = Array.isArray(state.schedule.changelog) ? state.schedule.changelog : [];
        if (legacy.length) reportSection(report, "10. Registros anteriores del cronograma", ["Fecha", "Elemento", "Detalle"], legacy.map(entry => [reportValue(entry.date), reportValue(entry.item), reportValue(entry.detail)]), { 0: { cellWidth: 38 }, 1: { cellWidth: 48 }, 2: { cellWidth: 96 } });
      }
      window.exportPdfConsolidated = function () {
        try {
          syncDictamenFields();
          const e = state.entity, sch = state.schedule, m = computeDomainAndGlobalMetrics();
          const report = reportDocument("INFORME CONSOLIDADO DE AUDITORÍA", "COBIT 2019 · Datos completos y desglosados");
          reportSimulationNotice(report);
          reportFullEntity(report, e, sch);
          reportFullSchedule(report, sch);
          reportSummaryMetrics(report, m, "5");
          reportSection(report, "6. Resultados por dominio", ["Dominio", "Completados", "Capacidad media", "Efectividad media"], reportDomainRows(m));
          FLAT_40_OBJECTIVES.forEach((meta, index) => reportObjectiveDetail(report, meta, index));
          reportDictamen(report, "8");
          reportHistory(report);
          reportFinish(report, `Informe_consolidado_COBIT2019_${reportSafeFilename(e.ruc)}.pdf`);
          toast("Informe consolidado descargado.", "success");
        } catch (err) { console.error(err); toast(err.message || "No se pudo generar el informe consolidado.", "error"); }
      };


      // -----------------------------------------------------------------------
      // TEMA, CONEXIÓN SUPABASE, MODALES, TOUR Y UTILIDADES GLOBALES
      // -----------------------------------------------------------------------
      function applyTheme(mode) {
        state.theme = mode === "dark" ? "dark" : "light";
        document.documentElement.classList.toggle("dark", state.theme === "dark");
        document.documentElement.classList.toggle("light", state.theme !== "dark");
        const icon = document.getElementById("theme-icon");
        if (icon) icon.className = state.theme === "dark" ? "fa-solid fa-sun text-amber-400" : "fa-solid fa-moon";
      }

      window.toggleTheme = function () {
        applyTheme(state.theme === "dark" ? "light" : "dark");
        persistState(false);
        if (state.activeView === "sec4") renderSection4();
      };

      function renderCloudStatus(status) {
        const dot = document.getElementById("cloud-status-dot");
        const lbl = document.getElementById("cloud-status-label");
        const mDot = document.getElementById("modal-cloud-dot");
        const mTitle = document.getElementById("modal-cloud-title");
        const mDesc = document.getElementById("modal-cloud-desc");
        const detailMsg = CloudRepo.detail();

        if (status === "ok") {
          if (dot) dot.className = "w-2.5 h-2.5 rounded-full bg-emerald-500";
          if (lbl) lbl.textContent = "Conectado";
          if (mDot) mDot.className = "w-3 h-3 rounded-full bg-emerald-500";
          if (mTitle) mTitle.textContent = "Conexión en la Nube Operativa";
          if (mDesc) mDesc.textContent = detailMsg;
        } else if (status === "local") {
          if (dot) dot.className = "w-2.5 h-2.5 rounded-full bg-slate-400";
          if (lbl) lbl.textContent = "Solo local";
          if (mDot) mDot.className = "w-3 h-3 rounded-full bg-slate-400";
          if (mTitle) mTitle.textContent = "Auditoría guardada en el navegador";
          if (mDesc) mDesc.textContent = detailMsg;
        } else if (status === "checking") {
          if (dot) dot.className = "w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse";
          if (lbl) lbl.textContent = "Sincronizando";
          if (mDot) mDot.className = "w-3 h-3 rounded-full bg-amber-400 animate-pulse";
          if (mTitle) mTitle.textContent = "Verificando / Sincronizando";
          if (mDesc) mDesc.textContent = detailMsg;
        } else {
          if (dot) dot.className = "w-2.5 h-2.5 rounded-full bg-rose-500";
          if (lbl) lbl.textContent = "Alerta Nube";
          if (mDot) mDot.className = "w-3 h-3 rounded-full bg-rose-500";
          if (mTitle) mTitle.textContent = "Incidencia de Sincronización";
          if (mDesc) mDesc.textContent = detailMsg;
        }
      }

      function updateGlobalProgress() {
        const done = getCompletedObjectivesCount();
        const pct = Math.round((done / FLAT_40_OBJECTIVES.length) * 100);
        const bar = document.getElementById("global-progress-bar");
        const txt = document.getElementById("global-progress-pct");
        if (bar) bar.style.width = `${pct}%`;
        if (txt) txt.textContent = `${done}/${FLAT_40_OBJECTIVES.length} (${pct}%)`;
      }

      window.openModal = function (id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove("hidden");
      };

      window.closeAllModals = function () {
        document.querySelectorAll(".modal-overlay").forEach(m => m.classList.add("hidden"));
      };

      window.retryCloudPing = function () {
        CloudRepo.ping().then(ok => {
          toast(ok ? "Conexión con Supabase verificada." : "No se pudo verificar el enlace remoto.", ok ? "success" : "warning");
        });
      };

      window.toggleMobileSidebar = function () {
        const drawer = document.getElementById("sidebar-drawer");
        const back = document.getElementById("mobile-sidebar-backdrop");
        if (drawer) drawer.classList.toggle("-translate-x-full");
        if (back) back.classList.toggle("hidden");
      };

      window.closeMobileSidebar = function () {
        const drawer = document.getElementById("sidebar-drawer");
        const back = document.getElementById("mobile-sidebar-backdrop");
        if (drawer) drawer.classList.add("-translate-x-full");
        if (back) back.classList.add("hidden");
      };

      window.startTour = function () {
        tourIndex = 0;
        document.getElementById("tour-overlay").classList.remove("hidden");
        renderTourStep();
      };

      function renderTourStep() {
        document.querySelectorAll(".tour-focus").forEach(el => el.classList.remove("tour-focus"));
        const step = TOUR_STEPS[tourIndex];
        document.getElementById("tour-step-counter").textContent = `Paso ${tourIndex + 1} de ${TOUR_STEPS.length}`;
        document.getElementById("tour-step-title").textContent = step.title;
        document.getElementById("tour-step-desc").textContent = step.desc;
        document.getElementById("btn-tour-prev").disabled = tourIndex === 0;
        document.getElementById("btn-tour-next").textContent = tourIndex === TOUR_STEPS.length - 1 ? "Finalizar" : "Siguiente";
        const target = document.getElementById(step.target);
        if (target && !target.classList.contains("hidden")) target.classList.add("tour-focus");
      }

      window.prevTourStep = function () {
        if (tourIndex > 0) { tourIndex--; renderTourStep(); }
      };

      window.nextTourStep = function () {
        if (tourIndex + 1 < TOUR_STEPS.length) { tourIndex++; renderTourStep(); }
        else window.closeTour();
      };

      window.closeTour = function () {
        document.querySelectorAll(".tour-focus").forEach(el => el.classList.remove("tour-focus"));
        document.getElementById("tour-overlay").classList.add("hidden");
      };

      window.persistState = persistState;

      // Historial local de cambios guardados; no es una bitácora inalterable.
      let auditBaseline = null;
      let auditChangeReason = "";
      function auditSnapshot() {
        const clean = (value, key = "") => {
          if (["changelog", "validatedSignature", "fileUrl", "url"].includes(key)) return undefined;
          if (Array.isArray(value)) return value.map(v => clean(v));
          if (value && typeof value === "object") {
            const out = {};
            Object.keys(value).forEach(k => { const v = clean(value[k], k); if (v !== undefined) out[k] = v; });
            return out;
          }
          return value;
        };
        return clean({ entity: state.entity, scopeIds: state.scopeIds, docs: state.docs, schedule: state.schedule, objectivesData: state.objectivesData, dictamen: state.dictamen, sec1Completed: state.sec1Completed, scheduleValidated: state.scheduleValidated, actaPdfDownloaded: state.actaPdfDownloaded, actaSigned: state.actaSigned, actaFile: state.actaFile });
      }
      function recordAuditChanges() {
        const next = auditSnapshot();
        if (!auditBaseline) { auditBaseline = next; return; }
        const changes = [];
        function compare(a, b, path) {
          if (JSON.stringify(a) === JSON.stringify(b)) return;
          if ((a && typeof a === "object") || (b && typeof b === "object")) {
            const aa = a && typeof a === "object" ? a : {};
            const bb = b && typeof b === "object" ? b : {};
            const keys = new Set([...Object.keys(aa), ...Object.keys(bb)]);
            keys.forEach(k => compare(aa[k], bb[k], path ? `${path}.${k}` : k));
            return;
          }
          changes.push({ field: path, before: a ?? null, after: b ?? null });
        }
        compare(auditBaseline, next, "");
        if (changes.length) {
          if (!Array.isArray(state.auditHistory)) state.auditHistory = [];
          const date = new Date().toISOString();
          const actor = authSession.displayName || authSession.user || "Usuario local";
          changes.forEach(change => state.auditHistory.unshift({ date, actor, ...change, reason: auditChangeReason }));
        }
        auditBaseline = next;
        auditChangeReason = "";
      }
      async function askChangeReason(title, text) {
        if (!window.Swal) { toast("No se cargó SweetAlert2; no se aplicó el cambio.", "error"); return null; }
        const result = await Swal.fire({
          title, text, icon: "question", input: "textarea", inputLabel: "Motivo del cambio",
          inputPlaceholder: "Explica brevemente la razón", showCancelButton: true,
          confirmButtonText: "Guardar cambio", cancelButtonText: "Cancelar",
          inputValidator: value => !value || value.trim().length < 4 ? "Escribe un motivo de al menos 4 caracteres." : undefined
        });
        return result.isConfirmed ? result.value.trim() : null;
      }
      function auditFieldLabel(path) {
        const labels = {entity:"Datos de la entidad",docs:"Documentación",schedule:"Cronograma",objectivesData:"Objetivo",dictamen:"Dictamen",globalStart:"Inicio de auditoría",globalEnd:"Fin de auditoría",phases:"Fase",activities:"Actividad",name:"Nombre",start:"Inicio",end:"Fin",phaseIdx:"Fase asignada",status:"Estado",priority:"Prioridad",compliance:"Calificación",criteriaChecks:"Punto de verificación",criteriaReasons:"Justificación",evidence:"Evidencia",evidenceFiles:"Archivo adjunto",finding:"Hallazgo",recommendation:"Recomendación",actionPlan:"Acción de mejora",actionOwner:"Responsable",actionRole:"Cargo",targetDate:"Fecha objetivo",rootCause:"Causa raíz",effectiveness:"Efectividad",capability:"Capacidad",metricValue:"Indicador",completed:"Objetivo completado",conclusion:"Conclusión",opinion:"Opinión",actaSigned:"Acta cargada",actaFile:"Archivo del acta",scheduleValidated:"Cronograma validado",sec1Completed:"Datos guardados"};
        return String(path).split(".").map(part => labels[part] || (/^\d+$/.test(part) ? String(Number(part) + 1) : part)).join(" › ");
      }
      window.openChangelogModal = function () {
        const body = document.getElementById("changelog-list-body");
        body.replaceChildren();
        const entries = Array.isArray(state.auditHistory) ? state.auditHistory : [];
        if (!entries.length) { body.textContent = "Todavía no hay cambios guardados en este historial."; }
        entries.forEach(entry => {
          const row = document.createElement("div"); row.className = "py-3 space-y-1";
          const title = document.createElement("strong"); title.className = "text-indigo-600 dark:text-indigo-400";
          title.textContent = auditFieldLabel(entry.field);
          const meta = document.createElement("p"); meta.className = "text-slate-500";
          meta.textContent = `${new Date(entry.date).toLocaleString("es-EC")} · ${entry.actor}`;
          const content = document.createElement("p"); content.style.whiteSpace = "pre-wrap"; content.style.overflowWrap = "anywhere";
          const fmt = value => value === null || value === undefined || value === "" ? "(vacío)" : String(value);
          content.textContent = `Antes: ${fmt(entry.before)}\nDespués: ${fmt(entry.after)}`;
          row.append(title, meta, content);
          if (entry.reason) { const reason = document.createElement("p"); reason.textContent = `Motivo: ${entry.reason}`; row.append(reason); }
          body.append(row);
        });
        const legacy = Array.isArray(state.schedule.changelog) ? state.schedule.changelog : [];
        if (legacy.length) {
          const heading = document.createElement("h4"); heading.className = "font-bold pt-4"; heading.textContent = "Registros anteriores del cronograma"; body.append(heading);
          legacy.forEach(entry => {
            const row = document.createElement("p"); row.className = "py-2"; row.style.overflowWrap = "anywhere";
            row.textContent = `${entry.date || "Fecha no registrada"} · ${entry.item || "Cambio"}: ${entry.detail || ""}`;
            body.append(row);
          });
        }
        document.getElementById("modal-changelog").classList.remove("hidden");
      };


      // Integración multiusuario de pruebas: la configuración se introduce al iniciar sesión.
      let rbPageSeq = 0;
      let rbClient = null, currentAudit = null, rbTab = "home", rbAuditId = null;
      let rbRows = [], rbTasks = [], rbPeople = [], rbTeams = [], rbDetail = null;
      let rbSavePending = null, rbSaveTimer = null, rbSaving = null, rbActivityBase = new Map();
      let rbCloudState = "local", rbCloudDetail = "Configura tu propio proyecto de Supabase e inicia sesión.";
      const rbEl = id => document.getElementById(id);
      const rbEscape = value => objectiveEscape(value);
      const rbVal = id => rbEl(id)?.value?.trim() || "";
      const rbManager = () => authSession.authenticated && ["admin","auditor"].includes(authSession.role);
      const rbRoleName = r => ({admin:"Administrador",auditor:"Auditor",ayudante:"Ayudante de auditoría"})[r] || r;
      const rbClone = obj => JSON.parse(JSON.stringify(obj));
      const rbDate = d => d ? String(d).slice(0,10) : "Sin fecha";
      const rbUuid = () => crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)),(v,i)=>(i===6?(v&15)|64:i===8?(v&63)|128:v).toString(16).padStart(2,"0")).join("").replace(/^(........)(....)(....)(....)(............)$/,"$1-$2-$3-$4-$5");
      const rbStatus = s => '<span class="rb-chip '+(["Completado","Finalizada"].includes(s)?"done":s==="En Revisión"?"review":"")+'">'+rbEscape(s)+'</span>';
      async function rbQuery(q) { const {data,error}=await q; if(error)throw new Error(error.message || "Error de Supabase"); return data; }
      function rbSetCloud(s,msg){rbCloudState=s;rbCloudDetail=msg;renderCloudStatus(s);}
      function rbError(err,login=false){console.error(err); const el=rbEl(login?"rb-login-error":"rb-panel-error"); if(el)el.textContent=err?.message || String(err); if(!login&&rbEl("roles-panel").hidden)toast(err?.message||"No se pudo completar la operación.","error");}
      function rbSetOverlay(on){
        document.body.classList.toggle("roles-overlay",on);
        const h=rbEl("tour-step-header"),main=document.querySelector("main");
        if(h)h.inert=on;if(main?.parentElement)main.parentElement.inert=on;
      }
      function rbGetConfig(){
        const c=window.COBIT_CONFIG;
        if(!c||!c.supabaseUrl||!c.supabasePublishableKey||
            /TU-PROYECTO/i.test(c.supabaseUrl)||c.supabasePublishableKey==="sb_publishable_TU_CLAVE"){
          throw new Error("Completa la URL y la clave publicable en config.js y vuelve a abrir la aplicación.");
        }
        return {url:String(c.supabaseUrl).trim(),key:String(c.supabasePublishableKey).trim()};
      }
      function rbCreateClient(url,key){
        const u=new URL(url);
        if(u.protocol!=="https:"||!u.hostname.endsWith(".supabase.co")||u.pathname!=="/"||u.search||u.hash)
          throw new Error("Usa la Project URL HTTPS de tu proyecto Supabase, sin rutas adicionales.");
        if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw new Error("Introduce únicamente una clave sb_publishable_. Nunca uses una secret ni service_role.");
        if(!window.supabase?.createClient)throw new Error("No se pudo cargar Supabase JS. Comprueba la conexión a internet y vuelve a abrir el archivo.");
        rbClient=window.supabase.createClient(u.origin,key,{auth:{storage:sessionStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
        rbClient.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"&&authSession.authenticated)setTimeout(()=>{rbResetSession();location.reload()},0)});
        return {url:u.origin,key};
      }
      function rbResetSession(){
        rbDraftClearUser();
        rbResetCedula();rbAuditorDraft=null;rbRucDraft=null;rbNewRucDraft=null;
        authSession={authenticated:false,role:null,user:"",displayName:"",cargo:""};
        currentAudit=null;rbAuditId=null;rbRows=[];rbTasks=[];rbPeople=[];rbTeams=[];rbDetail=null;rbActivityBase.clear();
        clearTimeout(rbSaveTimer);rbSavePending=null;clearTimeout(objectiveDraftTimer);auditSelectedThisSession=false;
        state=rbClone(ORIGINAL_AUDIT_STATE);applyObjectiveScope();auditBaseline=null;
        rbEl("roles-panel").hidden=true;rbEl("rb-content").replaceChildren();rbEl("roles-gate").hidden=false;rbSetOverlay(true);
        document.querySelectorAll(".workspace-view").forEach(e=>e.classList.add("hidden"));
        rbEl("rb-password").value="";window.closeAllModals();
      }
      async function rbReadProfile(user){
        const p=await rbQuery(rbClient.from("perfiles").select("id,nombre,rol,activo").eq("id",user.id).maybeSingle());
        if(!p||!p.activo||!["admin","auditor","ayudante"].includes(p.rol)){
          await rbClient.auth.signOut();throw new Error("La cuenta no tiene un perfil activo con rol autorizado.");
        }
        authSession={authenticated:true,role:p.rol,user:user.email||"",userId:user.id,displayName:p.nombre,cargo:rbRoleName(p.rol)};
        applyRolePermissionsUI();rbSetCloud("ok","Sesión autenticada en tu proyecto de pruebas.");
      }
      async function restoreAuthSession(){
        rbSetOverlay(true);
        try{
          const config=rbGetConfig();
          rbCreateClient(config.url,config.key);
          const {data}=await rbClient.auth.getSession();if(!data.session)return;
          const user=await rbQuery(rbClient.auth.getUser());if(!user?.user)return;
          await rbReadProfile(user.user);await rbShowDashboard("home");
        }catch(e){rbError(e,true)}
      }
      function applyRolePermissionsUI(){
        rbEl("roles-gate").hidden=!!authSession.authenticated;
        if(!authSession.authenticated){rbSetOverlay(true);return}
        rbEl("session-role-pill").textContent=rbRoleName(authSession.role).toUpperCase();
        rbEl("session-user-name").textContent=authSession.displayName;
        rbEl("btn-admin-users")?.classList.toggle("hidden",authSession.role!=="admin");
        rbEl("rb-person").textContent=authSession.displayName+" · "+rbRoleName(authSession.role);
      }
      async function rbLogin(e){
        e.preventDefault();rbEl("rb-login-error").textContent="";
        const b=e.submitter||e.target.querySelector("button[type=submit]");if(b)b.disabled=true;
        try{
          if(!rbClient){const cfg=rbGetConfig();rbCreateClient(cfg.url,cfg.key);}
          const result=await rbQuery(rbClient.auth.signInWithPassword({email:rbVal("rb-email"),password:rbEl("rb-password").value}));
          await rbReadProfile(result.user);rbEl("rb-password").value="";
          rbTab="home";await rbShowDashboard("home");
        }catch(err){rbError(err,true)}finally{if(b)b.disabled=false;}
      }
      window.logoutSession=async function(){
        if(rbManager()&&currentAudit&&!(await rbFlushSave())){if(!confirm("Hay cambios que no pudieron sincronizarse. ¿Cerrar sesión sin guardarlos?"))return}
        try{if(rbClient)await rbQuery(rbClient.auth.signOut());}catch(e){rbError(e);return}
        rbResetSession();location.reload();
      };
      function rbFreshState(row){
        const n=rbClone(ORIGINAL_AUDIT_STATE);
        n.entity.nombre=row.nombre_entidad||"";n.entity.ruc=row.ruc_entidad||"";n.entity.tipo=row.tipo_entidad||"";n.entity.sector=row.sector||"";n.entity.tamano=row.tamano||"";
        n.entity.area="TICs";n.entity.modalidad=row.modalidad_auditoria||n.entity.modalidad;n.scopeIds=scopeRecommendation(n.entity).ids;
        n.schedule.globalStart=row.fecha_inicio||nextBusinessDay(todayLocalISO());
        n.schedule.globalEnd=row.fecha_fin||suggestedEnd(n.schedule.globalStart,suggestedDuration(row.tamano||"Pequeña"));
        const days=getBusinessDaysList(n.schedule.globalStart,n.schedule.globalEnd),count=n.schedule.phases.length,chunk=Math.floor(days.length/count);
        n.schedule.workingDays=days.length;
        if(chunk>0)n.schedule.phases.forEach((p,i)=>{p.start=days[i*chunk];p.end=days[i===count-1?days.length-1:(i+1)*chunk-1]});
        return n;
      }
      function rbFromActivity(a){return {id:a.id,name:a.nombre,phaseIdx:a.fase_indice,status:a.estado,start:a.fecha_inicio,end:a.fecha_fin,priority:a.prioridad,assignee:a.ayudante_id,description:a.descripcion||"",place:a.lugar||"",observation:a.observaciones_ayudante||""}}
      function rbActivityRow(a,id){return {id:a.id,auditoria_id:id,nombre:a.name,fase_indice:Number(a.phaseIdx),estado:a.status,fecha_inicio:a.start,fecha_fin:a.end,prioridad:a.priority,ayudante_id:a.assignee||null,descripcion:a.description||null,lugar:a.place||null}}
      async function rbSyncActivities(snapshot,id){
        const items=snapshot.schedule.activities||[],ids=new Set();
        for(const a of items){
          const row=rbActivityRow(a,id);ids.add(a.id);
          const old=rbActivityBase.get(a.id);
          if(!old){await rbQuery(rbClient.from("actividades").insert(row));rbActivityBase.set(a.id,row);continue}
          const delta={};for(const k of Object.keys(row))if(!["id","auditoria_id"].includes(k)&&row[k]!==old[k])delta[k]=row[k];
          if(Object.keys(delta).length){delta.actualizado_en=new Date().toISOString();await rbQuery(rbClient.from("actividades").update(delta).eq("id",a.id).eq("auditoria_id",id));rbActivityBase.set(a.id,{...old,...row})}
        }
        for(const [key] of rbActivityBase){if(!ids.has(key)){await rbQuery(rbClient.from("actividades").delete().eq("id",key).eq("auditoria_id",id));rbActivityBase.delete(key)}}
      }
      function persistState(notify=false,_localOnly=false){
        if(!rbManager()||!currentAudit)return false;
        try{recordAuditChanges();updateGlobalProgress();rbSavePending={id:currentAudit.id,data:rbClone(state),notify:notify||rbSavePending?.notify};rbSetCloud("checking","Cambios pendientes de sincronizar.");clearTimeout(rbSaveTimer);rbSaveTimer=setTimeout(()=>rbFlushSave(),notify?0:350);return true}
        catch(e){rbError(e);return false}
      }
      async function rbFlushSave(){
        clearTimeout(rbSaveTimer);
        if(rbSaving){const ok=await rbSaving;if(!ok)return false}
        if(!rbSavePending)return true;
        const job=rbSavePending;rbSavePending=null;
        if(!rbManager()||currentAudit?.id!==job.id)return false;
        rbSaving=(async()=>{
          try{
            const p=job.data,e=p.entity,s=p.schedule;
            await rbSyncActivities(p,job.id);
            const row={nombre_entidad:e.nombre||"Auditoría sin nombre",ruc_entidad:e.ruc||null,tipo_entidad:currentAudit.tipo_entidad||e.tipo||null,modalidad_auditoria:currentAudit.modalidad_auditoria||e.modalidad||null,sector:e.sector||null,tamano:e.tamano||null,area_auditada:"TICs",fecha_inicio:s.globalStart||null,fecha_fin:s.globalEnd||null,actualizado_en:new Date().toISOString()};
            if(currentAudit.estado==="Borrador"&&p.sec1Completed)row.estado="En progreso";
            await rbQuery(rbClient.from("auditorias_cobit").update(row).eq("id",job.id));
            const clean=rbClone(p);delete clean.auditorAccounts;delete clean.demoMode;delete clean.demoStage;
            // La tabla actividades es la fuente de verdad; no duplicar estados de ayudantes.
            clean.schedule.activities=[];
            await rbQuery(rbClient.from("auditoria_detalles").upsert({auditoria_id:job.id,estado_auditoria:clean,actualizado_en:new Date().toISOString()},{onConflict:"auditoria_id"}));
            Object.assign(currentAudit,row);rbSetCloud("ok","Guardado en Supabase.");
            if(job.notify)toast("Progreso guardado en Supabase.","success");return true;
          }catch(err){if(!rbSavePending)rbSavePending=job;rbSetCloud("error","Cambios pendientes: "+err.message);toast("No se guardó en Supabase: "+err.message,"error");return false}
        })();
        const result=await rbSaving;rbSaving=null;
        if(result&&rbSavePending)return rbFlushSave();return result;
      }
      async function rbUpload(auditId,category,file,activityId=null,objective=null,description=null){
        if(!file?.size||file.size>26214400)throw new Error("Selecciona un archivo de hasta 25 MB.");
        const ext=(file.name.split(".").pop()||"").toLowerCase();
        if(!["pdf","doc","docx","xls","xlsx","png","jpg","jpeg","csv","txt"].includes(ext))throw new Error("Formato no permitido.");
        const path=category==="actividad"?auditId+"/actividades/"+activityId+"/"+rbUuid()+"."+ext:auditId+"/"+category+"/"+rbUuid()+"."+ext;
        await rbQuery(rbClient.storage.from("evidencias-cobit").upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"}));
        try{await rbQuery(rbClient.from("evidencias").insert({auditoria_id:auditId,actividad_id:activityId,subido_por:authSession.userId,nombre_archivo:file.name,ruta_archivo:path,categoria:category,objetivo_codigo:objective,descripcion:description,tamano_bytes:file.size}));}
        catch(e){try{await rbClient.storage.from("evidencias-cobit").remove([path]);}catch(_){}throw new Error("Se cargó el archivo, pero no pudo registrarse: "+e.message)}
        return {path,url:"storage:"+path};
      }
      async function rbDownload(url){if(!String(url||"").startsWith("storage:"))return null;return rbQuery(rbClient.storage.from("evidencias-cobit").download(url.slice(8)))}
      async function rbDeleteEvidence(url){if(!String(url||"").startsWith("storage:"))return;const path=url.slice(8);await rbQuery(rbClient.storage.from("evidencias-cobit").remove([path]));await rbQuery(rbClient.from("evidencias").delete().eq("ruta_archivo",path))}
      const CloudRepo={
        status:()=>rbCloudState,detail:()=>rbCloudDetail,
        ping:async()=>{if(!rbClient||!authSession.authenticated){rbSetCloud("local","Inicia sesión para verificar la conexión.");return false}try{await rbQuery(rbClient.from("perfiles").select("id").eq("id",authSession.userId).single());rbSetCloud("ok","Conexión y autenticación verificadas.");return true}catch(e){rbSetCloud("error",e.message);return false}},
        saveState:async()=>{persistState();return rbFlushSave()},
        uploadFile:async(_ruc,category,file)=>{if(!currentAudit||!rbManager())throw new Error("Abre una auditoría autorizada.");return rbUpload(currentAudit.id,category.startsWith("obj_")?"objetivo":category==="acta_firmada"?"cronograma":"institucional",file,null,category.startsWith("obj_")?category.slice(4):null,category)}
      };
      async function rbOpenAudit(id,initialView="sec1"){
        if(!rbManager())return;
        rbResetCedula();
        if(currentAudit&&!(await rbFlushSave()))return;
        try{
          const row=await rbQuery(rbClient.from("auditorias_cobit").select("*").eq("id",id).single());
          const details=await rbQuery(rbClient.from("auditoria_detalles").select("estado_auditoria").eq("auditoria_id",id).maybeSingle());
          const acts=await rbQuery(rbClient.from("actividades").select("*").eq("auditoria_id",id));
          const base=rbFreshState(row),d=details?.estado_auditoria||{};
          currentAudit=row;STORAGE_KEY="roles:"+authSession.userId+":"+id;rbAuditId=id;
          state={...base,...d,entity:{...base.entity,...d.entity},docs:{...base.docs,...d.docs},schedule:{...base.schedule,...d.schedule},objectivesData:{...d.objectivesData},dictamen:{...base.dictamen,...d.dictamen},openDomains:{...base.openDomains,...d.openDomains}};
          delete state.auditorAccounts;delete state.demoMode;delete state.demoStage;state.schedule.activities=(acts||[]).map(rbFromActivity);
          rbActivityBase=new Map(state.schedule.activities.map(a=>[a.id,rbActivityRow(a,id)]));
          const wasApproved=state.actaSigned===true;
          state.entity.tipo=row.tipo_entidad||state.entity.tipo;state.entity.modalidad=row.modalidad_auditoria||state.entity.modalidad;
          const oldMod=state.entity.modalidad;
          if(!["Auditoría Interna","Auditoría Externa"].includes(oldMod)){state.entity.modalidad="Auditoría Interna";invalidateScheduleWorkflow();}
          state.entity.area="TICs";
          await rbRefreshInstitutionalTeam();
          if(state.actaSigned&&!await rbPlanApproved(id))invalidateScheduleWorkflow();
          auditSelectedThisSession=true;applyObjectiveScope();auditBaseline=auditSnapshot();restoreSection1Form();rbRestoreInstitutionalDraft();applyTheme(state.theme);updateGlobalProgress();
          if(wasApproved&&!state.actaSigned){persistState();if(!await rbFlushSave())return;toast("La aprobación anterior no está vigente. Comprueba el equipo, valida y carga el acta de nuevo.","warning");}
          rbEl("roles-panel").hidden=true;rbSetOverlay(false);window.navigateTo(initialView==="sec2"&&state.sec1Completed?"sec2":"sec1");rbSetCloud("ok","Auditoría recuperada de Supabase.");
        }catch(e){rbError(e)}
      }
      const rbTabInfo = {
        home:["Inicio","fa-house","Consulta los indicadores y la actividad reciente."],
        audits:["Auditorías","fa-folder-open","Consulta y continúa las auditorías registradas."],
        newaudit:["Nueva auditoría","fa-circle-plus","Registra una entidad y prepara su auditoría."],
        team:["Equipo de auditoría","fa-users","Asigna ayudantes a la auditoría seleccionada."],
        tasks:["Actividades","fa-list-check","Consulta el estado, los responsables y las evidencias."],
        newtask:["Nueva actividad","fa-calendar-plus","Planifica el trabajo y asigna un responsable."],
        users:["Gestión de usuarios","fa-user-shield","Administra los perfiles registrados."],
        newuser:["Registrar usuario","fa-user-plus","Crea una cuenta de auditor o ayudante de auditoría."],
        account:["Mi cuenta","fa-user-gear","Consulta tu perfil y cambia tu contraseña."],
        history:["Historial","fa-clock-rotate-left","Consulta las acciones registradas en Supabase."]
      };
      function rbNavigation(){
        if(authSession.role==="ayudante")return [["Mi espacio",["home","tasks","audits"]],["Cuenta",["account"]]];
        return [
          ["General",["home","audits","newaudit"]],
          ["Planificación y seguimiento",["team","tasks","newtask"]],
          ["Administración",authSession.role==="admin"?["users","newuser","history"]:["history"]],
          ["Cuenta",["account"]]
        ];
      }
      function rbTitle(t){
        if(t==="home")return "Inicio";
        if(t==="audits")return authSession.role==="admin"?"Todas las auditorías":authSession.role==="ayudante"?"Auditorías asignadas":"Mis auditorías";
        if(t==="tasks"&&authSession.role==="ayudante")return "Mis actividades";
        return rbTabInfo[t][0];
      }
      function rbCloseMenu(){
        rbEl("roles-panel").classList.remove("rb-menu-open");rbEl("rb-menu-toggle").setAttribute("aria-expanded","false");
      }
      function rbRenderNav(){
        rbEl("rb-nav").innerHTML=rbNavigation().map(([group,tabs])=>'<div class="rb-nav-group">'+group+'</div>'+tabs.map(t=>'<button type="button" data-action="tab" data-id="'+t+'" class="rb-nav-button '+(rbTab===t?"active":"")+'" '+(rbTab===t?'aria-current="page"':'')+'><i class="fa-solid '+rbTabInfo[t][1]+'" aria-hidden="true"></i><span>'+rbTitle(t)+'</span></button>').join("")).join("");
        rbEl("rb-person").textContent=authSession.displayName;
        rbEl("rb-role-badge").textContent=rbRoleName(authSession.role);
        rbEl("rb-sidebar-role").textContent=rbRoleName(authSession.role);
        rbEl("rb-sidebar-user").textContent=authSession.displayName;
      }
      async function rbShowDashboard(tab){
        if(!authSession.authenticated)return;
        if(currentAudit&&!(await rbFlushSave()))return;
        rbResetCedula();rbAuditorDraft=null;rbRucDraft=null;rbNewRucDraft=null;currentAudit=null;auditSelectedThisSession=false;clearTimeout(objectiveDraftTimer);window.closeAllModals();window.closeMobileSidebar();
        rbEl("roles-panel").hidden=false;rbSetOverlay(true);
        const available=rbNavigation().flatMap(x=>x[1]);const requested=tab||rbTab||"home";rbTab=available.includes(requested)?requested:"home";
        rbCloseMenu();rbRenderNav();rbEl("rb-main-scroll").scrollTop=0;
        rbEl("rb-panel-error").textContent="";rbEl("rb-content").innerHTML='<p class="rb-muted">Cargando datos de Supabase…</p>';
        rbEl("rb-heading").innerHTML='<h1>'+rbTitle(rbTab)+'</h1><p class="rb-muted">'+rbEscape(rbTab==="home"?"Bienvenido/a, "+authSession.displayName:rbTabInfo[rbTab][2])+'</p>';
        const page=++rbPageSeq;
        try{
          const [rows,tasks,people]=await Promise.all([
            rbQuery(rbClient.from("auditorias_cobit").select("*").order("actualizado_en",{ascending:false})),
            rbQuery(rbClient.from("actividades").select("*").order("fecha_fin",{ascending:true})),
            rbQuery(rbClient.from("perfiles").select("id,nombre,rol,activo").order("nombre"))
          ]);
          if(page!==rbPageSeq)return;
          rbRows=rows;rbTasks=tasks;rbPeople=people;
          if(!rbRows.some(a=>a.id===rbAuditId))rbAuditId=rbRows[0]?.id||null;
          const chosen=rbRows.find(a=>a.id===rbAuditId);
          rbEl("rb-sidebar-context").innerHTML=rbManager()?'<b>Auditoría seleccionada</b>'+rbEscape(chosen?.nombre_entidad||"Ninguna"): '<b>Auditorías asignadas</b>'+rbRows.length;
          if(rbTab==="home")rbRenderSummary();
          else if(rbTab==="audits")rbRenderAudits();
          else if(rbTab==="newaudit")rbRenderNewAudit();
          else if(rbTab==="team")await rbRenderTeamSection(page);
          else if(rbTab==="tasks")await rbRenderTasks(page);
          else if(rbTab==="newtask")await rbRenderNewTask(page);
          else if(rbTab==="users"&&authSession.role==="admin")rbRenderUsers();
          else if(rbTab==="newuser"&&authSession.role==="admin")rbRenderRegister();
          else if(rbTab==="account")rbRenderAccount();
          else if(rbTab==="history")await rbRenderHistory();
        }catch(e){if(page!==rbPageSeq)return;rbEl("rb-content").innerHTML='<div class="rb-empty">No fue posible cargar los datos. Usa Actualizar para reintentar.</div>';rbError(e)}
      }
      window.rbNavigatePanel=t=>rbShowDashboard(t);
      window.showWelcome=()=>rbShowDashboard("home");
      window.openAdminUsersModal=()=>rbShowDashboard("users");
      window.recoverAuditFromCloud=()=>rbShowDashboard("audits");
      window.openCloudStatusModal=()=>{renderCloudStatus(CloudRepo.status());window.openModal("modal-cloud")};
      window.resetFullAudit=()=>toast("No se elimina una auditoría desde este prototipo. Consulta el panel.","warning");
      function rbNames(id){return rbPeople.find(p=>p.id===id)?.nombre||"Sin asignar"}
      function rbStats(items){return '<div class="rb-stats">'+items.map(([label,n])=>'<div class="rb-stat"><span class="rb-muted">'+label+'</span><b>'+n+'</b></div>').join("")+'</div>'}
      const rbOptions=(values)=>values.map(v=>'<option value="'+rbEscape(v)+'">'+rbEscape(v)+'</option>').join("");
      const rbPersonOptions=(people)=>people.map(p=>'<option value="'+rbEscape(p.id)+'">'+rbEscape(p.nombre)+'</option>').join("");
      function rbRenderSummary(){
        const helper=authSession.role==="ayudante",open=rbTasks.filter(t=>t.estado!=="Completado");
        const stats=helper?[["Asignadas",rbTasks.length],["Por hacer",rbTasks.filter(t=>t.estado==="Por Hacer").length],["En progreso o revisión",rbTasks.filter(t=>["En Progreso","En Revisión"].includes(t.estado)).length],["Completadas",rbTasks.filter(t=>t.estado==="Completado").length]]:[["Auditorías",rbRows.length],["En progreso",rbRows.filter(a=>a.estado==="En progreso").length],["Finalizadas",rbRows.filter(a=>a.estado==="Finalizada").length],["Actividades en revisión",rbTasks.filter(t=>t.estado==="En Revisión").length]];
        const rows=helper?open.slice(0,6).map(t=>'<tr><td>'+rbEscape(t.nombre)+'</td><td>'+rbEscape(rbRows.find(a=>a.id===t.auditoria_id)?.nombre_entidad||"Auditoría")+'</td><td>'+rbDate(t.fecha_fin)+'</td><td>'+rbStatus(t.estado)+'</td></tr>'):rbRows.slice(0,6).map(a=>'<tr><td>'+rbEscape(a.nombre_entidad)+'</td><td>'+rbEscape(rbNames(a.auditor_id))+'</td><td>'+rbDate(a.fecha_inicio)+'</td><td>'+rbStatus(a.estado)+'</td></tr>');
        rbEl("rb-content").innerHTML=rbStats(stats)+'<section class="rb-panel"><div class="rb-split"><h2>'+(helper?"Próximas actividades pendientes":"Auditorías recientes")+'</h2><button class="rb-btn" data-action="tab" data-id="'+(helper?"tasks":"audits")+'">Ver todas</button></div>'+(rows.length?'<div class="rb-scroll"><table class="rb-table"><thead><tr><th>'+(helper?"Actividad":"Entidad")+'</th><th>'+(helper?"Auditoría":"Auditor")+'</th><th>'+(helper?"Fecha límite":"Inicio")+'</th><th>Estado</th></tr></thead><tbody>'+rows.join("")+'</tbody></table></div>':'<div class="rb-empty">'+(helper?"No tienes actividades pendientes.":"Todavía no hay auditorías registradas.")+'</div>')+'</section>';
      }
      function rbAuditCards(audits){
        const helper=authSession.role==="ayudante";
        return audits.length?audits.map(a=>'<article class="rb-card"><div class="rb-split"><div><div class="rb-card-title">'+rbEscape(a.nombre_entidad)+'</div><p class="rb-muted">'+rbEscape(a.ruc_entidad||"RUC por completar")+' · '+rbEscape(a.lugar||"Lugar por completar")+'</p><p class="rb-muted">Auditor: '+rbEscape(rbNames(a.auditor_id))+' · '+rbDate(a.fecha_inicio)+' al '+rbDate(a.fecha_fin)+'</p></div>'+rbStatus(a.estado)+'</div>'+(helper?'':'<div class="rb-actions" style="margin-top:12px"><button class="rb-btn primary" data-action="open" data-id="'+a.id+'">Abrir evaluación COBIT</button><button class="rb-btn" data-action="team" data-id="'+a.id+'">Equipo</button><button class="rb-btn" data-action="audit-tasks" data-id="'+a.id+'">Actividades</button><button class="rb-btn" data-action="audit-state" data-id="'+a.id+'" data-state="'+(a.estado==="Archivada"?"Borrador":"Archivada")+'">'+(a.estado==="Archivada"?"Reactivar":"Archivar")+'</button></div>')+'</article>').join(""):'<div class="rb-empty">No hay auditorías que mostrar.</div>';
      }
      function rbFilterAuditList(){
        const query=rbVal("rb-audit-search").toLocaleLowerCase(),status=rbVal("rb-filter-status");
        const result=rbRows.filter(a=>(!status||a.estado===status)&&[a.nombre_entidad,a.ruc_entidad,a.lugar,rbNames(a.auditor_id)].join(" ").toLocaleLowerCase().includes(query));
        const list=rbEl("rb-audit-results");if(list)list.innerHTML=rbAuditCards(result);
      }
      function rbRenderAudits(){
        rbEl("rb-content").innerHTML='<section class="rb-panel"><div class="rb-split"><h2>Registro de auditorías</h2>'+(rbManager()?'<button class="rb-btn primary" data-action="tab" data-id="newaudit"><i class="fa-solid fa-plus"></i> Nueva auditoría</button>':'')+'</div><div class="rb-grid" style="margin:12px 0 18px"><label class="rb-label">Buscar auditoría<input id="rb-audit-search" placeholder="Entidad, RUC, auditor o lugar"></label><label class="rb-label">Estado<select id="rb-filter-status"><option value="">Todos los estados</option>'+rbOptions(["Borrador","En progreso","Finalizada","Archivada"])+'</select></label></div><div id="rb-audit-results">'+rbAuditCards(rbRows)+'</div></section>';
      }
      function rbRenderNewAudit(){
        rbNewRucDraft=null;
        rbEl("rb-content").innerHTML='<form data-form="audit"><section class="rb-panel"><h2>Clasificación de la empresa</h2><div class="rb-form-grid"><label class="rb-label">Tipo de entidad<select id="rb-audit-type" required><option value="">Seleccionar...</option>'+rbOptions(["Pública","Privada"])+'</select></label><label class="rb-label">Sector<select id="rb-audit-sector" required><option value="">Seleccionar...</option>'+rbOptions(["Educación","Gobierno y administración pública","Industria y manufactura","Servicios financieros","Salud","Comercio","Tecnología y telecomunicaciones","Servicios profesionales","Transporte y logística","Energía y recursos naturales","Agropecuario","Organización sin fines de lucro","Otro"])+'</select></label></div><p id="rb-classification-hint" class="rb-muted" style="margin-top:12px">Selecciona el tipo y sector para continuar.</p></section>'+
          '<section class="rb-panel" id="rb-audit-details" hidden><h2>Datos de la empresa auditada</h2><fieldset id="rb-audit-fields" disabled class="rb-form-grid"><div class="full"><label class="rb-label" style="display:flex;flex-direction:row;align-items:flex-start;gap:8px"><input type="checkbox" id="rb-new-privacy" style="width:auto"> He revisado la base legal de esta consulta a Invoka.</label><p class="rb-muted">El proveedor recibe el RUC. Consulta únicamente datos autorizados; no sustituye el consentimiento cuando es necesario.</p></div><label class="rb-label">RUC (opcional al crear)<input id="rb-new-ruc" maxlength="13" inputmode="numeric" autocomplete="off" placeholder="13 dígitos"></label><div class="rb-form-actions"><button class="rb-btn primary" type="button" id="rb-new-ruc-btn" data-action="lookup-ruc">Consultar RUC</button></div><p id="rb-new-ruc-status" role="status" aria-live="polite" class="full rb-muted"></p><div id="rb-new-ruc-meta" class="full" hidden><h3>Datos tributarios consultados</h3><div class="rb-form-grid"><div>Tipo: <strong id="rb-new-ruc-tipo"></strong></div><div>Estado: <strong id="rb-new-ruc-estado"></strong></div><div>Régimen: <strong id="rb-new-ruc-regimen"></strong></div><div>Nombre comercial: <strong id="rb-new-ruc-comercial"></strong></div><div class="full">Matriz: <strong id="rb-new-ruc-direccion"></strong></div></div></div><label class="rb-label full">Empresa / entidad<input id="rb-audit-name" required placeholder="Nombre provisional de la organización"></label><p class="rb-muted full">El auditor se define en Datos Institucionales, en la modalidad elegida. El tipo y la modalidad no se podrán cambiar después de crear.</p><label class="rb-label">Tamaño<select id="rb-audit-size" required><option value="">Seleccionar...</option>'+rbOptions(["Micro","Pequeña","Mediana","Grande"])+'</select></label><label class="rb-label">Lugar<input id="rb-audit-place" placeholder="Ciudad, sede o dirección"></label><label class="rb-label">Área auditada<input value="TICs" readonly></label><label class="rb-label">Modalidad<select id="rb-audit-modality" required><option value="">Seleccionar...</option>'+rbOptions(["Auditoría Interna","Auditoría Externa"])+'</select></label><label class="rb-label">Fecha de inicio<input id="rb-audit-start" type="date" required value="'+nextBusinessDay(todayLocalISO())+'"></label><label class="rb-label">Fecha de fin estimada<input id="rb-audit-end" type="date" required></label><p id="rb-audit-estimate" class="rb-muted full">Selecciona el tamaño para estimar el plazo y los objetivos.</p><div class="rb-form-actions"><button class="rb-btn" type="button" data-action="tab" data-id="audits">Cancelar</button><button class="rb-btn primary" type="submit">Crear auditoría</button></div></fieldset></section></form>';
        const draft=rbDraftRead("newaudit","");if(draft){rbRestoreFields(draft.values);rbNewRucDraft=draft.ruc;if(rbNewRucDraft?.ruc===rbVal("rb-new-ruc"))rbRenderRucMeta("rb-new-ruc",rbNewRucDraft);rbAuditClassification();rbAuditEstimate(false);}
      }
      function rbAuditClassification(){
        const ready=!!rbVal("rb-audit-type")&&!!rbVal("rb-audit-sector");
        rbEl("rb-audit-details").hidden=!ready;rbEl("rb-audit-fields").disabled=!ready;
        rbEl("rb-classification-hint").hidden=ready;
      }
      function rbAuditEstimate(recalculate=true){
        const size=rbVal("rb-audit-size"),start=rbVal("rb-audit-start"),end=rbEl("rb-audit-end");
        if(!size||!start||!isBusinessDay(start)){rbEl("rb-audit-estimate").textContent="Selecciona el tamaño y una fecha de inicio hábil.";return;}
        if(recalculate)end.value=suggestedEnd(start,suggestedDuration(size));
        end.min=start;end.max=addCalendarMonths(start,12);
        const days=getBusinessDaysList(start,end.value);
        rbEl("rb-audit-estimate").textContent=suggestedDuration(size)+" meses orientativos · "+days.length+" días hábiles · "+calendarWeeks(days).length+" semanas calendario · "+scopeRecommendation({tamano:size,sector:rbVal("rb-audit-sector"),tipo:rbVal("rb-audit-type"),modalidad:rbVal("rb-audit-modality")}).ids.length+" objetivos sugeridos (editables en Datos Institucionales).";
      }
      async function rbCreateAudit(){
        const id=rbUuid(),size=rbVal("rb-audit-size"),start=rbVal("rb-audit-start")||nextBusinessDay(todayLocalISO()),end=rbVal("rb-audit-end")||suggestedEnd(start,suggestedDuration(size)),mod=rbVal("rb-audit-modality");
        const row={id,auditor_id:authSession.role==="admin"?null:authSession.userId,modalidad_auditoria:mod,nombre_entidad:rbVal("rb-audit-name"),tipo_entidad:rbVal("rb-audit-type"),sector:rbVal("rb-audit-sector"),tamano:size,area_auditada:"TICs",lugar:rbVal("rb-audit-place")||null,fecha_inicio:start,fecha_fin:end,estado:"Borrador"};
        if(!row.nombre_entidad||!["Pública","Privada"].includes(row.tipo_entidad)||!row.sector||!row.tamano)throw new Error("Completa los datos iniciales de la auditoría.");
        if(!["Auditoría Interna","Auditoría Externa"].includes(mod)||!isBusinessDay(start)||!isBusinessDay(end)||start<todayLocalISO()||start>addCalendarMonths(todayLocalISO(),12)||end<start||end>addCalendarMonths(start,12)||getBusinessDaysList(start,end).length<10||getBusinessDaysList(start,end).length>260)throw new Error("Selecciona una modalidad y fechas hábiles válidas (10 a 260 días hábiles).");
        const ruc=rbVal("rb-new-ruc");
        if(ruc&&!validateEcuadorRuc(ruc).ok)throw new Error("Ingresa un RUC válido o déjalo vacío para completar más tarde.");
        if(ruc)row.ruc_entidad=ruc;
        const initial=rbFreshState(row);initial.entity.modalidad=mod;
        initial.entity.registroRuc=rbEl("rb-new-privacy")?.checked===true&&rbNewRucDraft?.ruc===ruc?rbClone(rbNewRucDraft):null;
        initial.entity.privacyReviewed=rbEl("rb-new-privacy")?.checked===true;
        await rbQuery(rbClient.from("auditorias_cobit").insert(row));await rbQuery(rbClient.from("auditoria_detalles").insert({auditoria_id:id,estado_auditoria:initial}));rbAuditId=id;rbDraftClear("newaudit","");await rbOpenAudit(id);toast("Auditoría creada. Completa los Datos Institucionales.","success");
      }
      function rbEmptyAudit(){
        rbEl("rb-content").innerHTML='<section class="rb-panel"><div class="rb-empty">Crea una auditoría antes de continuar.</div><div class="rb-actions" style="margin-top:12px"><button class="rb-btn primary" data-action="tab" data-id="newaudit">Nueva auditoría</button></div></section>';
      }
      function rbAuditSelector(buttons=""){
        const options=rbRows.map(a=>'<option value="'+a.id+'" '+(a.id===rbAuditId?"selected":"")+'>'+rbEscape(a.nombre_entidad)+'</option>').join("");
        return '<section class="rb-panel"><div class="rb-audit-selector"><label class="rb-label">Auditoría seleccionada<select id="rb-select-audit">'+options+'</select></label>'+buttons+'</div></section>';
      }
      async function rbLoadTeam(page,detail=false){
        const chosen=rbAuditId;
        const [teams,d]=await Promise.all([rbQuery(rbClient.from("equipo_auditoria").select("*").eq("auditoria_id",chosen)),detail?rbQuery(rbClient.from("auditoria_detalles").select("estado_auditoria").eq("auditoria_id",chosen).maybeSingle()):Promise.resolve(null)]);
        if(page!==rbPageSeq||chosen!==rbAuditId)return false;
        rbTeams=teams;if(detail)rbDetail=d;return true;
      }
      async function rbRenderTeamSection(page){
        if(!rbRows.length){rbEmptyAudit();return}
        if(!await rbLoadTeam(page))return;
        const audit=rbRows.find(a=>a.id===rbAuditId),helpers=rbPeople.filter(p=>p.activo&&p.rol==="ayudante"),choices=helpers.filter(p=>!rbTeams.some(t=>t.ayudante_id===p.id));
        rbEl("rb-content").innerHTML=rbAuditSelector('<button data-action="open" data-id="'+rbAuditId+'" class="rb-btn">Abrir evaluación COBIT</button>')+'<section class="rb-panel"><h2>Auditor responsable</h2><p class="rb-card-title">'+rbEscape(rbNames(audit.auditor_id))+'</p><p class="rb-muted">'+rbEscape(audit.nombre_entidad)+'</p></section><section class="rb-panel"><h2>Integrantes del equipo</h2>'+
          (rbTeams.length?rbTeams.map(t=>'<div class="rb-card rb-split"><div><b>'+rbEscape(rbNames(t.ayudante_id))+'</b><p class="rb-muted">Ayudante de auditoría</p></div><button class="rb-btn danger" data-action="remove-helper" data-id="'+t.ayudante_id+'">Retirar</button></div>').join(""):'<div class="rb-empty" style="margin:12px 0">Sin ayudantes asignados.</div>')+'</section><section class="rb-panel"><h2>Asignar ayudante</h2>'+
          (choices.length?'<form data-form="helper" class="rb-grid"><label class="rb-label">Ayudante disponible<select id="rb-add-helper" required><option value="">Seleccionar...</option>'+rbPersonOptions(choices)+'</select></label><button type="submit" class="rb-btn primary">Asignar ayudante</button></form>':'<p class="rb-muted">No hay otros ayudantes activos disponibles.</p>')+'</section>';
      }
      function rbInstitutionalReady(){return rbDetail?.estado_auditoria?.sec1Completed===true&&!!rbRows.find(a=>a.id===rbAuditId)?.auditor_id;}
      function rbBlockedPlanning(){rbEl("rb-content").innerHTML=rbAuditSelector('<button class="rb-btn primary" data-action="open" data-id="'+rbAuditId+'">Completar Datos Institucionales</button>')+'<div class="rb-notice">Primero guarda todos los Datos Institucionales y asigna al auditor para continuar con las fases y actividades.</div>';}
      async function rbRenderNewTask(page){
        if(!rbRows.length){rbEmptyAudit();return}
        if(!await rbLoadTeam(page,true))return;
        if(!rbInstitutionalReady()){rbBlockedPlanning();return;}
        const audit=rbRows.find(a=>a.id===rbAuditId),assigned=rbPeople.filter(p=>p.rol==="ayudante"&&p.activo&&rbTeams.some(t=>t.ayudante_id===p.id)),phases=rbDetail?.estado_auditoria?.schedule?.phases||rbFreshState(audit).schedule.phases;
        rbEl("rb-content").innerHTML=rbAuditSelector('<button data-action="tab" data-id="team" class="rb-btn">Ver equipo</button>')+'<section class="rb-panel"><h2>Datos de la actividad</h2><form data-form="activity"><div class="rb-form-grid"><label class="rb-label full">Nombre de la actividad<input id="rb-act-name" required></label><label class="rb-label">Responsable<select id="rb-act-helper"><option value="">Sin asignar</option>'+rbPersonOptions(assigned)+'</select></label><label class="rb-label">Fase<select id="rb-act-phase">'+phases.map((p,i)=>'<option value="'+i+'">'+rbEscape(p.name)+'</option>').join("")+'</select></label><label class="rb-label">Fecha de inicio<input type="date" id="rb-act-start" required value="'+rbEscape(phases[0]?.start||audit.fecha_inicio||"")+'"></label><label class="rb-label">Fecha de fin<input type="date" id="rb-act-end" required value="'+rbEscape(phases[0]?.end||audit.fecha_fin||"")+'"></label><label class="rb-label">Prioridad<select id="rb-act-priority">'+rbOptions(["Media","Alta","Baja"])+'</select></label><label class="rb-label">Lugar<input id="rb-act-place" value="'+rbEscape(audit.lugar||"")+'"></label><label class="rb-label full">Instrucciones<textarea id="rb-act-desc" placeholder="Trabajo y evidencia solicitada"></textarea></label><div class="rb-form-actions"><button class="rb-btn" type="button" data-action="tab" data-id="tasks">Cancelar</button><button type="submit" class="rb-btn primary">Crear actividad</button></div></div></form></section>';
        const draft=rbDraftRead("newtask",rbAuditId);if(draft)rbRestoreFields(draft.values);
      }

      async function rbPlanApproved(id){
        if(!id)return false;
        const {data,error}=await rbClient.rpc("cronograma_habilitado",{p_auditoria_id:id});
        if(error)throw new Error("No se pudo consultar la aprobación del cronograma. Comprueba que se ejecutó sql/seguimiento-seguro.sql: "+error.message);
        return data===true;
      }
      async function rbRequirePlan(id){
        if(!await rbPlanApproved(id))throw new Error("Seguimiento bloqueado: el auditor debe validar y subir el acta firmada del cronograma.");
      }
      async function rbRenderTasks(page=rbPageSeq){
        const isHelper=authSession.role==="ayudante";
        if(!isHelper&&!rbRows.length){rbEmptyAudit();return;}
        if(!isHelper&&!await rbLoadTeam(page,true))return;
        if(!isHelper&&!rbInstitutionalReady()){rbBlockedPlanning();return;}
        const tasks=isHelper?rbTasks:rbTasks.filter(a=>a.auditoria_id===rbAuditId);
        const evidences=await rbQuery(rbClient.from("evidencias").select("*").eq("categoria","actividad"));
        const ids=[...new Set(tasks.map(t=>t.auditoria_id).concat(isHelper?[]:[rbAuditId]))];
        const approved=new Map(await Promise.all(ids.map(async id=>[id,await rbPlanApproved(id)])));
        if(page!==rbPageSeq)return;
        const teamBlock=isHelper?"":rbAuditSelector('<button data-action="tab" data-id="newtask" class="rb-btn primary"><i class="fa-solid fa-plus"></i> Nueva actividad</button><button data-action="schedule" data-id="'+rbAuditId+'" class="rb-btn">Abrir cronograma COBIT</button>');
        const cards=tasks.map(t=>{
          const a=rbRows.find(r=>r.id===t.auditoria_id)||{},files=evidences.filter(e=>e.actividad_id===t.id);
          const unlocked=approved.get(t.auditoria_id)===true,access=unlocked&&["Por Hacer","En Progreso"].includes(t.estado)&&!["Archivada","Finalizada"].includes(a.estado);
          const buttons=isHelper?(access?'<div class="rb-card"><label class="rb-label">Observación<textarea id="rb-obs-'+t.id+'">'+rbEscape(rbDraftRead("observation",t.id)?.value??t.observaciones_ayudante??"")+'</textarea></label><div class="rb-actions" style="margin-top:8px"><button class="rb-btn" data-action="advance" data-id="'+t.id+'" data-state="En Progreso">Marcar en progreso</button><button class="rb-btn primary" data-action="advance" data-id="'+t.id+'" data-state="En Revisión">Enviar a revisión</button></div><form data-form="file" data-id="'+t.id+'" style="margin-top:12px"><label class="rb-label">Adjuntar evidencia<input type="file" name="file" required accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.csv"></label><button class="rb-btn" type="submit" style="margin-top:7px">Subir evidencia</button></form></div>':(!unlocked?'<p class="rb-notice" style="margin-top:10px">Seguimiento bloqueado hasta que el auditor cargue el acta firmada.</p>':'<p class="rb-muted" style="margin-top:10px">La actividad no admite nuevos avances en su estado actual.</p>')):
          '<div class="rb-actions" style="margin-top:12px"><label class="rb-label">Estado<select data-status-id="'+t.id+'" '+(unlocked&& !["Archivada","Finalizada"].includes(a.estado)?'':'disabled')+'>'+["Por Hacer","En Progreso","En Revisión","Completado"].map(s=>'<option value="'+s+'" '+(s===t.estado?"selected":"")+'>'+s+'</option>').join("")+'</select></label><label class="rb-label">Responsable<select data-assignee-id="'+t.id+'"><option value="">Sin asignar</option>'+rbTeams.filter(m=>m.ayudante_id===t.ayudante_id||rbPeople.some(p=>p.id===m.ayudante_id&&p.activo&&p.rol==="ayudante")).map(m=>'<option value="'+m.ayudante_id+'" '+(m.ayudante_id===t.ayudante_id?"selected":"")+'>'+rbEscape(rbNames(m.ayudante_id))+'</option>').join("")+'</select></label><button class="rb-btn danger" data-action="delete-task" data-id="'+t.id+'">Eliminar</button></div>';
          return '<article class="rb-card"><div class="rb-split"><div><div class="rb-card-title">'+rbEscape(t.nombre)+'</div><p class="rb-muted">'+rbEscape(a.nombre_entidad||"Auditoría")+' · '+rbEscape(t.prioridad)+' prioridad</p></div>'+rbStatus(t.estado)+'</div><div class="rb-grid" style="margin:12px 0"><div><span class="rb-muted">Auditor responsable</span><p>'+rbEscape(rbNames(a.auditor_id))+'</p></div><div><span class="rb-muted">Ayudante</span><p>'+rbEscape(rbNames(t.ayudante_id))+'</p></div><div><span class="rb-muted">Lugar</span><p>'+rbEscape(t.lugar||a.lugar||"Por definir")+'</p></div><div><span class="rb-muted">Fechas</span><p>'+rbDate(t.fecha_inicio)+' al '+rbDate(t.fecha_fin)+'</p></div></div><p class="rb-text">'+rbEscape(t.descripcion||"")+'</p>'+(t.observaciones_ayudante?'<p class="rb-muted" style="margin:7px 0">Observación: '+rbEscape(t.observaciones_ayudante)+'</p>':"")+
          '<div style="margin-top:10px"><b style="font-size:13px">Evidencias ('+files.length+')</b>'+files.map(f=>'<div class="rb-actions" style="margin-top:6px"><button class="rb-btn" data-action="download" data-id="'+f.id+'">'+rbEscape(f.nombre_archivo)+'</button></div>').join("")+'</div>'+buttons+'</article>';
        }).join("");
        rbEl("rb-content").innerHTML=teamBlock+(!isHelper&&!approved.get(rbAuditId)?'<div class="rb-notice"><i class="fa-solid fa-lock"></i><div>Planificación disponible. Para cambiar estados, valida el cronograma y carga el acta firmada.</div></div>':'')+rbStats([["Por hacer",tasks.filter(t=>t.estado==="Por Hacer").length],["En progreso",tasks.filter(t=>t.estado==="En Progreso").length],["En revisión",tasks.filter(t=>t.estado==="En Revisión").length],["Completadas",tasks.filter(t=>t.estado==="Completado").length]])+'<section class="rb-panel"><h2>'+(isHelper?"Actividades asignadas":"Actividades de la auditoría")+'</h2>'+(cards||'<div class="rb-empty">No hay actividades asignadas por el momento.</div>')+'</section>';
      }
      async function rbInvalidatePlan(id){
        const detail=await rbQuery(rbClient.from("auditoria_detalles").select("estado_auditoria").eq("auditoria_id",id).maybeSingle());
        if(!detail?.estado_auditoria)return;
        const d=detail.estado_auditoria;
        if(d.scheduleValidated||d.actaPdfDownloaded||d.actaSigned){
          d.scheduleValidated=false;d.actaPdfDownloaded=false;d.actaSigned=false;d.actaFile=null;
          await rbQuery(rbClient.from("auditoria_detalles").update({estado_auditoria:d,actualizado_en:new Date().toISOString()}).eq("auditoria_id",id));
        }
      }
      async function rbCreateTask(){
        if(!await rbLoadTeam(rbPageSeq,true)||!rbInstitutionalReady())throw new Error("Completa primero los Datos Institucionales.");
        const audit=rbRows.find(a=>a.id===rbAuditId),phases=rbDetail?.estado_auditoria?.schedule?.phases||rbFreshState(audit).schedule.phases;
        const i=Number(rbVal("rb-act-phase")),s=rbVal("rb-act-start"),e=rbVal("rb-act-end"),p=phases[i];
        if(!s||!e||e<s||!isBusinessDay(s)||!isBusinessDay(e))throw new Error("Selecciona fechas hábiles válidas.");
        if(p?.start&&p?.end&&(s<p.start||e>p.end))throw new Error("La actividad debe quedar dentro de la fase seleccionada: "+p.start+" a "+p.end+".");
        await rbQuery(rbClient.from("actividades").insert({id:rbUuid(),auditoria_id:rbAuditId,ayudante_id:rbVal("rb-act-helper")||null,nombre:rbVal("rb-act-name"),descripcion:rbVal("rb-act-desc"),lugar:rbVal("rb-act-place"),fase_indice:i,fecha_inicio:s,fecha_fin:e,prioridad:rbVal("rb-act-priority"),estado:"Por Hacer"}));await rbInvalidatePlan(rbAuditId);rbDraftClear("newtask",rbAuditId);await rbShowDashboard("tasks");
      }
      function rbRenderUsers(){
        rbEl("rb-content").innerHTML=rbStats([["Administradores",rbPeople.filter(p=>p.rol==="admin").length],["Auditores",rbPeople.filter(p=>p.rol==="auditor").length],["Ayudantes",rbPeople.filter(p=>p.rol==="ayudante").length]])+
          '<section class="rb-panel"><div class="rb-actions" style="justify-content:space-between"><h2>Perfiles registrados</h2><button type="button" class="rb-btn" data-action="tab" data-id="newuser"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> Registrar usuario</button></div><p class="rb-muted">Edita perfiles existentes o desactiva las cuentas que ya no deban acceder. Los nuevos usuarios se registran en la sección Registrar usuario.</p>'+
          rbPeople.map(p=>'<form class="rb-card" data-form="profile" data-id="'+p.id+'"><div class="rb-grid"><label class="rb-label">Nombre<input name="nombre" required value="'+rbEscape(p.nombre)+'"></label><label class="rb-label">Rol<select name="rol">'+["admin","auditor","ayudante"].map(r=>'<option value="'+r+'" '+(p.rol===r?"selected":"")+'>'+rbRoleName(r)+'</option>').join("")+'</select></label><label class="rb-label">Estado<select name="activo"><option value="true" '+(p.activo?"selected":"")+'>Activo</option><option value="false" '+(!p.activo?"selected":"")+'>Inactivo</option></select></label><button class="rb-btn" type="submit">Guardar perfil</button></div></form>').join("")+'</section>';
      }
      function rbRenderRegister(){
        rbEl("rb-content").innerHTML='<section class="rb-panel rb-account-panel"><h2>Datos del nuevo usuario</h2>'+
          '<form class="rb-form-grid" data-form="register-user">'+
          '<label class="rb-label full">Nombre completo<input name="nombre" required minlength="2" maxlength="150" autocomplete="off" placeholder="Nombre y apellidos"></label>'+
          '<label class="rb-label">Correo electrónico<input type="email" name="email" required maxlength="254" autocomplete="off" placeholder="usuario@ejemplo.com"></label>'+
          '<label class="rb-label">Rol<select name="rol" required><option value="">Seleccionar rol…</option><option value="auditor">Auditor</option><option value="ayudante">Ayudante de auditoría</option></select></label>'+
          '<label class="rb-label">Contraseña inicial<input type="password" name="password" required minlength="12" maxlength="72" autocomplete="new-password" placeholder="Mínimo 12 caracteres"></label>'+
          '<label class="rb-label">Confirmar contraseña<input type="password" name="confirmation" required minlength="12" maxlength="72" autocomplete="new-password" placeholder="Repite la contraseña"></label>'+
          '<div class="rb-notice full"><i class="fa-solid fa-lock" aria-hidden="true"></i><div>La cuenta se activará sin enviar correo. Entrega la contraseña inicial en privado; el usuario puede cambiarla en Mi cuenta. Usa una contraseña distinta para cada persona.</div></div>'+
          '<div class="rb-form-actions"><button type="button" class="rb-btn" data-action="tab" data-id="users">Cancelar</button><button class="rb-btn primary" type="submit"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> Crear usuario</button></div></form></section>';
      }
      function rbRenderAccount(){
        rbEl("rb-content").innerHTML='<section class="rb-panel rb-account-panel"><h2>Mi perfil</h2><div class="rb-form-grid"><div class="rb-label">Nombre<span class="rb-account-value">'+rbEscape(authSession.displayName)+'</span></div><div class="rb-label">Rol<span class="rb-account-value">'+rbEscape(rbRoleName(authSession.role))+'</span></div><div class="rb-label full">Correo electrónico<span class="rb-account-value">'+rbEscape(authSession.user)+'</span></div></div></section>'+
          '<section class="rb-panel rb-account-panel"><h2>Cambiar contraseña</h2><form class="rb-form-grid" data-form="change-password">'+
          '<label class="rb-label full">Contraseña actual<input name="current" type="password" autocomplete="current-password" required></label>'+
          '<label class="rb-label">Nueva contraseña<input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label>'+
          '<label class="rb-label">Confirmar contraseña<input name="confirmation" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label>'+
          '<div class="rb-form-actions"><button class="rb-btn primary" type="submit">Actualizar contraseña</button></div></form></section>';
      }
      function rbCheckPassword(form){
        const password=form.elements.password.value;
        if(password!==form.elements.confirmation.value)throw new Error("Las contraseñas no coinciden.");
        if(password.length<12||new TextEncoder().encode(password).length>72)throw new Error("Usa al menos 12 caracteres y máximo 72 bytes UTF-8.");
        return password;
      }
      async function rbRegisterUser(form){
        if(authSession.role!=="admin")throw new Error("Solo un administrador activo puede registrar usuarios.");
        const nombre=form.elements.nombre.value.trim(),email=form.elements.email.value.trim(),rol=form.elements.rol.value,password=rbCheckPassword(form);
        if(!["auditor","ayudante"].includes(rol))throw new Error("Selecciona Auditor o Ayudante.");
        const {data,error}=await rbClient.functions.invoke(window.COBIT_CONFIG?.registrarUsuarioFuncion||"bright-endpoint",{body:{nombre,email,rol,password}});
        if(error){
          let msg="";
          try{msg=(await error.context.json())?.error||""}catch{}
          throw new Error(msg||"No fue posible confirmar el registro. Comprueba que la ruta de la función configurada en config.js esté desplegada y revisa los usuarios antes de volver a intentar.");
        }
        if(!data?.usuario?.id)throw new Error("No se pudo confirmar la creación. Revisa Gestión de usuarios antes de reintentar.");
        form.reset();await rbShowDashboard("users");toast("Usuario registrado correctamente.","success");
      }
      async function rbChangePassword(form){
        const password=rbCheckPassword(form),current=form.elements.current.value;
        if(password===current)throw new Error("La nueva contraseña debe ser distinta de la actual.");
        // Verificar la contraseña actual y obtener una sesión reciente.
        const {data,error}=await rbClient.auth.signInWithPassword({email:authSession.user,password:current});
        if(error||data?.user?.id!==authSession.userId)throw new Error("No se pudo verificar la contraseña actual.");
        await rbQuery(rbClient.auth.updateUser({password}));
        form.reset();toast("Contraseña actualizada correctamente.","success");
      }
      async function rbRenderHistory(){
        const entries=await rbQuery(rbClient.from("historial").select("*").order("fecha",{ascending:false}).limit(200));
        rbEl("rb-content").innerHTML='<section class="rb-panel"><h2>Bitácora de Supabase</h2><p class="rb-muted">Últimos 200 registros autorizados, generados por los disparadores de base de datos.</p><div class="rb-scroll"><table class="rb-table"><thead><tr><th>Fecha</th><th>Usuario</th><th>Auditoría</th><th>Tabla</th><th>Acción</th><th>Estado</th></tr></thead><tbody>'+entries.map(e=>'<tr><td>'+rbEscape(new Date(e.fecha).toLocaleString("es-EC"))+'</td><td>'+rbEscape(rbNames(e.usuario_id))+'</td><td>'+rbEscape(rbRows.find(a=>a.id===e.auditoria_id)?.nombre_entidad||e.auditoria_id)+'</td><td>'+rbEscape(e.tabla_afectada)+'</td><td>'+rbEscape(({INSERT:"Creación",UPDATE:"Actualización",DELETE:"Eliminación"})[e.accion]||e.accion)+'</td><td>'+rbEscape([e.estado_anterior,e.estado_nuevo].filter(Boolean).join(" → "))+'</td></tr>').join("")+'</tbody></table></div>'+(entries.length?"":'<p class="rb-empty">Sin registros todavía.</p>')+'</section>';
      }
      async function rbPanelAction(e){
        const b=e.target.closest("[data-action]");if(!b)return;e.preventDefault();const {action,id,state:next}=b.dataset;if(action==="lookup-ruc"){await rbConsultarRuc(true);return;}rbEl("rb-panel-error").textContent="";b.disabled=true;
        try{
          if(action==="tab")await rbShowDashboard(id);
          else if(action==="open")await rbOpenAudit(id);
          else if(action==="schedule")await rbOpenAudit(id,"sec2");
          else if(action==="team"){rbAuditId=id;await rbShowDashboard("team")}
          else if(action==="audit-tasks"){rbAuditId=id;await rbShowDashboard("tasks")}
          else if(action==="audit-state"){if(confirm("¿Cambiar el estado de esta auditoría?")){await rbQuery(rbClient.from("auditorias_cobit").update({estado:next,actualizado_en:new Date().toISOString()}).eq("id",id));await rbShowDashboard("audits")}}
          else if(action==="remove-helper"){if(confirm("¿Retirar al ayudante? Si tiene actividades asignadas, reasígnalas primero.")){await rbQuery(rbClient.from("equipo_auditoria").delete().eq("auditoria_id",rbAuditId).eq("ayudante_id",id));await rbInvalidatePlan(rbAuditId);await rbShowDashboard("team")}}
          else if(action==="delete-task"){if(confirm("¿Eliminar esta actividad? Si tiene evidencias, no se permitirá eliminarla.")){await rbQuery(rbClient.from("actividades").delete().eq("id",id));await rbInvalidatePlan(rbAuditId);await rbShowDashboard("tasks")}}
          else if(action==="advance"){const task=rbTasks.find(t=>t.id===id);await rbRequirePlan(task?.auditoria_id);await rbQuery(rbClient.rpc("registrar_avance_actividad",{p_actividad_id:id,p_estado:next,p_observacion:rbVal("rb-obs-"+id)}));rbDraftClear("observation",id);await rbShowDashboard("tasks");toast("Avance registrado.","success")}
          else if(action==="download"){const f=await rbQuery(rbClient.from("evidencias").select("*").eq("id",id).single());const file=await rbDownload("storage:"+f.ruta_archivo);objectiveStartDownload(f.nombre_archivo,file)}
        }catch(err){rbError(err)}finally{b.disabled=false}
      }
      async function rbPanelSubmit(e){
        const form=e.target;if(!form.dataset.form)return;e.preventDefault();rbEl("rb-panel-error").textContent="";const b=e.submitter||form.querySelector("button[type=submit]");if(b)b.disabled=true;
        try{
          switch(form.dataset.form){
            case "audit":await rbCreateAudit();break;
            case "helper":await rbQuery(rbClient.from("equipo_auditoria").insert({auditoria_id:rbAuditId,ayudante_id:rbVal("rb-add-helper")}));await rbInvalidatePlan(rbAuditId);await rbShowDashboard("team");break;
            case "activity":await rbCreateTask();break;
            case "file":{const task=rbTasks.find(t=>t.id===form.dataset.id),file=form.elements.file.files[0];await rbRequirePlan(task?.auditoria_id);await rbUpload(task.auditoria_id,"actividad",file,task.id);await rbShowDashboard("tasks");toast("Evidencia registrada.","success");break}
            case "register-user":await rbRegisterUser(form);break;
            case "change-password":await rbChangePassword(form);break;
            case "profile":await rbQuery(rbClient.rpc("administrar_perfil",{p_id:form.dataset.id,p_nombre:form.elements.nombre.value,p_rol:form.elements.rol.value,p_activo:form.elements.activo.value==="true"}));await rbShowDashboard("users");break;
          }
        }catch(err){rbError(err)}finally{if(b)b.disabled=false;}
      }
      async function rbPanelChange(e){
        const t=e.target;
        try{
          if(t.id==="rb-audit-type"||t.id==="rb-audit-sector"){rbAuditClassification()}
          else if(t.id==="rb-audit-size"||t.id==="rb-audit-start"){rbAuditEstimate()}
          else if(t.id==="rb-audit-end"){rbAuditEstimate(false)}
          else if(t.id==="rb-select-audit"){rbAuditId=t.value;await rbShowDashboard(rbTab)}
          else if(t.id==="rb-filter-status"){rbFilterAuditList()}
          else if(t.id==="rb-act-phase"){const a=rbRows.find(a=>a.id===rbAuditId),p=(rbDetail?.estado_auditoria?.schedule?.phases||rbFreshState(a).schedule.phases)[Number(t.value)];rbEl("rb-act-start").value=p?.start||"";rbEl("rb-act-end").value=p?.end||""}
          else if(t.dataset.statusId){const task=rbTasks.find(x=>x.id===t.dataset.statusId);await rbRequirePlan(task?.auditoria_id);await rbQuery(rbClient.from("actividades").update({estado:t.value,actualizado_en:new Date().toISOString()}).eq("id",t.dataset.statusId));await rbShowDashboard("tasks")}
          else if(t.dataset.assigneeId){await rbQuery(rbClient.from("actividades").update({ayudante_id:t.value||null,actualizado_en:new Date().toISOString()}).eq("id",t.dataset.assigneeId));await rbInvalidatePlan(rbAuditId);await rbShowDashboard("tasks")}
        }catch(err){const msg=err?.message||String(err);if(t.dataset.statusId||t.dataset.assigneeId)await rbShowDashboard("tasks");rbError(new Error(msg))}
      }
      function rbInitialize(){
        rbEl("btn-consultar-cedula").onclick=rbConsultarCedula;
        rbEl("btn-consultar-ruc").onclick=()=>rbConsultarRuc(false);
        rbEl("ent-cedula").addEventListener("input",()=>{if(rbEl("ent-cedula").value){rbApplyAuditorDraft(null);rbCacheInstitutional();rbEl("cedula-status").textContent="Consulta el nuevo número para recuperar el nombre."}});
        rbEl("rb-menu-toggle").onclick=()=>{const open=rbEl("roles-panel").classList.toggle("rb-menu-open");rbEl("rb-menu-toggle").setAttribute("aria-expanded",String(open));};
        rbEl("rb-mobile-backdrop").onclick=rbCloseMenu;
        rbEl("roles-panel").addEventListener("input",e=>{if(e.target.id==="rb-audit-search")rbFilterAuditList();if(e.target.id==="rb-new-ruc"){e.target.value=e.target.value.replace(/\D/g,"");rbRucChanged(true)}});
        rbEl("rb-login-form").addEventListener("submit",rbLogin);
        rbEl("rb-refresh").onclick=()=>rbShowDashboard();
        rbEl("roles-panel").addEventListener("click",rbPanelAction);
        rbEl("roles-panel").addEventListener("submit",rbPanelSubmit);
        rbEl("roles-panel").addEventListener("change",rbPanelChange);
        rbEl("rb-back-to-panel").onclick=()=>rbShowDashboard("home");
        rbEl("rb-audit-team").onclick=()=>rbShowDashboard("team");
        rbEl("btn-load-test-data-top")?.remove();
        window.addEventListener("beforeunload",e=>{if(rbSavePending||rbSaving){e.preventDefault();e.returnValue=""}});
        rbSetOverlay(true);restoreAuthSession();
      }

      // -----------------------------------------------------------------------
      // INICIALIZACIÓN EN DOMCONTENTLOADED
      // -----------------------------------------------------------------------
      document.addEventListener("DOMContentLoaded", () => {
        try {
          applyObjectiveScope();
          applyTheme("light");
          restoreSection1Form();
          updateGlobalProgress();
          rbInitialize();

          document.getElementById("form-sec-1").addEventListener("submit", handleSubmitSection1);
          document.getElementById("form-activity").addEventListener("submit", handleSaveActivity);
          document.getElementById("tracking-toggle-list").addEventListener("click",()=>{trackingListOpen=!trackingListOpen;renderObjectiveTracking();});
          document.getElementById("tracking-show-all").addEventListener("click",()=>{trackingFilter="all";trackingListOpen=true;renderObjectiveTracking();});

          document.addEventListener("click", (e) => {
            const form=document.getElementById("form-objective-eval");if(!form||!form.contains(e.target))return;
            const draft=state.objectivesData[state.activeObjectiveId],meta=FLAT_40_OBJECTIVES.find(o=>o.id===state.activeObjectiveId);if(!draft||!meta)return;
            const downloadFile=e.target.closest("[data-download-obj-file]");if(downloadFile){window.downloadObjectiveEvidence(meta.id,downloadFile.dataset.downloadObjFile);return;}
            const removeFile=e.target.closest("[data-remove-obj-file]");if(removeFile){window.removeObjectiveEvidence(meta.id,removeFile.dataset.removeObjFile);return;}
            if(e.target.closest("#obj-add-point")){
              const input=document.getElementById("obj-extra-check"),value=input.value.trim().replace(/\s+/g," ");
              if(value.length<5){toast("Escribe un punto adicional de al menos 5 caracteres.","warning");input.focus();return;}
              if(objectivePractices(meta,draft).some(s=>s.toLocaleLowerCase()===value.toLocaleLowerCase())){toast("Este punto ya existe en la ficha.","warning");return;}
              collectObjectiveDraft();draft.extraPractices.push(value);draft.criteriaChecks.push("");draft.criteriaReasons.push("");draft.completed=false;draft.validatedSignature="";persistState(false);renderObjectiveDedicatedView(meta.id);document.getElementById("obj-extra-check").focus();return;
            }
            const remove=e.target.closest("[data-remove-point]");
            if(remove){const index=Number(remove.dataset.removePoint);if(index<meta.practices.length||!window.confirm("¿Quitar este punto adicional y su valoración?"))return;collectObjectiveDraft();draft.extraPractices.splice(index-meta.practices.length,1);draft.criteriaChecks.splice(index,1);draft.criteriaReasons.splice(index,1);draft.completed=false;draft.validatedSignature="";persistState(false);renderObjectiveDedicatedView(meta.id);return;}
            const all=e.target.closest("#obj-mark-all"),clear=e.target.closest("#obj-clear-all");
            if(all||clear){const selects=Array.from(form.querySelectorAll(".obj-practice-select"));if((clear?selects.some(s=>s.value):selects.some(s=>s.value&&s.value!=="Cumple"))&&!window.confirm(clear?"¿Limpiar las valoraciones de todos los puntos?":"¿Reemplazar las valoraciones actuales por Cumple?"))return;selects.forEach(s=>s.value=all?"Cumple":"");refreshObjectiveForm();saveObjectiveDraft();}
          });

          document.addEventListener("change", (e) => {
            if(["ent-tamano","ent-sector","scope-risk","scope-ti","scope-compliance"].includes(e.target.id)){const prev=Array.from(document.querySelectorAll(".scope-checkbox:checked"),el=>el.value);renderScopeSelector(state.sec1Completed?prev:scopeRecommendation(rbScopeInputs()).ids);}
            if(RB_INST_FIELDS.includes(e.target.id)||e.target.classList.contains("scope-checkbox"))queueMicrotask(rbCacheInstitutional);
            if(RB_NEW_FIELDS.includes(e.target.id)||RB_TASK_FIELDS.includes(e.target.id))queueMicrotask(rbCacheDashboard);
            if(RB_MODAL_FIELDS.includes(e.target.id))queueMicrotask(rbCacheActivityModal);
            if(authSession.role==="ayudante"&&e.target.id?.startsWith("rb-obs-"))rbDraftWrite("observation",e.target.id.slice(7),{value:e.target.value});
            if (e.target.matches("#form-objective-eval [data-check-index]")) {
              const sel=document.getElementById(`obj-prac-${e.target.dataset.checkIndex}`);if(sel)sel.value=e.target.checked?"Cumple":"";refreshObjectiveForm();saveObjectiveDraft();
            } else if (e.target.matches("#form-objective-eval select")) {
              refreshObjectiveForm();saveObjectiveDraft();
            } else if (e.target.id === "ent-fecha-inicio") {
              document.getElementById("ent-fecha-fin").min = e.target.value || todayLocalISO();
              document.getElementById("ent-fecha-fin").max = e.target.value ? addCalendarMonths(e.target.value,12) : addCalendarMonths(todayLocalISO(),12);
              updateEntityDuration();
            } else if (e.target.id === "ent-fecha-fin" || e.target.id === "ent-tamano") {
              updateEntityDuration();
            } else if (e.target.classList.contains("scope-checkbox")) {
              updateScopeCount();
            } else if (e.target.name === "aud-modalidad") {
              updateModalidadPanels();
            } else if (e.target.id === "ent-area") {
              document.getElementById("wrap-ent-otra-area").classList.toggle("hidden", e.target.value !== "Otra");
            } else if (e.target.classList.contains("doc-file-input")) {
              handleInitialDocChange(e.target.getAttribute("data-doc-key"), e.target.files[0]);
            } else if (e.target.classList.contains("phase-date-input")) {
              handlePhaseDateChange(Number(e.target.getAttribute("data-phase-idx")), e.target.getAttribute("data-phase-field"), e.target.value);
            } else if (e.target.id === "input-acta-firmada") {
              handleActaSignedUpload(e.target.files[0]);
            } else if (e.target.name === "dictamen-opinion") {
              syncDictamenFields();
            }
          });

          document.addEventListener("input", (e) => {
            if(RB_INST_FIELDS.includes(e.target.id))queueMicrotask(rbCacheInstitutional);
            if(RB_NEW_FIELDS.includes(e.target.id)||RB_TASK_FIELDS.includes(e.target.id))queueMicrotask(rbCacheDashboard);
            if(RB_MODAL_FIELDS.includes(e.target.id))queueMicrotask(rbCacheActivityModal);
            if(authSession.role==="ayudante"&&e.target.id?.startsWith("rb-obs-"))rbDraftWrite("observation",e.target.id.slice(7),{value:e.target.value});
            if(e.target.matches("#form-objective-eval #obj-extra-check, #form-objective-eval #obj-link-label, #form-objective-eval #obj-link-url")){
              updateObjectiveValidationUi();
            } else if (e.target.matches("#form-objective-eval textarea, #form-objective-eval input:not([type=checkbox]):not([type=file]):not(#obj-extra-check):not(#obj-link-label):not(#obj-link-url)")) {
              if(e.target.id==="obj-effectiveness")refreshObjectiveForm();saveObjectiveDraft();
            } else if (e.target.id === "ent-ruc") {
              e.target.value = e.target.value.replace(/\D/g, "");
              rbRucChanged(false);
              const res = validateEcuadorRuc(e.target.value);
              const msg = document.getElementById("msg-ent-ruc");
              if (msg) {
                msg.textContent = e.target.value ? res.msg : "13 dígitos; confirma el registro mediante la consulta.";
                msg.className = `text-[11px] mt-1 ${!e.target.value ? "text-slate-500" : res.ok ? "text-emerald-600 font-semibold" : "text-rose-500"}`;
              }
            } else if (e.target.id === "aud-ext-ruc") {
              e.target.value = e.target.value.replace(/\D/g, "");
            } else if (e.target.id === "dictamen-conclusion") {
              state.dictamen.conclusion = e.target.value;
              persistState(false, true);
            }
          });

        } catch (bootErr) {
          console.error("Error inicializando plataforma:", bootErr);
        }
      });
    })();
  
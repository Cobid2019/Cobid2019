"use strict";

let STORAGE_KEY = "roles:none";

// Calendario nacional publicado/reproducido para 2026-2028.
// Ajustar por disposiciones extraordinarias o feriados locales en config.js.
const FERIADOS_EC = {
  "2026-01-01": "Año Nuevo",
  "2026-02-16": "Carnaval",
  "2026-02-17": "Carnaval",
  "2026-04-03": "Viernes Santo",
  "2026-05-01": "Día del Trabajo",
  "2026-05-25": "Batalla del Pichincha",
  "2026-08-10": "Independencia",
  "2026-10-09": "Independencia de Guayaquil",
  "2026-11-02": "Difuntos",
  "2026-11-03": "Independencia de Cuenca",
  "2026-12-25": "Navidad",
  "2027-01-01": "Año Nuevo",
  "2027-02-08": "Carnaval",
  "2027-02-09": "Carnaval",
  "2027-03-26": "Viernes Santo",
  "2027-04-30": "Día del Trabajo",
  "2027-05-24": "Batalla del Pichincha",
  "2027-08-09": "Independencia",
  "2027-10-08": "Independencia de Guayaquil",
  "2027-11-01": "Descanso de noviembre",
  "2027-11-02": "Descanso de noviembre",
  "2027-12-25": "Navidad",
  "2028-01-01": "Año Nuevo",
  "2028-02-28": "Carnaval",
  "2028-02-29": "Carnaval",
  "2028-04-14": "Viernes Santo",
  "2028-05-01": "Día del Trabajo",
  "2028-05-26": "Batalla del Pichincha",
  "2028-08-11": "Independencia",
  "2028-10-09": "Independencia de Guayaquil",
  "2028-11-02": "Difuntos",
  "2028-11-03": "Independencia de Cuenca",
  "2028-12-25": "Navidad",
};
const extraHoliday = (day) =>
  Array.isArray(window.COBIT_CONFIG?.feriadosAdicionales) &&
  window.COBIT_CONFIG.feriadosAdicionales.includes(day);

const INITIAL_DOC_DEFS = [
  {
    key: "carta_encargo",
    title: "Carta de Encargo",
    desc: "Oficio o mandato formal que autoriza el inicio y alcance de la auditoría.",
  },
  {
    key: "estatutos",
    title: "Estatutos Institucionales",
    desc: "Normativa constitutiva, reglamentos internos y marco de gobernanza.",
  },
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
    description:
      "Este dominio corresponde al gobierno de TI. Se enfoca en evaluar las necesidades, dirigir las decisiones y supervisar los resultados.",
    objectives: [
      {
        id: "EDM01",
        name: "Asegurar el establecimiento y mantenimiento del marco de gobierno.",
        principle:
          "Principio 1 de Gobierno: Satisfacer las necesidades de las partes interesadas",
        purpose:
          "Articular principios de gobierno de TI, mantener estructuras de toma de decisiones y alinear el marco de gobierno con los objetivos corporativos.",
        practices: [
          "EDM01.01 Evaluar el sistema de gobierno",
          "EDM01.02 Dirigir el sistema de gobierno",
          "EDM01.03 Monitorear el sistema de gobierno",
        ],
        templateCode: "CED-GOV-EDM01",
        templateTitle:
          "Cédula de Diseño y Operación del Marco de Gobierno de I&T",
        expectedArtifacts:
          "Estatuto de Gobierno TI, Actas de Comité Directivo de TI, Matriz de Autoridad RACI",
        metricLabel:
          "Porcentaje de decisiones críticas de TI aprobadas por el Comité de Gobierno (%)",
      },
      {
        id: "EDM02",
        name: "Asegurar la entrega de beneficios.",
        principle:
          "Principio 1 de Gobierno: Optimización de la entrega de valor empresarial",
        purpose:
          "Optimizar la contribución de valor al negocio derivada de los procesos empresariales, servicios de TI e inversiones tecnológicas.",
        practices: [
          "EDM02.01 Establecer el modelo de evaluación de valor",
          "EDM02.02 Evaluar la optimización del valor",
          "EDM02.03 Dirigir y monitorear la entrega de beneficios",
        ],
        templateCode: "CED-GOV-EDM02",
        templateTitle:
          "Cédula de Evaluación de Valor y Retorno de Inversiones TI (ROI)",
        expectedArtifacts:
          "Casos de Negocio aprobados, Informes de realización de beneficios, Presupuesto de inversión TI",
        metricLabel:
          "Porcentaje de inversiones TI con caso de negocio y seguimiento de beneficios (%)",
      },
      {
        id: "EDM03",
        name: "Asegurar la optimización del riesgo.",
        principle:
          "Principio 2 de Gobierno: Enfoque holístico y gestión del apetito de riesgo",
        purpose:
          "Asegurar que el apetito y la tolerancia al riesgo de la empresa sean comprendidos, articulados y comunicados.",
        practices: [
          "EDM03.01 Evaluar la gestión de riesgos",
          "EDM03.02 Dirigir la gestión de riesgos",
          "EDM03.03 Monitorear la gestión de riesgos",
        ],
        templateCode: "CED-GOV-EDM03",
        templateTitle:
          "Cédula de Apetito de Riesgo Tecnológico y Tolerancia Corporativa",
        expectedArtifacts:
          "Declaración de Apetito de Riesgo TI, Mapa de Riesgos Ejecutivos, Actas de Comité de Riesgos",
        metricLabel:
          "Porcentaje de riesgos tecnológicos críticos dentro de tolerancia aprobada (%)",
      },
      {
        id: "EDM04",
        name: "Asegurar la optimización de los recursos.",
        principle:
          "Principio 3 de Gobierno: Sistema de gobierno dinámico y asignación eficiente",
        purpose:
          "Garantizar capacidades adecuadas y suficientes relacionadas con I&T (personas, procesos y tecnología) para respaldar los objetivos.",
        practices: [
          "EDM04.01 Evaluar la gestión de recursos",
          "EDM04.02 Dirigir la gestión de recursos",
          "EDM04.03 Monitorear la gestión de recursos",
        ],
        templateCode: "CED-GOV-EDM04",
        templateTitle:
          "Cédula de Capacidad y Asignación Óptima de Recursos de I&T",
        expectedArtifacts:
          "Plan de Capacidad de Recursos TI, Presupuesto Operativo, Plan de Talento y Sourcing",
        metricLabel:
          "Índice de utilización óptima de infraestructura y talento especializado (%)",
      },
      {
        id: "EDM05",
        name: "Asegurar la participación y transparencia de las partes interesadas.",
        principle:
          "Principio 1 de Gobierno: Transparencia y reporte hacia partes interesadas",
        purpose:
          "Garantizar que los informes de desempeño y conformidad de TI sean transparentes y oportunos para las partes interesadas.",
        practices: [
          "EDM05.01 Evaluar requisitos de reporte",
          "EDM05.02 Dirigir comunicación con interesados",
          "EDM05.03 Monitorear eficacia de los reportes",
        ],
        templateCode: "CED-GOV-EDM05",
        templateTitle:
          "Cédula de Transparencia Ejecutiva y Reporte a Partes Interesadas",
        expectedArtifacts:
          "Cuadro de Mando Integral de TI, Reportes trimestrales a Directorio, Encuestas de satisfacción",
        metricLabel:
          "Porcentaje de reportes ejecutivos entregados oportunamente y sin observaciones (%)",
      },
    ],
  },
  {
    code: "APO",
    num: 2,
    title: "APO – Alinear, Planificar y Organizar",
    count: 14,
    badgeColor: "bg-sky-600",
    description:
      "Se enfoca en la planificación estratégica, organización y alineación de TI con los objetivos empresariales.",
    objectives: [
      {
        id: "APO01",
        name: "Gestionar el marco de gestión de I&T.",
        principle:
          "Principio 4 de Gobierno: Distinción clara entre Gobierno y Gestión",
        purpose:
          "Implementar y mantener políticas, estructuras organizativas, roles y matriz de responsabilidades RACI de TI.",
        practices: [
          "APO01.01 Diseñar estructura organizativa",
          "APO01.02 Establecer roles y responsabilidades",
          "APO01.05 Optimizar ubicación de la función TI",
        ],
        templateCode: "CED-APO-APO01",
        templateTitle:
          "Cédula de Estructura Organizativa, Políticas y Roles de I&T",
        expectedArtifacts:
          "Manual de Funciones TI, Catálogo de Políticas TI vigentes, Matriz RACI",
        metricLabel:
          "Porcentaje de políticas TI actualizadas y difundidas al personal (%)",
      },
      {
        id: "APO02",
        name: "Gestionar la estrategia.",
        principle:
          "Principio 5 de Gobierno: Adaptado a las necesidades empresariales",
        purpose:
          "Proporcionar una visión holística del entorno actual y futuro de negocio y TI para definir la hoja de ruta estratégica.",
        practices: [
          "APO02.01 Comprender dirección empresarial",
          "APO02.02 Evaluar capacidades actuales",
          "APO02.04 Definir plan estratégico y hoja de ruta",
        ],
        templateCode: "CED-APO-APO02",
        templateTitle:
          "Cédula de Planificación Estratégica de TI (PETI) y Roadmap",
        expectedArtifacts:
          "Plan Estratégico de TI (PETI), Análisis de Brechas As-Is/To-Be, Hoja de Ruta Digital",
        metricLabel:
          "Porcentaje de objetivos estratégicos de TI alineados al Plan Estratégico Institucional (%)",
      },
      {
        id: "APO03",
        name: "Gestionar la arquitectura empresarial.",
        principle:
          "Principio 2 de Gobierno: Enfoque holístico de componentes tecnológicos",
        purpose:
          "Establecer arquitecturas comunes compuestas por capas de negocio, información, datos, aplicaciones y tecnología.",
        practices: [
          "APO03.01 Desarrollar visión de arquitectura",
          "APO03.02 Definir arquitectura de referencia",
          "APO03.04 Proporcionar servicios de arquitectura",
        ],
        templateCode: "CED-APO-APO03",
        templateTitle:
          "Cédula de Arquitectura Empresarial y Estándares Tecnológicos",
        expectedArtifacts:
          "Diagramas de Arquitectura de Negocio/Datos/Aplicaciones/Infraestructura, Estándares",
        metricLabel:
          "Porcentaje de sistemas que cumplen los estándares de arquitectura empresarial (%)",
      },
      {
        id: "APO04",
        name: "Gestionar la innovación.",
        principle:
          "Principio 3 de Gobierno: Sistema de gobierno dinámico e innovación",
        purpose:
          "Mantener vigilancia tecnológica e identificar oportunidades de innovación alineadas al negocio.",
        practices: [
          "APO04.01 Crear entorno propicio para innovación",
          "APO04.03 Monitorear tendencias emergentes",
          "APO04.05 Evaluar viabilidad de pruebas de concepto",
        ],
        templateCode: "CED-APO-APO04",
        templateTitle:
          "Cédula de Vigilancia Tecnológica e Iniciativas de Innovación",
        expectedArtifacts:
          "Informes de vigilancia tecnológica, Registro de Pruebas de Concepto (PoC)",
        metricLabel:
          "Porcentaje de iniciativas de innovación evaluadas con viabilidad técnica (%)",
      },
      {
        id: "APO05",
        name: "Gestionar el portafolio.",
        principle:
          "Principio 1 de Gobierno: Optimización del portafolio de inversiones",
        purpose:
          "Ejecutar el conjunto estratégico de inversiones y programas necesarios para alcanzar los objetivos empresariales.",
        practices: [
          "APO05.01 Determinar disponibilidad de fondos",
          "APO05.02 Evaluar y seleccionar programas",
          "APO05.03 Monitorear desempeño del portafolio",
        ],
        templateCode: "CED-APO-APO05",
        templateTitle:
          "Cédula de Gestión y Priorización del Portafolio de Programas TI",
        expectedArtifacts:
          "Portafolio priorizado de proyectos TI, Matriz de criterios de priorización, Reportes PMO",
        metricLabel:
          "Porcentaje de proyectos del portafolio ejecutados dentro de presupuesto (%)",
      },
      {
        id: "APO06",
        name: "Gestionar el presupuesto y los costos.",
        principle: "Principio 1 de Gobierno: Transparencia financiera de I&T",
        purpose:
          "Gestionar las actividades financieras relacionadas con TI tanto en el negocio como en las funciones tecnológicas.",
        practices: [
          "APO06.01 Gestionar finanzas y contabilidad TI",
          "APO06.02 Priorizar asignación de recursos",
          "APO06.05 Monitorear costos reales vs presupuesto",
        ],
        templateCode: "CED-APO-APO06",
        templateTitle:
          "Cédula de Control Presupuestario y Contabilidad de Costos TI",
        expectedArtifacts:
          "Presupuesto anual CAPEX/OPEX TI, Ejecución presupuestaria mensual, Modelo de costos",
        metricLabel:
          "Porcentaje de ejecución presupuestaria controlada sin desviaciones mayores al 10% (%)",
      },
      {
        id: "APO07",
        name: "Gestionar los recursos humanos.",
        principle:
          "Principio 2 de Gobierno: Componente Personas, Habilidades y Competencias",
        purpose:
          "Optimizar las capacidades del talento humano y garantizar segregación de funciones y evaluación de competencias.",
        practices: [
          "APO07.01 Mantener dotación adecuada",
          "APO07.03 Mantener habilidades y competencias",
          "APO07.06 Gestionar personal contratado",
        ],
        templateCode: "CED-APO-APO07",
        templateTitle:
          "Cédula de Talento Humano, Capacitación y Segregación de Funciones",
        expectedArtifacts:
          "Matriz de Segregación de Funciones (SoD), Plan de Capacitación TI, Evaluaciones de desempeño",
        metricLabel:
          "Porcentaje de roles críticos de TI con segregación de funciones verificada (%)",
      },
      {
        id: "APO08",
        name: "Gestionar las relaciones.",
        principle:
          "Principio 1 de Gobierno: Alineamiento colaborativo Negocio - TI",
        purpose:
          "Fomentar relaciones transparentes y constructivas entre las áreas usuarias y la dirección de TI.",
        practices: [
          "APO08.01 Comprender expectativas del negocio",
          "APO08.03 Gestionar relación con áreas usuarias",
          "APO08.05 Proporcionar retroalimentación continua",
        ],
        templateCode: "CED-APO-APO08",
        templateTitle:
          "Cédula de Relacionamiento y Satisfacción de Áreas Usuarias",
        expectedArtifacts:
          "Actas de reuniones Negocio-TI, Encuestas de satisfacción interna, Acuerdos de demanda",
        metricLabel:
          "Nivel de satisfacción de las áreas de negocio con los servicios de TI (%)",
      },
      {
        id: "APO09",
        name: "Gestionar los acuerdos de servicio.",
        principle:
          "Principio 6 de Gobierno: Sistema de gobierno de extremo a extremo",
        purpose:
          "Alinear los servicios habilitados por TI y los niveles de servicio (SLA) con las necesidades actuales y futuras.",
        practices: [
          "APO09.01 Identificar servicios de I&T",
          "APO09.03 Definir y preparar acuerdos de servicio",
          "APO09.04 Monitorear y reportar niveles de servicio",
        ],
        templateCode: "CED-APO-APO09",
        templateTitle:
          "Cédula de Catálogo de Servicios y Acuerdos de Nivel de Servicio (SLA)",
        expectedArtifacts:
          "Catálogo de Servicios TI, Acuerdos SLA/OLA firmados, Reportes mensuales de cumplimiento SLA",
        metricLabel:
          "Porcentaje de servicios críticos con SLA formalizado y monitoreado (%)",
      },
      {
        id: "APO10",
        name: "Gestionar los proveedores.",
        principle:
          "Principio 6 de Gobierno: Cobertura de terceros y cadena de suministro",
        purpose:
          "Gestionar servicios prestados por proveedores externos y mitigar riesgos contractuales y operativos.",
        practices: [
          "APO10.01 Identificar y evaluar proveedores",
          "APO10.03 Gestionar relaciones y contratos",
          "APO10.05 Monitorear desempeño y riesgos de terceros",
        ],
        templateCode: "CED-APO-APO10",
        templateTitle:
          "Cédula de Evaluación de Proveedores, Contratos y Terceros TI",
        expectedArtifacts:
          "Registro de Proveedores Críticos, Contratos con cláusulas SLA/Seguridad, Evaluaciones periódicas",
        metricLabel:
          "Porcentaje de proveedores críticos auditados en cumplimiento contractual y seguridad (%)",
      },
      {
        id: "APO11",
        name: "Gestionar la calidad.",
        principle:
          "Principio 2 de Gobierno: Cultura, procesos y estándares de calidad",
        purpose:
          "Definir y comunicar requisitos de calidad en todos los procesos, procedimientos y resultados de TI.",
        practices: [
          "APO11.01 Establecer sistema de gestión de calidad",
          "APO11.03 Enfocar gestión de calidad en clientes",
          "APO11.05 Integrar calidad en desarrollo y entrega",
        ],
        templateCode: "CED-APO-APO11",
        templateTitle:
          "Cédula del Sistema de Gestión de Calidad de Servicios y Software",
        expectedArtifacts:
          "Manual de Calidad TI, Estándares QA, Registros de revisión de calidad en entregables",
        metricLabel:
          "Porcentaje de entregables tecnológicos que superan controles de aseguramiento de calidad (%)",
      },
      {
        id: "APO12",
        name: "Gestionar el riesgo.",
        principle:
          "Principio 2 de Gobierno: Gestión integral de riesgos operativos",
        purpose:
          "Identificar, evaluar y reducir continuamente los riesgos relacionados con TI dentro de los niveles de tolerancia.",
        practices: [
          "APO12.01 Recopilar datos de riesgos",
          "APO12.02 Analizar riesgos TI",
          "APO12.04 Articular riesgos y planes de respuesta",
        ],
        templateCode: "CED-APO-APO12",
        templateTitle:
          "Cédula de Matriz de Riesgos Operativos de TI y Planes de Mitigación",
        expectedArtifacts:
          "Matriz de Riesgos de TI actualizada, Metodología de evaluación, Planes de tratamiento",
        metricLabel:
          "Porcentaje de riesgos altos de TI con plan de mitigación en ejecución (%)",
      },
      {
        id: "APO13",
        name: "Gestionar la seguridad.",
        principle:
          "Principio 2 de Gobierno: Seguridad de la información empresarial",
        purpose:
          "Definir, operar y monitorear un Sistema de Gestión de Seguridad de la Información (SGSI).",
        practices: [
          "APO13.01 Establecer y mantener un SGSI",
          "APO13.02 Definir plan de tratamiento de riesgos",
          "APO13.03 Monitorear y revisar el SGSI",
        ],
        templateCode: "CED-APO-APO13",
        templateTitle:
          "Cédula del Sistema de Gestión de Seguridad de la Información (SGSI)",
        expectedArtifacts:
          "Política General de Seguridad de la Información, Alcance SGSI, Plan de Tratamiento de Riesgos",
        metricLabel:
          "Porcentaje de controles del SGSI implementados y verificados periódicamente (%)",
      },
      {
        id: "APO14",
        name: "Gestionar los datos.",
        principle:
          "Principio 2 de Gobierno: Flujos de información, ciclo de vida y privacidad",
        purpose:
          "Lograr y mantener una gestión eficaz de los activos de datos empresariales durante todo su ciclo de vida.",
        practices: [
          "APO14.01 Definir estrategia de gestión de datos",
          "APO14.04 Asegurar calidad e integridad de datos",
          "APO14.09 Respaldar y archivar datos protegidos",
        ],
        templateCode: "CED-APO-APO14",
        templateTitle:
          "Cédula de Gobernanza, Calidad, Privacidad y Ciclo de Vida de Datos",
        expectedArtifacts:
          "Política de Clasificación y Protección de Datos (LOPDP), Diccionario de Datos, Política de Retención",
        metricLabel:
          "Porcentaje de bases de datos críticas clasificadas y con controles de integridad (%)",
      },
    ],
  },
  {
    code: "BAI",
    num: 3,
    title: "BAI – Construir, Adquirir e Implementar",
    count: 11,
    badgeColor: "bg-emerald-600",
    description:
      "Se encarga de la adquisición, desarrollo, implementación y mantenimiento de soluciones tecnológicas.",
    objectives: [
      {
        id: "BAI01",
        name: "Gestionar los programas.",
        principle: "Principio 4 de Gobierno: Gestión estructurada de programas",
        purpose:
          "Gestionar todos los programas del portafolio de inversiones alineados con la estrategia corporativa.",
        practices: [
          "BAI01.01 Mantener enfoque estándar de programas",
          "BAI01.03 Gestionar compromiso de interesados",
          "BAI01.06 Monitorear y controlar desempeño",
        ],
        templateCode: "CED-BAI-BAI01",
        templateTitle:
          "Cédula de Gobernanza y Control de Programas Tecnológicos",
        expectedArtifacts:
          "Acta de Constitución de Programas, Cronogramas maestros, Informes de estado ejecutivo",
        metricLabel:
          "Porcentaje de programas tecnológicos que cumplen hitos y beneficios previstos (%)",
      },
      {
        id: "BAI02",
        name: "Gestionar la definición de requisitos.",
        principle:
          "Principio 5 de Gobierno: Alineamiento de requisitos funcionales",
        purpose:
          "Identificar soluciones y analizar requisitos antes de adquirir o construir para asegurar alineación con el negocio.",
        practices: [
          "BAI02.01 Definir requisitos funcionales y técnicos",
          "BAI02.02 Realizar estudio de viabilidad",
          "BAI02.04 Obtener aprobación formal de requisitos",
        ],
        templateCode: "CED-BAI-BAI02",
        templateTitle:
          "Cédula de Especificación de Requisitos y Estudios de Viabilidad",
        expectedArtifacts:
          "Documentos de Especificación de Requisitos (SRS), Estudios de Factibilidad, Actas de aprobación",
        metricLabel:
          "Porcentaje de desarrollos/adquisiciones con requisitos aprobados antes de construir (%)",
      },
      {
        id: "BAI03",
        name: "Gestionar la identificación y construcción de soluciones.",
        principle:
          "Principio 2 de Gobierno: Servicios, infraestructura y aplicaciones",
        purpose:
          "Establecer y mantener soluciones oportunas y rentables bajo estándares de ingeniería y calidad.",
        practices: [
          "BAI03.01 Diseñar soluciones de alto nivel",
          "BAI03.03 Desarrollar componentes de solución",
          "BAI03.05 Realizar pruebas integrales y QA",
        ],
        templateCode: "CED-BAI-BAI03",
        templateTitle:
          "Cédula de Diseño, Desarrollo Seguro y Pruebas de Soluciones",
        expectedArtifacts:
          "Documentos de Diseño Técnico, Repositorio de Código, Evidencias de Pruebas Unitarias/Integrales",
        metricLabel:
          "Porcentaje de soluciones desarrolladas bajo estándares de codificación segura y QA (%)",
      },
      {
        id: "BAI04",
        name: "Gestionar la disponibilidad y capacidad.",
        principle: "Principio 6 de Gobierno: Continuidad y capacidad operativa",
        purpose:
          "Equilibrar las necesidades actuales y futuras de disponibilidad, rendimiento y capacidad con costos rentables.",
        practices: [
          "BAI04.01 Evaluar disponibilidad y capacidad actual",
          "BAI04.03 Planificar recursos futuros",
          "BAI04.04 Monitorear y revisar disponibilidad",
        ],
        templateCode: "CED-BAI-BAI04",
        templateTitle:
          "Cédula de Planificación de Capacidad y Disponibilidad de Infraestructura",
        expectedArtifacts:
          "Plan de Capacidad TI, Reportes de monitoreo de CPU/Memoria/Storage, Umbrales de alerta",
        metricLabel:
          "Porcentaje de disponibilidad real de servicios críticos frente al SLA comprometido (%)",
      },
      {
        id: "BAI05",
        name: "Gestionar la habilitación del cambio organizacional.",
        principle: "Principio 2 de Gobierno: Cultura, ética y adopción humana",
        purpose:
          "Maximizar la probabilidad de implementar con éxito el cambio organizacional derivado de proyectos TI.",
        practices: [
          "BAI05.01 Establecer deseo de cambio",
          "BAI05.04 Empoderar roles y transferir conocimiento",
          "BAI05.07 Sostener el cambio en la operación",
        ],
        templateCode: "CED-BAI-BAI05",
        templateTitle:
          "Cédula de Gestión del Cambio Organizacional y Adopción de Usuarios",
        expectedArtifacts:
          "Plan de Gestión del Cambio, Registros de capacitación a usuarios finales, Manuales de usuario",
        metricLabel:
          "Porcentaje de usuarios capacitados antes de la salida en vivo de nuevos sistemas (%)",
      },
      {
        id: "BAI06",
        name: "Gestionar los cambios de TI.",
        principle:
          "Principio 3 de Gobierno: Control dinámico de cambios tecnológicos",
        purpose:
          "Gestionar de forma controlada todos los cambios estándar, normales y de emergencia minimizando riesgos.",
        practices: [
          "BAI06.01 Evaluar, priorizar y autorizar cambios",
          "BAI06.02 Gestionar cambios de emergencia",
          "BAI06.03 Rastrear e informar estado de cambios",
        ],
        templateCode: "CED-BAI-BAI06",
        templateTitle:
          "Cédula de Control de Cambios en Producción y Comité CAB",
        expectedArtifacts:
          "Procedimiento de Gestión de Cambios, Tickets RFC aprobados, Actas CAB, Planes de rollback",
        metricLabel:
          "Porcentaje de cambios en producción con aprobación previa y plan de reversión (%)",
      },
      {
        id: "BAI07",
        name: "Gestionar la aceptación y transición de cambios de TI.",
        principle: "Principio 6 de Gobierno: Transición segura a producción",
        purpose:
          "Aceptar formalmente e implementar nuevas soluciones en producción asegurando soporte operativo.",
        practices: [
          "BAI07.01 Establecer plan de implementación",
          "BAI07.04 Realizar pruebas de aceptación (UAT)",
          "BAI07.06 Promover a producción y revisar post-pase",
        ],
        templateCode: "CED-BAI-BAI07",
        templateTitle:
          "Cédula de Pruebas de Aceptación (UAT) y Paso a Producción",
        expectedArtifacts:
          "Actas de Aceptación de Usuario (UAT), Checklist de paso a producción, Revisión post-implementación",
        metricLabel:
          "Porcentaje de pases a producción respaldados por acta UAT firmada por el negocio (%)",
      },
      {
        id: "BAI08",
        name: "Gestionar el conocimiento.",
        principle:
          "Principio 2 de Gobierno: Flujos de información y capital intelectual",
        purpose:
          "Mantener la disponibilidad de conocimiento relevante, actual, validado y confiable para el personal.",
        practices: [
          "BAI08.01 Identificar y clasificar fuentes de conocimiento",
          "BAI08.03 Utilizar y compartir conocimiento",
          "BAI08.04 Evaluar y retirar información obsoleta",
        ],
        templateCode: "CED-BAI-BAI08",
        templateTitle:
          "Cédula de Base de Conocimiento Técnico y Documentación Operativa",
        expectedArtifacts:
          "Base de Conocimiento / Wiki TI, Manuales de operación y arquitectura actualizados",
        metricLabel:
          "Porcentaje de sistemas críticos con documentación técnica actualizada en repositorio (%)",
      },
      {
        id: "BAI09",
        name: "Gestionar los activos.",
        principle:
          "Principio 2 de Gobierno: Control del ciclo de vida de activos",
        purpose:
          "Gestionar los activos de TI durante todo su ciclo de vida, inventario físico/lógico y licenciamiento.",
        practices: [
          "BAI09.01 Identificar y registrar activos actuales",
          "BAI09.02 Gestionar activos críticos",
          "BAI09.05 Gestionar licencias de software",
        ],
        templateCode: "CED-BAI-BAI09",
        templateTitle:
          "Cédula de Inventario de Activos Tecnológicos y Cumplimiento de Licencias",
        expectedArtifacts:
          "Inventario físico y lógico de activos TI, Registro de licencias de software vigentes, Actas de baja",
        metricLabel:
          "Porcentaje de conciliación entre inventario físico/lógico y licenciamiento legal (%)",
      },
      {
        id: "BAI10",
        name: "Gestionar la configuración.",
        principle: "Principio 2 de Gobierno: Integridad de líneas base y CMDB",
        purpose:
          "Definir y mantener descripciones y relaciones de elementos clave de configuración de TI.",
        practices: [
          "BAI10.01 Establecer modelo de configuración",
          "BAI10.02 Establecer repositorio y líneas base",
          "BAI10.04 Verificar integridad del repositorio CMDB",
        ],
        templateCode: "CED-BAI-BAI10",
        templateTitle:
          "Cédula de Gestión de la Configuración y Base de Datos CMDB",
        expectedArtifacts:
          "Repositorio CMDB, Líneas base de configuración segura (hardening), Auditorías de configuración",
        metricLabel:
          "Porcentaje de elementos de configuración (CI) críticos registrados y verificados en CMDB (%)",
      },
      {
        id: "BAI11",
        name: "Gestionar los proyectos.",
        principle:
          "Principio 4 de Gobierno: Ejecución disciplinada de proyectos",
        purpose:
          "Gestionar todos los proyectos iniciados dentro de la empresa cumpliendo alcance, tiempo y presupuesto.",
        practices: [
          "BAI11.01 Mantener enfoque estándar de proyectos",
          "BAI11.03 Gestionar calidad y riesgos del proyecto",
          "BAI11.09 Cerrar formalmente el proyecto",
        ],
        templateCode: "CED-BAI-BAI11",
        templateTitle:
          "Cédula de Metodología de Dirección y Cierre de Proyectos TI",
        expectedArtifacts:
          "Metodología PMO, Cronogramas y matrices de riesgos de proyecto, Actas de cierre formal",
        metricLabel:
          "Porcentaje de proyectos TI gestionados bajo metodología formal y cerrados con acta (%)",
      },
    ],
  },
  {
    code: "DSS",
    num: 4,
    title: "DSS – Entregar, Dar Servicio y Soporte",
    count: 6,
    badgeColor: "bg-amber-600",
    description:
      "Se enfoca en la prestación de servicios tecnológicos, operaciones, seguridad y atención de incidentes.",
    objectives: [
      {
        id: "DSS01",
        name: "Gestionar las operaciones.",
        principle:
          "Principio 6 de Gobierno: Operación confiable y continua de servicios",
        purpose:
          "Coordinar y ejecutar actividades operativas, monitoreo de infraestructura, respaldos y entorno físico.",
        practices: [
          "DSS01.01 Realizar procedimientos operativos",
          "DSS01.03 Monitorear infraestructura de TI",
          "DSS01.04 Gestionar entorno físico y respaldos",
        ],
        templateCode: "CED-DSS-DSS01",
        templateTitle:
          "Cédula de Operaciones de Centro de Datos, Respaldos y Monitoreo",
        expectedArtifacts:
          "Bitácoras de operación diaria, Logs de ejecución de backups, Control de acceso físico a Data Center",
        metricLabel:
          "Porcentaje de copias de respaldo ejecutadas exitosamente y verificadas (%)",
      },
      {
        id: "DSS02",
        name: "Gestionar las solicitudes e incidentes de servicio.",
        principle:
          "Principio 1 de Gobierno: Soporte oportuno y restauración de servicio",
        purpose:
          "Proporcionar una respuesta oportuna y efectiva a las peticiones de usuarios y restaurar incidentes.",
        practices: [
          "DSS02.01 Definir esquemas de clasificación",
          "DSS02.02 Registrar, clasificar y priorizar",
          "DSS02.06 Cerrar incidentes y confirmar satisfacción",
        ],
        templateCode: "CED-DSS-DSS02",
        templateTitle:
          "Cédula de Mesa de Servicios, Escalamiento y Resolución de Incidentes",
        expectedArtifacts:
          "Sistema ITSM / Mesa de Ayuda, Matriz de priorización, Reportes de tiempos de respuesta (MTTR)",
        metricLabel:
          "Porcentaje de incidentes resueltos dentro de los tiempos acordados en SLA (%)",
      },
      {
        id: "DSS03",
        name: "Gestionar los problemas.",
        principle:
          "Principio 3 de Gobierno: Prevención de recurrencia y causa raíz",
        purpose:
          "Identificar y clasificar problemas y sus causas raíz para evitar la recurrencia de incidentes.",
        practices: [
          "DSS03.01 Identificar y clasificar problemas",
          "DSS03.02 Investigar y diagnosticar causa raíz",
          "DSS03.04 Resolver y cerrar problemas",
        ],
        templateCode: "CED-DSS-DSS03",
        templateTitle:
          "Cédula de Análisis de Causa Raíz (RCA) y Base de Errores Conocidos",
        expectedArtifacts:
          "Informes de Análisis de Causa Raíz (RCA), Base de Errores Conocidos (KEDB), Registro de problemas",
        metricLabel:
          "Porcentaje de incidentes recurrentes con análisis de causa raíz documentado (%)",
      },
      {
        id: "DSS04",
        name: "Gestionar la continuidad.",
        principle:
          "Principio 6 de Gobierno: Resiliencia y continuidad del negocio",
        purpose:
          "Establecer y mantener un plan BCP/DRP para responder ante disrupciones críticas del negocio.",
        practices: [
          "DSS04.01 Definir política y objetivos de continuidad",
          "DSS04.03 Desarrollar e implementar plan BCP/DRP",
          "DSS04.04 Ejercitar, probar y revisar el plan",
        ],
        templateCode: "CED-DSS-DSS04",
        templateTitle:
          "Cédula de Continuidad del Negocio (BCP) y Recuperación ante Desastres (DRP)",
        expectedArtifacts:
          "Análisis de Impacto BIA, Planes BCP y DRP vigentes, Actas de simulacros y pruebas de restauración",
        metricLabel:
          "Porcentaje de sistemas críticos con pruebas DRP exitosas dentro de RTO/RPO (%)",
      },
      {
        id: "DSS05",
        name: "Gestionar los servicios de seguridad.",
        principle:
          "Principio 2 de Gobierno: Protección técnica y control de accesos",
        purpose:
          "Proteger la información empresarial mediante controles de red, malware, identidad y acceso lógico.",
        practices: [
          "DSS05.01 Proteger contra malware",
          "DSS05.02 Gestionar seguridad de red y conectividad",
          "DSS05.04 Gestionar identidad y acceso lógico",
        ],
        templateCode: "CED-DSS-DSS05",
        templateTitle:
          "Cédula de Seguridad Perimetral, Antimalware y Control de Accesos (IAM)",
        expectedArtifacts:
          "Política de Control de Accesos, Revisión de cuentas privilegiadas, Reglas Firewall/EDR/MFA",
        metricLabel:
          "Porcentaje de cuentas privilegiadas y accesos remotos protegidos con MFA y revisión (%)",
      },
      {
        id: "DSS06",
        name: "Gestionar los controles de procesos de negocio.",
        principle:
          "Principio 6 de Gobierno: Controles integrados de extremo a extremo",
        purpose:
          "Definir y mantener controles apropiados sobre los procesos de negocio automatizados y trazabilidad.",
        practices: [
          "DSS06.01 Alinear actividades de control en procesos",
          "DSS06.03 Gestionar roles y privilegios de acceso",
          "DSS06.06 Asegurar trazabilidad de información",
        ],
        templateCode: "CED-DSS-DSS06",
        templateTitle:
          "Cédula de Controles de Aplicación, Integridad Transaccional y Pistas de Auditoría",
        expectedArtifacts:
          "Matriz de controles aplicativos (entrada/procesamiento/salida), Logs de auditoría transaccional",
        metricLabel:
          "Porcentaje de procesos críticos de negocio con pistas de auditoría inalterables (%)",
      },
    ],
  },
  {
    code: "MEA",
    num: 5,
    title: "MEA – Monitorizar, Evaluar y Valorar",
    count: 4,
    badgeColor: "bg-purple-600",
    description:
      "Se encarga de supervisar el desempeño de TI, evaluar los controles internos y verificar el cumplimiento de requisitos.",
    objectives: [
      {
        id: "MEA01",
        name: "Gestionar la monitorización del rendimiento y la conformidad.",
        principle:
          "Principio 4 de Gobierno: Supervisión del desempeño mediante métricas",
        purpose:
          "Recopilar, validar y evaluar métricas KPI/KGI de desempeño y conformidad respecto a objetivos.",
        practices: [
          "MEA01.01 Establecer enfoque de monitoreo",
          "MEA01.03 Recopilar y procesar datos de desempeño",
          "MEA01.04 Analizar e informar métricas",
        ],
        templateCode: "CED-MEA-MEA01",
        templateTitle:
          "Cédula de Indicadores de Desempeño (KPI/KGI) y Tablero de Control TI",
        expectedArtifacts:
          "Definición de métricas KPI/KGI, Informes periódicos de desempeño y acciones correctivas",
        metricLabel:
          "Porcentaje de procesos de TI monitoreados con indicadores KPI/KGI vigentes (%)",
      },
      {
        id: "MEA02",
        name: "Gestionar el sistema de control interno.",
        principle:
          "Principio 4 de Gobierno: Aseguramiento continuo del control interno",
        purpose:
          "Supervisar continuamente el entorno de control interno de TI y remediar deficiencias de control.",
        practices: [
          "MEA02.01 Monitorear controles internos",
          "MEA02.02 Revisar eficacia de controles de negocio",
          "MEA02.04 Identificar y reportar deficiencias",
        ],
        templateCode: "CED-MEA-MEA02",
        templateTitle:
          "Cédula de Evaluación de Eficacia del Sistema de Control Interno TI",
        expectedArtifacts:
          "Matriz de Controles Internos de TI, Autoevaluaciones de control, Seguimiento de hallazgos",
        metricLabel:
          "Porcentaje de controles internos clave evaluados como eficaces (%)",
      },
      {
        id: "MEA03",
        name: "Gestionar el cumplimiento de los requisitos externos.",
        principle:
          "Principio 5 de Gobierno: Cumplimiento normativo, legal y contractual",
        purpose:
          "Asegurar que la empresa cumple con todas las leyes, regulaciones y requisitos contractuales externos.",
        practices: [
          "MEA03.01 Identificar requisitos legales externos",
          "MEA03.03 Confirmar cumplimiento normativo",
          "MEA03.04 Obtener aseguramiento de cumplimiento",
        ],
        templateCode: "CED-MEA-MEA03",
        templateTitle:
          "Cédula de Cumplimiento Legal, Regulatorio (LOPDP / Normativa Sectorial)",
        expectedArtifacts:
          "Matriz de Obligaciones Legales y Regulatorias, Evidencias de cumplimiento LOPDP/Organismos",
        metricLabel:
          "Porcentaje de requisitos legales y regulatorios aplicables a TI cumplidos sin sanciones (%)",
      },
      {
        id: "MEA04",
        name: "Gestionar el aseguramiento.",
        principle:
          "Principio 4 de Gobierno: Revisión independiente y aseguramiento",
        purpose:
          "Planificar, delimitar y ejecutar iniciativas de aseguramiento e independencia de auditoría.",
        practices: [
          "MEA04.01 Asegurar independencia del evaluador",
          "MEA04.03 Planificar iniciativas de aseguramiento",
          "MEA04.07 Proporcionar informe de aseguramiento",
        ],
        templateCode: "CED-MEA-MEA04",
        templateTitle:
          "Cédula de Planificación de Aseguramiento Independiente y Cierre de Auditoría",
        expectedArtifacts:
          "Plan Anual de Auditoría / Aseguramiento, Declaración de independencia, Informes de cierre",
        metricLabel:
          "Porcentaje de recomendaciones de auditorías previas implementadas y verificadas (%)",
      },
    ],
  },
];

// Lista plana ordenada del 1 al 40 (EDM01 .. MEA04)
const FLAT_40_OBJECTIVES = [];
COBIT_DOMAINS.forEach((dom) => {
  dom.objectives.forEach((obj) => {
    FLAT_40_OBJECTIVES.push({
      ...obj,
      index: FLAT_40_OBJECTIVES.length,
      domainCode: dom.code,
      domainTitle: dom.title,
      badgeColor: dom.badgeColor,
    });
  });
});

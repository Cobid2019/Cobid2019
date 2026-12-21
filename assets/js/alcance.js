"use strict";
const ALL_COBIT_OBJECTIVES = FLAT_40_OBJECTIVES.map((o) => ({ ...o }));
const ALL_OBJECTIVES_BY_DOMAIN = Object.fromEntries(
  COBIT_DOMAINS.map((d) => [d.code, d.objectives.slice()]),
);
const SUGGESTED_SMALL = [
  "EDM01",
  "EDM03",
  "EDM05",
  "APO01",
  "APO07",
  "APO09",
  "APO12",
  "APO13",
  "BAI06",
  "BAI10",
  "DSS01",
  "DSS02",
  "DSS04",
  "DSS05",
  "MEA01",
  "MEA03",
];
const SUGGESTED_MEDIUM = [
  ...SUGGESTED_SMALL,
  "EDM02",
  "EDM04",
  "APO02",
  "APO03",
  "APO06",
  "APO08",
  "APO10",
  "APO11",
  "BAI01",
  "BAI03",
  "BAI07",
  "DSS03",
  "DSS06",
  "MEA02",
  "MEA04",
];
function suggestedScope(size) {
  if (size === "Micro" || size === "Pequeña") return SUGGESTED_SMALL.slice();
  if (size === "Mediana") return SUGGESTED_MEDIUM.slice();
  return ALL_COBIT_OBJECTIVES.map((o) => o.id);
}
// Propuesta académica editable: los principios son transversales, los objetivos se priorizan.
const SCOPE_SECTORS = {
  Educación: ["APO07", "APO08", "APO14", "DSS04", "DSS05"],
  "Gobierno y administración pública": [
    "EDM05",
    "APO01",
    "APO12",
    "MEA03",
    "MEA04",
  ],
  "Industria y manufactura": ["BAI04", "BAI09", "DSS01", "DSS04", "DSS05"],
  "Servicios financieros": [
    "EDM03",
    "APO12",
    "APO13",
    "DSS04",
    "DSS05",
    "MEA03",
  ],
  Salud: ["APO13", "APO14", "BAI04", "DSS04", "DSS05", "MEA03"],
  Comercio: ["APO09", "APO14", "BAI04", "DSS01", "DSS02", "DSS05"],
  "Tecnología y telecomunicaciones": [
    "APO03",
    "APO04",
    "BAI04",
    "BAI06",
    "BAI10",
    "DSS04",
    "DSS05",
  ],
  "Servicios profesionales": ["APO07", "APO08", "APO09", "APO13", "DSS05"],
  "Transporte y logística": ["BAI04", "BAI09", "DSS01", "DSS04", "DSS05"],
  "Energía y recursos naturales": [
    "EDM03",
    "APO12",
    "BAI04",
    "DSS04",
    "DSS05",
    "MEA03",
  ],
  Agropecuario: ["APO09", "BAI09", "DSS01", "DSS04"],
  "Organización sin fines de lucro": [
    "EDM05",
    "APO06",
    "APO07",
    "MEA01",
    "MEA03",
  ],
};
const SCOPE_CORE = [
  "EDM01",
  "EDM03",
  "APO12",
  "APO13",
  "BAI06",
  "DSS01",
  "DSS05",
  "MEA03",
];
function scopeRecommendation(e) {
  const base = e.tamano ? suggestedScope(e.tamano) : [],
    f = e.factoresAlcance || {};
  const weights = ALL_COBIT_OBJECTIVES.map((o) => ({
    id: o.id,
    score: base.includes(o.id) ? 3 : 0,
    reasons: base.includes(o.id) ? ["Tamaño"] : [],
  }));
  const add = (ids, points, reason) =>
    weights.forEach((w) => {
      if (ids.includes(w.id)) {
        w.score += points;
        w.reasons.push(reason);
      }
    });
  add(SCOPE_CORE, 100, "Cobertura de los cinco dominios");
  add(SCOPE_SECTORS[e.sector] || [], 8, "Sector");
  if (e.tipo === "Pública")
    add(["EDM05", "APO06", "APO10", "MEA03", "MEA04"], 6, "Entidad pública");
  if (e.modalidad === "Auditoría Externa")
    add(["APO09", "MEA02", "MEA03", "MEA04"], 4, "Auditoría externa");
  if (e.modalidad === "Auditoría Interna")
    add(["APO01", "APO07", "DSS01", "MEA02"], 4, "Auditoría interna");
  if (f.riesgo === "Alto")
    add(
      ["EDM03", "APO12", "APO13", "DSS04", "DSS05", "MEA02"],
      8,
      "Riesgo alto",
    );
  if (f.rolTI === "Crítico" || f.rolTI === "Estratégico")
    add(
      ["EDM02", "APO02", "APO03", "BAI04", "DSS04", "APO14"],
      7,
      "TI crítica o estratégica",
    );
  if (f.cumplimiento === "Alto")
    add(
      ["EDM05", "APO13", "APO14", "MEA02", "MEA03", "MEA04"],
      8,
      "Exigencia de cumplimiento alta",
    );
  const extension =
    f.riesgo === "Alto" || f.cumplimiento === "Alto"
      ? base.length < 20
        ? 4
        : 2
      : 0;
  weights.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const ids = e.tamano
    ? weights.slice(0, Math.min(40, base.length + extension)).map((w) => w.id)
    : [];
  return { ids, weights };
}
function rbScopeInputs() {
  return {
    ...state.entity,
    tamano: rbEl("ent-tamano")?.value ?? state.entity.tamano,
    sector: rbEl("ent-sector")?.value || state.entity.sector,
    modalidad:
      currentAudit?.modalidad_auditoria ||
      document.querySelector('input[name="aud-modalidad"]:checked')?.value ||
      "",
    factoresAlcance: {
      riesgo: rbEl("scope-risk")?.value || "Por evaluar",
      rolTI: rbEl("scope-ti")?.value || "Por evaluar",
      cumplimiento: rbEl("scope-compliance")?.value || "Por evaluar",
      justificacion: rbEl("scope-note")?.value || "",
    },
  };
}
function applyObjectiveScope() {
  const selected = Array.isArray(state.scopeIds)
    ? new Set(state.scopeIds)
    : new Set(ALL_COBIT_OBJECTIVES.map((o) => o.id));
  FLAT_40_OBJECTIVES.splice(
    0,
    FLAT_40_OBJECTIVES.length,
    ...ALL_COBIT_OBJECTIVES.filter((o) => selected.has(o.id)).map(
      (o, index) => ({ ...o, index }),
    ),
  );
  COBIT_DOMAINS.forEach((dom) => {
    dom.objectives = ALL_OBJECTIVES_BY_DOMAIN[dom.code].filter((o) =>
      selected.has(o.id),
    );
    dom.count = dom.objectives.length;
  });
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
  cargo: "",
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
    modalidad: "",
    lugar: "",
    intUnidad: "",
    intLider: "",
    intCodigo: "",
    intMembers: [""],
    extFirma: "",
    extRuc: "",
    extLider: "",
    extRegistro: "",
    extContrato: "",
    extMembers: [""],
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
      {
        id: "PH-1",
        code: "FASE 1",
        name: "Planificación y Comprensión del Contexto",
        start: "",
        end: "",
      },
      {
        id: "PH-2",
        code: "FASE 2",
        name: "Evaluación del Diseño de Controles (APO / BAI)",
        start: "",
        end: "",
      },
      {
        id: "PH-3",
        code: "FASE 3",
        name: "Pruebas de Cumplimiento y Operación (DSS / MEA)",
        start: "",
        end: "",
      },
      {
        id: "PH-4",
        code: "FASE 4",
        name: "Informe Final, Dictamen y Plan de Acción",
        start: "",
        end: "",
      },
    ],
    activities: [],
    changelog: [],
  },
  objectivesData: {}, // { EDM01: { completed, capability, compliance, effectiveness, metricValue, criteriaChecks, evidence, actionPlan, fileName, fileUrl, evidenceLinks }, ... }
  dictamen: {
    opinion: "Favorable con salvedades",
    conclusion: "",
  },
};

const ORIGINAL_AUDIT_STATE = JSON.parse(JSON.stringify(state));
function suggestedDuration(size) {
  return { Micro: 1, Pequeña: 3, Mediana: 9, Grande: 12 }[size] || 1;
}
function addCalendarMonths(start, months) {
  const date = parseLocalISO(start),
    day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  date.setDate(
    Math.min(
      day,
      new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(),
    ),
  );
  return formatLocalISO(date);
}
function suggestedEnd(start, months) {
  let end = addCalendarMonths(start, months);
  while (!isBusinessDay(end) && end > start) end = addCalDays(end, -1);
  const days = getBusinessDaysList(start, end);
  return days.length > 260 ? days[259] : end;
}
function updateEstimate() {
  const size = document.getElementById("welcome-size").value,
    target = document.getElementById("welcome-estimate");
  target.textContent = size
    ? `Plazo orientativo: ${suggestedDuration(size)} ${suggestedDuration(size) === 1 ? "mes" : "meses"}. Podrás ajustar las fechas y los objetivos según el alcance y los riesgos.`
    : "Los plazos y objetivos son sugerencias ajustables según el alcance y los riesgos de la auditoría.";
}
let auditSelectedThisSession = false;
function renderScopeSelector(ids) {
  const host = rbEl("scope-objectives");
  host.replaceChildren();
  const selected = new Set(
    ids || state.scopeIds || ALL_COBIT_OBJECTIVES.map((o) => o.id),
  );
  const { weights } = scopeRecommendation(rbScopeInputs());
  for (const w of weights) {
    const o = ALL_COBIT_OBJECTIVES.find((x) => x.id === w.id),
      label = document.createElement("label"),
      input = document.createElement("input"),
      span = document.createElement("span");
    label.className =
      "flex items-start gap-2 text-xs p-2 rounded-lg bg-slate-50 text-slate-900";
    input.type = "checkbox";
    input.className = "scope-checkbox mt-0.5";
    input.value = o.id;
    input.checked = selected.has(o.id);
    span.textContent =
      o.id +
      " · " +
      o.name +
      " — " +
      (w.score >= 8
        ? "Prioridad alta"
        : w.score >= 3
          ? "Prioridad media"
          : "Complementario") +
      (w.reasons.length ? " (" + w.reasons.join("; ") + ")" : "");
    label.append(input, span);
    host.append(label);
  }
  updateScopeCount();
}
function updateScopeCount() {
  const n = document.querySelectorAll(".scope-checkbox:checked").length;
  rbEl("scope-count").textContent = "(" + n + " de 40)";
}
window.applySizeSuggestion = function () {
  if (!rbEl("ent-tamano").value) {
    toast("Selecciona el tamaño de la organización.", "warning");
    return;
  }
  renderScopeSelector(scopeRecommendation(rbScopeInputs()).ids);
  rbCacheInstitutional();
};
window.selectAllScope = function () {
  if (!rbEl("ent-tamano").value) {
    toast("Selecciona primero el tamaño de la organización.", "warning");
    return;
  }
  renderScopeSelector(ALL_COBIT_OBJECTIVES.map((o) => o.id));
  rbCacheInstitutional();
};
function updateEntityDuration() {
  const start = document.getElementById("ent-fecha-inicio").value,
    end = document.getElementById("ent-fecha-fin").value;
  const days = getBusinessDaysList(start, end),
    valid = !!start && !!end && end >= start;
  document.getElementById("entity-working-days").textContent = valid
    ? `${days.length} días hábiles`
    : "—";
  document.getElementById("entity-working-weeks").textContent = valid
    ? `${(days.length / 5).toLocaleString("es-EC", { maximumFractionDigits: 1 })} equivalentes · ${calendarWeeks(days).length} calendario`
    : "—";
  const size = document.getElementById("ent-tamano").value;
  document.getElementById("size-advice").textContent = size
    ? `Plazo orientativo para ${size.toLowerCase()}: ${suggestedDuration(size)} ${suggestedDuration(size) === 1 ? "mes" : "meses"}. Las fechas y los objetivos se ajustan según el alcance y los riesgos.`
    : "Los plazos y objetivos sugeridos son orientativos. El auditor debe ajustarlos al alcance, los riesgos y los recursos disponibles.";
}
let rbAutoInstitutionalEnd = "";
function rbSuggestInstitutionalEnd() {
  const s = rbEl("ent-fecha-inicio").value,
    size = rbEl("ent-tamano").value,
    end = rbEl("ent-fecha-fin");
  if (
    (!end.value || end.value === rbAutoInstitutionalEnd) &&
    size &&
    s &&
    isBusinessDay(s)
  ) {
    end.min = s;
    end.max = addCalendarMonths(s, 12);
    end.value = suggestedEnd(s, suggestedDuration(size));
    rbAutoInstitutionalEnd = end.value;
  }
}
window.applySuggestedDeadline = function () {
  const size = document.getElementById("ent-tamano").value,
    start = document.getElementById("ent-fecha-inicio").value;
  if (!size || !start || !isBusinessDay(start)) {
    toast("Selecciona un tamaño y una fecha de inicio hábil.", "warning");
    return;
  }
  const end = document.getElementById("ent-fecha-fin");
  end.min = start;
  end.max = addCalendarMonths(start, 12);
  end.value = suggestedEnd(start, suggestedDuration(size));
  updateEntityDuration();
  rbCacheInstitutional();
  toast(
    "Plazo orientativo aplicado. Guarda los datos para confirmar el período.",
    "info",
  );
};

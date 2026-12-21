"use strict";
function applyTheme(mode) {
  state.theme = mode === "dark" ? "dark" : "light";
  document.documentElement.classList.toggle("dark", state.theme === "dark");
  document.documentElement.classList.toggle("light", state.theme !== "dark");
  const icon = document.getElementById("theme-icon");
  if (icon)
    icon.className =
      state.theme === "dark"
        ? "fa-solid fa-sun text-amber-400"
        : "fa-solid fa-moon";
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
    if (dot)
      dot.className = "w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse";
    if (lbl) lbl.textContent = "Sincronizando";
    if (mDot)
      mDot.className = "w-3 h-3 rounded-full bg-amber-400 animate-pulse";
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
  const scopeLabel = rbEl("header-scope-count");
  if (scopeLabel)
    scopeLabel.textContent = FLAT_40_OBJECTIVES.length
      ? FLAT_40_OBJECTIVES.length + " OBJETIVOS"
      : "ALCANCE PENDIENTE";
  const pct = FLAT_40_OBJECTIVES.length
    ? Math.round((done / FLAT_40_OBJECTIVES.length) * 100)
    : 0;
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
  document
    .querySelectorAll(".modal-overlay")
    .forEach((m) => m.classList.add("hidden"));
};

window.retryCloudPing = function () {
  CloudRepo.ping().then((ok) => {
    toast(
      ok
        ? "Conexión con Supabase verificada."
        : "No se pudo verificar el enlace remoto.",
      ok ? "success" : "warning",
    );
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
  document
    .querySelectorAll(".tour-focus")
    .forEach((el) => el.classList.remove("tour-focus"));
  const step = TOUR_STEPS[tourIndex];
  document.getElementById("tour-step-counter").textContent =
    `Paso ${tourIndex + 1} de ${TOUR_STEPS.length}`;
  document.getElementById("tour-step-title").textContent = step.title;
  document.getElementById("tour-step-desc").textContent = step.desc;
  document.getElementById("btn-tour-prev").disabled = tourIndex === 0;
  document.getElementById("btn-tour-next").textContent =
    tourIndex === TOUR_STEPS.length - 1 ? "Finalizar" : "Siguiente";
  const target = document.getElementById(step.target);
  if (target && !target.classList.contains("hidden"))
    target.classList.add("tour-focus");
}

window.prevTourStep = function () {
  if (tourIndex > 0) {
    tourIndex--;
    renderTourStep();
  }
};

window.nextTourStep = function () {
  if (tourIndex + 1 < TOUR_STEPS.length) {
    tourIndex++;
    renderTourStep();
  } else window.closeTour();
};

window.closeTour = function () {
  document
    .querySelectorAll(".tour-focus")
    .forEach((el) => el.classList.remove("tour-focus"));
  document.getElementById("tour-overlay").classList.add("hidden");
};

// Historial local de cambios guardados; no es una bitácora inalterable.
let auditBaseline = null;
let auditChangeReason = "";
function auditSnapshot() {
  const clean = (value, key = "") => {
    if (["changelog", "validatedSignature", "fileUrl", "url"].includes(key))
      return undefined;
    if (Array.isArray(value)) return value.map((v) => clean(v));
    if (value && typeof value === "object") {
      const out = {};
      Object.keys(value).forEach((k) => {
        const v = clean(value[k], k);
        if (v !== undefined) out[k] = v;
      });
      return out;
    }
    return value;
  };
  return clean({
    entity: state.entity,
    scopeIds: state.scopeIds,
    docs: state.docs,
    schedule: state.schedule,
    objectivesData: state.objectivesData,
    dictamen: state.dictamen,
    sec1Completed: state.sec1Completed,
    scheduleValidated: state.scheduleValidated,
    actaPdfDownloaded: state.actaPdfDownloaded,
    actaSigned: state.actaSigned,
    actaFile: state.actaFile,
  });
}
function recordAuditChanges() {
  const next = auditSnapshot();
  if (!auditBaseline) {
    auditBaseline = next;
    return;
  }
  const changes = [];
  function compare(a, b, path) {
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    if ((a && typeof a === "object") || (b && typeof b === "object")) {
      const aa = a && typeof a === "object" ? a : {};
      const bb = b && typeof b === "object" ? b : {};
      const keys = new Set([...Object.keys(aa), ...Object.keys(bb)]);
      keys.forEach((k) => compare(aa[k], bb[k], path ? `${path}.${k}` : k));
      return;
    }
    changes.push({ field: path, before: a ?? null, after: b ?? null });
  }
  compare(auditBaseline, next, "");
  if (changes.length) {
    if (!Array.isArray(state.auditHistory)) state.auditHistory = [];
    const date = new Date().toISOString();
    const actor =
      authSession.displayName || authSession.user || "Usuario local";
    changes.forEach((change) =>
      state.auditHistory.unshift({
        date,
        actor,
        ...change,
        reason: auditChangeReason,
      }),
    );
  }
  auditBaseline = next;
  auditChangeReason = "";
}
async function askChangeReason(title, text) {
  if (!window.Swal) {
    toast("No se cargó SweetAlert2; no se aplicó el cambio.", "error");
    return null;
  }
  const result = await Swal.fire({
    title,
    text,
    icon: "question",
    input: "textarea",
    inputLabel: "Motivo del cambio",
    inputPlaceholder: "Explica brevemente la razón",
    showCancelButton: true,
    confirmButtonText: "Guardar cambio",
    cancelButtonText: "Cancelar",
    inputValidator: (value) =>
      !value || value.trim().length < 4
        ? "Escribe un motivo de al menos 4 caracteres."
        : undefined,
  });
  return result.isConfirmed ? result.value.trim() : null;
}
function auditFieldLabel(path) {
  const labels = {
    entity: "Datos de la entidad",
    docs: "Documentación",
    schedule: "Cronograma",
    objectivesData: "Objetivo",
    dictamen: "Dictamen",
    globalStart: "Inicio de auditoría",
    globalEnd: "Fin de auditoría",
    phases: "Fase",
    activities: "Actividad",
    name: "Nombre",
    start: "Inicio",
    end: "Fin",
    phaseIdx: "Fase asignada",
    status: "Estado",
    priority: "Prioridad",
    compliance: "Calificación",
    criteriaChecks: "Punto de verificación",
    criteriaReasons: "Justificación",
    evidence: "Evidencia",
    evidenceFiles: "Archivo adjunto",
    finding: "Hallazgo",
    recommendation: "Recomendación",
    actionPlan: "Acción de mejora",
    actionOwner: "Responsable",
    actionRole: "Cargo",
    targetDate: "Fecha objetivo",
    rootCause: "Causa raíz",
    effectiveness: "Efectividad",
    capability: "Capacidad",
    metricValue: "Indicador",
    completed: "Objetivo completado",
    conclusion: "Conclusión",
    opinion: "Opinión",
    actaSigned: "Acta cargada",
    actaFile: "Archivo del acta",
    scheduleValidated: "Cronograma validado",
    sec1Completed: "Datos guardados",
  };
  return String(path)
    .split(".")
    .map(
      (part) =>
        labels[part] || (/^\d+$/.test(part) ? String(Number(part) + 1) : part),
    )
    .join(" › ");
}
window.openChangelogModal = function () {
  const body = document.getElementById("changelog-list-body");
  body.replaceChildren();
  const entries = Array.isArray(state.auditHistory) ? state.auditHistory : [];
  if (!entries.length) {
    body.textContent = "Todavía no hay cambios guardados en este historial.";
  }
  entries.forEach((entry) => {
    const row = document.createElement("div");
    row.className = "py-3 space-y-1";
    const title = document.createElement("strong");
    title.className = "text-indigo-600 dark:text-indigo-400";
    title.textContent = auditFieldLabel(entry.field);
    const meta = document.createElement("p");
    meta.className = "text-slate-500";
    meta.textContent = `${new Date(entry.date).toLocaleString("es-EC")} · ${entry.actor}`;
    const content = document.createElement("p");
    content.style.whiteSpace = "pre-wrap";
    content.style.overflowWrap = "anywhere";
    const fmt = (value) =>
      value === null || value === undefined || value === ""
        ? "(vacío)"
        : String(value);
    content.textContent = `Antes: ${fmt(entry.before)}\nDespués: ${fmt(entry.after)}`;
    row.append(title, meta, content);
    if (entry.reason) {
      const reason = document.createElement("p");
      reason.textContent = `Motivo: ${entry.reason}`;
      row.append(reason);
    }
    body.append(row);
  });
  const legacy = Array.isArray(state.schedule.changelog)
    ? state.schedule.changelog
    : [];
  if (legacy.length) {
    const heading = document.createElement("h4");
    heading.className = "font-bold pt-4";
    heading.textContent = "Registros anteriores del cronograma";
    body.append(heading);
    legacy.forEach((entry) => {
      const row = document.createElement("p");
      row.className = "py-2";
      row.style.overflowWrap = "anywhere";
      row.textContent = `${entry.date || "Fecha no registrada"} · ${entry.item || "Cambio"}: ${entry.detail || ""}`;
      body.append(row);
    });
  }
  document.getElementById("modal-changelog").classList.remove("hidden");
};

// Integración multiusuario de pruebas: la configuración se introduce al iniciar sesión.

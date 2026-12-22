"use strict";

// -----------------------------------------------------------------------
// LÓGICA SECUENCIAL DE LOS 40 OBJETIVOS Y BARRA LATERAL IZQUIERDA
// -----------------------------------------------------------------------
function getCompletedObjectivesCount() {
  return FLAT_40_OBJECTIVES.filter(
    (o) => state.objectivesData[o.id] && state.objectivesData[o.id].completed,
  ).length;
}

function getFirstActiveOrLastObjectiveId() {
  const pending = FLAT_40_OBJECTIVES.find(
    (o) =>
      !(state.objectivesData[o.id] && state.objectivesData[o.id].completed),
  );
  return pending ? pending.id : FLAT_40_OBJECTIVES.at(-1)?.id || "EDM01";
}
window.startEvaluation = function () {
  window.navigateToObjective(getFirstActiveOrLastObjectiveId());
};

function getObjectiveStatus(objId) {
  if (!auditSelectedThisSession || !state.sec1Completed || !planExecution())
    return "locked";
  if (state.objectivesData[objId] && state.objectivesData[objId].completed)
    return "completed";
  const idx = FLAT_40_OBJECTIVES.findIndex((o) => o.id === objId);
  if (idx === 0) return "unlocked";
  if (idx > 0) {
    const prevId = FLAT_40_OBJECTIVES[idx - 1].id;
    if (state.objectivesData[prevId] && state.objectivesData[prevId].completed)
      return "unlocked";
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
    if (counterEl)
      counterEl.textContent = FLAT_40_OBJECTIVES.length
        ? `${doneCount}/${FLAT_40_OBJECTIVES.length}`
        : "Pendiente";

    const gkBanner = document.getElementById("gatekeeper-banner");
    const gkIcon = document.getElementById("gatekeeper-icon");
    const gkTitle = document.getElementById("gatekeeper-title");
    const gkText = document.getElementById("gatekeeper-text");

    if (gkBanner && gkIcon && gkTitle && gkText) {
      if (!auditSelectedThisSession) {
        gkBanner.className =
          "p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70";
        gkIcon.className = "fa-solid fa-lock text-amber-600";
        gkTitle.className = "text-amber-800 dark:text-amber-300";
        gkTitle.textContent = "Selecciona una auditoría";
        gkText.className =
          "text-[11px] text-amber-700 dark:text-amber-400 mt-1 leading-relaxed";
        gkText.textContent =
          "Crea una auditoría en Bienvenida o abre una guardada para continuar.";
      } else if (state.sec1Completed && planExecution()) {
        gkBanner.className =
          "p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70";
        gkIcon.className = "fa-solid fa-unlock text-emerald-600";
        gkTitle.className = "text-emerald-800 dark:text-emerald-300";
        gkTitle.textContent =
          currentAudit?.estado === "Finalizada"
            ? "Auditoría finalizada"
            : "Auditoría habilitada";
        gkText.className =
          "text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 leading-relaxed";
        gkText.textContent =
          currentAudit?.estado === "Finalizada"
            ? "Expediente de solo lectura."
            : `Evaluación secuencial activa (${doneCount}/${FLAT_40_OBJECTIVES.length} objetivos completados).`;
      } else if (state.sec1Completed) {
        gkBanner.className =
          "p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70";
        gkIcon.className = "fa-solid fa-file-signature text-indigo-600";
        gkTitle.className = "text-indigo-800 dark:text-indigo-300";
        gkTitle.textContent =
          currentAudit?.estado === "Borrador"
            ? "Planificación pendiente"
            : state.actaSigned
              ? "Auditoría planificada"
              : "Cronograma y firma pendientes";
        gkText.className =
          "text-[11px] text-indigo-700 dark:text-indigo-400 mt-1 leading-relaxed";
        gkText.textContent =
          currentAudit?.estado === "Borrador"
            ? "El administrador debe autorizar la planificación en Auditorías."
            : state.actaSigned
              ? "Acta registrada. El administrador puede iniciar la auditoría desde el cronograma."
              : "Valida el cronograma, descarga el PDF y súbelo firmado antes de iniciar.";
      } else {
        gkBanner.className =
          "p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70";
        gkIcon.className = "fa-solid fa-lock";
        gkTitle.textContent = "Datos institucionales pendientes";
        gkText.textContent =
          "Completa la ficha institucional. El administrador podrá autorizar la planificación del cronograma.";
      }
    }

    // Estilos botones Bloque A
    const btn1 = document.getElementById("nav-btn-sec1");
    const bdg1 = document.getElementById("nav-badge-sec1");
    const btn2 = document.getElementById("nav-btn-sec2");
    const bdg2 = document.getElementById("nav-badge-sec2");
    const btn4 = document.getElementById("nav-btn-sec4");
    const bdg4 = document.getElementById("nav-badge-sec4");

    const activeCls =
      "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition bg-indigo-600 text-white shadow-xs";
    const normalCls =
      "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800";
    const lockedCls =
      "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition text-slate-400 dark:text-slate-500 opacity-75 cursor-not-allowed";

    const btnWelcome = document.getElementById("nav-btn-welcome"),
      bdgWelcome = document.getElementById("nav-badge-welcome");
    if (btnWelcome && bdgWelcome) {
      btnWelcome.className =
        state.activeView === "welcome" ? activeCls : normalCls;
      bdgWelcome.textContent = state.activeView === "welcome" ? "ACTIVA" : "";
      if (state.activeView === "welcome")
        btnWelcome.setAttribute("aria-current", "page");
      else btnWelcome.removeAttribute("aria-current");
    }
    if (btn1 && bdg1) {
      btn1.disabled = !auditSelectedThisSession;
      btn1.className = !auditSelectedThisSession
        ? lockedCls
        : state.activeView === "sec1"
          ? activeCls
          : normalCls;
      bdg1.innerHTML = !auditSelectedThisSession
        ? `<i class="fa-solid fa-lock text-xs"></i>`
        : state.activeView === "sec1"
          ? "ACTIVA"
          : state.sec1Completed
            ? `<i class="fa-solid fa-circle-check text-emerald-500"></i>`
            : "";
    }
    if (btn2 && bdg2) {
      if (
        !auditSelectedThisSession ||
        !state.sec1Completed ||
        currentAudit?.estado === "Borrador"
      ) {
        btn2.className = lockedCls;
        bdg2.innerHTML = `<i class="fa-solid fa-lock text-xs"></i>`;
      } else {
        btn2.className = state.activeView === "sec2" ? activeCls : normalCls;
        bdg2.innerHTML =
          state.activeView === "sec2"
            ? "ACTIVA"
            : planExecution()
              ? `<i class="fa-solid fa-circle-check text-emerald-500"></i>`
              : `<i class="fa-solid fa-unlock text-indigo-500"></i>`;
      }
    }
    const btn3 = document.getElementById("nav-btn-sec3"),
      bdg3 = document.getElementById("nav-badge-sec3");
    if (btn3 && bdg3) {
      btn3.className =
        !auditSelectedThisSession || !state.sec1Completed || !planExecution()
          ? lockedCls
          : state.activeView === "sec3"
            ? activeCls
            : normalCls;
      bdg3.innerHTML =
        state.activeView === "sec3" && auditSelectedThisSession
          ? "ACTIVA"
          : !auditSelectedThisSession ||
              !state.sec1Completed ||
              !planExecution()
            ? `<i class="fa-solid fa-lock text-xs"></i>`
            : "";
    }
    if (btn4 && bdg4) {
      if (
        !auditSelectedThisSession ||
        !state.sec1Completed ||
        !planExecution()
      ) {
        btn4.className = lockedCls;
        bdg4.innerHTML = `<i class="fa-solid fa-lock text-xs"></i>`;
      } else {
        btn4.className = state.activeView === "sec4" ? activeCls : normalCls;
        bdg4.innerHTML =
          state.activeView === "sec4"
            ? "ACTIVA"
            : `<i class="fa-solid fa-chart-pie text-indigo-500"></i>`;
      }
    }

    // Renderizar Acordeones de los 5 Dominios y 40 Objetivos
    const accContainer = document.getElementById("cobit-domains-accordion");
    if (!accContainer) return;

    accContainer.innerHTML = COBIT_DOMAINS.filter(
      (dom) => dom.objectives.length,
    )
      .map((dom) => {
        const isOpen = Boolean(state.openDomains[dom.code]);
        const domDone = dom.objectives.filter(
          (o) =>
            state.objectivesData[o.id] && state.objectivesData[o.id].completed,
        ).length;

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

                ${
                  isOpen
                    ? `
                  <div class="px-2.5 pb-2.5 pt-1 space-y-1.5 border-t border-slate-200/70 dark:border-slate-800">
                    <p class="text-[10px] text-slate-500 dark:text-slate-400 leading-snug px-1 py-1">${dom.description}</p>
                    ${dom.objectives
                      .map((obj) => {
                        const st = getObjectiveStatus(obj.id);
                        const isCurrent =
                          state.activeView === "obj" &&
                          state.activeObjectiveId === obj.id;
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
                      })
                      .join("")}
                  </div>
                `
                    : ""
                }
              </div>
            `;
      })
      .join("");
  } catch (err) {
    console.error(err);
  }
}

// -----------------------------------------------------------------------
// VISTA DEDICADA PARA CADA UNO DE LOS 40 OBJETIVOS (PLANTILLA PROPIA + EVIDENCIAS/ENLACES)
// -----------------------------------------------------------------------
function objectiveEscape(value) {
  return String(value == null ? "" : value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function objectiveSafeUrl(value) {
  try {
    const parsed = new URL(String(value || ""));
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.href
      : "";
  } catch (_) {
    return "";
  }
}
function practiceHelp(practice, meta) {
  const name = practice.replace(/^\S+\s+/, ""),
    v = name.toLowerCase();
  let prompt =
    "Comprueba cómo se realiza y quién es responsable de esta actividad";
  if (/evalu|analiz|valor/.test(v))
    prompt =
      "Revisa los criterios utilizados, los resultados del análisis y quién los aprueba";
  else if (/monitore|supervis|medir|medici/.test(v))
    prompt =
      "Revisa indicadores, reportes periódicos y cómo se actúa ante desviaciones";
  else if (/defin|establec|planific|diseñ/.test(v))
    prompt =
      "Revisa si existe una definición o plan vigente, con responsables y aprobación";
  else if (/implement|ejecut|gestion|administr/.test(v))
    prompt =
      "Revisa los procedimientos y registros que demuestren que la actividad se ejecuta";
  else if (/comunic|inform|report/.test(v))
    prompt =
      "Revisa qué se comunica, a quién, con qué frecuencia y qué registros quedan";
  return `${prompt} para «${name}». Referencias posibles para este objetivo: ${meta.expectedArtifacts}.`;
}
function objectiveSuggestedStatus(values) {
  if (!values.length || values.some((v) => !v)) return "";
  const applicable = values.filter((v) => v !== "N/A");
  if (!applicable.length) return "No Aplica Justificado";
  if (applicable.every((v) => v === "Cumple")) return "Cumple Totalmente";
  if (applicable.every((v) => v === "No Cumple"))
    return "No Cumple / Brecha Crítica";
  return "Cumple Parcialmente";
}
function objectiveStatusLabel(value) {
  return value === "No Cumple / Brecha Crítica"
    ? "No cumple"
    : value === "No Aplica Justificado"
      ? "No aplica"
      : value;
}

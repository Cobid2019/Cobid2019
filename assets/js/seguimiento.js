"use strict";
function trackingCategory(data) {
  if (!data || !data.completed) return "pending";
  if (data.compliance === "Cumple Totalmente") return "ok";
  if (data.compliance === "Cumple Parcialmente") return "partial";
  if (data.compliance === "No Cumple / Brecha Crítica") return "no";
  if (data.compliance === "No Aplica Justificado") return "na";
  return "other";
}
function renderObjectiveTracking() {
  const root = document.getElementById("objective-tracking");
  if (!root) return;
  const objectives = FLAT_40_OBJECTIVES.map((meta) => ({
    meta,
    data: state.objectivesData[meta.id],
    category: trackingCategory(state.objectivesData[meta.id]),
  }));
  const counts = { ok: 0, partial: 0, no: 0, na: 0, other: 0, pending: 0 };
  objectives.forEach((o) => counts[o.category]++);
  const total = objectives.length,
    done = total - counts.pending,
    pct = total ? Math.round((done / total) * 1000) / 10 : 0,
    formatPct = Number.isInteger(pct)
      ? String(pct)
      : pct.toFixed(1).replace(".", ",");
  document.getElementById("tracking-percent").textContent = formatPct + " %";
  document.getElementById("tracking-progress").textContent =
    `${done} de ${total}`;
  document.getElementById("tracking-pending").textContent =
    `${counts.pending} ${counts.pending === 1 ? "pendiente" : "pendientes"}`;
  const segments = [];
  let position = 0;
  trackingCategories.forEach((c) => {
    const start = position;
    position += total ? (counts[c.key] / total) * 100 : 0;
    if (counts[c.key]) segments.push(`${c.color} ${start}% ${position}%`);
  });
  const donut = document.getElementById("tracking-donut");
  donut.style.background = segments.length
    ? `conic-gradient(${segments.join(", ")})`
    : "var(--tr-pending)";
  donut.setAttribute(
    "aria-label",
    `${done} de ${total} objetivos evaluados. ` +
      trackingCategories
        .filter((c) => counts[c.key])
        .map((c) => `${c.label}: ${counts[c.key]}`)
        .join(", ") +
      ".",
  );
  const filters = document.getElementById("tracking-filters");
  filters.replaceChildren();
  trackingCategories
    .filter((c) => c.key !== "other" || counts.other > 0)
    .forEach((category) => {
      const btn = document.createElement("button"),
        line = document.createElement("span"),
        dot = document.createElement("span"),
        label = document.createElement("span"),
        count = document.createElement("span");
      btn.type = "button";
      btn.className = "tracking-filter";
      btn.style.setProperty("--tr-color", category.color);
      btn.dataset.trackingFilter = category.key;
      btn.setAttribute(
        "aria-pressed",
        trackingFilter === category.key ? "true" : "false",
      );
      line.className = "tracking-filter-line";
      dot.className = "tracking-dot";
      dot.setAttribute("aria-hidden", "true");
      label.textContent = category.label;
      line.append(dot, label);
      count.className = "tracking-filter-count";
      count.textContent = counts[category.key];
      btn.append(line, count);
      btn.setAttribute(
        "aria-label",
        `${category.label}: ${counts[category.key]} objetivos`,
      );
      btn.addEventListener("click", () => {
        trackingFilter = category.key;
        trackingListOpen = true;
        renderObjectiveTracking();
        document
          .querySelector(`[data-tracking-filter="${category.key}"]`)
          ?.focus({ preventScroll: true });
      });
      filters.append(btn);
    });
  const results = document.getElementById("tracking-results"),
    toggle = document.getElementById("tracking-toggle-list");
  results.hidden = !trackingListOpen;
  toggle.textContent = trackingListOpen
    ? "Ocultar listado"
    : "Ver listado de objetivos";
  toggle.setAttribute("aria-expanded", trackingListOpen ? "true" : "false");
  const selected = trackingCategories.find((c) => c.key === trackingFilter);
  document.getElementById("tracking-list-title").textContent = selected
    ? `${selected.label} · ${counts[selected.key]}`
    : `Todos los objetivos · ${total}`;
  const list = document.getElementById("tracking-list");
  list.replaceChildren();
  const shown = objectives.filter(
    (o) => trackingFilter === "all" || o.category === trackingFilter,
  );
  if (!shown.length) {
    const empty = document.createElement("p");
    empty.className = "tracking-empty";
    empty.textContent = "No hay objetivos en esta categoría.";
    list.append(empty);
    return;
  }
  shown.forEach((o) => {
    const category = trackingCategories.find((c) => c.key === o.category),
      btn = document.createElement("button"),
      dot = document.createElement("span"),
      body = document.createElement("span"),
      code = document.createElement("span"),
      name = document.createElement("span"),
      status = document.createElement("span"),
      locked = getObjectiveStatus(o.meta.id) === "locked";
    btn.type = "button";
    btn.className = "tracking-objective";
    btn.dataset.trackingObjective = o.meta.id;
    btn.style.setProperty("--tr-color", category.color);
    btn.disabled = locked;
    btn.title = locked
      ? "Este objetivo todavía está bloqueado."
      : "Abrir ficha del objetivo";
    dot.className = "tracking-dot";
    dot.setAttribute("aria-hidden", "true");
    code.className = "tracking-objective-code";
    code.textContent = o.meta.id;
    name.className = "tracking-objective-name";
    name.textContent = o.meta.name;
    body.append(code, name);
    status.className = "tracking-objective-status";
    status.textContent = category.label;
    btn.append(dot, body, status);
    btn.addEventListener("click", () => window.navigateToObjective(o.meta.id));
    list.append(btn);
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
      const missingWeeks = validity.weeksStatus.filter((w) => w.count === 0);
      covBanner.className =
        missingWeeks.length > 0
          ? "p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex flex-wrap items-center gap-2"
          : "p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex flex-wrap items-center gap-2";

      covBanner.innerHTML = `
              <span class="font-bold"><i class="fa-solid ${missingWeeks.length > 0 ? "fa-calendar-xmark" : "fa-calendar-check"} mr-1"></i> Cobertura Semanal:</span>
              ${validity.weeksStatus
                .map(
                  (w) => `
                <span class="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold ${w.count > 0 ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}">
                  Sem ${w.num}: ${w.count} act.
                </span>
              `,
                )
                .join("")}
            `;
    }
  }

  const cols = ["Por Hacer", "En Progreso", "En Revisión", "Completado"];
  const colIcons = {
    "Por Hacer": "fa-regular fa-circle text-slate-400",
    "En Progreso": "fa-solid fa-spinner text-indigo-500",
    "En Revisión": "fa-solid fa-clock text-amber-500",
    Completado: "fa-solid fa-circle-check text-emerald-500",
  };
  const phaseBadges = [
    "bg-indigo-600",
    "bg-sky-600",
    "bg-emerald-600",
    "bg-amber-600",
    "bg-purple-600",
    "bg-rose-600",
  ];

  document.getElementById("jira-board-columns").innerHTML =
    state.schedule.phases
      .map((ph, pIdx) => {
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
                ${cols
                  .map((col) => {
                    const items = state.schedule.activities.filter(
                      (a) => Number(a.phaseIdx) === pIdx && a.status === col,
                    );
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
                        ${
                          items.length === 0
                            ? `<p class="text-[10px] text-slate-400 text-center py-4 select-none">Arrastre una actividad aquí</p>`
                            : items
                                .map(
                                  (act) => `
                          <div
                            draggable="true"
                            data-actividad="${objectiveEscape(act.id)}"
                            ondragstart="window.onScrumDragStart(event, this.dataset.actividad)"
                            class="cursor-grab active:cursor-grabbing p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-indigo-400 space-y-1.5 transition"
                          >
                            <div class="flex items-start justify-between gap-2">
                              <span class="text-[10px] font-mono text-slate-400 flex items-center gap-1"><i class="fa-solid fa-grip-vertical"></i> ${objectiveEscape(act.priority)}</span>
                            </div>
                            <p class="text-xs font-semibold leading-snug">${objectiveEscape(act.name)}</p>
                            <div class="text-[10px] font-mono text-slate-500">${objectiveEscape(act.start)} → ${objectiveEscape(act.end)}</div>
                            <label class="text-[10px] font-semibold">Estado <select aria-label="Cambiar estado de la actividad" class="text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" data-actividad="${objectiveEscape(act.id)}" onchange="window.setScrumStatus(this.dataset.actividad,this.value)">${cols.map((option) => `<option value="${objectiveEscape(option)}" ${act.status === option ? "selected" : ""}>${objectiveEscape(option)}</option>`).join("")}</select></label>
                          </div>
                        `,
                                )
                                .join("")
                        }
                      </div>
                    </div>
                  `;
                  })
                  .join("")}
              </div>
            </div>
          `;
      })
      .join("");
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
  if (zone)
    zone.classList.add(
      "border-indigo-500",
      "bg-indigo-50/40",
      "dark:bg-indigo-950/30",
    );
};

window.onScrumDragLeave = function (e) {
  const zone = e.currentTarget;
  if (zone)
    zone.classList.remove(
      "border-indigo-500",
      "bg-indigo-50/40",
      "dark:bg-indigo-950/30",
    );
};

window.onScrumDrop = async function (e, targetPhaseIdx, targetStatus) {
  e.preventDefault();
  if (!currentAudit || !planExecution()) {
    toast("Sube el acta firmada antes de cambiar estados.", "warning");
    return;
  }
  try {
    await rbRequirePlan(currentAudit.id);
  } catch (err) {
    toast(err.message, "error");
    return;
  }
  const zone = e.currentTarget;
  if (zone)
    zone.classList.remove(
      "border-indigo-500",
      "bg-indigo-50/40",
      "dark:bg-indigo-950/30",
    );

  const actId =
    draggedActivityId ||
    (e.dataTransfer ? e.dataTransfer.getData("text/plain") : null);
  draggedActivityId = null;
  if (!actId) return;

  const idx = state.schedule.activities.findIndex((a) => a.id === actId);
  if (idx === -1) return;

  const act = state.schedule.activities[idx];
  const targetPhase = state.schedule.phases[targetPhaseIdx];
  if (!targetPhase) return;

  const oldPhaseIdx = Number(act.phaseIdx);
  const oldStatus = act.status;
  if (oldPhaseIdx !== targetPhaseIdx) {
    toast(
      "La fase se modifica desde Cronograma y Gantt; aquí puedes actualizar el estado.",
      "warning",
    );
    return;
  }
  if (oldPhaseIdx === targetPhaseIdx && oldStatus === targetStatus) return;

  const reason = await askChangeReason(
    "Cambiar estado de actividad",
    "Indica por qué se actualiza el estado de seguimiento.",
  );
  if (!reason) {
    renderSection2();
    return;
  }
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
    detail: `Fase ${oldPhaseIdx + 1} (${oldStatus}) → Fase ${targetPhaseIdx + 1} (${targetStatus})`,
  });

  persistState(false);
  renderSection2();
  toast(
    `Actividad movida a Fase ${targetPhaseIdx + 1} · ${targetStatus}.`,
    "info",
  );
};

window.setScrumStatus = async function (id, status) {
  if (!currentAudit || !planExecution()) {
    toast("Sube el acta firmada antes de cambiar estados.", "warning");
    return;
  }
  try {
    await rbRequirePlan(currentAudit.id);
  } catch (err) {
    toast(err.message, "error");
    return;
  }
  const act = state.schedule.activities.find((a) => a.id === id);
  if (
    !act ||
    !["Por Hacer", "En Progreso", "En Revisión", "Completado"].includes(
      status,
    ) ||
    act.status === status
  )
    return;
  const reason = await askChangeReason(
    "Cambiar estado de actividad",
    "Indica el motivo de la actualización.",
  );
  if (!reason) {
    renderSection2();
    return;
  }
  auditChangeReason = reason;
  const previous = act.status;
  act.status = status;
  state.schedule.changelog.unshift({
    date: new Date().toLocaleString("es-EC"),
    item: `Seguimiento: ${act.name}`,
    detail: `${previous} → ${status}`,
  });
  persistState(false);
  renderSection2();
  toast(`Estado actualizado: ${status}.`, "success");
};

function renderDynamicGantt() {
  const wrap = document.getElementById("gantt-wrapper");
  const legend = document.getElementById("gantt-legend-bar");
  const allDays = getBusinessDaysList(
    state.schedule.globalStart,
    state.schedule.globalEnd,
  );

  if (allDays.length === 0) {
    wrap.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">Defina el período de auditoría para visualizar el Diagrama de Gantt.</div>`;
    return;
  }

  const weeks = calendarWeeks(allDays),
    totalWeeks = weeks.length;
  const phaseColors = [
    {
      bar: "bg-indigo-600",
      soft: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300",
    },
    {
      bar: "bg-sky-600",
      soft: "bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300",
    },
    {
      bar: "bg-emerald-600",
      soft: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300",
    },
    {
      bar: "bg-amber-600",
      soft: "bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300",
    },
    {
      bar: "bg-purple-600",
      soft: "bg-purple-50 dark:bg-purple-950/50 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300",
    },
    {
      bar: "bg-rose-600",
      soft: "bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300",
    },
  ];

  if (legend) {
    legend.innerHTML = `
            <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono">${totalWeeks} Semana(s) · ${allDays.length} Días Hábiles</span>
            ${state.schedule.phases
              .map(
                (p, i) => `
              <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded ${phaseColors[i % phaseColors.length].bar}"></span> Fase ${i + 1}</span>
            `,
              )
              .join("")}
          `;
  }

  const dayWidth = totalWeeks <= 3 ? 38 : totalWeeks <= 6 ? 28 : 22;
  const timelineWidth = allDays.length * dayWidth;
  const dayNames = ["D", "L", "M", "X", "J", "V", "S"];

  const weekBoundaries = weeks.map(
    (w, i) =>
      weeks.slice(0, i + 1).reduce((n, x) => n + x.days.length, 0) * dayWidth,
  );
  const weekLines = weekBoundaries
    .map(
      (x) =>
        '<span aria-hidden="true" style="position:absolute;left:' +
        x +
        'px;top:0;bottom:0;border-left:1px solid #94a3b840;pointer-events:none"></span>',
    )
    .join("");

  let html = `
          <div style="width: ${250 + timelineWidth}px;">
            <div class="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/90">
              <div class="w-[250px] shrink-0 px-4 py-3 border-r border-slate-200 dark:border-slate-700 flex flex-col justify-center">
                <span class="text-xs font-extrabold uppercase tracking-wider">Fases y Actividades</span>
                <span class="text-[10px] text-slate-400">Escala proporcional en días hábiles</span>
              </div>
              <div class="flex flex-1">
                ${weeks
                  .map(
                    (w, wIdx) => `
                  <div style="width: ${w.days.length * dayWidth}px;" class="shrink-0 border-r-2 border-slate-300 dark:border-slate-700 ${wIdx % 2 === 1 ? "bg-slate-200/40 dark:bg-slate-900/40" : ""}">
                    <div class="gantt-week-head text-center border-b border-slate-200 dark:border-slate-700" title="Semana ${w.num} · ${w.range}">
                      <span class="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 block">${w.days.length >= 4 ? "Semana " : "S"}${w.num}</span>
                      ${w.days.length >= 3 ? '<span class="text-[9px] font-mono text-slate-500">' + w.range + "</span>" : ""}
                    </div>
                    <div class="flex">
                      ${w.days
                        .map((dIso) => {
                          const dt = parseLocalISO(dIso);
                          return `<div style="width: ${dayWidth}px;" title="${dIso}" class="py-1 text-center text-[10px] font-mono text-slate-600 dark:text-slate-300 border-r border-slate-200/70 dark:border-slate-800 last:border-r-0">${dayNames[dt.getDay()]}<br><span class="text-[9px] text-slate-400">${dIso.slice(8)}</span></div>`;
                        })
                        .join("")}
                    </div>
                  </div>
                `,
                  )
                  .join("")}
              </div>
            </div>

            <div class="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
        `;

  state.schedule.phases.forEach((p, idx) => {
    const pal = phaseColors[idx % phaseColors.length];
    const sIdx = allDays.indexOf(p.start),
      eIdx = allDays.indexOf(p.end);
    const pDays = sIdx >= 0 && eIdx >= sIdx ? eIdx - sIdx + 1 : 0;
    const leftPx = sIdx * dayWidth + 4;
    const widthPx = Math.max(dayWidth - 8, pDays * dayWidth - 8);

    html += `
            <div class="flex items-stretch min-h-[56px] hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
              <div class="w-[250px] shrink-0 px-4 py-2.5 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-center">
                <div class="flex items-center gap-1.5">
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white ${pal.bar}">FASE ${idx + 1}</span>
                  <span class="text-xs font-bold truncate" title="${rbEscape(p.name)}">${rbEscape(p.name)}</span>
                </div>
                <span class="text-[10px] font-mono text-slate-400 mt-0.5">${p.start} → ${p.end} (${pDays ? pDays + "d" : "fechas fuera de rango"})</span>
              </div>
              <div class="relative flex-1 flex items-center">${weekLines}
                <div style="left: ${leftPx}px; width: ${widthPx}px;${pDays ? "" : "display:none;"}" title="FASE ${idx + 1}: ${rbEscape(p.name)}" class="absolute h-8 rounded-lg ${pal.bar} text-white px-3 flex items-center justify-between gap-2 shadow-xs">
                  <span class="text-[11px] font-bold truncate">${rbEscape(p.name)}</span>
                  <span class="text-[10px] font-mono bg-black/20 px-1.5 py-0.5 rounded shrink-0">${pDays}d</span>
                </div>
              </div>
            </div>
          `;

    const phaseActs = state.schedule.activities.filter(
      (a) => Number(a.phaseIdx) === idx,
    );
    phaseActs.forEach((act) => {
      const aS = allDays.indexOf(act.start),
        aE = allDays.indexOf(act.end);
      const aDays = aS >= 0 && aE >= aS ? aE - aS + 1 : 0;
      const aLeft = aS * dayWidth + 6;
      const aWidth = Math.max(dayWidth - 12, aDays * dayWidth - 12);

      html += `
              <div class="flex items-stretch min-h-[42px] bg-slate-50/50 dark:bg-slate-950/40">
                <div class="w-[250px] shrink-0 pl-8 pr-3 py-1.5 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-center">
                  <span class="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate" title="${rbEscape(act.name)}">↳ ${rbEscape(act.name)}</span>
                  <span class="text-[9px] font-mono text-slate-400">${rbEscape((act.start || "").slice(5))} → ${rbEscape((act.end || "").slice(5))} · ${rbEscape(act.status)}</span>
                </div>
                <div class="relative flex-1 flex items-center">${weekLines}
                  <div style="left: ${aLeft}px; width: ${aWidth}px;${aDays ? "" : "display:none;"}" title="${rbEscape(act.name)}" class="absolute h-6 rounded-md border ${pal.soft} px-2.5 flex items-center text-[10px] font-semibold truncate">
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

let fixedActivityPhase = null,
  allowActivityStatusEdit = false;
window.openActivityModal = async function (
  editId,
  defaultPhaseIdx = 0,
  lockPhase = false,
) {
  if (
    !rbManager() ||
    !currentAudit ||
    !state.sec1Completed ||
    !currentAudit.auditor_id
  ) {
    toast("Completa primero los Datos Institucionales.", "warning");
    return;
  }
  try {
    const team = await rbQuery(
      rbClient
        .from("equipo_auditoria")
        .select("ayudante_id")
        .eq("auditoria_id", currentAudit.id),
    );
    const people = await rbQuery(
      rbClient.from("perfiles").select("id,nombre,rol,activo"),
    );
    const current = state.schedule.activities.find((a) => a.id === editId);
    rbEl("act-helper").innerHTML =
      '<option value="">Sin asignar</option>' +
      rbPersonOptions(
        people.filter(
          (p) =>
            p.rol === "ayudante" &&
            (p.activo || p.id === current?.assignee) &&
            team.some((t) => t.ayudante_id === p.id),
        ),
      );
    rbEl("act-helper").value = current?.assignee || "";
    rbEl("act-desc").value = current?.description || "";
    rbEl("act-place").value = current?.place || currentAudit.lugar || "";
  } catch (e) {
    toast(e.message, "error");
    return;
  }
  if (state.activeView === "sec3") {
    toast(
      "Agrega o edita las actividades desde Cronograma y Gantt.",
      "warning",
    );
    return;
  }
  const modal = document.getElementById("modal-activity");
  const title = document.getElementById("modal-act-title");
  const reasonWrap = document.getElementById("act-reason-wrap");
  const reasonInp = document.getElementById("act-reason");
  const phaseSel = document.getElementById("act-phase");
  const deleteButton = document.getElementById("act-delete-btn");
  deleteButton.classList.toggle("hidden", !editId);
  deleteButton.onclick = async () => {
    if (editId && (await window.deleteActivityById(editId)))
      window.closeAllModals();
  };
  const statusSel = document.getElementById("act-status"),
    statusNote = document.getElementById("act-status-note");
  allowActivityStatusEdit = !!editId && state.activeView === "sec3";
  statusSel.disabled = !allowActivityStatusEdit;
  statusNote.classList.toggle("hidden", allowActivityStatusEdit);
  statusNote.textContent = editId
    ? "Cambia el estado desde Seguimiento (Scrum)."
    : "Las actividades nuevas empiezan en Por hacer. Actualiza su estado en Seguimiento (Scrum).";
  fixedActivityPhase = !editId && lockPhase ? defaultPhaseIdx : null;
  phaseSel.disabled = fixedActivityPhase !== null;
  document
    .getElementById("act-phase-locked-note")
    .classList.toggle("hidden", fixedActivityPhase === null);

  phaseSel.innerHTML = state.schedule.phases
    .map(
      (p, idx) =>
        `<option value="${idx}">Fase ${idx + 1}: ${objectiveEscape(p.name)} (${objectiveEscape(p.start)} al ${objectiveEscape(p.end)})</option>`,
    )
    .join("");

  document.getElementById("act-start").min = state.schedule.globalStart;
  document.getElementById("act-start").max = state.schedule.globalEnd;
  document.getElementById("act-end").min = state.schedule.globalStart;
  document.getElementById("act-end").max = editId
    ? addCalendarMonths(state.schedule.globalEnd, 12)
    : state.schedule.globalEnd;

  if (editId) {
    const act = state.schedule.activities.find((a) => a.id === editId);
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
    const targetPh = state.schedule.phases[safeIdx] || {
      start: state.schedule.globalStart,
      end: state.schedule.globalEnd,
    };
    title.textContent = "Registrar Actividad en Cronograma";
    document.getElementById("act-edit-id").value = "";
    document.getElementById("act-name").value = "";
    phaseSel.value = safeIdx;
    document.getElementById("act-status").value = "Por Hacer";
    document.getElementById("act-start").value =
      targetPh.start || state.schedule.globalStart;
    document.getElementById("act-end").value =
      targetPh.end || state.schedule.globalEnd;
    document.getElementById("act-priority").value = "Media";
    reasonWrap.classList.add("hidden");
    reasonInp.required = false;
  }
  rbModalDraftId =
    currentAudit.id + ":" + (editId || "new:" + (fixedActivityPhase ?? "any"));
  const draft = rbDraftRead("activity", rbModalDraftId);
  if (draft) {
    const values = { ...draft.values };
    if (fixedActivityPhase !== null) delete values["act-phase"];
    rbRestoreFields(values);
  }
  modal.classList.remove("hidden");
  planDates("act", currentAudit);
};

async function handleSaveActivity(e) {
  e.preventDefault();
  if (!state.sec1Completed || !currentAudit?.auditor_id) {
    toast("Completa primero los Datos Institucionales.", "warning");
    return;
  }
  const editId = document.getElementById("act-edit-id").value;
  const name = document.getElementById("act-name").value.trim();
  const phaseIdx =
    fixedActivityPhase !== null
      ? fixedActivityPhase
      : Number(document.getElementById("act-phase").value);
  const currentActivity = editId
    ? state.schedule.activities.find((a) => a.id === editId)
    : null;
  const status = !editId
    ? "Por Hacer"
    : allowActivityStatusEdit
      ? document.getElementById("act-status").value
      : currentActivity
        ? currentActivity.status
        : "Por Hacer";
  const start = document.getElementById("act-start").value;
  const end = document.getElementById("act-end").value;
  const priority = document.getElementById("act-priority").value;
  const assignee = rbVal("act-helper") || null,
    description = rbVal("act-desc"),
    place = rbVal("act-place");
  let reason = "",
    planChanged = true;
  if (currentActivity) {
    planChanged =
      currentActivity.name !== name ||
      currentActivity.start !== start ||
      currentActivity.end !== end ||
      Number(currentActivity.phaseIdx) !== phaseIdx ||
      (currentActivity.assignee || null) !== assignee ||
      (currentActivity.description || "") !== description ||
      (currentActivity.place || "") !== place ||
      currentActivity.priority !== priority;
    if (planChanged && currentActivity.status !== status) {
      toast(
        "Guarda primero el cambio de planificación y vuelve a firmar antes de cambiar el estado.",
        "warning",
      );
      return;
    }
  }
  const targetPh = state.schedule.phases[phaseIdx];
  if (
    currentActivity &&
    end > currentActivity.end &&
    targetPh &&
    (end > targetPh.end || end > state.schedule.globalEnd)
  ) {
    if (!isBusinessDay(end))
      return toast("Elige una fecha final hábil.", "warning");
    if (currentActivity.status === "Completado")
      return toast("La actividad ya se completó.", "warning");
    if (
      currentActivity.start !== start ||
      (currentActivity.assignee || null) !== assignee ||
      Number(currentActivity.phaseIdx) !== phaseIdx
    )
      return toast(
        "Guarda primero el cambio de inicio, fase o ayudante. La solicitud solo modifica el fin.",
        "warning",
      );
    try {
      if (!(await rbFlushSave())) return;
      if (
        await planRequest(
          currentAudit,
          { id: editId, fecha_fin: currentActivity.end },
          end,
        )
      ) {
        if (rbModalDraftId) rbDraftClear("activity", rbModalDraftId);
        rbModalDraftId = null;
        window.closeAllModals();
        await rbShowDashboard("plazos");
      }
    } catch (err) {
      toast(err.message, "error");
    }
    return;
  }
  if (!name || !start || !end || !targetPh) {
    toast("Complete los campos obligatorios.", "error");
    return;
  }
  if (
    !isBusinessDay(start) ||
    !isBusinessDay(end) ||
    end < start ||
    start < state.schedule.globalStart ||
    end > state.schedule.globalEnd
  ) {
    toast(
      "Las fechas de la actividad deben ser días hábiles dentro del período de auditoría.",
      "error",
    );
    return;
  }
  if (start < targetPh.start || end > targetPh.end) {
    toast(
      `Las fechas de la actividad deben estar dentro de Fase ${phaseIdx + 1} (${targetPh.start} al ${targetPh.end}).`,
      "error",
    );
    return;
  }

  if (status !== "Completado") {
    try {
      await planCheck(
        currentAudit.id,
        assignee,
        start,
        end,
        currentAudit.estado,
      );
    } catch (err) {
      toast(err.message, "error");
      return;
    }
  }
  if (!editId) {
    state.schedule.activities.push({
      id: rbUuid(),
      name,
      phaseIdx,
      status,
      start,
      end,
      priority,
      assignee,
      description,
      place,
    });
  } else {
    const idx = state.schedule.activities.findIndex((a) => a.id === editId);
    if (idx !== -1) {
      const old = state.schedule.activities[idx];
      if (
        old.name === name &&
        Number(old.phaseIdx) === phaseIdx &&
        old.start === start &&
        old.end === end &&
        old.priority === priority &&
        old.status === status &&
        (old.assignee || null) === assignee &&
        (old.description || "") === description &&
        (old.place || "") === place
      ) {
        if (rbModalDraftId) rbDraftClear("activity", rbModalDraftId);
        rbModalDraftId = null;
        window.closeAllModals();
        return;
      }
      reason =
        end > old.end
          ? (await planReason(old.end, end))?.motivo
          : await askChangeReason(
              "Modificar actividad",
              "Indica por qué se cambia la actividad o sus fechas.",
            );
      if (!reason) return;
      auditChangeReason = reason;
      state.schedule.changelog.unshift({
        date: new Date().toLocaleString("es-EC"),
        item: `Actividad: ${name}`,
        detail: `${old.start}..${old.end} → ${start}..${end} | Motivo: ${reason}`,
      });
      state.schedule.activities[idx] = {
        ...old,
        motivo: reason,
        name,
        phaseIdx,
        status,
        start,
        end,
        priority,
        assignee,
        description,
        place,
      };
    }
  }

  if (planChanged) invalidateScheduleWorkflow();
  persistState(false);
  if (!(await rbFlushSave())) return;
  toast(
    editId ? "Actividad actualizada." : "Actividad agregada al cronograma.",
    "success",
  );
  if (rbModalDraftId) rbDraftClear("activity", rbModalDraftId);
  rbModalDraftId = null;
  window.closeAllModals();
  renderSection2();
}

window.deleteActivityById = async function (id) {
  if (!state.schedule.activities.some((a) => a.id === id)) return false;
  const reason = await askChangeReason(
    "Eliminar actividad",
    "Indica por qué se elimina del cronograma.",
  );
  if (!reason) return false;
  auditChangeReason = reason;
  state.schedule.activities = state.schedule.activities.filter(
    (a) => a.id !== id,
  );
  invalidateScheduleWorkflow();
  persistState(false);
  renderSection2();
  toast("Actividad eliminada.", "info");
  return true;
};

window.openChangelogModal = function () {
  const body = document.getElementById("changelog-list-body");
  body.innerHTML =
    state.schedule.changelog.length === 0
      ? `<p class="py-6 text-center text-slate-400">No se han registrado modificaciones en el cronograma.</p>`
      : state.schedule.changelog
          .map(
            (c) => `
            <div class="py-2.5">
              <div class="flex justify-between font-bold">
                <span class="text-indigo-600 dark:text-indigo-400">${objectiveEscape(c.item)}</span>
                <span class="font-mono text-[10px] text-slate-400">${objectiveEscape(c.date)}</span>
              </div>
              <p class="text-slate-600 dark:text-slate-300 mt-0.5">${objectiveEscape(c.detail)}</p>
            </div>
          `,
          )
          .join("");
  document.getElementById("modal-changelog").classList.remove("hidden");
};

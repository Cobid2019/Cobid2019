"use strict";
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
    const endIdx =
      i === count - 1
        ? days.length - 1
        : Math.min(days.length - 1, cursor + chunk - 1);
    const pEnd = days[endIdx];
    state.schedule.phases[i].code = `FASE ${i + 1}`;
    state.schedule.phases[i].start = pStart;
    state.schedule.phases[i].end = pEnd;
    cursor = Math.min(days.length - 1, endIdx + 1);
  }
}

window.addCustomPhase = async function () {
  const reason = await askChangeReason(
    "Agregar fase",
    "Indica por qué se agrega una fase al cronograma.",
  );
  if (!reason) return;
  auditChangeReason = reason;
  const nextNum = state.schedule.phases.length + 1;
  const lastPhase = state.schedule.phases[state.schedule.phases.length - 1];
  let defStart = state.schedule.globalStart;
  if (lastPhase && lastPhase.end < state.schedule.globalEnd) {
    defStart = addBusinessDays(lastPhase.end, 1);
    if (defStart > state.schedule.globalEnd)
      defStart = state.schedule.globalEnd;
  }
  state.schedule.phases.push({
    id: "PH-" + Date.now(),
    code: `FASE ${nextNum}`,
    name: `Fase ${nextNum}: Nueva Fase de Auditoría`,
    start: defStart,
    end: state.schedule.globalEnd,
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
  const reason = await askChangeReason(
    "Eliminar fase",
    "Se eliminarán también las actividades de esta fase. Indica el motivo.",
  );
  if (!reason) return;
  auditChangeReason = reason;
  state.schedule.phases.splice(idx, 1);
  state.schedule.phases.forEach((p, i) => {
    p.code = `FASE ${i + 1}`;
  });
  state.schedule.activities = state.schedule.activities
    .filter((a) => Number(a.phaseIdx) !== idx)
    .map((a) => ({
      ...a,
      motivo: reason,
      phaseIdx:
        Number(a.phaseIdx) > idx ? Number(a.phaseIdx) - 1 : Number(a.phaseIdx),
    }));
  invalidateScheduleWorkflow();
  persistState(false);
  renderSection2();
  toast("Fase eliminada del cronograma.", "info");
};

window.updatePhaseNameInline = async function (idx, val) {
  const phase = state.schedule.phases[idx];
  if (!phase || phase.name === val.trim()) return;
  if (!val.trim()) {
    renderSection2();
    toast("El nombre de la fase es obligatorio.", "error");
    return;
  }
  const reason = await askChangeReason(
    "Cambiar nombre de fase",
    "Indica el motivo de la modificación.",
  );
  if (!reason) {
    renderSection2();
    return;
  }
  auditChangeReason = reason;
  phase.name = val.trim();
  invalidateScheduleWorkflow();
  persistState(false);
  renderSection2();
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
  if (
    sInp > addCalendarMonths(today, 12) ||
    eInp > addCalendarMonths(sInp, 12)
  ) {
    errEl.textContent =
      "El inicio debe estar dentro del próximo año y el fin dentro de un año desde el inicio.";
    errEl.classList.remove("hidden");
    return;
  }
  if (!isBusinessDay(sInp) || !isBusinessDay(eInp)) {
    errEl.textContent =
      "Las fechas deben corresponder a días hábiles (Lunes a Viernes, sin feriados).";
    errEl.classList.remove("hidden");
    return;
  }
  if (currentAudit.estado === "En progreso" && eInp > currentAudit.fecha_fin) {
    try {
      if (
        (await rbFlushSave()) &&
        (await planRequest(currentAudit, null, eInp))
      )
        await rbShowDashboard("plazos");
    } catch (e) {
      toast(e.message, "error");
    }
    return;
  }
  if (state.schedule.activities.some((a) => a.start < sInp || a.end > eInp)) {
    errEl.textContent =
      "Reprograma primero las actividades que quedan fuera del período.";
    errEl.classList.remove("hidden");
    return;
  }
  const bDays = getBusinessDaysList(sInp, eInp);
  if (bDays.length < 10 || bDays.length > 260) {
    errEl.textContent = `Período fuera de rango (${bDays.length} días hábiles). Debe estar entre 10 y 260 días hábiles.`;
    errEl.classList.remove("hidden");
    return;
  }

  if (sInp === state.schedule.globalStart && eInp === state.schedule.globalEnd)
    return;
  const reason = await askChangeReason(
    "Cambiar período de auditoría",
    "Las fases se redistribuirán y el cronograma deberá validarse de nuevo.",
  );
  if (!reason) {
    renderSection2();
    return;
  }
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
      detail: `${prevSpan} → ${sInp} al ${eInp} (${bDays.length} días hábiles)`,
    });
  }

  persistState(false);
  renderSection2();
  toast(
    `Período actualizado (${bDays.length} días hábiles). Vuelva a validar el cronograma.`,
    "info",
  );
};

async function handlePhaseDateChange(phaseIdx, field, newVal) {
  if (!state.sec1Completed || !currentAudit?.auditor_id) {
    toast("Completa primero los Datos Institucionales.", "warning");
    return;
  }
  if (!isBusinessDay(newVal)) {
    toast(
      "Seleccione un día hábil (Lunes a Viernes, excluyendo feriados).",
      "error",
    );
    renderSection2();
    return;
  }
  const phases = state.schedule.phases;
  const p = phases[phaseIdx];
  if (
    !p ||
    newVal < state.schedule.globalStart ||
    newVal > state.schedule.globalEnd
  ) {
    toast(
      "Las fechas de fase deben estar dentro del período global de auditoría.",
      "error",
    );
    renderSection2();
    return;
  }

  if (p[field] === newVal) return;
  if (field === "end" && newVal < p.start) {
    toast(
      "La fecha de fin no puede ser anterior al inicio de la fase.",
      "error",
    );
    renderSection2();
    return;
  }
  const reason = await askChangeReason(
    "Cambiar fecha de la fase",
    "Indica el motivo de esta modificación.",
  );
  if (!reason) {
    renderSection2();
    return;
  }
  auditChangeReason = reason;
  if (field === "start") {
    if (newVal > p.end) p.end = newVal;
    p.start = newVal;
  } else {
    if (newVal < p.start) {
      toast(
        "La fecha de fin no puede ser anterior al inicio de la fase.",
        "error",
      );
      renderSection2();
      return;
    }
    p.end = newVal;
  }

  invalidateScheduleWorkflow();
  state.schedule.changelog.unshift({
    date: new Date().toLocaleString("es-EC"),
    item: `${p.code}: ${p.name}`,
    detail: `Fechas actualizadas (${p.start} al ${p.end})`,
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
    if (
      !p.start ||
      !p.end ||
      !isBusinessDay(p.start) ||
      !isBusinessDay(p.end)
    ) {
      errors.push(
        `${p.code}: las fechas de inicio y fin deben ser días hábiles.`,
      );
    } else if (p.start < gStart || p.end > gEnd || p.end < p.start) {
      errors.push(
        `${p.code} (${p.start} al ${p.end}) está fuera del rango global (${gStart} al ${gEnd}).`,
      );
    }
  });

  if (state.schedule.activities.length === 0) {
    errors.push("Debe registrar actividades en el tablero Scrum.");
  }

  state.schedule.activities.forEach((act) => {
    const ph = state.schedule.phases[Number(act.phaseIdx)];
    if (!ph) {
      errors.push(
        `La actividad "${act.name}" no tiene una fase válida asignada.`,
      );
      return;
    }
    if (
      !act.start ||
      !act.end ||
      !isBusinessDay(act.start) ||
      !isBusinessDay(act.end) ||
      act.end < act.start
    ) {
      errors.push(`La actividad "${act.name}" tiene fechas hábiles inválidas.`);
    } else if (act.start < gStart || act.end > gEnd) {
      errors.push(
        `La actividad "${act.name}" (${act.start} al ${act.end}) sale del rango global de auditoría (${gStart} al ${gEnd}).`,
      );
    } else if (act.start < ph.start || act.end > ph.end) {
      errors.push(
        `La actividad "${act.name}" (${act.start} al ${act.end}) debe estar dentro de ${ph.code} (${ph.start} al ${ph.end}).`,
      );
    }
  });

  // Verificar que CADA semana tenga mínimo 1 actividad
  const weeksStatus = [];
  for (const week of calendarWeeks(allDays)) {
    const chunk = week.days;
    const wNum = week.num;
    const wStart = chunk[0];
    const wEnd = chunk[chunk.length - 1];
    const countInWeek = state.schedule.activities.filter(
      (act) => act.start && act.end && act.start <= wEnd && act.end >= wStart,
    ).length;
    weeksStatus.push({
      num: wNum,
      start: wStart,
      end: wEnd,
      count: countInWeek,
    });
    if (countInWeek === 0) {
      errors.push(
        `La Semana ${wNum} (${wStart} al ${wEnd}) no tiene ninguna actividad programada (mínimo 1 por semana).`,
      );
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
      fb.className =
        "p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs space-y-1";
      fb.innerHTML = `<p class="font-extrabold"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Validación con observaciones (${res.errors.length}):</p><ul class="list-disc pl-5 space-y-0.5">${res.errors.map((er) => `<li>${objectiveEscape(er)}</li>`).join("")}</ul>`;
    }
    toast(
      "Corrija las observaciones del cronograma antes de descargar el PDF.",
      "error",
    );
  } else {
    state.scheduleValidated = true;
    if (fb) {
      fb.className =
        "p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold";
      fb.innerHTML = `<i class="fa-solid fa-circle-check mr-1"></i> Cronograma validado correctamente: todas las fases y actividades están dentro del período hábil y todas las semanas tienen al menos 1 actividad. Ya puede descargar el PDF.`;
    }
    toast(
      "¡Información del cronograma validada! Botón DESCARGAR PDF habilitado.",
      "success",
    );
  }

  persistState(false);
  updateActaStatusUI();
  renderLeftSidebar();
};

function renderSection2() {
  const today = todayLocalISO();
  const max1Yr = addCalendarMonths(today, 12);
  const sInp = document.getElementById("sched-global-start");
  const eInp = document.getElementById("sched-global-end");
  sInp.min =
    state.schedule.globalStart && state.schedule.globalStart < today
      ? state.schedule.globalStart
      : today;
  sInp.max = max1Yr;
  eInp.min = today;
  eInp.max = state.schedule.globalStart
    ? addCalendarMonths(state.schedule.globalStart, 12)
    : max1Yr;
  sInp.value = state.schedule.globalStart || "";
  eInp.value = state.schedule.globalEnd || "";
  if (currentAudit?.estado === "En progreso")
    eInp.max = addCalendarMonths(state.schedule.globalEnd, 12);

  const bDays = getBusinessDaysList(
    state.schedule.globalStart,
    state.schedule.globalEnd,
  );
  state.schedule.workingDays = bDays.length;
  document.getElementById("sched-working-days-lbl").textContent =
    `${bDays.length} días hábiles`;
  document.getElementById("changelog-badge").textContent =
    state.schedule.changelog.length;

  const borderColors = [
    "border-indigo-500",
    "border-sky-500",
    "border-emerald-500",
    "border-amber-500",
    "border-purple-500",
    "border-rose-500",
  ];
  document.getElementById("phases-config-grid").innerHTML =
    state.schedule.phases
      .map((p, idx) => {
        const pDays = getBusinessDaysList(p.start, p.end).length;
        return `
            <div class="p-3.5 rounded-2xl border-l-4 ${borderColors[idx % borderColors.length]} border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">FASE ${idx + 1}</span>
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">${pDays} días háb.</span>
                  ${
                    state.schedule.phases.length > 1
                      ? `
                    <button type="button" onclick="window.deleteCustomPhase(${idx})" class="p-1 rounded text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/60" title="Eliminar fase">
                      <i class="fa-solid fa-trash-can text-[11px]"></i>
                    </button>
                  `
                      : ""
                  }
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
      })
      .join("");

  renderJiraBoard();
  renderDynamicGantt();
  renderPlanningCalendar();
  updateActaStatusUI();
}

let planningCalendar = null,
  planningPhase = null;
const planningColors = [
  "#4f46e5",
  "#0284c7",
  "#059669",
  "#d97706",
  "#9333ea",
  "#e11d48",
];
function renderPlanningCalendar() {
  const host = document.getElementById("activities-by-phase"),
    calendarHost = document.getElementById("audit-calendar");
  if (planningPhase !== null && !state.schedule.phases[planningPhase])
    planningPhase = null;
  const summary = document.getElementById("planning-summary"),
    filterLabel = document.getElementById("calendar-filter-label");
  summary.replaceChildren();
  [
    [state.schedule.phases.length, "fases"],
    [state.schedule.activities.length, "actividades"],
  ].forEach(([number, label]) => {
    const item = document.createElement("span"),
      count = document.createElement("strong");
    item.className = "planning-stat";
    count.textContent = number;
    item.append(count, document.createTextNode(" " + label));
    summary.append(item);
  });
  filterLabel.textContent =
    planningPhase === null
      ? "Mostrando todas las fases"
      : `Mostrando ${state.schedule.phases[planningPhase].code}`;
  host.replaceChildren();
  const editablePhases = Array.from(
    document.querySelectorAll("#phases-config-grid > div"),
  );
  state.schedule.phases.forEach((phase, index) => {
    const row = document.createElement("article"),
      top = document.createElement("div"),
      heading = document.createElement("div"),
      code = document.createElement("div"),
      title = document.createElement("h3"),
      dates = document.createElement("div"),
      count = document.createElement("span"),
      actions = document.createElement("div"),
      add = document.createElement("button"),
      filter = document.createElement("button"),
      list = document.createElement("ul");
    row.className =
      "phase-card" + (planningPhase === index ? " is-filtered" : "");
    row.style.setProperty(
      "--phase-color",
      planningColors[index % planningColors.length],
    );
    top.className = "phase-top";
    code.className = "phase-code";
    code.textContent = phase.code;
    title.className = "phase-name";
    title.textContent = phase.name;
    dates.className = "phase-dates";
    const readable = (d) =>
      d ? d.split("-").reverse().join("/") : "Sin fecha";
    dates.textContent = readable(phase.start) + " — " + readable(phase.end);
    heading.append(code, title, dates);
    top.append(heading, count);
    row.append(top);
    if (editablePhases[index])
      row.append(editablePhases[index].cloneNode(true));
    const items = state.schedule.activities.filter((a) => a.phaseIdx === index);
    count.className = "phase-count";
    count.textContent =
      items.length + (items.length === 1 ? " actividad" : " actividades");
    list.className = "phase-activities";
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "phase-empty";
      li.textContent = "Aún no hay actividades en esta fase.";
      list.append(li);
    }
    items.forEach((a) => {
      const li = document.createElement("li"),
        button = document.createElement("button"),
        name = document.createElement("strong"),
        detail = document.createElement("span");
      button.type = "button";
      button.className = "phase-activity";
      name.textContent = a.name;
      detail.textContent =
        readable(a.start) + " — " + readable(a.end) + " · " + a.status;
      button.append(name, detail);
      button.onclick = () => window.openActivityModal(a.id);
      li.append(button);
      list.append(li);
    });
    add.type = "button";
    add.className = "phase-action add";
    add.textContent = "＋ Agregar actividad";
    add.onclick = () => window.openActivityModal(null, index, true);
    filter.type = "button";
    filter.className = "phase-action";
    filter.textContent =
      planningPhase === index ? "Mostrar todas" : "Ver en calendario";
    filter.setAttribute(
      "aria-pressed",
      planningPhase === index ? "true" : "false",
    );
    filter.onclick = () => {
      planningPhase = planningPhase === index ? null : index;
      renderPlanningCalendar();
    };
    actions.className = "phase-actions";
    actions.append(add, filter);
    row.append(list, actions);
    host.append(row);
  });
  if (!window.FullCalendar) {
    calendarHost.textContent =
      "No se pudo cargar el calendario; usa la lista y el diagrama de Gantt.";
    return;
  }
  if (!planningCalendar) {
    planningCalendar = new FullCalendar.Calendar(calendarHost, {
      locale: "es",
      initialView: "dayGridMonth",
      firstDay: 1,
      height: "auto",
      headerToolbar: {
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek",
      },
      buttonText: { today: "Hoy", month: "Mes", week: "Semana" },
      dateClick: (info) => {
        const i = state.schedule.phases.findIndex(
          (p) => p.start <= info.dateStr && p.end >= info.dateStr,
        );
        if (i < 0) {
          toast("Selecciona una fecha dentro de una fase.", "warning");
          return;
        }
        window.openActivityModal(null, i);
        document.getElementById("act-start").value = info.dateStr;
        document.getElementById("act-end").value = info.dateStr;
      },
      eventClick: (info) => window.openActivityModal(info.event.id),
    });
    planningCalendar.render();
    if (state.schedule.globalStart)
      planningCalendar.gotoDate(state.schedule.globalStart);
  }
  planningCalendar.removeAllEvents();
  state.schedule.activities
    .filter((a) => planningPhase === null || a.phaseIdx === planningPhase)
    .forEach((a) =>
      planningCalendar.addEvent({
        id: a.id,
        title: a.name,
        start: a.start,
        end: addCalDays(a.end, 1),
        allDay: true,
        backgroundColor: planningColors[a.phaseIdx % planningColors.length],
      }),
    );
  if (state.activeView === "sec2")
    requestAnimationFrame(() => planningCalendar.updateSize());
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
let trackingFilter = "all",
  trackingListOpen = false;
const trackingCategories = [
  { key: "ok", label: "Cumple", color: "var(--tr-ok)" },
  { key: "partial", label: "Parcial", color: "var(--tr-partial)" },
  { key: "no", label: "No cumple", color: "var(--tr-no)" },
  { key: "na", label: "No aplica", color: "var(--tr-na)" },
  { key: "other", label: "Sin clasificar", color: "var(--tr-other)" },
  { key: "pending", label: "Pendientes", color: "var(--tr-pending)" },
];

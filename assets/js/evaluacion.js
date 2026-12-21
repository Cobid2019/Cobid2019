"use strict";
function objectivePractices(meta, saved) {
  return meta.practices.concat(
    Array.isArray(saved.extraPractices) ? saved.extraPractices : [],
  );
}
function objectiveValidationSignature(id, d) {
  const meta = FLAT_40_OBJECTIVES.find((o) => o.id === id);
  if (!meta || !d) return "";
  const keys = [
    "criteriaChecks",
    "criteriaReasons",
    "extraPractices",
    "statusMode",
    "compliance",
    "globalReason",
    "capability",
    "effectiveness",
    "metricValue",
    "interviewName",
    "interviewRole",
    "evidence",
    "finding",
    "recommendation",
    "priority",
    "rootCause",
    "actionPlan",
    "actionOwner",
    "actionRole",
    "targetDate",
    "evidenceFiles",
    "evidenceLinks",
  ];
  const content = {
    id,
    points: objectivePractices(meta, d),
    entity: state.entity,
    start: state.schedule.globalStart,
    end: state.schedule.globalEnd,
  };
  keys.forEach((k) => (content[k] = d[k] ?? null));
  return JSON.stringify(content);
}
function objectivePendingInput() {
  const point = document.getElementById("obj-extra-check"),
    label = document.getElementById("obj-link-label"),
    url = document.getElementById("obj-link-url");
  if (point && point.value.trim())
    return {
      id: "obj-extra-check",
      message: "Agrega o borra el punto de verificación que escribiste.",
    };
  if ((label && label.value.trim()) || (url && url.value.trim()))
    return {
      id: "obj-link-url",
      message: "Agrega o limpia el enlace de evidencia pendiente.",
    };
  return null;
}
let objectiveFileBusy = false,
  objectivePackageBusy = false,
  objectiveValidationBusy = false;
function updateObjectiveValidationUi() {
  const d = state.objectivesData[state.activeObjectiveId],
    download = document.getElementById("obj-download-btn"),
    next = document.getElementById("obj-continue-btn"),
    validate = document.getElementById("obj-validate-btn"),
    msg = document.getElementById("obj-validation-message");
  if (!download || !next || !validate || !msg) return;
  const pending = objectivePendingInput(),
    valid = !!(
      d &&
      d.validatedSignature &&
      d.validatedSignature ===
        objectiveValidationSignature(state.activeObjectiveId, d) &&
      !pending
    ),
    busy = objectiveFileBusy || objectivePackageBusy || objectiveValidationBusy;
  download.disabled = !valid || busy;
  next.disabled = !valid || busy;
  validate.disabled = busy;
  msg.textContent = objectiveFileBusy
    ? "Guardando archivos de evidencia…"
    : objectivePackageBusy
      ? "Preparando PDF y paquete de evidencias…"
      : objectiveValidationBusy
        ? "Comprobando la información…"
        : pending
          ? pending.message
          : valid
            ? "Información validada. Ya puedes descargar el PDF y continuar."
            : "Valida la información para habilitar la descarga y la continuación. Si haces cambios, vuelve a validar.";
}
function renderObjectiveDedicatedView(objId) {
  try {
    const meta = FLAT_40_OBJECTIVES.find((o) => o.id === objId);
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
      evidenceLinks: [],
    };

    if (!Array.isArray(saved.extraPractices)) saved.extraPractices = [];
    const points = objectivePractices(meta, saved);
    if (!Array.isArray(saved.criteriaChecks)) saved.criteriaChecks = [];
    saved.criteriaChecks = points.map(
      (_, i) => saved.criteriaChecks[i] || (saved.completed ? "Cumple" : ""),
    );
    if (saved.statusMode !== "auto" && saved.statusMode !== "manual")
      saved.statusMode = existingObjective ? "manual" : "auto";
    if (saved.statusMode === "auto")
      saved.compliance = objectiveSuggestedStatus(saved.criteriaChecks);
    if (!Array.isArray(saved.evidenceLinks)) {
      saved.evidenceLinks = [];
    }
    if (!Array.isArray(saved.evidenceFiles))
      saved.evidenceFiles = saved.fileName
        ? [
            {
              id: "legacy",
              name: saved.fileName,
              url: saved.fileUrl || "",
              local: !!saved.fileLocal,
            },
          ]
        : [];
    if (!Array.isArray(saved.criteriaReasons)) saved.criteriaReasons = [];
    state.objectivesData[objId] = saved;

    const doneCount = getCompletedObjectivesCount();
    const pct = ((doneCount / FLAT_40_OBJECTIVES.length) * 100).toFixed(1);
    const prevMeta = meta.index > 0 ? FLAT_40_OBJECTIVES[meta.index - 1] : null;
    const nextMeta =
      meta.index < FLAT_40_OBJECTIVES.length - 1
        ? FLAT_40_OBJECTIVES[meta.index + 1]
        : null;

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

              ${
                prevMeta
                  ? `
                <button type="button" onclick="window.navigateToObjective('${prevMeta.id}')" class="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition shrink-0">
                  <i class="fa-solid fa-arrow-left"></i>
                  <span>Anterior (${prevMeta.id})</span>
                </button>
              `
                  : ""
              }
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
                    ${points
                      .map(
                        (prac, pIdx) => `
                      <div class="obj-check">
                        <div class="obj-check-top"><input type="checkbox" id="obj-check-${pIdx}" data-check-index="${pIdx}" aria-label="Marcar como cumple: ${objectiveEscape(prac)}" ${saved.criteriaChecks[pIdx] === "Cumple" ? "checked" : ""}><label class="obj-check-title" for="obj-check-${pIdx}">${objectiveEscape(prac)}${pIdx >= meta.practices.length ? ' <span class="obj-hint">· Punto añadido</span>' : ""}</label></div>
                        <p class="obj-check-help">${objectiveEscape(pIdx < meta.practices.length ? practiceHelp(prac, meta) : "Revisa cómo se realiza este punto adicional y registra los documentos o entrevistas que sustentan tu valoración.")}</p>
                        <div class="obj-check-controls"><label for="obj-prac-${pIdx}">Valoración<select id="obj-prac-${pIdx}" data-prac-idx="${pIdx}" class="obj-practice-select"><option value="" ${!saved.criteriaChecks[pIdx] ? "selected" : ""}>Pendiente de valorar</option><option value="Cumple" ${saved.criteriaChecks[pIdx] === "Cumple" ? "selected" : ""}>Cumple</option><option value="Parcial" ${saved.criteriaChecks[pIdx] === "Parcial" ? "selected" : ""}>Parcial</option><option value="No Cumple" ${saved.criteriaChecks[pIdx] === "No Cumple" ? "selected" : ""}>No cumple</option><option value="N/A" ${saved.criteriaChecks[pIdx] === "N/A" ? "selected" : ""}>No aplica</option></select></label>${pIdx >= meta.practices.length ? `<button type="button" class="obj-remove" data-remove-point="${pIdx}" aria-label="Quitar punto adicional">Quitar</button>` : ""}</div>
                        <div class="obj-status-reason" data-reason-wrap="${pIdx}" ${saved.criteriaChecks[pIdx] === "N/A" ? "" : "hidden"}><div class="obj-field"><label for="reason-${pIdx}">Justificación de No aplica <span class="obj-required">*</span></label><textarea id="reason-${pIdx}" data-reason-idx="${pIdx}" class="obj-practice-reason" rows="2" placeholder="Explica por qué no corresponde y qué respalda esa decisión.">${objectiveEscape(saved.criteriaReasons[pIdx] || "")}</textarea></div></div>
                      </div>
                    `,
                      )
                      .join("")}
                  </div>
                  <div class="obj-add"><input id="obj-extra-check" maxlength="300" placeholder="Escribe un punto adicional de verificación" aria-label="Nuevo punto de verificación"><button type="button" class="obj-btn" id="obj-add-point">＋ Agregar punto</button></div>
                  <div class="obj-row-actions"><button type="button" class="obj-btn" id="obj-mark-all">Marcar todos como cumple</button><button type="button" class="obj-btn" id="obj-clear-all">Limpiar valoraciones</button></div>
                </section>

                <section class="obj-panel soft obj-stack" aria-labelledby="obj-result-title">
                  <h2 class="obj-section-title" id="obj-result-title">2 · Resultado del objetivo</h2>
                  <div class="obj-field"><label for="obj-status-mode">Forma de asignar el estado</label><select id="obj-status-mode"><option value="auto" ${saved.statusMode === "auto" ? "selected" : ""}>Automática · sugerencia de la ficha</option><option value="manual" ${saved.statusMode === "manual" ? "selected" : ""}>Manual · criterio del auditor</option></select><span class="obj-hint">La sugerencia simplifica las valoraciones y no sustituye la evaluación profesional COBIT.</span></div>
                  <div class="obj-field"><label for="obj-compliance">Estado global <span class="obj-required">*</span></label><select id="obj-compliance"><option value="" ${!saved.compliance ? "selected" : ""}>Pendiente de valoración</option><option value="Cumple Totalmente" ${saved.compliance === "Cumple Totalmente" ? "selected" : ""}>Cumple totalmente</option><option value="Cumple Parcialmente" ${saved.compliance === "Cumple Parcialmente" ? "selected" : ""}>Cumple parcialmente</option><option value="No Cumple / Brecha Crítica" ${saved.compliance === "No Cumple / Brecha Crítica" ? "selected" : ""}>No cumple</option><option value="No Aplica Justificado" ${saved.compliance === "No Aplica Justificado" ? "selected" : ""}>No aplica</option></select></div>
                  <div id="obj-result-note" class="obj-status" role="status"></div>
                  <div id="obj-global-reason-wrap" ${saved.compliance === "No Aplica Justificado" ? "" : "hidden"}><div class="obj-field"><label for="obj-global-reason">Justificación de No aplica <span class="obj-required">*</span></label><textarea id="obj-global-reason" rows="2" placeholder="Explica por qué el objetivo queda fuera del alcance.">${objectiveEscape(saved.globalReason || "")}</textarea></div></div>
                  <div class="obj-field"><label for="obj-capability">Nivel de capacidad estimado <span class="obj-required">*</span></label><select id="obj-capability"><option value="" ${saved.capability === "" || saved.capability == null ? "selected" : ""}>Seleccionar nivel...</option>${[
                    ["0", "Nivel 0: incompleto"],
                    ["1", "Nivel 1: inicial"],
                    ["2", "Nivel 2: gestionado"],
                    ["3", "Nivel 3: definido"],
                    ["4", "Nivel 4: medido y controlado"],
                    ["5", "Nivel 5: optimizado"],
                  ]
                    .map(
                      ([v, label]) =>
                        `<option value="${v}" ${String(saved.capability) === v ? "selected" : ""}>${label}</option>`,
                    )
                    .join(
                      "",
                    )}</select><span class="obj-hint">Estímalo con evidencia; el nivel 5 supone mejora continua. Es diferente del estado de cumplimiento.</span></div>
                  <div class="obj-two"><div class="obj-field"><label for="obj-interview-name">Persona entrevistada <span class="obj-hint">(opcional)</span></label><input id="obj-interview-name" maxlength="100" value="${objectiveEscape(saved.interviewName || "")}" placeholder="Nombre y apellido"></div><div class="obj-field"><label for="obj-interview-role">Cargo <span class="obj-hint">(opcional)</span></label><input id="obj-interview-role" maxlength="100" value="${objectiveEscape(saved.interviewRole || "")}" placeholder="Ej.: responsable de TI"></div></div>
                </section>
              </div>

              <section class="obj-panel" aria-labelledby="obj-evidence-title"><h2 id="obj-evidence-title" class="obj-section-title">3 · Evidencia y observaciones</h2><p class="obj-section-sub">Registra la referencia revisada y, cuando corresponda, explica el hallazgo y tu recomendación.</p>
                <div class="obj-notes" style="margin-top:14px"><div class="obj-field"><label for="obj-evidence">Evidencia revisada / referencia <span class="obj-required">*</span></label><textarea id="obj-evidence" rows="4" placeholder="Documento, ticket, enlace o ubicación de la evidencia.">${objectiveEscape(saved.evidence || "")}</textarea><span class="obj-hint">Puedes escribir una referencia o adjuntar un archivo de evidencia.</span></div><div class="obj-field"><label for="obj-finding">Hallazgo o comentario del auditor</label><textarea id="obj-finding" rows="4" placeholder="Qué se encontró y cuál es su impacto.">${objectiveEscape(saved.finding || "")}</textarea><span class="obj-hint">Obligatorio cuando el resultado es parcial o no cumple.</span></div><div class="obj-field"><label for="obj-recommendation">Recomendación <span class="obj-hint">(opcional)</span></label><textarea id="obj-recommendation" rows="4" placeholder="Orientación para corregir o mejorar.">${objectiveEscape(saved.recommendation || "")}</textarea></div></div>
                <div class="obj-evidence-grid" style="margin-top:15px"><div class="obj-panel soft obj-stack"><div><h3 class="obj-section-title">Archivos adjuntos</h3><p id="obj-file-status" class="obj-section-sub">PDF, Word, Excel, JPG, PNG, TXT o CSV · máximo 20 archivos de 25 MB cada uno.</p></div><div class="obj-file-buttons"><label class="obj-btn" style="cursor:pointer" for="obj-evidence-file">＋ Adjuntar archivos</label><input type="file" id="obj-evidence-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.csv" multiple hidden onchange="window.handleObjectiveEvidenceFile(this, '${meta.id}')"></div><div class="obj-stack">${saved.evidenceFiles.length ? saved.evidenceFiles.map((file) => `<div class="obj-check"><strong class="obj-check-title" style="overflow-wrap:anywhere">${objectiveEscape(file.name)}</strong><div class="obj-file-buttons" style="margin-top:7px">${file.local ? `<button type="button" class="obj-btn" data-download-obj-file="${objectiveEscape(file.id)}">Descargar</button>` : ""}${file.url && /^https?:\/\//i.test(file.url) ? `<a class="obj-btn" href="${objectiveEscape(file.url)}" target="_blank" rel="noopener noreferrer">Abrir archivo</a>` : ""}<button type="button" class="obj-remove" data-remove-obj-file="${objectiveEscape(file.id)}">Quitar</button></div>${!file.local && !/^https?:\/\//i.test(file.url || "") ? '<p class="obj-hint" style="margin-top:7px">Esta referencia antigua no tiene una copia persistente disponible; vuelve a adjuntar el archivo.</p>' : ""}</div>`).join("") : '<span class="obj-hint">Aún no hay archivos adjuntos.</span>'}</div></div>
                  <div class="obj-panel soft obj-stack"><h3 class="obj-section-title">Enlaces de evidencia</h3><div class="obj-field"><label for="obj-link-label">Descripción</label><input id="obj-link-label" maxlength="100" placeholder="Ej.: acta del comité"></div><div class="obj-field"><label for="obj-link-url">Enlace</label><input type="url" id="obj-link-url" placeholder="https://..."></div><div><button type="button" class="obj-btn" onclick="window.addObjectiveEvidenceLink('${meta.id}')">＋ Agregar enlace</button></div><div id="obj-links-list" class="obj-stack">${saved.evidenceLinks.length ? saved.evidenceLinks.map((lnk, lIdx) => `<div class="obj-check-actions">${objectiveSafeUrl(lnk.url) ? `<a href="${objectiveEscape(objectiveSafeUrl(lnk.url))}" target="_blank" rel="noopener noreferrer" class="obj-hint" style="color:var(--obj-brand);overflow-wrap:anywhere">${objectiveEscape(lnk.label)}</a>` : `<span class="obj-hint">Enlace no válido: ${objectiveEscape(lnk.label || lnk.url)}</span>`}<button type="button" class="obj-remove" onclick="window.removeObjectiveEvidenceLink('${meta.id}', ${lIdx})" aria-label="Quitar enlace">Quitar</button></div>`).join("") : '<span class="obj-hint">Sin enlaces registrados.</span>'}</div></div></div>
              </section>

              <section id="obj-plan" class="obj-panel soft" hidden aria-labelledby="obj-plan-title"><h2 id="obj-plan-title" class="obj-section-title">4 · Plan de acción</h2><p class="obj-section-sub">Completa estos datos cuando el resultado global sea parcial o no cumpla. Se mantienen guardados si cambias temporalmente el resultado.</p><div class="obj-plan-fields"><div class="obj-field"><label for="obj-priority">Prioridad <span class="obj-required">*</span></label><select id="obj-priority"><option value="">Seleccionar...</option>${["Alta", "Media", "Baja"].map((v) => `<option value="${v}" ${saved.priority === v ? "selected" : ""}>${v}</option>`).join("")}</select></div><div class="obj-field"><label for="obj-action-owner">Nombre del responsable <span class="obj-required">*</span></label><input id="obj-action-owner" maxlength="100" placeholder="Nombre y apellido" value="${objectiveEscape(saved.actionOwner || "")}"></div><div class="obj-field"><label for="obj-action-role">Cargo del responsable <span class="obj-required">*</span></label><input id="obj-action-role" maxlength="100" placeholder="Ej.: jefe de TI" value="${objectiveEscape(saved.actionRole || "")}"></div><div class="obj-field"><label for="obj-target-date">Fecha objetivo <span class="obj-required">*</span></label><input id="obj-target-date" type="date" min="${objectiveEscape(state.schedule.globalStart || "")}" value="${objectiveEscape(saved.targetDate || "")}"></div><div class="obj-field"><label for="obj-root-cause">Causa raíz <span class="obj-required">*</span></label><textarea id="obj-root-cause" rows="2" placeholder="Por qué ocurrió el hallazgo.">${objectiveEscape(saved.rootCause || "")}</textarea></div><div class="obj-field"><label for="obj-action-plan">Acción correctiva o de mejora <span class="obj-required">*</span></label><textarea id="obj-action-plan" rows="2" placeholder="Actividad concreta para atender el hallazgo.">${objectiveEscape(saved.actionPlan || "")}</textarea></div></div></section>

              <section class="obj-panel" aria-labelledby="obj-metrics-title"><h2 id="obj-metrics-title" class="obj-section-title">5 · Indicador y efectividad</h2><p class="obj-section-sub">Registra los datos que correspondan al objetivo. La capacidad y la efectividad son evaluaciones distintas del resultado global.</p><div class="obj-metrics" style="margin-top:14px"><div class="obj-field"><label for="obj-metric-val">${objectiveEscape(meta.metricLabel)} <span class="obj-required">*</span></label><input type="text" id="obj-metric-val" value="${objectiveEscape(saved.metricValue || "")}" placeholder="Ej.: 85 % / referencia del indicador"></div><div class="obj-field"><label for="obj-effectiveness">Efectividad del control: <span id="obj-eff-label">${saved.effectiveness ?? 50}%</span></label><input type="range" id="obj-effectiveness" min="0" max="100" step="5" value="${saved.effectiveness ?? 50}"><span class="obj-hint">Estima el porcentaje con base en las pruebas realizadas.</span></div></div></section>

              <div class="obj-footer"><div><strong class="obj-section-title">Finalizar esta ficha</strong><p id="obj-validation-message" class="obj-hint" aria-live="polite">Valida la información para habilitar la descarga y la continuación.</p></div><div class="obj-row-actions"><button type="submit" class="obj-btn primary" id="obj-validate-btn">1 · Validar información</button><button type="button" class="obj-btn" id="obj-download-btn" disabled onclick="window.downloadObjectivePackage('${meta.id}')">2 · Descargar PDF de ${meta.id} + ZIP</button><button type="button" class="obj-btn primary" id="obj-continue-btn" disabled onclick="window.continueValidatedObjective('${meta.id}')">${nextMeta ? `3 · Continuar a ${nextMeta.id} →` : "3 · Ver resultados →"}</button></div></div>
            </form>
          `;
    refreshObjectiveForm();
  } catch (e) {
    console.error(e);
  }
}

function refreshObjectiveForm() {
  const form = document.getElementById("form-objective-eval");
  if (!form) return;
  const choices = Array.from(form.querySelectorAll(".obj-practice-select")),
    values = choices.map((s) => s.value),
    suggestion = objectiveSuggestedStatus(values);
  choices.forEach((sel, i) => {
    const check = document.getElementById(`obj-check-${i}`),
      wrap = form.querySelector(`[data-reason-wrap="${i}"]`);
    if (check) {
      check.checked = sel.value === "Cumple";
      check.indeterminate = sel.value === "Parcial";
    }
    if (wrap) wrap.hidden = sel.value !== "N/A";
  });
  document.getElementById("obj-points-count").textContent =
    `${values.filter(Boolean).length} / ${values.length} valorados`;
  const mode = document.getElementById("obj-status-mode"),
    status = document.getElementById("obj-compliance"),
    note = document.getElementById("obj-result-note");
  status.disabled = mode.value === "auto";
  if (mode.value === "auto") status.value = suggestion;
  const suggestedText = suggestion
    ? objectiveStatusLabel(suggestion)
    : "Pendiente: valora todos los puntos";
  note.textContent =
    mode.value === "auto"
      ? suggestion
        ? `Resultado sugerido: ${suggestedText}.`
        : suggestedText + "."
      : `Estado manual. Sugerencia de la ficha: ${suggestedText}.`;
  document.getElementById("obj-global-reason-wrap").hidden =
    status.value !== "No Aplica Justificado";
  document.getElementById("obj-plan").hidden = ![
    "Cumple Parcialmente",
    "No Cumple / Brecha Crítica",
  ].includes(status.value);
  const noAplica = status.value === "No Aplica Justificado";
  ["obj-capability", "obj-metric-val", "obj-effectiveness"].forEach((id) => {
    document.getElementById(id).disabled = noAplica;
  });
  document.getElementById("obj-eff-label").textContent =
    document.getElementById("obj-effectiveness").value + "%";
  updateObjectiveValidationUi();
}
function collectObjectiveDraft() {
  const form = document.getElementById("form-objective-eval"),
    d = state.objectivesData[state.activeObjectiveId];
  if (!form || !d) return null;
  const val = (id) => document.getElementById(id).value;
  d.criteriaChecks = Array.from(
    form.querySelectorAll(".obj-practice-select"),
  ).map((s) => s.value);
  d.criteriaReasons = Array.from(
    form.querySelectorAll(".obj-practice-reason"),
  ).map((s) => s.value);
  d.statusMode = val("obj-status-mode");
  d.compliance = val("obj-compliance");
  d.globalReason = val("obj-global-reason");
  d.capability = val("obj-capability");
  d.effectiveness = Number(val("obj-effectiveness"));
  d.metricValue = val("obj-metric-val");
  d.interviewName = val("obj-interview-name");
  d.interviewRole = val("obj-interview-role");
  d.evidence = val("obj-evidence");
  d.finding = val("obj-finding");
  d.recommendation = val("obj-recommendation");
  d.priority = val("obj-priority");
  d.actionOwner = val("obj-action-owner");
  d.actionRole = val("obj-action-role");
  d.targetDate = val("obj-target-date");
  d.rootCause = val("obj-root-cause");
  d.actionPlan = val("obj-action-plan");
  return d;
}
let objectiveDraftTimer = null;
function saveObjectiveDraft() {
  const d = collectObjectiveDraft();
  if (!d) return;
  d.completed = false;
  d.validatedSignature = "";
  updateObjectiveValidationUi();
  persistState(false, true);
  clearTimeout(objectiveDraftTimer);
  objectiveDraftTimer = setTimeout(() => persistState(false), 600);
}
function objectiveEvidenceKey(ruc, id, fileId) {
  return [STORAGE_KEY, ruc, id, fileId].join("|");
}
async function getObjectiveEvidence() {
  return null;
}
function syncLegacyEvidence(d) {
  const first = (d.evidenceFiles || [])[0];
  d.fileName = first ? first.name : "";
  d.fileUrl = first ? first.url || "" : "";
  d.fileLocal = !!(first && first.local);
}
async function isValidObjectiveEvidence(file) {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (
    ![
      "pdf",
      "doc",
      "docx",
      "xls",
      "xlsx",
      "jpg",
      "jpeg",
      "png",
      "txt",
      "csv",
    ].includes(ext) ||
    !file.size ||
    file.size > 25 * 1024 * 1024
  )
    return false;
  try {
    const b = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    if (ext === "pdf")
      return (
        b[0] === 0x25 &&
        b[1] === 0x50 &&
        b[2] === 0x44 &&
        b[3] === 0x46 &&
        b[4] === 0x2d
      );
    if (ext === "jpg" || ext === "jpeg")
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    if (ext === "png")
      return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    if (ext === "doc" || ext === "xls")
      return b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;
    if (ext === "docx" || ext === "xlsx")
      return b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
    return !b.some((n) => n === 0) && !(b[0] === 0x4d && b[1] === 0x5a);
  } catch (_) {
    return false;
  }
}
window.downloadObjectiveEvidence = async function (objId, fileId) {
  try {
    const f = state.objectivesData[objId]?.evidenceFiles?.find(
      (x) => x.id === fileId,
    );
    if (!f) throw new Error("Archivo no registrado.");
    const blob = await rbDownload(f.url);
    if (!blob) throw new Error("Archivo privado no disponible.");
    objectiveStartDownload(f.name, blob);
  } catch (e) {
    toast(e.message, "error");
  }
};
window.removeObjectiveEvidence = async function (objId, fileId) {
  const prev = collectObjectiveDraft() || state.objectivesData[objId],
    meta = prev?.evidenceFiles?.find((f) => f.id === fileId);
  if (!meta || !confirm("¿Quitar esta evidencia?")) return;
  try {
    await rbDeleteEvidence(meta.url);
    prev.evidenceFiles = prev.evidenceFiles.filter((f) => f.id !== fileId);
    prev.validatedSignature = "";
    prev.completed = false;
    syncLegacyEvidence(prev);
    persistState(false);
    renderObjectiveDedicatedView(objId);
  } catch (e) {
    toast(e.message, "error");
  }
};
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
  const files = Array.from(inputEl.files || []);
  if (!files.length) return;
  const prev = collectObjectiveDraft() || state.objectivesData[objId] || {},
    ruc = state.entity.ruc;
  prev.validatedSignature = "";
  objectiveFileBusy = true;
  inputEl.disabled = true;
  updateObjectiveValidationUi();
  try {
    if (!Array.isArray(prev.evidenceFiles)) prev.evidenceFiles = [];
    const statusLbl = document.getElementById("obj-file-status");
    let added = 0,
      problems = [];
    for (const file of files) {
      if (prev.evidenceFiles.length >= 20) {
        problems.push("Máximo 20 archivos por objetivo.");
        break;
      }
      if (
        prev.evidenceFiles.some(
          (f) => f.name === file.name && Number(f.size) === file.size,
        )
      ) {
        problems.push(`«${file.name}» ya está adjunto.`);
        continue;
      }
      if (!(await isValidObjectiveEvidence(file))) {
        problems.push(
          `«${file.name}» no tiene un formato permitido válido o supera 25 MB.`,
        );
        continue;
      }
      if (statusLbl) statusLbl.textContent = `Guardando ${file.name}...`;
      const fileId = rbUuid(),
        localSaved = false;
      let remoteUrl = "";
      try {
        const res = await CloudRepo.uploadFile(ruc, `obj_${objId}`, file);
        remoteUrl = res.url || "";
      } catch (_e) {}
      if (!remoteUrl) {
        problems.push(`No se pudo guardar «${file.name}».`);
        continue;
      }
      if (state.entity.ruc !== ruc || state.objectivesData[objId] !== prev)
        return;
      prev.evidenceFiles.push({
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type,
        url: remoteUrl,
        local: localSaved,
      });
      added++;
    }
    inputEl.value = "";
    syncLegacyEvidence(prev);
    if (added) prev.completed = false;
    state.objectivesData[objId] = prev;
    persistState(false);
    if (state.activeView === "obj" && state.activeObjectiveId === objId)
      renderObjectiveDedicatedView(objId);
    if (problems.length)
      toast(
        (added ? `${added} archivo(s) guardado(s). ` : "") + problems.join(" "),
        "warning",
      );
    else if (added)
      toast(`${added} archivo(s) de evidencia guardado(s).`, "success");
  } finally {
    objectiveFileBusy = false;
    inputEl.disabled = false;
    updateObjectiveValidationUi();
  }
};

async function validateObjectiveData(objId) {
  try {
    if (objectiveFileBusy) {
      toast("Espera a que terminen de guardarse las evidencias.", "warning");
      return null;
    }
    refreshObjectiveForm();
    const d = collectObjectiveDraft();
    if (!d) return;
    const selectInvalid = (id, msg) => {
      toast(msg, "error");
      const el = document.getElementById(id);
      if (el) {
        el.focus();
        el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    const pending = objectivePendingInput();
    if (pending) {
      selectInvalid(pending.id, pending.message);
      return null;
    }
    const missingPoint = d.criteriaChecks.findIndex((v) => !v);
    if (missingPoint >= 0) {
      selectInvalid(
        `obj-prac-${missingPoint}`,
        "Valora todos los puntos de verificación antes de continuar.",
      );
      return;
    }
    const missingReason = d.criteriaChecks.findIndex(
      (v, i) => v === "N/A" && (d.criteriaReasons[i] || "").trim().length < 10,
    );
    if (missingReason >= 0) {
      selectInvalid(
        `reason-${missingReason}`,
        "Explica por qué no aplica el punto indicado (mínimo 10 caracteres).",
      );
      return;
    }
    if (!d.compliance) {
      selectInvalid(
        "obj-compliance",
        "Selecciona un estado global para este objetivo.",
      );
      return;
    }
    const allNA = d.criteriaChecks.every((v) => v === "N/A"),
      noAplica = d.compliance === "No Aplica Justificado";
    if (noAplica && !allNA) {
      selectInvalid(
        "obj-global-reason",
        "Para marcar todo el objetivo como No aplica, sus puntos también deben estar fuera del alcance.",
      );
      return;
    }
    if (allNA && !noAplica) {
      selectInvalid(
        "obj-compliance",
        "Todos los puntos están marcados No aplica; revisa el estado global.",
      );
      return;
    }
    if (noAplica && (d.globalReason || "").trim().length < 10) {
      selectInvalid(
        "obj-global-reason",
        "Explica por qué no aplica el objetivo (mínimo 10 caracteres).",
      );
      return;
    }
    if (
      !noAplica &&
      (d.capability === "" ||
        d.capability == null ||
        !/^([0-5])$/.test(String(d.capability)))
    ) {
      selectInvalid(
        "obj-capability",
        "Selecciona el nivel de capacidad estimado de 0 a 5.",
      );
      return;
    }
    if (!noAplica && !(d.metricValue || "").trim()) {
      selectInvalid(
        "obj-metric-val",
        "Completa el indicador específico del objetivo.",
      );
      return;
    }
    const interviewed = (d.interviewName || "").trim(),
      role = (d.interviewRole || "").trim();
    if ((interviewed && !role) || (!interviewed && role)) {
      selectInvalid(
        interviewed ? "obj-interview-role" : "obj-interview-name",
        "Si registras una persona entrevistada, indica su nombre y cargo.",
      );
      return;
    }
    const snapshot = JSON.stringify(d),
      evidenceRuc = state.entity.ruc;
    let hasFile = false;
    for (const file of d.evidenceFiles || []) {
      const localFile = file.local
          ? await getObjectiveEvidence(
              objectiveEvidenceKey(evidenceRuc, objId, file.id),
            )
          : null,
        remote = objectiveSafeUrl(file.url);
      if (!localFile && !remote) {
        toast(
          `No se puede recuperar «${file.name}». Vuelve a adjuntarlo o elimina su referencia antes de validar.`,
          "error",
        );
        return null;
      }
      hasFile = true;
    }
    if (
      state.activeObjectiveId !== objId ||
      state.entity.ruc !== evidenceRuc ||
      state.objectivesData[objId] !== d
    )
      return;
    if (JSON.stringify(d) !== snapshot) {
      toast(
        "La ficha cambió durante la validación. Revísala y vuelve a completar el objetivo.",
        "warning",
      );
      return;
    }
    if (
      (d.evidence || "").trim().length < 8 &&
      !hasFile &&
      !(d.evidenceLinks || []).some(
        (link) => link && objectiveSafeUrl(link.url),
      )
    ) {
      selectInvalid(
        "obj-evidence",
        "Escribe una referencia de evidencia de al menos 8 caracteres o adjunta un archivo o enlace disponible.",
      );
      return;
    }
    const needsPlan = [
      "Cumple Parcialmente",
      "No Cumple / Brecha Crítica",
    ].includes(d.compliance);
    if (needsPlan) {
      if ((d.finding || "").trim().length < 20) {
        selectInvalid(
          "obj-finding",
          "Describe el hallazgo y su impacto (mínimo 20 caracteres).",
        );
        return;
      }
      if (!["Alta", "Media", "Baja"].includes(d.priority)) {
        selectInvalid(
          "obj-priority",
          "Selecciona la prioridad del plan de acción.",
        );
        return;
      }
      if ((d.rootCause || "").trim().length < 15) {
        selectInvalid(
          "obj-root-cause",
          "Describe la causa raíz (mínimo 15 caracteres).",
        );
        return;
      }
      if ((d.actionPlan || "").trim().length < 15) {
        selectInvalid(
          "obj-action-plan",
          "Describe la acción correctiva o de mejora (mínimo 15 caracteres).",
        );
        return;
      }
      if ((d.actionOwner || "").trim().length < 3) {
        selectInvalid(
          "obj-action-owner",
          "Indica el nombre del responsable de la acción.",
        );
        return;
      }
      if ((d.actionRole || "").trim().length < 2) {
        selectInvalid(
          "obj-action-role",
          "Indica el cargo del responsable de la acción.",
        );
        return;
      }
      if (
        !d.targetDate ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d.targetDate) ||
        (state.schedule.globalStart &&
          d.targetDate < state.schedule.globalStart)
      ) {
        selectInvalid(
          "obj-target-date",
          "Indica una fecha objetivo igual o posterior al inicio de la auditoría.",
        );
        return;
      }
    }
    if (state.activeObjectiveId !== objId || state.objectivesData[objId] !== d)
      return;
    return d;
  } catch (err) {
    console.error(err);
    toast(
      "No se pudo validar el objetivo; revisa los datos e inténtalo de nuevo.",
      "error",
    );
    return null;
  }
}
window.validateObjective = async function (e, objId) {
  e.preventDefault();
  if (objectiveValidationBusy || objectiveFileBusy || objectivePackageBusy)
    return;
  objectiveValidationBusy = true;
  updateObjectiveValidationUi();
  try {
    const d = await validateObjectiveData(objId);
    if (!d) return;
    d.validatedSignature = objectiveValidationSignature(objId, d);
    clearTimeout(objectiveDraftTimer);
    if (!persistState(false)) {
      d.validatedSignature = "";
      toast("No se pudo guardar la validación en este navegador.", "error");
      return;
    }
    toast(
      "Información validada. Ya puedes descargar el PDF y continuar.",
      "success",
    );
  } finally {
    objectiveValidationBusy = false;
    updateObjectiveValidationUi();
  }
};
window.continueValidatedObjective = async function (objId) {
  const original = state.objectivesData[objId];
  if (
    !original ||
    !original.validatedSignature ||
    original.validatedSignature !==
      objectiveValidationSignature(objId, original) ||
    objectivePendingInput() ||
    objectiveFileBusy ||
    objectivePackageBusy ||
    objectiveValidationBusy
  ) {
    toast(
      "Valida la información de este objetivo antes de continuar.",
      "warning",
    );
    return;
  }
  objectiveValidationBusy = true;
  updateObjectiveValidationUi();
  try {
    const d = await validateObjectiveData(objId);
    if (
      !d ||
      !d.validatedSignature ||
      d.validatedSignature !== objectiveValidationSignature(objId, d)
    )
      return;
    if (objectivePendingInput()) {
      toast(
        "Agrega o limpia la información pendiente antes de continuar.",
        "warning",
      );
      return;
    }
    const wasCompleted = d.completed;
    d.completed = true;
    clearTimeout(objectiveDraftTimer);
    if (!persistState(false)) {
      d.completed = wasCompleted;
      toast("No se pudo guardar el avance en este navegador.", "error");
      return;
    }
    const idx = FLAT_40_OBJECTIVES.findIndex((o) => o.id === objId);
    if (idx !== -1 && idx + 1 < FLAT_40_OBJECTIVES.length) {
      const next = FLAT_40_OBJECTIVES[idx + 1];
      state.openDomains[next.domainCode] = true;
      toast(`${objId} completado. Se desbloqueó ${next.id}.`, "success");
      window.navigateToObjective(next.id);
    } else {
      toast(
        "Se han completado los objetivos seleccionados de COBIT 2019.",
        "success",
      );
      window.navigateTo("sec4");
    }
  } finally {
    objectiveValidationBusy = false;
    updateObjectiveValidationUi();
  }
};

function objectivePdfBytes(meta, d) {
  if (!window.jspdf || typeof window.jspdf.jsPDF !== "function")
    throw new Error(
      "No se cargó la librería PDF. Comprueba tu conexión e inténtalo nuevamente.",
    );
  const doc = new window.jspdf.jsPDF();
  if (typeof doc.autoTable !== "function")
    throw new Error("No se cargó la librería de tablas PDF.");
  const navy = [19, 38, 69],
    ink = [30, 41, 59],
    muted = [87, 105, 130],
    border = [219, 229, 240],
    pageW = doc.internal.pageSize.getWidth(),
    pageH = doc.internal.pageSize.getHeight(),
    margin = 14,
    e = state.entity;
  const value = (v) => String(v == null || v === "" ? "No registrado" : v),
    formatDate = (v) =>
      /^\d{4}-\d{2}-\d{2}$/.test(v || "")
        ? v.split("-").reverse().join("/")
        : value(v);
  const base = {
    theme: "grid",
    margin: { left: margin, right: margin, top: 18, bottom: 18 },
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: ink,
      lineColor: border,
      lineWidth: 0.15,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: { fillColor: navy, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [247, 249, 253] },
  };
  let y = 39;
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageW, 31, "F");
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 30, pageW, 1, "F");
  doc.setTextColor(194, 211, 247);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("COBIT 2019  /  AUDITORÍA DE TI", margin, 9);
  doc.setTextColor(255);
  doc.setFontSize(14);
  doc.text("Ficha individual de evaluación", margin, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Objetivo ${meta.id} · Dominio ${meta.domainCode}`, margin, 24);
  function heading(label) {
    if (y > pageH - 38) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...navy);
    doc.setFontSize(10);
    doc.text(label, margin, y);
    y += 4;
  }
  function table(options) {
    doc.autoTable({ ...base, ...options, startY: y });
    y = doc.lastAutoTable.finalY + 10;
  }
  heading("1. DATOS DE LA AUDITORÍA Y DEL OBJETIVO");
  table({
    body: [
      ["Organización", value(e.nombre)],
      ["Identificación / RUC", value(e.ruc)],
      ["Área auditada", value(e.area)],
      ["Modalidad", value(e.modalidad)],
      [
        "Período de auditoría",
        `${formatDate(state.schedule.globalStart)} al ${formatDate(state.schedule.globalEnd)}`,
      ],
      ["Objetivo", `${meta.id} · ${meta.name}`],
      ["Dominio", value(meta.domainTitle)],
      ["Plantilla", `${meta.templateCode} · ${meta.templateTitle}`],
      ["Propósito", value(meta.purpose)],
      ["Documentos sugeridos", value(meta.expectedArtifacts)],
    ],
    columnStyles: {
      0: { cellWidth: 46, fontStyle: "bold", textColor: muted },
      1: { cellWidth: 136 },
    },
  });
  heading("2. PUNTOS DE VERIFICACIÓN");
  const points = objectivePractices(meta, d);
  table({
    head: [["Punto de verificación", "Valoración y justificación"]],
    body: points.map((point, i) => {
      const status = (d.criteriaChecks || [])[i] || "Pendiente",
        reason = (d.criteriaReasons || [])[i] || "";
      return [
        (i >= meta.practices.length ? "Punto adicional · " : "") + point,
        (status === "N/A" ? "No aplica" : status) +
          (status === "N/A" && reason ? "\nJustificación: " + reason : ""),
      ];
    }),
    columnStyles: { 0: { cellWidth: 102 }, 1: { cellWidth: 80 } },
  });
  heading("3. RESULTADO E INDICADORES");
  const isNA = d.compliance === "No Aplica Justificado",
    mode =
      d.statusMode === "auto"
        ? "Automática (sugerencia de la ficha)"
        : "Manual (criterio del auditor)",
    metric = isNA
      ? d.metricValue
        ? `${d.metricValue} (dato conservado; no aplica)`
        : "No aplica"
      : value(d.metricValue),
    cap = isNA
      ? d.capability !== "" && d.capability != null
        ? `Nivel ${d.capability} (dato conservado; no aplica)`
        : "No aplica"
      : `Nivel ${value(d.capability)}`;
  const resultRows = [
    ["Modo de asignación", mode],
    ["Estado global", objectiveStatusLabel(d.compliance)],
    ["Nivel de capacidad estimado", cap],
    ["Indicador · " + meta.metricLabel, metric],
    ["Efectividad del control", isNA ? "No aplica" : `${d.effectiveness} %`],
  ];
  if (d.globalReason)
    resultRows.push(["Justificación global de No aplica", d.globalReason]);
  if (d.interviewName || d.interviewRole) {
    resultRows.push(
      ["Persona entrevistada", value(d.interviewName)],
      ["Cargo", value(d.interviewRole)],
    );
  }
  table({
    body: resultRows,
    columnStyles: {
      0: { cellWidth: 65, fontStyle: "bold", textColor: muted },
      1: { cellWidth: 117 },
    },
  });
  heading("4. EVIDENCIAS Y OBSERVACIONES");
  const evidenceRows = [
    ["Evidencia revisada / referencia", value(d.evidence)],
    ["Hallazgo o comentario", value(d.finding)],
    ["Recomendación", value(d.recommendation)],
  ];
  if ((d.evidenceFiles || []).length)
    evidenceRows.push([
      "Archivos adjuntos",
      d.evidenceFiles.map((f, i) => `${i + 1}. ${f.name}`).join("\n"),
    ]);
  else evidenceRows.push(["Archivos adjuntos", "Sin archivos adjuntos"]);
  if ((d.evidenceLinks || []).length)
    evidenceRows.push([
      "Enlaces de evidencia",
      d.evidenceLinks
        .map((l, i) => `${i + 1}. ${l.label || "Enlace"}: ${l.url || ""}`)
        .join("\n"),
    ]);
  else evidenceRows.push(["Enlaces de evidencia", "Sin enlaces registrados"]);
  table({
    body: evidenceRows,
    columnStyles: {
      0: { cellWidth: 55, fontStyle: "bold", textColor: muted },
      1: { cellWidth: 127 },
    },
  });
  heading("5. PLAN DE ACCIÓN");
  const planExists = [
    d.priority,
    d.rootCause,
    d.actionPlan,
    d.actionOwner,
    d.actionRole,
    d.targetDate,
  ].some((v) => String(v || "").trim());
  if (planExists)
    table({
      body: [
        ["Prioridad", value(d.priority)],
        ["Causa raíz", value(d.rootCause)],
        ["Acción correctiva o de mejora", value(d.actionPlan)],
        ["Responsable", value(d.actionOwner)],
        ["Cargo del responsable", value(d.actionRole)],
        [
          "Fecha objetivo",
          d.targetDate ? formatDate(d.targetDate) : "No registrada",
        ],
      ],
      columnStyles: {
        0: { cellWidth: 55, fontStyle: "bold", textColor: muted },
        1: { cellWidth: 127 },
      },
    });
  else table({ body: [["Sin plan de acción registrado para este objetivo."]] });
  heading("6. FIRMAS");
  const signers = [];
  if (e.intLider)
    signers.push({ name: e.intLider, role: "AUDITORÍA INTERNA · LÍDER" });
  if (e.extLider)
    signers.push({ name: e.extLider, role: "AUDITORÍA EXTERNA · LÍDER" });
  if (!signers.length)
    signers.push({ name: "Auditor líder", role: "EQUIPO AUDITOR" });
  signers.push({
    name: e.gerente || "Representante de la organización",
    role: (e.cargo || "REPRESENTANTE DE LA ORGANIZACIÓN") + " · ÁREA AUDITADA",
  });
  if ((d.interviewName || "").trim())
    signers.push({
      name: d.interviewName,
      role: (d.interviewRole || "") + " · PERSONA ENTREVISTADA",
    });
  const signatureRows = [];
  for (let i = 0; i < signers.length; i += 2)
    signatureRows.push([signers[i], signers[i + 1] || null]);
  const signatureCells = signatureRows.map((row) =>
    row.map((person) =>
      person
        ? {
            content: `\n\n${person.name}\n${person.role}`,
            styles: { halign: "center", fontSize: 8, minCellHeight: 34 },
          }
        : { content: "", styles: { minCellHeight: 34 } },
    ),
  );
  doc.autoTable({
    ...base,
    theme: "plain",
    startY: y,
    body: signatureCells,
    rowPageBreak: "avoid",
    styles: { ...base.styles, minCellHeight: 34, halign: "center" },
    columnStyles: { 0: { cellWidth: 91 }, 1: { cellWidth: 91 } },
    didDrawCell(data) {
      if (
        data.section !== "body" ||
        !signatureRows[data.row.index][data.column.index]
      )
        return;
      doc.setDrawColor(110, 128, 154);
      doc.setLineWidth(0.25);
      doc.line(
        data.cell.x + 9,
        data.cell.y + 11,
        data.cell.x + data.cell.width - 9,
        data.cell.y + 11,
      );
    },
  });
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor(...border);
    doc.line(margin, pageH - 13, pageW - margin, pageH - 13);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...muted);
    doc.setFontSize(7);
    doc.text(`COBIT 2019 · Ficha ${meta.id}`, margin, pageH - 8);
    doc.text(`Página ${i} de ${total}`, pageW - margin, pageH - 8, {
      align: "right",
    });
  }
  return doc.output("arraybuffer");
}
const objectiveZipCRC = (function () {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();
function objectiveCrc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = objectiveZipCRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function objectiveZipPut16(a, o, v) {
  a[o] = v & 255;
  a[o + 1] = (v >>> 8) & 255;
}
function objectiveZipPut32(a, o, v) {
  a[o] = v & 255;
  a[o + 1] = (v >>> 8) & 255;
  a[o + 2] = (v >>> 16) & 255;
  a[o + 3] = (v >>> 24) & 255;
}
async function objectiveMakeZip(entries) {
  const enc = new TextEncoder(),
    local = [],
    central = [];
  let offset = 0,
    centralSize = 0;
  const now = new Date(),
    year = Math.max(1980, Math.min(2107, now.getFullYear())),
    time =
      (now.getHours() << 11) |
      (now.getMinutes() << 5) |
      Math.floor(now.getSeconds() / 2),
    date = ((year - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const entry of entries) {
    const name = enc.encode(entry.name),
      bytes =
        typeof entry.data === "string"
          ? enc.encode(entry.data)
          : entry.data instanceof Uint8Array
            ? entry.data
            : entry.data instanceof ArrayBuffer
              ? new Uint8Array(entry.data)
              : new Uint8Array(await entry.data.arrayBuffer()),
      crc = objectiveCrc32(bytes),
      lh = new Uint8Array(30 + name.length),
      ch = new Uint8Array(46 + name.length);
    objectiveZipPut32(lh, 0, 0x04034b50);
    objectiveZipPut16(lh, 4, 20);
    objectiveZipPut16(lh, 6, 0x0800);
    objectiveZipPut16(lh, 8, 0);
    objectiveZipPut16(lh, 10, time);
    objectiveZipPut16(lh, 12, date);
    objectiveZipPut32(lh, 14, crc);
    objectiveZipPut32(lh, 18, bytes.length);
    objectiveZipPut32(lh, 22, bytes.length);
    objectiveZipPut16(lh, 26, name.length);
    lh.set(name, 30);
    objectiveZipPut32(ch, 0, 0x02014b50);
    objectiveZipPut16(ch, 4, 20);
    objectiveZipPut16(ch, 6, 20);
    objectiveZipPut16(ch, 8, 0x0800);
    objectiveZipPut16(ch, 10, 0);
    objectiveZipPut16(ch, 12, time);
    objectiveZipPut16(ch, 14, date);
    objectiveZipPut32(ch, 16, crc);
    objectiveZipPut32(ch, 20, bytes.length);
    objectiveZipPut32(ch, 24, bytes.length);
    objectiveZipPut16(ch, 28, name.length);
    objectiveZipPut32(ch, 42, offset);
    ch.set(name, 46);
    local.push(lh, bytes);
    central.push(ch);
    offset += lh.length + bytes.length;
    centralSize += ch.length;
  }
  const end = new Uint8Array(22);
  objectiveZipPut32(end, 0, 0x06054b50);
  objectiveZipPut16(end, 8, entries.length);
  objectiveZipPut16(end, 10, entries.length);
  objectiveZipPut32(end, 12, centralSize);
  objectiveZipPut32(end, 16, offset);
  return new Blob([...local, ...central, end], { type: "application/zip" });
}
function objectiveSafeFileName(name) {
  let clean =
    String(name || "evidencia")
      .replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g, "_")
      .replace(/^\.+/, "_")
      .trim() || "evidencia";
  if (clean.length > 150) {
    const dot = clean.lastIndexOf("."),
      ext = dot > 0 && clean.length - dot <= 20 ? clean.slice(dot) : "";
    clean = clean.slice(0, 150 - ext.length) + ext;
  }
  return clean;
}
function objectiveStartDownload(name, blob) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 60000);
}
async function objectivePackageFiles(objId, d, ruc) {
  const files = [];
  for (const meta of d.evidenceFiles || []) {
    let file = await rbDownload(meta.url);
    if (!file && objectiveSafeUrl(meta.url)) {
      try {
        const response = await fetch(objectiveSafeUrl(meta.url));
        if (response.ok) file = await response.blob();
      } catch (_) {}
    }
    if (!file)
      throw new Error(
        `No se pudo recuperar «${meta.name}». Vuelve a adjuntarlo o elimina su referencia y valida de nuevo.`,
      );
    if (meta.size && file.size !== Number(meta.size))
      throw new Error(
        `El archivo recuperado «${meta.name}» no coincide con el adjunto registrado. Vuelve a adjuntarlo.`,
      );
    if (file.size > 25 * 1024 * 1024)
      throw new Error(`«${meta.name}» supera el límite de 25 MB.`);
    files.push({ meta, file });
  }
  return files;
}
window.downloadObjectivePackage = async function (objId) {
  const initial = state.objectivesData[objId];
  if (
    !initial ||
    !initial.validatedSignature ||
    initial.validatedSignature !==
      objectiveValidationSignature(objId, initial) ||
    objectivePendingInput() ||
    objectiveFileBusy ||
    objectiveValidationBusy ||
    objectivePackageBusy
  ) {
    toast(
      "Valida la información de este objetivo antes de descargar.",
      "warning",
    );
    return;
  }
  objectivePackageBusy = true;
  updateObjectiveValidationUi();
  try {
    const current = await validateObjectiveData(objId);
    if (
      !current ||
      !current.validatedSignature ||
      current.validatedSignature !==
        objectiveValidationSignature(objId, current)
    )
      return;
    const signature = current.validatedSignature,
      ruc = state.entity.ruc,
      meta = FLAT_40_OBJECTIVES.find((o) => o.id === objId),
      files = await objectivePackageFiles(objId, current, ruc);
    if (
      !meta ||
      state.activeObjectiveId !== objId ||
      state.entity.ruc !== ruc ||
      current.validatedSignature !== signature ||
      objectiveValidationSignature(objId, current) !== signature ||
      objectivePendingInput()
    ) {
      toast(
        "La ficha cambió durante la preparación. Revísala y valídala de nuevo.",
        "warning",
      );
      return;
    }
    const pdfName = `COBIT2019-${objId}-${state.schedule.globalStart || todayLocalISO()}.pdf`,
      pdf = objectivePdfBytes(meta, current),
      entries = [
        {
          name: "LEEME.txt",
          data: `Ficha ${objId} · COBIT 2019\r\nEl paquete incluye el PDF del objetivo y ${files.length} archivo(s) adjunto(s).\r\nLos enlaces externos aparecen en el PDF y no se descargan como archivos.\r\n`,
        },
        { name: `01-Informe/${pdfName}`, data: pdf },
      ];
    files.forEach((item, i) =>
      entries.push({
        name: `02-Evidencias/${String(i + 1).padStart(2, "0")}-${objectiveSafeFileName(item.meta.name)}`,
        data: item.file,
      }),
    );
    const zip = await objectiveMakeZip(entries);
    if (
      state.activeObjectiveId !== objId ||
      current.validatedSignature !== signature ||
      objectiveValidationSignature(objId, current) !== signature ||
      objectivePendingInput()
    ) {
      toast(
        "La ficha cambió durante la preparación. Revísala y valídala de nuevo.",
        "warning",
      );
      return;
    }
    objectiveStartDownload(
      pdfName,
      new Blob([pdf], { type: "application/pdf" }),
    );
    objectiveStartDownload(`COBIT2019-${objId}-evidencias.zip`, zip);
    toast(
      "PDF y paquete preparados. Si el navegador bloquea descargas múltiples, permítelas.",
      "success",
    );
  } catch (err) {
    console.error(err);
    toast(
      err && err.message
        ? err.message
        : "No se pudo preparar el PDF y el paquete de evidencias.",
      "error",
    );
  } finally {
    objectivePackageBusy = false;
    updateObjectiveValidationUi();
  }
};

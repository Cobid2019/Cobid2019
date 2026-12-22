"use strict";
function updateModalidadPanels() {
  const checked = document.querySelector('input[name="aud-modalidad"]:checked');
  const mod =
    currentAudit?.modalidad_auditoria || (checked ? checked.value : "");
  const common = rbEl("aud-common-panel");
  if (common) common.hidden = !mod;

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
  } else {
    pInt.classList.add("hidden");
    pExt.classList.add("hidden");
  }
}

function renderInitialDocsCards() {
  const container = document.getElementById("initial-docs-cards");
  if (!container) return;

  let uploadedCount = 0;
  container.innerHTML = INITIAL_DOC_DEFS.map((def) => {
    const doc = state.docs[def.key] || {
      status: "pending",
      name: "",
      size: "",
      date: "",
      url: "",
    };
    if (doc.status === "cloud" || doc.status === "local") uploadedCount++;

    let badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400">Pendiente</span>`;
    if (doc.status === "uploading")
      badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 animate-pulse">Subiendo...</span>`;
    else if (doc.status === "cloud")
      badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Cargado en Supabase ✓</span>`;
    else if (doc.status === "local")
      badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">Respaldado Localmente ✓</span>`;
    else if (doc.status === "error")
      badge = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">Formato inválido</span>`;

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

              ${
                hasFile
                  ? `
                <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0">
                    <p class="font-semibold truncate text-indigo-600 dark:text-indigo-400">${objectiveEscape(doc.name)}</p>
                    <p class="text-[10px] text-slate-400">${doc.size} · ${doc.date}</p>
                  </div>
                  ${doc.storageKey ? `<button type="button" onclick="window.downloadInitialDocument('${def.key}')" class="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0" title="Descargar archivo"><i class="fa-solid fa-download"></i></button>` : objectiveSafeUrl(doc.url) ? `<a href="${objectiveEscape(objectiveSafeUrl(doc.url))}" target="_blank" rel="noopener noreferrer" class="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0" title="Abrir archivo"><i class="fa-solid fa-up-right-from-square"></i></a>` : ""}
                </div>
              `
                  : ""
              }

              <label class="cursor-pointer w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${hasFile ? "bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700" : "bg-indigo-600 hover:bg-indigo-700 text-white"}">
                <i class="fa-solid ${hasFile ? "fa-arrows-rotate" : "fa-upload"}"></i>
                <span>${hasFile ? "Reemplazar Archivo" : "Seleccionar Archivo"}</span>
                <input type="file" data-doc-key="${def.key}" accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg" class="doc-file-input hidden" />
              </label>
            </div>
          `;
  }).join("");

  const pill = document.getElementById("docs-progress-pill");
  if (pill)
    pill.textContent = `${uploadedCount} / ${INITIAL_DOC_DEFS.length} Cargados`;
}

async function handleInitialDocChange(docKey, file) {
  if (!file) return;
  const prior = state.docs[docKey],
    aid = currentAudit?.id;
  if (!aid || !rbManager()) return;
  try {
    if (!(await isValidObjectiveEvidence(file)))
      throw new Error("Archivo no válido o supera 25 MB.");
    const up = await CloudRepo.uploadFile(state.entity.ruc, docKey, file);
    if (currentAudit?.id !== aid) return;
    state.docs[docKey] = {
      status: "cloud",
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB",
      date: new Date().toLocaleDateString("es-EC"),
      url: up.url,
      storageKey: up.path,
    };
    renderInitialDocsCards();
    persistState(false);
    toast("Documento cargado en Supabase.", "success");
  } catch (e) {
    state.docs[docKey] = prior;
    renderInitialDocsCards();
    toast(e.message, "error");
  }
}
window.downloadInitialDocument = async function (docKey) {
  try {
    const d = state.docs[docKey],
      f = await rbDownload(d?.url);
    if (!f) throw new Error("No hay un archivo disponible.");
    objectiveStartDownload(d.name, f);
  } catch (e) {
    toast(e.message, "error");
  }
};
async function handleSubmitSection1(e) {
  e.preventDefault();
  const audit = currentAudit;
  const submit = rbEl("form-sec-1").querySelector('button[type="submit"]');
  if (!audit || submit?.disabled) return;
  if (
    rbEl("btn-consultar-cedula").disabled ||
    rbEl("btn-consultar-ruc").disabled
  ) {
    toast("Espera a que termine la consulta.", "warning");
    return;
  }
  if (submit) submit.disabled = true;
  try {
    const ruc = document.getElementById("ent-ruc").value.trim();
    const nombre = document.getElementById("ent-nombre").value.trim();
    const tipo =
      currentAudit?.tipo_entidad || document.getElementById("ent-tipo").value;
    const sector = document.getElementById("ent-sector").value;
    const lugar = rbVal("ent-lugar");
    const areaSel = "TICs",
      otraArea = "";
    const gerente = document.getElementById("ent-gerente").value.trim();
    const cargo = document.getElementById("ent-cargo").value.trim();
    const email = document.getElementById("ent-email").value.trim();
    const fInicio = document.getElementById("ent-fecha-inicio").value;
    const fFin = document.getElementById("ent-fecha-fin").value;
    if (audit.estado === "En progreso" && fFin > audit.fecha_fin) {
      if (!(await rbFlushSave())) return;
      if (await planRequest(audit, null, fFin)) {
        rbEl("ent-fecha-fin").value = audit.fecha_fin;
        rbCacheInstitutional();
        await rbShowDashboard("plazos");
      }
      return;
    }
    if (
      state.schedule.activities.some((t) => t.start < fInicio || t.end > fFin)
    ) {
      toast(
        "Hay actividades fuera del nuevo período. Reprográmalas antes de cambiar estas fechas.",
        "warning",
      );
      return;
    }
    const alcance = document.getElementById("ent-alcance").value.trim();
    const privacyReviewed = document.getElementById("privacy-reviewed").checked;
    const tamano = document.getElementById("ent-tamano").value;
    const scopeIds = Array.from(
      document.querySelectorAll(".scope-checkbox:checked"),
      (el) => el.value,
    );
    if (!tamano || !scopeIds.length) {
      toast(
        "Selecciona el tamaño y al menos un objetivo de auditoría.",
        "warning",
      );
      return;
    }

    const rucCheck = validateEcuadorRuc(ruc);
    if (!rucCheck.ok) {
      toast(`RUC inválido: ${rucCheck.msg}`, "error");
      document.getElementById("ent-ruc").focus();
      return;
    }
    if (
      nombre.length < 3 ||
      !tipo ||
      !sector ||
      !lugar ||
      !areaSel ||
      (areaSel === "Otra" && otraArea.length < 2) ||
      gerente.length < 3 ||
      cargo.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      alcance.length < 8
    ) {
      toast(
        "Complete todos los campos obligatorios de la entidad y el alcance.",
        "error",
      );
      return;
    }

    const today = todayLocalISO();
    if (
      !fInicio ||
      !fFin ||
      (fInicio < today && fInicio !== state.schedule.globalStart)
    ) {
      toast("Seleccione fechas válidas a partir de hoy.", "error");
      return;
    }
    if (
      fInicio > addCalendarMonths(today, 12) ||
      (fFin > addCalendarMonths(fInicio, 12) && fFin !== currentAudit.fecha_fin)
    ) {
      toast(
        "El inicio debe estar dentro del próximo año y el fin no puede superar un año desde el inicio.",
        "error",
      );
      return;
    }
    if (fFin < fInicio) {
      toast("La fecha de fin no puede ser anterior al inicio.", "error");
      return;
    }
    if (!isBusinessDay(fInicio) || !isBusinessDay(fFin)) {
      toast(
        "Las fechas de inicio y fin deben ser días hábiles (Lunes a Viernes, sin feriados).",
        "error",
      );
      return;
    }
    const bDays = getBusinessDaysList(fInicio, fFin);
    if (
      bDays.length < 10 ||
      (bDays.length > 260 && fFin !== currentAudit.fecha_fin)
    ) {
      toast(
        `El período debe tener entre 10 y 260 días hábiles (actual: ${bDays.length} días hábiles).`,
        "error",
      );
      return;
    }

    const mod =
      currentAudit?.modalidad_auditoria ||
      document.querySelector('input[name="aud-modalidad"]:checked')?.value;
    if (!["Auditoría Interna", "Auditoría Externa"].includes(mod)) {
      toast("Selecciona auditoría interna o externa.", "warning");
      return;
    }
    await rbRefreshInstitutionalTeam();
    if (currentAudit !== audit) return;
    const intUnidad = document.getElementById("aud-int-unidad").value.trim();
    const consulta = rbConfirmedLead();
    if (rbAuditorDraft) rbApplyAuditorDraft(rbAuditorDraft, !!consulta);
    if (!consulta && (!audit.auditor_id || rbAuditorDraft)) {
      const msg = rbAuditorDraft
        ? "Confirma que el nombre corresponde a la cuenta indicada."
        : "Consulta la cédula de un auditor activo y confirma su cuenta antes de guardar.";
      toast(msg, "warning");
      rbEl(rbAuditorDraft ? "aud-confirmar-nombre" : "ent-cedula").focus();
      return;
    }
    const intLider =
      consulta?.nombre ||
      state.entity.auditorConsulta?.nombre ||
      rbAssignedLead();
    const intCodigo = document.getElementById("aud-int-codigo").value.trim();
    const cleanIntMembers = state.entity.intMembers
      .map((m) => m.trim())
      .filter(Boolean);

    const extFirma = document.getElementById("aud-ext-firma").value.trim();
    const extRuc = document.getElementById("aud-ext-ruc").value.trim();
    const extLider =
      consulta?.nombre ||
      state.entity.auditorConsulta?.nombre ||
      rbAssignedLead();
    const extRegistro = document
      .getElementById("aud-ext-registro")
      .value.trim();
    const extContrato = document
      .getElementById("aud-ext-contrato")
      .value.trim();
    const cleanExtMembers = state.entity.extMembers
      .map((m) => m.trim())
      .filter(Boolean);

    if (mod === "Auditoría Interna") {
      if (
        !intUnidad ||
        !intLider ||
        !intCodigo ||
        cleanIntMembers.length === 0 ||
        cleanIntMembers.length !== state.entity.intMembers.length
      ) {
        toast(
          "Complete todos los campos e integrantes del equipo de Auditoría Interna.",
          "error",
        );
        return;
      }
    }
    if (mod === "Auditoría Externa") {
      if (
        !extFirma ||
        !validateEcuadorRuc(extRuc).ok ||
        !extLider ||
        !extRegistro ||
        !extContrato ||
        cleanExtMembers.length === 0 ||
        cleanExtMembers.length !== state.entity.extMembers.length
      ) {
        toast(
          "Complete todos los campos e integrantes de la Firma Auditora Externa.",
          "error",
        );
        return;
      }
    }

    if (
      state.schedule.globalStart &&
      (state.schedule.globalStart !== fInicio ||
        state.schedule.globalEnd !== fFin)
    ) {
      const reason = await askChangeReason(
        "Cambiar las fechas de auditoría",
        "La modificación obligará a validar nuevamente el cronograma y el acta.",
      );
      if (!reason) return;
      auditChangeReason = reason;
    }

    if (currentAudit !== audit) return;
    const condiciones =
      mod === "Auditoría Externa"
        ? await gestionGuardarContrato(audit.id)
        : null;
    if (currentAudit !== audit) return;
    if (!audit.auditor_id && !(await rbLinkConfirmedLead(audit, consulta)))
      return;
    rbResetCedula();
    if (consulta) rbApplyAuditorDraft(consulta, true);
    const priorEntity = rbClone(state.entity),
      priorScope = JSON.stringify(state.scopeIds || []);
    state.entity = {
      ruc,
      nombre,
      tipo,
      tamano,
      sector,
      lugar,
      area: "TICs",
      otraArea,
      gerente,
      cargo,
      email,
      alcance,
      privacyReviewed,
      factoresAlcance: rbScopeInputs().factoresAlcance,
      auditorConsulta: consulta || priorEntity.auditorConsulta || null,
      registroRuc:
        privacyReviewed && rbRucDraft?.ruc === ruc ? rbClone(rbRucDraft) : null,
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
      ...(condiciones ? { condiciones } : {}),
      extMembers: cleanExtMembers.length ? cleanExtMembers : [""],
    };

    state.scopeIds = scopeIds;
    if (
      JSON.stringify(priorEntity) !== JSON.stringify(state.entity) ||
      priorScope !== JSON.stringify(scopeIds)
    )
      invalidateScheduleWorkflow();
    applyObjectiveScope();
    const datesChanged =
      state.schedule.globalStart !== fInicio ||
      state.schedule.globalEnd !== fFin;
    state.schedule.globalStart = fInicio;
    state.schedule.globalEnd = fFin;
    if (
      datesChanged ||
      !state.schedule.phases.length ||
      !state.schedule.phases[0].start
    ) {
      distributePhasesEvenly(fInicio, fFin);
      invalidateScheduleWorkflow();
    }

    state.sec1Completed = true;
    document.getElementById("header-entity-subtitle").textContent =
      `${state.entity.nombre} · ${state.entity.area}`;

    persistState(false);
    if (!(await rbFlushSave())) {
      state.sec1Completed = false;
      return;
    }
    rbDraftClear("institution", currentAudit.id);
    planControls();
    document.querySelectorAll('input[name="aud-modalidad"]').forEach((r) => {
      r.disabled = true;
      r.closest("label")?.classList.toggle("hidden", r.value !== mod);
    });
    updateModalidadPanels();
    if (audit.estado === "Borrador") {
      if (authSession.role === "admin") {
        await planStage(audit, true, "Planificada");
      } else {
        await rbShowDashboard("audits");
        toast(
          "Ficha guardada. El administrador debe autorizar la planificación.",
          "info",
        );
      }
      return;
    }
    toast(
      "Datos institucionales validados. Cronograma Scrum & Gantt desbloqueado.",
      "success",
    );
    window.navigateTo("sec2");
  } catch (err) {
    toast(
      err.message || "No se pudieron guardar los datos institucionales.",
      "error",
    );
  } finally {
    if (submit) submit.disabled = false;
  }
}

function restoreSection1Form() {
  rbResetCedula();
  const today = todayLocalISO();
  const max1Yr = addCalendarMonths(today, 12);
  const fStartEl = document.getElementById("ent-fecha-inicio");
  const fEndEl = document.getElementById("ent-fecha-fin");
  fStartEl.min =
    state.schedule.globalStart && state.schedule.globalStart < today
      ? state.schedule.globalStart
      : today;
  fStartEl.max = max1Yr;
  fEndEl.min = today;
  fEndEl.max = max1Yr;

  const e = state.entity;
  document.getElementById("ent-ruc").value = e.ruc || "";
  document.getElementById("ent-nombre").value = e.nombre || "";
  document.getElementById("ent-tipo").value = e.tipo || "";
  document.getElementById("ent-tipo").disabled = !!currentAudit?.tipo_entidad;
  document.getElementById("ent-tamano").value = e.tamano || "";
  rbEl("ent-lugar").value = e.lugar || currentAudit?.lugar || "";
  document.getElementById("ent-sector").value = e.sector || "";
  for (const [id, key] of [
    ["scope-risk", "riesgo"],
    ["scope-ti", "rolTI"],
    ["scope-compliance", "cumplimiento"],
    ["scope-note", "justificacion"],
  ])
    rbEl(id).value =
      e.factoresAlcance?.[key] ||
      (key === "justificacion" ? "" : "Por evaluar");
  document.getElementById("ent-gerente").value = e.gerente || "";
  document.getElementById("ent-cargo").value = e.cargo || "";
  document.getElementById("ent-email").value = e.email || "";
  document.getElementById("ent-alcance").value = e.alcance || "";
  document.getElementById("privacy-reviewed").checked =
    e.privacyReviewed === true;
  rbRucDraft = e.registroRuc?.ruc === e.ruc ? rbClone(e.registroRuc) : null;
  rbRenderRucMeta("ent-ruc", rbRucDraft);
  rbApplyAuditorDraft(e.auditorConsulta || null, !!e.auditorConsulta);
  updateEntityDuration();

  const defStart = state.schedule.globalStart || "";
  const defEnd = state.schedule.globalEnd || "";
  fStartEl.value = defStart;
  fEndEl.min = defStart || today;
  fEndEl.max = addCalendarMonths(
    currentAudit?.estado === "En progreso" ? defEnd : defStart || today,
    12,
  );
  fEndEl.value = defEnd;
  rbAutoInstitutionalEnd = "";
  updateEntityDuration();

  e.area = "TICs";
  document.getElementById("ent-area").value = "TICs";
  document.getElementById("wrap-ent-otra-area").classList.add("hidden");
  if (!["Auditoría Interna", "Auditoría Externa"].includes(e.modalidad)) {
    e.modalidad = "";
  }

  document.getElementById("aud-int-unidad").value = e.intUnidad || "";
  document.getElementById("aud-int-lider").value = e.intLider || "";
  document.getElementById("aud-int-codigo").value = e.intCodigo || "";

  document.getElementById("aud-ext-firma").value = e.extFirma || "";
  document.getElementById("aud-ext-ruc").value = e.extRuc || "";
  document.getElementById("aud-ext-lider").value = e.extLider || "";
  document.getElementById("aud-ext-registro").value = e.extRegistro || "";
  document.getElementById("aud-ext-contrato").value = e.extContrato || "";
  gestionRestaurarContrato(e.condiciones);

  renderTeamMembersLists();

  document.querySelectorAll('input[name="aud-modalidad"]').forEach((r) => {
    r.checked = r.value === e.modalidad;
    r.disabled = !!currentAudit?.modalidad_auditoria;
    r.closest("label")?.classList.toggle(
      "hidden",
      !!currentAudit?.modalidad_auditoria && r.value !== e.modalidad,
    );
  });
  updateModalidadPanels();
  renderScopeSelector(state.scopeIds);
  renderInitialDocsCards();

  if (e.nombre) {
    document.getElementById("header-entity-subtitle").textContent =
      `${e.nombre} · ${e.area}`;
  }
}

// -----------------------------------------------------------------------
// SECCIÓN 2: CRONOGRAMA SCRUM ARRASTRABLE, FASES DINÁMICAS Y 4 BOTONES
// -----------------------------------------------------------------------

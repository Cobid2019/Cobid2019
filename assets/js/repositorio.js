"use strict";
function rbFreshState(row) {
  const n = rbClone(ORIGINAL_AUDIT_STATE);
  n.entity.nombre = row.nombre_entidad || "";
  n.entity.ruc = row.ruc_entidad || "";
  n.entity.tipo = row.tipo_entidad || "";
  n.entity.sector = row.sector || "";
  n.entity.tamano = row.tamano || "";
  n.entity.area = "TICs";
  n.entity.lugar = row.lugar || "";
  n.entity.modalidad = row.modalidad_auditoria || "";
  n.scopeIds = scopeRecommendation(n.entity).ids;
  n.schedule.globalStart = row.fecha_inicio || "";
  n.schedule.globalEnd = row.fecha_fin || "";
  const days = getBusinessDaysList(
      n.schedule.globalStart,
      n.schedule.globalEnd,
    ),
    count = n.schedule.phases.length,
    chunk = Math.floor(days.length / count);
  n.schedule.workingDays = days.length;
  if (chunk > 0)
    n.schedule.phases.forEach((p, i) => {
      p.start = days[i * chunk];
      p.end = days[i === count - 1 ? days.length - 1 : (i + 1) * chunk - 1];
    });
  return n;
}
function rbFromActivity(a) {
  return {
    id: a.id,
    name: a.nombre,
    phaseIdx: a.fase_indice,
    status: a.estado,
    start: a.fecha_inicio,
    end: a.fecha_fin,
    priority: a.prioridad,
    assignee: a.ayudante_id,
    description: a.descripcion || "",
    place: a.lugar || "",
    observation: a.observaciones_ayudante || "",
  };
}
function rbActivityRow(a, id) {
  return {
    id: a.id,
    auditoria_id: id,
    nombre: a.name,
    fase_indice: Number(a.phaseIdx),
    estado: a.status,
    fecha_inicio: a.start,
    fecha_fin: a.end,
    prioridad: a.priority,
    ayudante_id: a.assignee || null,
    descripcion: a.description || null,
    lugar: a.place || null,
  };
}
async function rbSyncActivities(snapshot, id) {
  const items = snapshot.schedule.activities || [],
    ids = new Set();
  for (const a of items) {
    const row = rbActivityRow(a, id);
    ids.add(a.id);
    const old = rbActivityBase.get(a.id);
    if (!old) {
      await rbQuery(rbClient.from("actividades").insert(row));
      rbActivityBase.set(a.id, row);
      continue;
    }
    const delta = {};
    for (const k of Object.keys(row))
      if (!["id", "auditoria_id"].includes(k) && row[k] !== old[k])
        delta[k] = row[k];
    if (Object.keys(delta).length) {
      if (a.motivo) delta.motivo_cambio = a.motivo;
      delta.actualizado_en = new Date().toISOString();
      await rbQuery(
        rbClient
          .from("actividades")
          .update(delta)
          .eq("id", a.id)
          .eq("auditoria_id", id),
      );
      rbActivityBase.set(a.id, { ...old, ...row });
    }
  }
  for (const [key] of rbActivityBase) {
    if (!ids.has(key)) {
      await rbQuery(
        rbClient
          .from("actividades")
          .delete()
          .eq("id", key)
          .eq("auditoria_id", id),
      );
      rbActivityBase.delete(key);
    }
  }
}
function persistState(notify = false, _localOnly = false) {
  if (!rbManager() || !currentAudit || currentAudit.estado === "Finalizada")
    return false;
  try {
    recordAuditChanges();
    updateGlobalProgress();
    rbSavePending = {
      id: currentAudit.id,
      data: rbClone(state),
      notify: notify || rbSavePending?.notify,
    };
    rbSetCloud("checking", "Cambios pendientes de sincronizar.");
    clearTimeout(rbSaveTimer);
    rbSaveTimer = setTimeout(() => rbFlushSave(), notify ? 0 : 350);
    return true;
  } catch (e) {
    rbError(e);
    return false;
  }
}
async function rbFlushSave() {
  clearTimeout(rbSaveTimer);
  if (rbSaving) {
    const ok = await rbSaving;
    if (!ok) return false;
  }
  if (!rbSavePending) return true;
  const job = rbSavePending;
  rbSavePending = null;
  if (!rbManager() || currentAudit?.id !== job.id) return false;
  rbSaving = (async () => {
    try {
      const p = job.data,
        e = p.entity,
        s = p.schedule;
      await rbSyncActivities(p, job.id);
      const row = {
        nombre_entidad: e.nombre || null,
        ruc_entidad: e.ruc || null,
        tipo_entidad: currentAudit.tipo_entidad || e.tipo || null,
        modalidad_auditoria:
          currentAudit.modalidad_auditoria ||
          (p.sec1Completed ? e.modalidad : null),
        sector: e.sector || null,
        tamano: e.tamano || null,
        lugar: e.lugar || null,
        area_auditada: "TICs",
        fecha_inicio: s.globalStart || null,
        fecha_fin: s.globalEnd || null,
        actualizado_en: new Date().toISOString(),
      };
      // Evitar que una pestaña antigua recorte una ampliación ya aprobada.
      let update = rbClient
        .from("auditorias_cobit")
        .update(row)
        .eq("id", job.id)
        .eq("estado", currentAudit.estado);
      if (currentAudit.fecha_fin)
        update = update.eq("fecha_fin", currentAudit.fecha_fin);
      const saved = await rbQuery(update.select("id").maybeSingle());
      if (!saved)
        throw new Error(
          "El plazo, el estado o tus permisos cambiaron. Copia tus cambios y vuelve a abrir la auditoría.",
        );
      Object.assign(currentAudit, row);
      const clean = rbClone(p);
      delete clean.auditorAccounts;
      delete clean.demoMode;
      delete clean.demoStage;
      // La tabla actividades es la fuente de verdad; no duplicar estados de ayudantes.
      clean.schedule.activities = [];
      await rbQuery(
        rbClient.from("auditoria_detalles").upsert(
          {
            auditoria_id: job.id,
            estado_auditoria: clean,
            actualizado_en: new Date().toISOString(),
          },
          { onConflict: "auditoria_id" },
        ),
      );
      rbSetCloud("ok", "Guardado en Supabase.");
      if (job.notify) toast("Progreso guardado en Supabase.", "success");
      return true;
    } catch (err) {
      if (!rbSavePending) rbSavePending = job;
      rbSetCloud("error", "Cambios pendientes: " + err.message);
      toast("No se guardó en Supabase: " + err.message, "error");
      return false;
    }
  })();
  const result = await rbSaving;
  rbSaving = null;
  if (result && rbSavePending) return rbFlushSave();
  return result;
}
function rbSafeStoragePath(path) {
  const clean = String(path || "");
  if (
    !clean ||
    clean.startsWith("/") ||
    clean.includes("\\") ||
    clean.includes("\0") ||
    clean.split("/").some((seg) => !seg || seg === "." || seg === "..")
  ) {
    throw new Error("Ruta de archivo no válida.");
  }
  return clean;
}
function rbSafePathSegment(value) {
  const clean = String(value || "").trim();
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean))
    throw new Error("Identificador de ruta no válido.");
  return clean;
}
async function rbUpload(
  auditId,
  category,
  file,
  activityId = null,
  objective = null,
  description = null,
) {
  if (!file?.size || file.size > 26214400)
    throw new Error("Selecciona un archivo de hasta 25 MB.");
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (
    ![
      "pdf",
      "doc",
      "docx",
      "xls",
      "xlsx",
      "png",
      "jpg",
      "jpeg",
      "csv",
      "txt",
    ].includes(ext)
  )
    throw new Error("Formato no permitido.");
  const safeAuditId = rbSafePathSegment(auditId);
  const safeCategory = rbSafePathSegment(category);
  const path =
    category === "actividad"
      ? safeAuditId +
        "/actividades/" +
        rbSafePathSegment(activityId) +
        "/" +
        rbUuid() +
        "." +
        ext
      : safeAuditId + "/" + safeCategory + "/" + rbUuid() + "." + ext;
  await rbQuery(
    rbClient.storage.from("evidencias-cobit").upload(path, file, {
      upsert: false,
      contentType: file.type || "application/octet-stream",
    }),
  );
  try {
    await rbQuery(
      rbClient.from("evidencias").insert({
        auditoria_id: auditId,
        actividad_id: activityId,
        subido_por: authSession.userId,
        nombre_archivo: file.name,
        ruta_archivo: path,
        categoria: category,
        objetivo_codigo: objective,
        descripcion: description,
        tamano_bytes: file.size,
      }),
    );
  } catch (e) {
    try {
      await rbClient.storage.from("evidencias-cobit").remove([path]);
    } catch (_) {}
    throw new Error(
      "Se cargó el archivo, pero no pudo registrarse: " + e.message,
    );
  }
  return { path, url: "storage:" + path };
}
async function rbDownload(url) {
  if (!String(url || "").startsWith("storage:")) return null;
  const path = rbSafeStoragePath(String(url).slice(8));
  return rbQuery(rbClient.storage.from("evidencias-cobit").download(path));
}
async function rbDeleteEvidence(url) {
  if (!String(url || "").startsWith("storage:")) return;
  const path = rbSafeStoragePath(String(url).slice(8));
  await rbQuery(rbClient.storage.from("evidencias-cobit").remove([path]));
  await rbQuery(rbClient.from("evidencias").delete().eq("ruta_archivo", path));
}
const CloudRepo = {
  status: () => rbCloudState,
  detail: () => rbCloudDetail,
  ping: async () => {
    if (!rbClient || !authSession.authenticated) {
      rbSetCloud("local", "Inicia sesión para verificar la conexión.");
      return false;
    }
    try {
      await rbQuery(
        rbClient
          .from("perfiles")
          .select("id")
          .eq("id", authSession.userId)
          .single(),
      );
      rbSetCloud("ok", "Conexión y autenticación verificadas.");
      return true;
    } catch (e) {
      rbSetCloud("error", e.message);
      return false;
    }
  },
  saveState: async () => {
    persistState();
    return rbFlushSave();
  },
  uploadFile: async (_ruc, category, file) => {
    if (!currentAudit || !rbManager())
      throw new Error("Abre una auditoría autorizada.");
    return rbUpload(
      currentAudit.id,
      category.startsWith("obj_")
        ? "objetivo"
        : category === "acta_firmada"
          ? "cronograma"
          : "institucional",
      file,
      null,
      category.startsWith("obj_") ? category.slice(4) : null,
      category,
    );
  },
};
async function rbOpenAudit(id, initialView = "sec1", objective = "") {
  if (!rbManager()) return;
  rbResetCedula();
  if (currentAudit && !(await rbFlushSave())) return;
  try {
    const row = await rbQuery(
      rbClient.from("auditorias_cobit").select("*").eq("id", id).single(),
    );
    if (["Suspendida", "Cancelada"].includes(row.estado)) {
      await rbShowDashboard(
        row.estado === "Cancelada" ? "cancelled" : "audits",
      );
      toast("Este expediente está en modo de consulta.", "info");
      return;
    }
    if (row.estado === "Archivada") {
      await rbShowDashboard("archive");
      return;
    }
    const details = await rbQuery(
      rbClient
        .from("auditoria_detalles")
        .select("estado_auditoria")
        .eq("auditoria_id", id)
        .maybeSingle(),
    );
    const acts = await rbQuery(
      rbClient.from("actividades").select("*").eq("auditoria_id", id),
    );
    const base = rbFreshState(row),
      d = details?.estado_auditoria || {};
    currentAudit = row;
    STORAGE_KEY = "roles:" + authSession.userId + ":" + id;
    rbAuditId = id;
    state = {
      ...base,
      ...d,
      entity: { ...base.entity, ...d.entity },
      docs: { ...base.docs, ...d.docs },
      schedule: { ...base.schedule, ...d.schedule },
      objectivesData: { ...d.objectivesData },
      dictamen: { ...base.dictamen, ...d.dictamen },
      openDomains: { ...base.openDomains, ...d.openDomains },
    };
    delete state.auditorAccounts;
    delete state.demoMode;
    delete state.demoStage;
    state.schedule.activities = (acts || []).map(rbFromActivity);
    state.schedule.workingDays = planDias(
      state.schedule.globalStart,
      state.schedule.globalEnd,
    );
    rbActivityBase = new Map(
      state.schedule.activities.map((a) => [a.id, rbActivityRow(a, id)]),
    );
    const wasApproved = state.actaSigned === true;
    state.entity.tipo = row.tipo_entidad || state.entity.tipo;
    state.entity.modalidad =
      row.modalidad_auditoria ||
      (state.sec1Completed ? state.entity.modalidad : "");
    state.entity.lugar = row.lugar || state.entity.lugar || "";
    const oldMod = state.entity.modalidad;
    if (!["Auditoría Interna", "Auditoría Externa"].includes(oldMod)) {
      state.entity.modalidad = "";
      if (state.sec1Completed) invalidateScheduleWorkflow();
    }
    state.entity.area = "TICs";
    if (row.estado !== "Finalizada") await rbRefreshInstitutionalTeam();
    if (
      row.estado !== "Finalizada" &&
      state.actaSigned &&
      !(await rbPlanApproved(id))
    )
      invalidateScheduleWorkflow();
    auditSelectedThisSession = true;
    applyObjectiveScope();
    auditBaseline = auditSnapshot();
    restoreSection1Form();
    if (row.estado !== "Finalizada") rbRestoreInstitutionalDraft();
    planPreview();
    applyTheme(state.theme);
    updateGlobalProgress();
    if (wasApproved && !state.actaSigned) {
      persistState();
      if (!(await rbFlushSave())) return;
      toast(
        "La aprobación anterior no está vigente. Comprueba el equipo, valida y carga el acta de nuevo.",
        "warning",
      );
    }
    rbEl("roles-panel").hidden = true;
    rbSetOverlay(false);
    const planned =
      currentAudit.estado !== "Borrador" &&
      state.sec1Completed &&
      currentAudit.auditor_id;
    const signed = planned && planExecution();
    planControls();
    if (row.estado === "Finalizada") {
      window.navigateTo("sec4");
      return;
    }
    if (
      initialView === "obj" &&
      signed &&
      FLAT_40_OBJECTIVES.some((o) => o.id === objective) &&
      getObjectiveStatus(objective) !== "locked"
    )
      window.navigateToObjective(objective);
    else
      window.navigateTo(
        (initialView === "sec2" && planned) ||
          (["sec3", "sec4"].includes(initialView) && signed)
          ? initialView
          : "sec1",
      );
    rbSetCloud("ok", "Auditoría recuperada de Supabase.");
  } catch (e) {
    rbError(e);
  }
}

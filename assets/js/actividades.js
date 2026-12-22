"use strict";
function rbInstitutionalReady() {
  return (
    rbDetail?.estado_auditoria?.sec1Completed === true &&
    rbRows.find((a) => a.id === rbAuditId)?.estado !== "Borrador" &&
    !!rbRows.find((a) => a.id === rbAuditId)?.auditor_id
  );
}
function rbBlockedPlanning() {
  rbEl("rb-content").innerHTML =
    rbAuditSelector(
      '<button class="rb-btn primary" data-action="open" data-id="' +
        rbEscape(rbAuditId) +
        '">Completar Datos Institucionales</button>',
    ) +
    '<div class="rb-notice">Guarda los datos institucionales con el auditor asignado. El administrador debe cambiar el estado a Planificada para habilitar las fases y actividades.</div>';
}
async function rbRenderNewTask(page) {
  if (rbRows.find((a) => a.id === rbAuditId)?.estado === "Finalizada") {
    rbEl("rb-content").innerHTML =
      rbAuditSelector() +
      '<p class="rb-notice">Auditoría finalizada. Selecciona otra auditoría.</p>';
    return;
  }
  if (!rbRows.length) {
    rbEmptyAudit();
    return;
  }
  if (!(await rbLoadTeam(page, true))) return;
  if (!rbInstitutionalReady()) {
    rbBlockedPlanning();
    return;
  }
  const audit = rbRows.find((a) => a.id === rbAuditId),
    assigned = rbPeople.filter(
      (p) =>
        p.rol === "ayudante" &&
        p.activo &&
        rbTeams.some((t) => t.ayudante_id === p.id),
    ),
    phases =
      rbDetail?.estado_auditoria?.schedule?.phases ||
      rbFreshState(audit).schedule.phases;
  rbEl("rb-content").innerHTML = rbView("newtask", {
    selector: rbAuditSelector(
      '<button data-action="tab" data-id="team" class="rb-btn">Ver equipo</button>',
    ),
    ayudantes: rbPersonOptions(assigned),
    fases: phases
      .map(
        (p, i) => '<option value="' + i + '">' + rbEscape(p.name) + "</option>",
      )
      .join(""),
    inicio: rbEscape(phases[0]?.start || audit.fecha_inicio || ""),
    fin: rbEscape(phases[0]?.end || audit.fecha_fin || ""),
    prioridades: rbOptions(["Media", "Alta", "Baja"]),
    lugar: rbEscape(audit.lugar || ""),
  });
  const draft = rbDraftRead("newtask", rbAuditId);
  if (draft) rbRestoreFields(draft.values);
  planDates("rb-act", audit);
}

async function rbPlanApproved(id) {
  if (!id) return false;
  const { data, error } = await rbClient.rpc("cronograma_habilitado", {
    p_auditoria_id: id,
  });
  if (error)
    throw new Error(
      "No se pudo consultar la aprobación del cronograma. Comprueba que se ejecutó sql/seguimiento-seguro.sql: " +
        error.message,
    );
  return data === true;
}
async function rbRequirePlan(id) {
  if (
    (currentAudit?.id === id
      ? currentAudit.estado
      : rbRows.find((x) => x.id === id)?.estado) !== "En progreso" ||
    !(await rbPlanApproved(id))
  )
    throw new Error(
      "Para registrar avances, el administrador debe iniciar la auditoría con el acta vigente.",
    );
}
async function rbRenderTasks(page = rbPageSeq) {
  const isHelper = authSession.role === "ayudante";
  if (!isHelper && !rbRows.length) {
    rbEmptyAudit();
    return;
  }
  if (!isHelper && !(await rbLoadTeam(page, true))) return;
  if (!isHelper && !rbInstitutionalReady()) {
    rbBlockedPlanning();
    return;
  }
  const tasks = isHelper
    ? rbTasks
    : rbTasks.filter((a) => a.auditoria_id === rbAuditId);
  const evidences = await rbQuery(
    rbClient.from("evidencias").select("*").eq("categoria", "actividad"),
  );
  const ids = [
    ...new Set(
      tasks.map((t) => t.auditoria_id).concat(isHelper ? [] : [rbAuditId]),
    ),
  ];
  const approved = new Map(
    await Promise.all(
      ids.map(async (id) => [
        id,
        rbRows.find((a) => a.id === id)?.estado === "En progreso" &&
          (await rbPlanApproved(id)),
      ]),
    ),
  );
  if (page !== rbPageSeq) return;
  const teamBlock = isHelper
    ? ""
    : rbAuditSelector(
        rbRows.find((row) => row.id === rbAuditId)?.estado === "Finalizada"
          ? ""
          : '<button data-action="tab" data-id="newtask" class="rb-btn primary"><i class="fa-solid fa-plus"></i> Nueva actividad</button><button data-action="schedule" data-id="' +
              rbEscape(rbAuditId) +
              '" class="rb-btn">Abrir cronograma COBIT</button>',
      );
  const cards = tasks
    .map((t) => {
      const a = rbRows.find((r) => r.id === t.auditoria_id) || {},
        files = evidences.filter((e) => e.actividad_id === t.id);
      const unlocked = approved.get(t.auditoria_id) === true,
        access =
          unlocked &&
          ["Por Hacer", "En Progreso"].includes(t.estado) &&
          !["Archivada", "Finalizada"].includes(a.estado);
      const buttons = isHelper
        ? access
          ? '<div class="rb-card"><label class="rb-label">Observación<textarea id="rb-obs-' +
            rbEscape(t.id) +
            '">' +
            rbEscape(
              rbDraftRead("observation", t.id)?.value ??
                t.observaciones_ayudante ??
                "",
            ) +
            '</textarea></label><div class="rb-actions" style="margin-top:8px"><button class="rb-btn" data-action="advance" data-id="' +
            rbEscape(t.id) +
            '" data-state="En Progreso">Marcar en progreso</button><button class="rb-btn primary" data-action="advance" data-id="' +
            rbEscape(t.id) +
            '" data-state="En Revisión">Enviar a revisión</button></div><form data-form="file" data-id="' +
            rbEscape(t.id) +
            '" style="margin-top:12px"><label class="rb-label">Adjuntar evidencia<input type="file" name="file" required accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt,.csv"></label><button class="rb-btn" type="submit" style="margin-top:7px">Subir evidencia</button></form></div>'
          : !unlocked
            ? '<p class="rb-notice" style="margin-top:10px">Seguimiento bloqueado hasta que se cargue el acta vigente y se inicie la auditoría.</p>'
            : '<p class="rb-muted" style="margin-top:10px">La actividad no admite nuevos avances en su estado actual.</p>'
        : '<div class="rb-actions" style="margin-top:12px"><label class="rb-label">Estado<select data-status-id="' +
          rbEscape(t.id) +
          '" ' +
          (unlocked && !["Archivada", "Finalizada"].includes(a.estado)
            ? ""
            : "disabled") +
          ">" +
          ["Por Hacer", "En Progreso", "En Revisión", "Completado"]
            .map(
              (s) =>
                '<option value="' +
                s +
                '" ' +
                (s === t.estado ? "selected" : "") +
                ">" +
                s +
                "</option>",
            )
            .join("") +
          '</select></label><label class="rb-label">Responsable<select data-assignee-id="' +
          rbEscape(t.id) +
          '"><option value="">Sin asignar</option>' +
          rbTeams
            .filter(
              (m) =>
                m.ayudante_id === t.ayudante_id ||
                rbPeople.some(
                  (p) =>
                    p.id === m.ayudante_id && p.activo && p.rol === "ayudante",
                ),
            )
            .map(
              (m) =>
                '<option value="' +
                rbEscape(m.ayudante_id) +
                '" ' +
                (m.ayudante_id === t.ayudante_id ? "selected" : "") +
                ">" +
                rbEscape(rbNames(m.ayudante_id)) +
                "</option>",
            )
            .join("") +
          '</select></label><button class="rb-btn danger" data-action="delete-task" data-id="' +
          rbEscape(t.id) +
          '">Eliminar</button></div>';
      return (
        '<article class="rb-card"><div class="rb-split"><div><div class="rb-card-title">' +
        rbEscape(t.nombre) +
        '</div><p class="rb-muted">' +
        rbEscape(a.nombre_auditoria || a.nombre_entidad || "Auditoría") +
        " · " +
        rbEscape(t.prioridad) +
        " prioridad</p></div>" +
        rbStatus(t.estado) +
        '</div><div class="rb-grid" style="margin:12px 0"><div><span class="rb-muted">Auditor responsable</span><p>' +
        rbEscape(rbNames(a.auditor_id)) +
        '</p></div><div><span class="rb-muted">Ayudante</span><p>' +
        rbEscape(rbNames(t.ayudante_id)) +
        '</p></div><div><span class="rb-muted">Lugar</span><p>' +
        rbEscape(t.lugar || a.lugar || "Por definir") +
        '</p></div><div><span class="rb-muted">Fechas</span><p>' +
        rbDate(t.fecha_inicio) +
        " al " +
        rbDate(t.fecha_fin) +
        '</p></div></div><p class="rb-text">' +
        rbEscape(t.descripcion || "") +
        "</p>" +
        (t.observaciones_ayudante
          ? '<p class="rb-muted" style="margin:7px 0">Observación: ' +
            rbEscape(t.observaciones_ayudante) +
            "</p>"
          : "") +
        '<div style="margin-top:10px"><b style="font-size:13px">Evidencias (' +
        files.length +
        ")</b>" +
        files
          .map(
            (f) =>
              '<div class="rb-actions" style="margin-top:6px"><button class="rb-btn" data-action="download" data-id="' +
              rbEscape(f.id) +
              '">' +
              rbEscape(f.nombre_archivo) +
              "</button></div>",
          )
          .join("") +
        "</div>" +
        (a.estado === "Finalizada" ? "" : buttons) +
        (t.estado !== "Completado" &&
        (a.estado === "En progreso" ||
          (!isHelper && a.estado === "Planificada"))
          ? '<div class="rb-actions plan-gap">' +
            planBoton("Solicitar ampliación", "plan-request", t.id) +
            "</div>"
          : "") +
        "</article>"
      );
    })
    .join("");
  rbEl("rb-content").innerHTML = rbView("tasks", {
    selector: teamBlock,
    aviso:
      !isHelper &&
      rbRows.find((row) => row.id === rbAuditId)?.estado !== "Finalizada" &&
      !approved.get(rbAuditId)
        ? '<div class="rb-notice"><i class="fa-solid fa-lock"></i><div>Planificación disponible. Los avances se habilitan cuando el acta está vigente y el administrador inicia la auditoría.</div></div>'
        : "",
    indicadores: rbStats([
      ["Por hacer", tasks.filter((t) => t.estado === "Por Hacer").length],
      ["En progreso", tasks.filter((t) => t.estado === "En Progreso").length],
      ["En revisión", tasks.filter((t) => t.estado === "En Revisión").length],
      ["Completadas", tasks.filter((t) => t.estado === "Completado").length],
    ]),
    titulo: isHelper ? "Actividades asignadas" : "Actividades de la auditoría",
    tarjetas:
      cards ||
      '<div class="rb-empty">No hay actividades asignadas por el momento.</div>',
  });
}
async function rbInvalidatePlan(id) {
  const detail = await rbQuery(
    rbClient
      .from("auditoria_detalles")
      .select("estado_auditoria")
      .eq("auditoria_id", id)
      .maybeSingle(),
  );
  if (!detail?.estado_auditoria) return;
  const d = detail.estado_auditoria;
  if (d.scheduleValidated || d.actaPdfDownloaded || d.actaSigned) {
    d.scheduleValidated = false;
    d.actaPdfDownloaded = false;
    d.actaSigned = false;
    d.actaFile = null;
    await rbQuery(
      rbClient
        .from("auditoria_detalles")
        .update({
          estado_auditoria: d,
          actualizado_en: new Date().toISOString(),
        })
        .eq("auditoria_id", id),
    );
  }
}
async function rbCreateTask() {
  if (!(await rbLoadTeam(rbPageSeq, true)) || !rbInstitutionalReady())
    throw new Error("Completa primero los Datos Institucionales.");
  const audit = rbRows.find((a) => a.id === rbAuditId),
    phases =
      rbDetail?.estado_auditoria?.schedule?.phases ||
      rbFreshState(audit).schedule.phases;
  const i = Number(rbVal("rb-act-phase")),
    s = rbVal("rb-act-start"),
    e = rbVal("rb-act-end"),
    p = phases[i];
  if (!s || !e || e < s || !isBusinessDay(s) || !isBusinessDay(e))
    throw new Error("Selecciona fechas hábiles válidas.");
  if (p?.start && p?.end && (s < p.start || e > p.end))
    throw new Error(
      "La actividad debe quedar dentro de la fase seleccionada: " +
        p.start +
        " a " +
        p.end +
        ".",
    );
  await planCheck(rbAuditId, rbVal("rb-act-helper"), s, e, audit.estado);
  await rbQuery(
    rbClient.from("actividades").insert({
      id: rbUuid(),
      auditoria_id: rbAuditId,
      ayudante_id: rbVal("rb-act-helper") || null,
      nombre: rbVal("rb-act-name"),
      descripcion: rbVal("rb-act-desc"),
      lugar: rbVal("rb-act-place"),
      fase_indice: i,
      fecha_inicio: s,
      fecha_fin: e,
      prioridad: rbVal("rb-act-priority"),
      estado: "Por Hacer",
    }),
  );
  await rbInvalidatePlan(rbAuditId);
  rbDraftClear("newtask", rbAuditId);
  await rbShowDashboard("tasks");
}

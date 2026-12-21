"use strict";
function rbRenderSummary() {
  const helper = authSession.role === "ayudante",
    open = rbTasks.filter((t) => t.estado !== "Completado");
  const stats = helper
    ? [
        ["Asignadas", rbTasks.length],
        ["Por hacer", rbTasks.filter((t) => t.estado === "Por Hacer").length],
        [
          "En progreso o revisión",
          rbTasks.filter((t) =>
            ["En Progreso", "En Revisión"].includes(t.estado),
          ).length,
        ],
        [
          "Completadas",
          rbTasks.filter((t) => t.estado === "Completado").length,
        ],
      ]
    : [
        ["Auditorías", rbRows.length],
        [
          "En progreso",
          rbRows.filter((a) => a.estado === "En progreso").length,
        ],
        ["Finalizadas", rbRows.filter((a) => a.estado === "Finalizada").length],
        [
          "Actividades en revisión",
          rbTasks.filter((t) => t.estado === "En Revisión").length,
        ],
      ];
  const rows = helper
    ? open
        .slice(0, 6)
        .map(
          (t) =>
            "<tr><td>" +
            rbEscape(t.nombre) +
            "</td><td>" +
            rbEscape(
              rbAuditName(t.auditoria_id) ||
                "Auditoría",
            ) +
            "</td><td>" +
            rbDate(t.fecha_fin) +
            "</td><td>" +
            rbStatus(t.estado) +
            "</td></tr>",
        )
    : rbRows
        .slice(0, 6)
        .map(
          (a) =>
            "<tr><td>" +
            rbEscape(a.nombre_auditoria || a.nombre_entidad || "Sin nombre") +
            "</td><td>" +
            rbEscape(rbNames(a.auditor_id)) +
            "</td><td>" +
            rbDate(a.fecha_inicio) +
            "</td><td>" +
            rbStatus(a.estado) +
            "</td></tr>",
        );
  rbEl("rb-content").innerHTML = rbView("home", {
    indicadores: rbStats(stats),
    titulo: helper ? "Próximas actividades pendientes" : "Auditorías recientes",
    destino: helper ? "tasks" : "audits",
    tabla: rows.length
      ? '<div class="rb-scroll"><table class="rb-table"><thead><tr><th>' +
        (helper ? "Actividad" : "Auditoría") +
        "</th><th>" +
        (helper ? "Auditoría" : "Auditor") +
        "</th><th>" +
        (helper ? "Fecha límite" : "Inicio") +
        "</th><th>Estado</th></tr></thead><tbody>" +
        rows.join("") +
        "</tbody></table></div>"
      : '<div class="rb-empty">' +
        (helper
          ? "No tienes actividades pendientes."
          : "Todavía no hay auditorías registradas.") +
        "</div>",
  });
}
function rbAuditCards(audits) {
  const helper = authSession.role === "ayudante";
  return audits.length
    ? audits
        .map(
          (a) =>
            '<article class="rb-card"><div class="rb-split"><div><div class="rb-card-title">' +
            rbEscape(a.nombre_auditoria || a.nombre_entidad || "Sin nombre") +
            '</div><p class="rb-muted">' +
            (a.nombre_auditoria && a.nombre_entidad ? rbEscape(a.nombre_entidad) + " · " : "") +
            rbEscape(a.ruc_entidad || "RUC por completar") +
            " · " +
            rbEscape(a.lugar || "Lugar por completar") +
            '</p><p class="rb-muted">Auditor: ' +
            rbEscape(rbNames(a.auditor_id)) +
            " · " +
            rbDate(a.fecha_inicio) +
            " al " +
            rbDate(a.fecha_fin) +
            "</p></div>" +
            rbStatus(a.estado) +
            "</div>" +
            (helper
              ? ""
              : a.estado === "Archivada"
              ? '<div class="rb-actions" style="margin-top:12px"><button class="rb-btn" data-action="audit-state" data-id="' + rbEscape(a.id) + '" data-state="Borrador">Reactivar</button></div>'
              : '<div class="rb-actions" style="margin-top:12px"><button class="rb-btn primary" data-action="open" data-id="' +
                rbEscape(a.id) +
                '">Abrir evaluación COBIT</button><button class="rb-btn" data-action="team" data-id="' +
                rbEscape(a.id) +
                '">Equipo</button><button class="rb-btn" data-action="audit-tasks" data-id="' +
                rbEscape(a.id) +
                '">Actividades</button><button class="rb-btn" data-action="audit-state" data-id="' +
                rbEscape(a.id) +
                '" data-state="' +
                'Archivada">Archivar' +
                "</button></div>") +
            "</article>",
        )
        .join("")
    : '<div class="rb-empty">No hay auditorías que mostrar.</div>';
}
function rbFilterAuditList() {
  const query = rbVal("rb-audit-search").toLocaleLowerCase(),
    status = rbVal("rb-filter-status");
  const result = rbRows.filter(
    (a) =>
      (!status || a.estado === status) &&
      [a.nombre_auditoria, a.nombre_entidad, a.ruc_entidad, a.lugar, rbNames(a.auditor_id)]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query),
  );
  const list = rbEl("rb-audit-results");
  if (list) list.innerHTML = rbAuditCards(result);
}
function rbRenderAudits() {
  rbEl("rb-content").innerHTML = rbView(rbTab === "archive" ? "archive" : "audits", {
    crear: rbManager()
      ? '<button class="rb-btn primary" data-action="tab" data-id="newaudit"><i class="fa-solid fa-plus"></i> Nueva auditoría</button>'
      : "",
    estados: rbOptions(["Borrador", "En progreso", "Finalizada"]),
    auditorias: rbAuditCards(rbRows),
  });
}
function rbRenderNewAudit() {
  rbEl("rb-content").innerHTML = rbView("newaudit", {
    tipos: rbOptions(["Pública", "Privada"]),
    sectores: rbOptions([
      "Educación",
      "Gobierno y administración pública",
      "Industria y manufactura",
      "Servicios financieros",
      "Salud",
      "Comercio",
      "Tecnología y telecomunicaciones",
      "Servicios profesionales",
      "Transporte y logística",
      "Energía y recursos naturales",
      "Agropecuario",
      "Organización sin fines de lucro",
      "Otro",
    ]),
  });
  const draft = rbDraftRead("newaudit", "");
  if (draft)
    rbRestoreFields(
      Object.fromEntries(
        Object.entries(draft.values || {}).filter(([id]) =>
          RB_NEW_FIELDS.includes(id),
        ),
      ),
    );
}
async function rbCreateAudit() {
  const id = rbUuid();
  const row = {
    id,
    auditor_id: authSession.role === "admin" ? null : authSession.userId,
    modalidad_auditoria: null,
    nombre_auditoria: rbVal("rb-audit-name"),
    nombre_entidad: null,
    tipo_entidad: rbVal("rb-audit-type"),
    sector: rbVal("rb-audit-sector"),
    tamano: null,
    area_auditada: "TICs",
    lugar: null,
    fecha_inicio: null,
    fecha_fin: null,
    estado: "Borrador",
  };
  if (
    row.nombre_auditoria.length < 3 ||
    !["Pública", "Privada"].includes(row.tipo_entidad) ||
    !row.sector
  )
    throw new Error(
      "Completa el nombre de la auditoría, tipo de entidad y sector.",
    );
  const initial = rbFreshState(row);
  try {
    await rbQuery(rbClient.from("auditorias_cobit").insert(row));
  } catch (err) {
    if (/nombre_auditoria|Selecciona la modalidad|violates not-null constraint/i.test(err.message)) {
      throw new Error("Falta actualizar la base de datos. Ejecuta 01-actualizar.sql en Supabase y vuelve a intentarlo.");
    }
    throw err;
  }
  await rbQuery(
    rbClient
      .from("auditoria_detalles")
      .insert({ auditoria_id: id, estado_auditoria: initial }),
  );
  rbAuditId = id;
  rbDraftClear("newaudit", "");
  await rbOpenAudit(id);
  toast("Auditoría creada. Completa los Datos Institucionales.", "success");
}
function rbEmptyAudit() {
  rbEl("rb-content").innerHTML =
    '<section class="rb-panel"><div class="rb-empty">Crea una auditoría antes de continuar.</div><div class="rb-actions" style="margin-top:12px"><button class="rb-btn primary" data-action="tab" data-id="newaudit">Nueva auditoría</button></div></section>';
}
function rbAuditSelector(buttons = "") {
  const options = rbRows
    .map(
      (a) =>
        '<option value="' +
        rbEscape(a.id) +
        '" ' +
        (a.id === rbAuditId ? "selected" : "") +
        ">" +
        rbEscape(a.nombre_auditoria || a.nombre_entidad || "Sin nombre") +
        "</option>",
    )
    .join("");
  return (
    '<section class="rb-panel"><div class="rb-audit-selector"><label class="rb-label">Auditoría seleccionada<select id="rb-select-audit">' +
    options +
    "</select></label>" +
    buttons +
    "</div></section>"
  );
}
async function rbLoadTeam(page, detail = false) {
  const chosen = rbAuditId;
  const [teams, d] = await Promise.all([
    rbQuery(
      rbClient.from("equipo_auditoria").select("*").eq("auditoria_id", chosen),
    ),
    detail
      ? rbQuery(
          rbClient
            .from("auditoria_detalles")
            .select("estado_auditoria")
            .eq("auditoria_id", chosen)
            .maybeSingle(),
        )
      : Promise.resolve(null),
  ]);
  if (page !== rbPageSeq || chosen !== rbAuditId) return false;
  rbTeams = teams;
  if (detail) rbDetail = d;
  return true;
}
async function rbRenderTeamSection(page) {
  if (!rbRows.length) {
    rbEmptyAudit();
    return;
  }
  if (!(await rbLoadTeam(page))) return;
  const audit = rbRows.find((a) => a.id === rbAuditId),
    helpers = rbPeople.filter((p) => p.activo && p.rol === "ayudante"),
    choices = helpers.filter(
      (p) => !rbTeams.some((t) => t.ayudante_id === p.id),
    );
  rbEl("rb-content").innerHTML = rbView("team", {
    selector: rbAuditSelector(
      '<button data-action="open" data-id="' +
        rbEscape(rbAuditId) +
        '" class="rb-btn">Abrir evaluación COBIT</button>',
    ),
    auditor: rbEscape(rbNames(audit.auditor_id)),
    entidad: rbEscape(audit.nombre_auditoria || audit.nombre_entidad),
    equipo: rbTeams.length
      ? rbTeams
          .map(
            (t) =>
              '<div class="rb-card rb-split"><div><b>' +
              rbEscape(rbNames(t.ayudante_id)) +
              '</b><p class="rb-muted">Ayudante de auditoría</p></div><button class="rb-btn danger" data-action="remove-helper" data-id="' +
              rbEscape(t.ayudante_id) +
              '">Retirar</button></div>',
          )
          .join("")
      : '<div class="rb-empty" style="margin:12px 0">Sin ayudantes asignados.</div>',
    asignacion: choices.length
      ? '<form data-form="helper" class="rb-grid"><label class="rb-label">Ayudante disponible<select id="rb-add-helper" required><option value="">Seleccionar...</option>' +
        rbPersonOptions(choices) +
        '</select></label><button type="submit" class="rb-btn primary">Asignar ayudante</button></form>'
      : '<p class="rb-muted">No hay otros ayudantes activos disponibles.</p>',
  });
}

function rbAuditName(id) {
  const row = rbRows.find(a => a.id === id);
  return row?.nombre_auditoria || row?.nombre_entidad;
}

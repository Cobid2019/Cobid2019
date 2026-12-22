"use strict";
const rbTabInfo = {
  home: [
    "Inicio",
    "fa-house",
    "Consulta los indicadores y la actividad reciente.",
  ],
  audits: [
    "Auditorías",
    "fa-folder-open",
    "Consulta y continúa las auditorías registradas.",
  ],
  cancelled: [
    "Auditorías canceladas",
    "fa-ban",
    "Consulta los expedientes que terminaron antes de completar la auditoría.",
  ],
  archive: [
    "Auditorías archivadas",
    "fa-box-archive",
    "Consulta las auditorías que se retiraron del listado principal.",
  ],
  newaudit: [
    "Nueva auditoría",
    "fa-circle-plus",
    "Escribe el nombre de la auditoría y elige el tipo de entidad y el sector.",
  ],
  team: [
    "Equipo de auditoría",
    "fa-users",
    "Asigna ayudantes a la auditoría seleccionada.",
  ],
  plazos: [
    "Plazos y cambios",
    "fa-calendar-check",
    "Revisa solicitudes, decisiones y versiones del cronograma.",
  ],
  tasks: [
    "Actividades",
    "fa-list-check",
    "Consulta el estado, los responsables y las evidencias.",
  ],
  newtask: [
    "Nueva actividad",
    "fa-calendar-plus",
    "Planifica el trabajo y asigna un responsable.",
  ],
  users: [
    "Gestión de usuarios",
    "fa-user-shield",
    "Administra los perfiles registrados.",
  ],
  newuser: [
    "Registrar usuario",
    "fa-user-plus",
    "Crea una cuenta de auditor o ayudante de auditoría.",
  ],
  account: [
    "Mi cuenta",
    "fa-user-gear",
    "Consulta tu perfil y cambia tu contraseña.",
  ],
  history: [
    "Historial",
    "fa-clock-rotate-left",
    "Consulta las acciones registradas en Supabase.",
  ],
};
function rbNavigation() {
  if (authSession.role === "ayudante")
    return [
      [
        "Mi espacio",
        ["home", "tasks", "plazos", "audits", "archive", "cancelled"],
      ],
      ["Cuenta", ["account"]],
    ];
  return [
    ["General", ["home", "audits", "newaudit", "archive", "cancelled"]],
    ["Planificación y seguimiento", ["team", "tasks", "newtask", "plazos"]],
    [
      "Administración",
      authSession.role === "admin"
        ? ["users", "newuser", "history"]
        : ["history"],
    ],
    ["Cuenta", ["account"]],
  ];
}
function rbTitle(t) {
  if (t === "home") return "Inicio";
  if (t === "audits")
    return authSession.role === "admin"
      ? "Auditorías"
      : authSession.role === "ayudante"
        ? "Auditorías asignadas"
        : "Mis auditorías";
  if (t === "tasks" && authSession.role === "ayudante")
    return "Mis actividades";
  return rbTabInfo[t][0];
}
function rbCloseMenu() {
  rbEl("roles-panel").classList.remove("rb-menu-open");
  rbEl("rb-menu-toggle").setAttribute("aria-expanded", "false");
}
function rbRenderNav() {
  rbEl("rb-nav").innerHTML = rbNavigation()
    .map(
      ([group, tabs]) =>
        '<div class="rb-nav-group">' +
        group +
        "</div>" +
        tabs
          .map(
            (t) =>
              '<button type="button" data-action="tab" data-id="' +
              t +
              '" class="rb-nav-button ' +
              (rbTab === t ? "active" : "") +
              '" ' +
              (rbTab === t ? 'aria-current="page"' : "") +
              '><i class="fa-solid ' +
              rbTabInfo[t][1] +
              '" aria-hidden="true"></i><span>' +
              rbTitle(t) +
              "</span></button>",
          )
          .join(""),
    )
    .join("");
  rbEl("rb-person").textContent = authSession.displayName;
  rbEl("rb-role-badge").textContent = rbRoleName(authSession.role);
  rbEl("rb-sidebar-role").textContent = rbRoleName(authSession.role);
  rbEl("rb-sidebar-user").textContent = authSession.displayName;
}
async function rbShowDashboard(tab) {
  if (!authSession.authenticated) return;
  if (currentAudit && !(await rbFlushSave())) return;
  rbResetCedula();
  rbAuditorDraft = null;
  planLog = null;
  ++planSeq;
  rbRucDraft = null;
  rbNewRucDraft = null;
  currentAudit = null;
  auditSelectedThisSession = false;
  clearTimeout(objectiveDraftTimer);
  window.closeAllModals();
  window.closeMobileSidebar();
  rbEl("roles-panel").hidden = false;
  rbSetOverlay(true);
  const available = rbNavigation().flatMap((x) => x[1]);
  const requested = tab || rbTab || "home";
  rbTab = available.includes(requested) ? requested : "home";
  rbRoute(
    rbTab,
    ["team", "tasks", "newtask", "plazos"].includes(rbTab) ? rbAuditId : null,
  );
  rbEl("roles-panel").dataset.pagina = rbTab;
  rbCloseMenu();
  rbRenderNav();
  rbEl("rb-main-scroll").scrollTop = 0;
  rbEl("rb-panel-error").textContent = "";
  rbEl("rb-content").innerHTML =
    '<p class="rb-muted">Cargando datos de Supabase…</p>';
  rbEl("rb-heading").innerHTML =
    "<h1>" +
    rbTitle(rbTab) +
    '</h1><p class="rb-muted">' +
    rbEscape(
      rbTab === "home"
        ? "Bienvenido/a, " + authSession.displayName
        : rbTabInfo[rbTab][2],
    ) +
    "</p>";
  if (rbTab === "home") {
    const heading = rbEl("rb-heading");
    heading.innerHTML =
      '<div><span class="eyebrow">PANEL PRINCIPAL</span><h1>Hola, ' +
      rbEscape(authSession.displayName) +
      "</h1><p>Consulta tus actividades y el avance de las auditorías.</p></div>" +
      (rbManager()
        ? '<button type="button" class="rb-btn primary" data-action="tab" data-id="newaudit"><i class="fa-solid fa-plus"></i> Nueva auditoría</button>'
        : '<button type="button" class="rb-btn primary" data-action="tab" data-id="tasks">Mis actividades <i class="fa-solid fa-arrow-right"></i></button>');
  }
  const page = ++rbPageSeq;
  try {
    const [rows, tasks, people] = await Promise.all([
      rbQuery(
        rbClient
          .from("auditorias_cobit")
          .select("*")
          .order("actualizado_en", { ascending: false }),
      ),
      rbQuery(
        rbClient
          .from("actividades")
          .select("*")
          .order("fecha_fin", { ascending: true }),
      ),
      rbQuery(
        rbClient
          .from("perfiles")
          .select("id,nombre,rol,activo")
          .order("nombre"),
      ),
    ]);
    if (page !== rbPageSeq) return;
    const separate = { archive: "Archivada", cancelled: "Cancelada" }[rbTab];
    const work = ["team", "tasks", "newtask", "plazos"].includes(rbTab);
    rbRows = rows.filter((a) =>
      separate
        ? a.estado === separate
        : !["Archivada", "Cancelada"].includes(a.estado) &&
          (!work || a.estado !== "Suspendida"),
    );
    const visible = new Set(
      rbRows.filter((a) => a.estado !== "Suspendida").map((a) => a.id),
    );
    rbTasks = tasks.filter((t) => visible.has(t.auditoria_id));
    rbPeople = people;
    if (separate) {
      rbEl("rb-sidebar-context").textContent =
        rbTabInfo[rbTab][0] + " · " + rbRows.length;
      rbRenderAudits();
      return;
    }
    if (rbTab === "audits" && rbManager()) {
      const pending = await planRPC("gestion_pendientes", {}).catch(() => null);
      if (page !== rbPageSeq) return;
      gestionSolicitudes = new Set(pending || []);
      if (!pending)
        rbEl("rb-panel-error").textContent =
          "No se pudo consultar el estado de las solicitudes. Comprueba la conexión y la instalación de 05-estados.sql.";
    }
    if (!rbRows.some((a) => a.id === rbAuditId))
      rbAuditId = rbRows[0]?.id || null;
    const chosen = rbRows.find((a) => a.id === rbAuditId);
    rbEl("rb-sidebar-context").innerHTML = rbManager()
      ? "<b>Auditoría seleccionada</b>" +
        rbEscape(
          chosen?.nombre_auditoria || chosen?.nombre_entidad || "Ninguna",
        )
      : "<b>Auditorías asignadas</b>" + rbRows.length;
    if (rbTab === "home") rbRenderSummary();
    else if (rbTab === "audits") rbRenderAudits();
    else if (rbTab === "newaudit") rbRenderNewAudit();
    else if (rbTab === "team") await rbRenderTeamSection(page);
    else if (rbTab === "tasks") await rbRenderTasks(page);
    else if (rbTab === "plazos") await planPlazos(page);
    else if (rbTab === "newtask") await rbRenderNewTask(page);
    else if (rbTab === "users" && authSession.role === "admin")
      await rbRenderUsers();
    else if (rbTab === "newuser" && authSession.role === "admin")
      rbRenderRegister();
    else if (rbTab === "account") rbRenderAccount();
    else if (rbTab === "history") await rbRenderHistory();
  } catch (e) {
    if (page !== rbPageSeq) return;
    rbEl("rb-content").innerHTML =
      '<div class="rb-empty">No fue posible cargar los datos. Usa Actualizar para reintentar.</div>';
    rbError(e);
  }
}
window.rbNavigatePanel = (t) => rbShowDashboard(t);
window.showWelcome = () => rbShowDashboard("home");
window.openAdminUsersModal = () => rbShowDashboard("users");
window.recoverAuditFromCloud = () => rbShowDashboard("audits");
window.openCloudStatusModal = () => {
  renderCloudStatus(CloudRepo.status());
  window.openModal("modal-cloud");
};
window.resetFullAudit = () =>
  toast(
    "No se elimina una auditoría desde este prototipo. Consulta el panel.",
    "warning",
  );
function rbNames(id) {
  return rbPeople.find((p) => p.id === id)?.nombre || "Sin asignar";
}
function rbStats(items) {
  return (
    '<div class="rb-stats">' +
    items
      .map(
        ([label, n]) =>
          '<div class="rb-stat"><span class="rb-muted">' +
          label +
          "</span><b>" +
          n +
          "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
const rbOptions = (values) =>
  values
    .map(
      (v) => '<option value="' + rbEscape(v) + '">' + rbEscape(v) + "</option>",
    )
    .join("");
const rbPersonOptions = (people) =>
  people
    .map(
      (p) =>
        '<option value="' +
        rbEscape(p.id) +
        '">' +
        rbEscape(p.nombre) +
        "</option>",
    )
    .join("");

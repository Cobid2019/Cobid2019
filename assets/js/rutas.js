"use strict";
const rbPages = {
  login: "login",
  home: "dashboard",
  audits: "auditorias",
  archive: "archivadas",
  cancelled: "canceladas",
  newaudit: "nueva-auditoria",
  team: "equipo",
  tasks: "actividades",
  plazos: "plazos",
  newtask: "nueva-actividad",
  users: "usuarios",
  newuser: "registrar-usuario",
  account: "cuenta",
  history: "historial",
  sec1: "datos-institucionales",
  sec2: "cronograma",
  sec3: "seguimiento",
  obj: "objetivos",
  sec4: "resultados",
};
const rbTitles = {
  login: "Iniciar sesión",
  home: "Panel principal",
  audits: "Auditorías",
  archive: "Auditorías archivadas",
  cancelled: "Auditorías canceladas",
  newaudit: "Nueva auditoría",
  team: "Equipo de auditoría",
  tasks: "Actividades",
  plazos: "Plazos y cambios",
  newtask: "Nueva actividad",
  users: "Gestión de usuarios",
  newuser: "Registrar usuario",
  account: "Mi cuenta",
  history: "Historial",
  sec1: "Datos institucionales",
  sec2: "Cronograma y Gantt",
  sec3: "Seguimiento",
  obj: "Objetivos",
  sec4: "Resultados",
};
const rbStages = ["sec1", "sec2", "sec3", "obj", "sec4"];
const rbLocal = location.protocol === "file:";
const rbTemplates = Object.create(null);
let rbRestoring = false;
function rbExtract(source, name) {
  const template = source
    .split('<script type="text/x-template" id="vista">')[1]
    ?.split("</script>")[0];
  if (!template) throw new Error("Plantilla incompleta en " + name);
  return template;
}
async function rbPreparePages() {
  const here = location.pathname.split("/").pop();
  if (rbLocal) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/js/vistas-locales.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Falta vistas-locales.js"));
      document.head.appendChild(script);
    });
  }
  async function get(file) {
    if (rbLocal) return window.COBIT_VISTAS[file];
    const response = await fetch(file, { cache: "no-cache" });
    if (!response.ok) throw new Error("No se pudo cargar " + file);
    const source = await response.text();
    return file === "comun/estructura.html" ? source : rbExtract(source, file);
  }
  const common = await get("comun/estructura.html");
  await Promise.all(
    Object.entries(rbPages).map(async ([key, page]) => {
      const file = page + ".html";
      rbTemplates[key] =
        here === file
          ? document.getElementById("vista").textContent
          : await get(file);
      if (!rbTemplates[key]) throw new Error("Falta " + file);
    }),
  );
  const stages = rbStages.map((k) => rbTemplates[k]).join("\n");
  document.body.insertAdjacentHTML(
    "afterbegin",
    rbTemplates.login + common.replace("<!-- ETAPAS -->", () => stages),
  );
  document.getElementById("inicio-carga").hidden = true;
  document.getElementById("ver-clave").onclick = function () {
    const input = rbEl("rb-password"),
      show = input.type === "password";
    input.type = show ? "text" : "password";
    this.setAttribute("aria-pressed", String(show));
    this.setAttribute(
      "aria-label",
      show ? "Ocultar contraseña" : "Mostrar contraseña",
    );
    this.firstElementChild.className =
      "fa-regular fa-eye" + (show ? "-slash" : "");
  };
  window.addEventListener("popstate", () => {
    if (authSession.authenticated) rbVisitLocation();
  });
}
function rbView(key, slots = {}) {
  return rbTemplates[key].replace(/{{(\w+)}}/g, (_, k) => slots[k] ?? "");
}
function rbRoute(key, id, objective) {
  if (!rbPages[key]) return;
  document.title = rbTitles[key] + " · COBIT® 2019";
  const params = new URLSearchParams();
  if (id) params.set("auditoria", id);
  if (objective) params.set("objetivo", objective);
  const target = new URL(
    rbLocal ? "#" + key : rbPages[key] + ".html",
    location.href,
  );
  if (params.toString()) {
    if (rbLocal) target.hash = key + "?" + params;
    else target.search = params.toString();
  }
  if (location.href !== target.href)
    history[rbRestoring ? "replaceState" : "pushState"]({}, "", target.href);
}
async function rbVisitLocation() {
  if (rbRestoring) return;
  rbRestoring = true;
  try {
    const [part, search] = location.hash.slice(1).split("?");
    const stem = location.pathname
      .split("/")
      .pop()
      .replace(/\.html$/, "");
    const key =
      (rbLocal && part
        ? part
        : Object.keys(rbPages).find((k) => rbPages[k] === stem)) || "home";
    const params = new URLSearchParams(
      rbLocal && part ? search : location.search,
    );
    const id = params.get("auditoria");
    const valid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
    if (rbManager() && valid && rbStages.includes(key)) {
      if (!currentAudit && !rbPeople.length) await rbShowDashboard("home");
      await rbOpenAudit(id, key, params.get("objetivo") || "");
      if (!currentAudit) rbRoute(rbTab);
    } else {
      if (valid && ["team", "tasks", "newtask", "plazos"].includes(key))
        rbAuditId = id;
      await rbShowDashboard(key);
    }
  } finally {
    rbRestoring = false;
  }
}

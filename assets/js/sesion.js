"use strict";
let rbPageSeq = 0;
let rbClient = null,
  currentAudit = null,
  rbTab = "home",
  rbAuditId = null;
let rbRows = [],
  rbTasks = [],
  rbPeople = [],
  rbTeams = [],
  rbDetail = null;
let rbSavePending = null,
  rbSaveTimer = null,
  rbSaving = null,
  rbActivityBase = new Map();
let rbCloudState = "local",
  rbCloudDetail = "Configura tu propio proyecto de Supabase e inicia sesión.";
const rbEl = (id) => document.getElementById(id);
const rbEscape = (value) => objectiveEscape(value);
const rbVal = (id) => rbEl(id)?.value?.trim() || "";
const rbManager = () =>
  authSession.authenticated && ["admin", "auditor"].includes(authSession.role);
const rbRoleName = (r) =>
  ({
    admin: "Administrador",
    auditor: "Auditor",
    ayudante: "Ayudante de auditoría",
  })[r] || r;
const rbClone = (obj) => JSON.parse(JSON.stringify(obj));
const rbDate = (d) => (d ? String(d).slice(0, 10) : "Sin fecha");
const rbUuid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (v, i) =>
        (i === 6 ? (v & 15) | 64 : i === 8 ? (v & 63) | 128 : v)
          .toString(16)
          .padStart(2, "0"),
      )
        .join("")
        .replace(
          /^(........)(....)(....)(....)(............)$/,
          "$1-$2-$3-$4-$5",
        );
const rbStatus = (s) =>
  '<span class="rb-chip ' +
  (["Completado", "Finalizada"].includes(s)
    ? "done"
    : s === "En Revisión"
      ? "review"
      : "") +
  '">' +
  rbEscape(s) +
  "</span>";
async function rbQuery(q) {
  const { data, error } = await q;
  if (error) throw new Error(error.message || "Error de Supabase");
  return data;
}
function rbSetCloud(s, msg) {
  rbCloudState = s;
  rbCloudDetail = msg;
  renderCloudStatus(s);
}
function rbError(err, login = false) {
  console.error(err);
  const el = rbEl(login ? "rb-login-error" : "rb-panel-error");
  if (el) el.textContent = err?.message || String(err);
  if (!login && rbEl("roles-panel").hidden)
    toast(err?.message || "No se pudo completar la operación.", "error");
}
function rbSetOverlay(on) {
  document.body.classList.toggle("roles-overlay", on);
  const h = rbEl("tour-step-header"),
    main = document.querySelector("main");
  if (h) h.inert = on;
  if (main?.parentElement) main.parentElement.inert = on;
}
function rbGetConfig() {
  const c = window.COBIT_CONFIG;
  if (
    !c ||
    !c.supabaseUrl ||
    !c.supabasePublishableKey ||
    /TU-PROYECTO/i.test(c.supabaseUrl) ||
    c.supabasePublishableKey === "sb_publishable_TU_CLAVE"
  ) {
    throw new Error(
      "Completa la URL y la clave publicable en config.js y vuelve a abrir la aplicación.",
    );
  }
  return {
    url: String(c.supabaseUrl).trim(),
    key: String(c.supabasePublishableKey).trim(),
  };
}
function rbCreateClient(url, key) {
  const u = new URL(url);
  if (
    u.protocol !== "https:" ||
    !u.hostname.endsWith(".supabase.co") ||
    u.pathname !== "/" ||
    u.search ||
    u.hash
  )
    throw new Error(
      "Usa la Project URL HTTPS de tu proyecto Supabase, sin rutas adicionales.",
    );
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))
    throw new Error(
      "Introduce únicamente una clave sb_publishable_. Nunca uses una secret ni service_role.",
    );
  if (!window.supabase?.createClient)
    throw new Error(
      "No se pudo cargar Supabase JS. Comprueba la conexión a internet y vuelve a abrir el archivo.",
    );
  rbClient = window.supabase.createClient(u.origin, key, {
    auth: {
      storage: sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  rbClient.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT" && authSession.authenticated)
      setTimeout(() => {
        rbResetSession();
        location.replace("login.html");
      }, 0);
  });
  return { url: u.origin, key };
}
function rbResetSession() {
  planLog = null;
  ++planSeq;
  rbDraftClearUser();
  rbResetCedula();
  rbAuditorDraft = null;
  rbRucDraft = null;
  rbNewRucDraft = null;
  authSession = {
    authenticated: false,
    role: null,
    user: "",
    displayName: "",
    cargo: "",
  };
  currentAudit = null;
  rbAuditId = null;
  rbRows = [];
  rbTasks = [];
  rbPeople = [];
  rbTeams = [];
  rbDetail = null;
  rbActivityBase.clear();
  clearTimeout(rbSaveTimer);
  rbSavePending = null;
  clearTimeout(objectiveDraftTimer);
  auditSelectedThisSession = false;
  state = rbClone(ORIGINAL_AUDIT_STATE);
  applyObjectiveScope();
  auditBaseline = null;
  rbEl("roles-panel").hidden = true;
  rbEl("rb-content").replaceChildren();
  rbEl("roles-gate").hidden = false;
  rbSetOverlay(true);
  document
    .querySelectorAll(".workspace-view")
    .forEach((e) => e.classList.add("hidden"));
  rbEl("rb-password").value = "";
  window.closeAllModals();
}
async function rbReadProfile(user) {
  const p = await rbQuery(
    rbClient
      .from("perfiles")
      .select("id,nombre,rol,activo")
      .eq("id", user.id)
      .maybeSingle(),
  );
  if (!p || !p.activo || !["admin", "auditor", "ayudante"].includes(p.rol)) {
    await rbClient.auth.signOut();
    throw new Error("La cuenta no tiene un perfil activo con rol autorizado.");
  }
  authSession = {
    authenticated: true,
    role: p.rol,
    user: user.email || "",
    userId: user.id,
    displayName: p.nombre,
    cargo: rbRoleName(p.rol),
  };
  applyRolePermissionsUI();
  rbSetCloud("ok", "Sesión autenticada en tu proyecto de pruebas.");
}
async function restoreAuthSession() {
  rbSetOverlay(true);
  try {
    const config = rbGetConfig();
    rbCreateClient(config.url, config.key);
    const { data } = await rbClient.auth.getSession();
    if (!data.session) return;
    const user = await rbQuery(rbClient.auth.getUser());
    if (!user?.user) return;
    await rbReadProfile(user.user);
    await rbVisitLocation();
  } catch (e) {
    rbError(e, true);
  }
}
function applyRolePermissionsUI() {
  rbEl("roles-gate").hidden = !!authSession.authenticated;
  if (!authSession.authenticated) {
    rbSetOverlay(true);
    return;
  }
  rbEl("session-role-pill").textContent = rbRoleName(
    authSession.role,
  ).toUpperCase();
  rbEl("session-user-name").textContent = authSession.displayName;
  rbEl("btn-admin-users")?.classList.toggle(
    "hidden",
    authSession.role !== "admin",
  );
  rbEl("rb-person").textContent =
    authSession.displayName + " · " + rbRoleName(authSession.role);
}
async function rbLogin(e) {
  e.preventDefault();
  rbEl("rb-login-error").textContent = "";
  const b = e.submitter || e.target.querySelector("button[type=submit]");
  if (b) b.disabled = true;
  try {
    if (!rbClient) {
      const cfg = rbGetConfig();
      rbCreateClient(cfg.url, cfg.key);
    }
    const result = await rbQuery(
      rbClient.auth.signInWithPassword({
        email: rbVal("rb-email"),
        password: rbEl("rb-password").value,
      }),
    );
    await rbReadProfile(result.user);
    rbEl("rb-password").value = "";
    await rbVisitLocation();
  } catch (err) {
    rbError(err, true);
  } finally {
    if (b) b.disabled = false;
  }
}
window.logoutSession = async function () {
  if (rbManager() && currentAudit && !(await rbFlushSave())) {
    if (
      !confirm(
        "Hay cambios que no pudieron sincronizarse. ¿Cerrar sesión sin guardarlos?",
      )
    )
      return;
  }
  try {
    if (rbClient) await rbQuery(rbClient.auth.signOut());
  } catch (e) {
    rbError(e);
    return;
  }
  rbResetSession();
  location.replace("login.html");
};

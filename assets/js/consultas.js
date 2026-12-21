"use strict";
function rbValidCedula(value) {
  if (!/^\d{10}$/.test(value)) return false;
  const prov = Number(value.slice(0, 2));
  if (!((prov >= 1 && prov <= 24) || prov === 30) || Number(value[2]) > 5)
    return false;
  const sum = [...value.slice(0, 9)].reduce((total, digit, i) => {
    const n = Number(digit) * (i % 2 === 0 ? 2 : 1);
    return total + (n > 9 ? n - 9 : n);
  }, 0);
  return (10 - (sum % 10)) % 10 === Number(value[9]);
}

// Las cédulas nunca se persisten. Los resultados se aplican al guardar.
let rbCedulaSeq = 0,
  rbRucSeq = 0,
  rbAuditorDraft = null,
  rbRucDraft = null,
  rbNewRucDraft = null;
const rbCedulaDefault =
  "Consulta opcional. El auditor asignado conserva su cuenta en Supabase.";
function rbResetCedula() {
  ++rbCedulaSeq;
  ++rbRucSeq;
  const input = rbEl("ent-cedula");
  if (input) input.value = "";
  for (const id of [
    "btn-consultar-cedula",
    "btn-consultar-ruc",
    "rb-new-ruc-btn",
  ]) {
    if (rbEl(id)) rbEl(id).disabled = false;
  }
  if (rbEl("cedula-status"))
    rbEl("cedula-status").textContent = rbCedulaDefault;
}
function rbNameMatches(profile, name) {
  const tokens = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) || [];
  const a = tokens(profile),
    b = tokens(name);
  return a.length >= 2 && b.length >= 2 && a.every((t) => b.includes(t));
}
function rbAssignedLead() {
  return (
    rbPeople.find(
      (p) =>
        p.id === currentAudit?.auditor_id && p.activo && p.rol === "auditor",
    )?.nombre || ""
  );
}
function rbApplyAuditorDraft(draft, confirmed = false) {
  rbAuditorDraft = draft;
  rbEl("aud-nombre-consultado").value = draft?.nombre || "";
  const check = rbEl("aud-confirmar-nombre");
  check.disabled = !(
    draft?.perfilId &&
    draft.perfilId === currentAudit?.auditor_id &&
    rbNameMatches(rbAssignedLead(), draft.nombre)
  );
  check.checked = !check.disabled && confirmed;
  rbEl("aud-cuenta-asignada").textContent =
    rbAssignedLead() || "Sin auditor activo asignado";
}
async function rbLookupError(error) {
  try {
    const body = await error.context.json();
    if (typeof body?.error === "string") return body.error;
  } catch {}
  return "No se pudo consultar. Revisa la función en Supabase o completa los datos manualmente.";
}
async function rbConsultarCedula() {
  const input = rbEl("ent-cedula"),
    button = rbEl("btn-consultar-cedula"),
    status = rbEl("cedula-status");
  if (button.disabled) return;
  if (
    !rbClient ||
    !rbManager() ||
    !currentAudit ||
    !rbEl("roles-panel").hidden ||
    ["Archivada", "Finalizada"].includes(currentAudit.estado) ||
    !rbAssignedLead()
  ) {
    status.textContent = "Abre una auditoría activa con un auditor asignado.";
    return;
  }
  if (!rbEl("privacy-reviewed").checked) {
    status.textContent =
      "Marca primero la revisión de protección de datos en Identificación Institucional.";
    return;
  }
  const cedula = input.value.trim();
  if (!rbValidCedula(cedula)) {
    status.textContent =
      "La cédula debe tener 10 dígitos y un verificador válido.";
    return;
  }
  const audit = currentAudit.id,
    owner = currentAudit.auditor_id,
    user = authSession.userId,
    seq = ++rbCedulaSeq;
  const active = () =>
    seq === rbCedulaSeq &&
    rbManager() &&
    authSession.userId === user &&
    currentAudit?.id === audit &&
    currentAudit?.auditor_id === owner &&
    rbEl("roles-panel").hidden;
  button.disabled = true;
  status.textContent = "Consultando auditor…";
  try {
    const { data, error } = await rbClient.functions.invoke(
      window.COBIT_CONFIG?.consultarCedulaFuncion || "consultar-cedula",
      { body: { auditoria_id: audit, cedula, base_legal_confirmada: true } },
    );
    if (!active()) return;
    if (error) {
      const msg = await rbLookupError(error);
      if (active()) status.textContent = msg;
      return;
    }
    if (input.value.trim() !== cedula || !rbEl("privacy-reviewed").checked) {
      status.textContent = "El formulario cambió. No se aplicó el nombre.";
      return;
    }
    if (
      typeof data?.nombre !== "string" ||
      data.nombre.trim().length < 2 ||
      data.nombre.length > 250
    ) {
      status.textContent = "No se recibió un nombre válido.";
      return;
    }
    rbApplyAuditorDraft({ perfilId: owner, nombre: data.nombre.trim() });
    rbCacheInstitutional();
    input.value = "";
    status.textContent = rbEl("aud-confirmar-nombre").disabled
      ? "Nombre recuperado, pero no coincide con la cuenta asignada. No se guardará; revisa el perfil con el administrador."
      : "Nombre recuperado. Confirma que corresponde al auditor asignado y guarda los datos.";
  } catch {
    if (active()) status.textContent = "No se pudo realizar la consulta.";
  } finally {
    if (active()) button.disabled = false;
  }
}
const rbRucKeys = {
  tipo: "tipo_contribuyente",
  estado: "estado_contribuyente",
  regimen: "regimen",
  comercial: "nombre_comercial",
  direccion: "direccion_matriz",
};
function rbRenderRucMeta(prefix, draft) {
  const host = rbEl(prefix + "-meta");
  if (!host) return;
  host.hidden = !draft;
  for (const [id, key] of Object.entries(rbRucKeys)) {
    const el = rbEl(prefix + "-" + id);
    if (el) el.textContent = draft?.[key] || "No disponible";
  }
}
function rbRucChanged(isNew) {
  const id = isNew ? "rb-new-ruc" : "ent-ruc",
    p = isNew ? "rb-new-ruc" : "ent-ruc",
    draft = isNew ? rbNewRucDraft : rbRucDraft;
  if (draft && draft.ruc !== rbVal(id)) {
    if (isNew) rbNewRucDraft = null;
    else rbRucDraft = null;
    rbRenderRucMeta(p, null);
    const status = rbEl(isNew ? "rb-new-ruc-status" : "ruc-status");
    if (status)
      status.textContent =
        "El RUC cambió; revisa la razón social antes de guardar.";
  }
}
async function rbConsultarRuc(isNew = false) {
  const prefix = isNew ? "rb-new-ruc" : "ent-ruc",
    input = rbEl(prefix),
    button = rbEl(isNew ? "rb-new-ruc-btn" : "btn-consultar-ruc"),
    status = rbEl(isNew ? "rb-new-ruc-status" : "ruc-status"),
    name = rbEl(isNew ? "rb-audit-name" : "ent-nombre"),
    privacy = rbEl(isNew ? "rb-new-privacy" : "privacy-reviewed");
  if (!button || button.disabled || !rbManager() || !rbClient) return;
  if (
    isNew
      ? rbEl("roles-panel").hidden ||
        rbTab !== "newaudit" ||
        rbEl("rb-audit-fields").disabled
      : !currentAudit ||
        !rbEl("roles-panel").hidden ||
        ["Archivada", "Finalizada"].includes(currentAudit.estado)
  ) {
    status.textContent =
      "Abre una auditoría activa o el formulario de nueva auditoría.";
    return;
  }
  if (!privacy.checked) {
    status.textContent = "Confirma primero la revisión de protección de datos.";
    return;
  }
  const ruc = input.value.trim(),
    v = validateEcuadorRuc(ruc);
  if (!v.ok) {
    status.textContent = v.msg;
    return;
  }
  const audit = isNew ? null : currentAudit.id,
    user = authSession.userId,
    seq = ++rbRucSeq,
    previous = name.value;
  const active = () =>
    seq === rbRucSeq &&
    rbManager() &&
    authSession.userId === user &&
    rbEl(prefix) === input &&
    (isNew
      ? rbTab === "newaudit" && !rbEl("roles-panel").hidden
      : rbEl("roles-panel").hidden && currentAudit?.id === audit);
  button.disabled = true;
  status.textContent = "Consultando RUC…";
  try {
    const { data, error } = await rbClient.functions.invoke(
      window.COBIT_CONFIG?.consultarRucFuncion || "consultar-ruc",
      { body: { auditoria_id: audit, ruc, base_legal_confirmada: true } },
    );
    if (!active()) return;
    if (error) {
      const msg = await rbLookupError(error);
      if (active()) status.textContent = msg;
      return;
    }
    if (
      input.value.trim() !== ruc ||
      !privacy.checked ||
      name.value !== previous
    ) {
      status.textContent =
        "El formulario cambió. No se sobrescribieron los datos.";
      return;
    }
    if (
      typeof data?.nombre !== "string" ||
      data.nombre.trim().length < 2 ||
      data.nombre.length > 250
    ) {
      status.textContent = "No se recibió una razón social válida.";
      return;
    }
    const draft = { ruc };
    for (const key of Object.values(rbRucKeys))
      draft[key] = typeof data[key] === "string" ? data[key].slice(0, 500) : "";
    if (isNew) rbNewRucDraft = draft;
    else rbRucDraft = draft;
    name.value = data.nombre.trim();
    rbRenderRucMeta(prefix, draft);
    status.textContent =
      "Datos recuperados. Revisa la razón social y los datos tributarios antes de guardar.";
    if (isNew) rbCacheDashboard();
    else rbCacheInstitutional();
  } catch {
    if (active())
      status.textContent =
        "No se pudo consultar el RUC. Completa los datos manualmente.";
  } finally {
    if (active()) button.disabled = false;
  }
}

function validateEcuadorRuc(ruc) {
  if (!/^\d{13}$/.test(ruc))
    return {
      ok: false,
      msg: "Debe contener exactamente 13 dígitos numéricos.",
    };
  const prov = parseInt(ruc.slice(0, 2), 10);
  if (!((prov >= 1 && prov <= 24) || prov === 30))
    return { ok: false, msg: "Código de provincia inválido (01-24 o 30)." };
  const third = parseInt(ruc[2], 10);
  if (![0, 1, 2, 3, 4, 5, 6, 9].includes(third))
    return { ok: false, msg: "Tercer dígito de RUC no válido." };
  if (ruc.slice(10, 13) === "000")
    return { ok: false, msg: "Los últimos 3 dígitos no pueden ser 000." };
  return { ok: true, msg: "Formato de RUC correcto ✓" };
}

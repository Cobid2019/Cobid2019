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

// El expediente y el borrador guardan el ID de la cuenta y el nombre, sin la cédula.
let rbCedulaSeq = 0,
  rbRucSeq = 0,
  rbAuditorDraft = null,
  rbRucDraft = null,
  rbNewRucDraft = null;
const rbCedulaDefault =
  "Puedes comprobar al responsable con la cédula registrada en su perfil.";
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
function rbAssignedLead() {
  return (
    rbPeople.find(
      (p) =>
        p.id === currentAudit?.auditor_id && p.activo && p.rol === "auditor",
    )?.nombre || ""
  );
}
// Se puede buscar antes de la primera asignación solo como administrador.
function rbCanLinkLead() {
  return (
    authSession.role === "admin" &&
    currentAudit?.estado === "Borrador" &&
    !currentAudit.auditor_id
  );
}

function rbAuditorMatch(nombre, perfilId) {
  if (!nombre) return {};
  const assigned = currentAudit?.auditor_id;
  if (!assigned && !rbCanLinkLead()) {
    return {
      error: "Solo un administrador puede vincular una cuenta en un borrador.",
    };
  }
  // La identidad proviene de la cédula asociada al UUID. El perfil puede usar
  // una abreviatura o un alias que no coincide con los apellidos de Invoka.
  const profile = rbPeople.find(
    (p) =>
      p.activo &&
      p.rol === "auditor" &&
      p.id === perfilId &&
      (!assigned || assigned === p.id),
  );
  return profile
    ? { profile }
    : {
        error:
          "La cuenta vinculada cambió o ya no está activa. Revisa la cédula y vuelve a consultar.",
      };
}

function rbPreviewLead() {
  const checked = rbEl("aud-confirmar-nombre").checked;
  const lead =
    checked && rbAuditorDraft
      ? rbAuditorDraft.nombre
      : state.entity.auditorConsulta?.nombre || rbAssignedLead();
  for (const type of ["int", "ext"]) {
    rbEl("aud-" + type + "-lider").value = lead;
  }
}

function rbApplyAuditorDraft(draft, confirmed = false) {
  const check = rbEl("aud-confirmar-nombre");
  const status = rbEl("cedula-status");
  const privacy = rbEl("privacy-reviewed").checked;
  const name = privacy && draft?.fuente === "Invoka" ? draft.nombre || "" : "";
  const { profile, error } = rbAuditorMatch(name, draft?.perfilId);
  const account = rbAssignedLead();
  const valid = !!profile;
  rbAuditorDraft = valid
    ? { perfilId: profile.id, nombre: name, fuente: "Invoka" }
    : null;
  rbEl("aud-nombre-consultado").value = valid ? name : "";
  rbEl("aud-cuenta-asignada").textContent = valid
    ? name + (currentAudit?.auditor_id ? "" : " (pendiente de guardar)")
    : account || "Pendiente de consulta";
  check.disabled = !valid;
  check.checked = valid && confirmed;
  status.textContent = !name
    ? rbCanLinkLead()
      ? "Consulta la cédula y confirma la cuenta que se vinculará al guardar."
      : rbCedulaDefault
    : error ||
      (!valid
        ? "El perfil cambió. Consulta la cédula otra vez."
        : check.checked
          ? "Nombre confirmado."
          : "Comprueba el nombre recibido de Invoka y marca la casilla para confirmarlo.");
  rbPreviewLead();
}

function rbConfirmedLead() {
  if (
    !rbAuditorDraft ||
    !rbEl("privacy-reviewed").checked ||
    !rbEl("aud-confirmar-nombre").checked
  )
    return null;
  const match = rbAuditorMatch(rbAuditorDraft.nombre, rbAuditorDraft.perfilId);
  return match.profile?.id === rbAuditorDraft.perfilId
    ? rbClone(rbAuditorDraft)
    : null;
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
    (!rbCanLinkLead() &&
      (!rbAssignedLead() ||
        (authSession.role === "auditor" &&
          currentAudit.auditor_id !== authSession.userId)))
  ) {
    status.textContent =
      "Esta consulta requiere un borrador del administrador o una auditoría activa con acceso al responsable.";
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
  const unchanged = () =>
    active() &&
    input.value.trim() === cedula &&
    rbEl("privacy-reviewed").checked;
  rbApplyAuditorDraft(null);
  rbCacheInstitutional();
  planPreview();
  button.disabled = true;
  status.textContent = "Comprobando la cuenta de auditor…";
  try {
    const { data, error } = await rbClient.rpc("plan_identidad", {
      p_id: null,
      p_ci: cedula,
      p_auditoria: audit,
    });
    if (!unchanged()) return;
    if (error) {
      status.textContent =
        error.message || "No se pudo consultar el registro interno.";
      return;
    }
    if (!data?.perfilId || (owner && data.perfilId !== owner)) {
      status.textContent =
        "No hay una cuenta de auditor activa vinculada a esa cédula para esta auditoría. Revisa Gestión de usuarios.";
      return;
    }
    // Solo enviar a Invoka una cédula vinculada a una cuenta autorizada.
    // El nombre del perfil nunca se usa como resultado de esta consulta.
    status.textContent = "Consultando el nombre completo en Invoka…";
    const lookup = await rbClient.functions.invoke(
      window.COBIT_CONFIG?.consultarCedulaFuncion || "consultar-cedula",
      {
        body: { cedula, auditoria_id: audit, base_legal_confirmada: true },
      },
    );
    if (!unchanged()) return;
    if (lookup.error) {
      let msg = "";
      try {
        msg = (await lookup.error.context.json())?.error || "";
      } catch {}
      if (unchanged())
        status.textContent = msg
          ? msg
              .replace(
                /(Puedes ingresar|Ingresa) el nombre manualmente.*$/i,
                "Vuelve a intentarlo más tarde.",
              )
              .replace(
                "Espera o ingresa el nombre manualmente.",
                "Espera antes de volver a consultar.",
              )
          : "No se pudo consultar Invoka. Revisa la función consultar-cedula y vuelve a intentarlo.";
      return;
    }
    const nombre =
      typeof lookup.data?.nombre === "string" ? lookup.data.nombre.trim() : "";
    if (
      nombre.length < 2 ||
      nombre.length > 250 ||
      /[\u0000-\u001f\u007f]/.test(nombre)
    ) {
      status.textContent =
        "Invoka no devolvió un nombre completo válido. Vuelve a consultar la cédula.";
      return;
    }
    const people = await rbQuery(
      rbClient.from("perfiles").select("id,nombre,rol,activo").order("nombre"),
    );
    if (!unchanged()) return;
    rbPeople = people;
    rbApplyAuditorDraft({ perfilId: data.perfilId, nombre, fuente: "Invoka" });
    planPreview();
    rbCacheInstitutional();
    input.value = "";
  } catch {
    if (unchanged())
      status.textContent =
        "No se pudo verificar el nombre del auditor. Vuelve a intentar la consulta.";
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
      const msg = error.message || "No se pudo consultar el registro interno.";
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

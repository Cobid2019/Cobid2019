"use strict";
// -----------------------------------------------------------------------
// SECCIÓN 1: DATOS INSTITUCIONALES, INTEGRANTES DINÁMICOS Y 4 DOCUMENTOS
// -----------------------------------------------------------------------
const RB_INST_FIELDS = [
  "ent-ruc",
  "ent-nombre",
  "ent-sector",
  "ent-lugar",
  "ent-tamano",
  "ent-gerente",
  "ent-cargo",
  "ent-email",
  "ent-alcance",
  "ent-fecha-inicio",
  "ent-fecha-fin",
  "privacy-reviewed",
  "aud-int-unidad",
  "aud-int-codigo",
  "aud-ext-firma",
  "aud-ext-ruc",
  "aud-ext-registro",
  "aud-ext-contrato",
  "gc-firmado",
  "gc-fecha",
  "gc-total",
  "gc-tipo",
  "gc-valor",
  "gc-referencia",
  "aud-confirmar-nombre",
  "scope-risk",
  "scope-ti",
  "scope-compliance",
  "scope-note",
];
const RB_NEW_FIELDS = ["rb-audit-type", "rb-audit-sector", "rb-audit-name"];
const RB_TASK_FIELDS = [
  "rb-act-name",
  "rb-act-helper",
  "rb-act-phase",
  "rb-act-start",
  "rb-act-end",
  "rb-act-priority",
  "rb-act-place",
  "rb-act-desc",
];
const RB_MODAL_FIELDS = [
  "act-name",
  "act-helper",
  "act-phase",
  "act-start",
  "act-end",
  "act-priority",
  "act-place",
  "act-desc",
  "act-reason",
];
const rbDraftMemory = new Map();
let rbModalDraftId = null;
function rbCacheActivityModal() {
  if (
    currentAudit &&
    rbModalDraftId &&
    !rbEl("modal-activity").classList.contains("hidden")
  )
    rbDraftWrite("activity", rbModalDraftId, {
      values: rbDraftFields(RB_MODAL_FIELDS),
    });
}
function rbDraftPrefix() {
  return (
    "cobit-draft:" +
    String(window.COBIT_CONFIG?.supabaseUrl || "project") +
    ":" +
    authSession.userId +
    ":"
  );
}
function rbDraftKey(kind, id = "") {
  return rbDraftPrefix() + kind + ":" + id;
}
function rbDraftRead(kind, id) {
  const k = rbDraftKey(kind, id);
  try {
    return (
      JSON.parse(sessionStorage.getItem(k) || "null") ||
      rbDraftMemory.get(k) ||
      null
    );
  } catch {
    return rbDraftMemory.get(k) || null;
  }
}
function rbDraftWrite(kind, id, value) {
  if (!authSession.userId) return;
  const k = rbDraftKey(kind, id);
  rbDraftMemory.set(k, value);
  try {
    sessionStorage.setItem(k, JSON.stringify(value));
  } catch {}
}
function rbDraftClear(kind, id) {
  const k = rbDraftKey(kind, id);
  rbDraftMemory.delete(k);
  try {
    sessionStorage.removeItem(k);
  } catch {}
}
function rbDraftClearUser() {
  const prefix = rbDraftPrefix();
  for (const k of rbDraftMemory.keys())
    if (k.startsWith(prefix)) rbDraftMemory.delete(k);
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k?.startsWith(prefix)) sessionStorage.removeItem(k);
    }
  } catch {}
}
function rbDraftFields(ids) {
  return Object.fromEntries(
    ids
      .filter((id) => rbEl(id))
      .map((id) => {
        const el = rbEl(id);
        return [id, el.type === "checkbox" ? el.checked : el.value];
      }),
  );
}
function rbRestoreFields(values) {
  for (const [id, value] of Object.entries(values || {})) {
    const el = rbEl(id);
    if (!el) continue;
    if (el.type === "checkbox") el.checked = value === true;
    else el.value = value;
  }
}
function rbCacheInstitutional() {
  if (
    !currentAudit ||
    !rbManager() ||
    !rbEl("roles-panel").hidden ||
    state.activeView !== "sec1"
  )
    return;
  rbDraftWrite("institution", currentAudit.id, {
    values: rbDraftFields(RB_INST_FIELDS),
    modalidad:
      document.querySelector('input[name="aud-modalidad"]:checked')?.value ||
      "",
    scope: Array.from(
      document.querySelectorAll(".scope-checkbox:checked"),
      (el) => el.value,
    ),
    ruc: rbRucDraft,
    lead: rbAuditorDraft,
    owner: currentAudit.auditor_id,
    finBase: currentAudit.fecha_fin,
  });
}
function rbRestoreInstitutionalDraft() {
  const d = rbDraftRead("institution", currentAudit.id);
  if (!d) return;
  if (d.finBase !== undefined && d.finBase !== currentAudit.fecha_fin)
    delete d.values["ent-fecha-fin"];
  rbRestoreFields(d.values);
  gestionContratoVista();
  if (
    !currentAudit.modalidad_auditoria &&
    ["Auditoría Interna", "Auditoría Externa"].includes(d.modalidad)
  ) {
    document
      .querySelectorAll('input[name="aud-modalidad"]')
      .forEach((r) => (r.checked = r.value === d.modalidad));
    updateModalidadPanels();
  }
  if (d.ruc?.ruc === rbEl("ent-ruc").value) {
    rbRucDraft = d.ruc;
    rbRenderRucMeta("ent-ruc", d.ruc);
  } else {
    rbRucDraft = null;
    rbRenderRucMeta("ent-ruc", null);
  }
  if (
    d.owner === currentAudit.auditor_id &&
    d.lead?.perfilId &&
    (rbCanLinkLead() || d.lead.perfilId === currentAudit.auditor_id)
  )
    rbApplyAuditorDraft(d.lead, d.values["aud-confirmar-nombre"] === true);
  else rbApplyAuditorDraft(null);
  renderScopeSelector(rbEl("ent-tamano").value ? d.scope : []);
  const start = rbEl("ent-fecha-inicio").value;
  rbEl("ent-fecha-fin").min = start || todayLocalISO();
  rbEl("ent-fecha-fin").max = start
    ? addCalendarMonths(start, 12)
    : addCalendarMonths(todayLocalISO(), 12);
  if (currentAudit.estado === "En progreso")
    rbEl("ent-fecha-fin").max = addCalendarMonths(currentAudit.fecha_fin, 12);
  updateEntityDuration();
  toast("Borrador local recuperado. Revísalo antes de guardar.", "info");
}
function rbCacheDashboard() {
  if (rbEl("roles-panel").hidden) return;
  if (rbTab === "newaudit" && rbEl("rb-audit-name"))
    rbDraftWrite("newaudit", "", { values: rbDraftFields(RB_NEW_FIELDS) });
  if (rbTab === "newtask" && rbAuditId && rbEl("rb-act-name"))
    rbDraftWrite("newtask", rbAuditId, {
      values: rbDraftFields(RB_TASK_FIELDS),
    });
}

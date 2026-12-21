"use strict";
function rbRenderAssignment() {
  const wrap = rbEl("aud-assign-wrap");
  if (!wrap) return;
  wrap.hidden = !(
    authSession.role === "admin" &&
    currentAudit &&
    !currentAudit.auditor_id &&
    currentAudit.estado === "Borrador"
  );
  if (!wrap.hidden)
    rbEl("aud-assign-owner").innerHTML =
      '<option value="">Seleccionar auditor...</option>' +
      rbPersonOptions(rbPeople.filter((p) => p.activo && p.rol === "auditor"));
}
window.rbAssignInstitutionalAuditor = async function () {
  const id = currentAudit?.id,
    owner = rbVal("aud-assign-owner"),
    btn = rbEl("aud-assign-btn");
  if (!id || authSession.role !== "admin" || currentAudit.auditor_id || !owner)
    return;
  btn.disabled = true;
  try {
    const { data, error } = await rbClient.rpc(
      "asignar_auditor_institucional",
      { p_auditoria_id: id, p_auditor_id: owner },
    );
    if (error) throw error;
    if (data !== true)
      throw new Error("No se pudo asignar; verifica el auditor y el estado.");
    if (currentAudit?.id !== id) return;
    currentAudit.auditor_id = owner;
    rbApplyAuditorDraft(null);
    await rbRefreshInstitutionalTeam();
    rbCacheInstitutional();
    toast("Auditor asignado.", "success");
  } catch (e) {
    toast(e.message || "No se pudo asignar.", "error");
  } finally {
    btn.disabled = false;
  }
};
function renderTeamMembersLists() {
  for (const type of ["int", "ext"]) {
    const host = rbEl(type + "-members-list");
    if (!host) continue;
    const members = state.entity[type + "Members"].filter(Boolean);
    host.innerHTML = members.length
      ? members
          .map(
            (name) =>
              '<div class="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">' +
              rbEscape(name) +
              "</div>",
          )
          .join("")
      : '<p class="text-xs text-slate-500">No hay ayudantes activos asignados. Gestiona el equipo de esta auditoría.</p>';
    rbEl("aud-" + type + "-lider").value = state.entity[type + "Lider"] || "";
  }
}
async function rbRefreshInstitutionalTeam() {
  if (!currentAudit || !rbManager()) return;
  const id = currentAudit.id;
  const [team, people] = await Promise.all([
    rbQuery(
      rbClient
        .from("equipo_auditoria")
        .select("ayudante_id")
        .eq("auditoria_id", id),
    ),
    rbQuery(
      rbClient.from("perfiles").select("id,nombre,rol,activo").order("nombre"),
    ),
  ]);
  if (currentAudit?.id !== id)
    throw new Error("La auditoría cambió. Vuelve a abrirla.");
  rbPeople = people;
  const profile =
    people.find(
      (p) =>
        p.id === currentAudit.auditor_id && p.activo && p.rol === "auditor",
    )?.nombre || "";
  const previousLookup = state.entity.auditorConsulta;
  if (
    previousLookup &&
    (previousLookup.perfilId !== currentAudit.auditor_id ||
      !rbNameMatches(profile, previousLookup.nombre))
  )
    state.entity.auditorConsulta = null;
  const lead = state.entity.auditorConsulta?.nombre || profile;
  if (rbEl("aud-cuenta-asignada"))
    rbEl("aud-cuenta-asignada").textContent =
      profile || "Sin auditor activo asignado";
  const members = people
    .filter(
      (p) =>
        p.activo &&
        p.rol === "ayudante" &&
        team.some((t) => t.ayudante_id === p.id),
    )
    .map((p) => p.nombre);
  const before = JSON.stringify([
    state.entity.intLider,
    state.entity.extLider,
    state.entity.intMembers,
    state.entity.extMembers,
  ]);
  Object.assign(state.entity, {
    intLider: lead,
    extLider: lead,
    intMembers: members.slice(),
    extMembers: members.slice(),
  });
  if (
    before !== JSON.stringify([lead, lead, members, members]) &&
    state.actaSigned
  )
    invalidateScheduleWorkflow();
  renderTeamMembersLists();
  rbRenderAssignment();
}

// -----------------------------------------------------------------------
// NAVEGACIÓN ENTRE VISTAS SEPARADAS (BLOQUE A Y BLOQUE B)
// -----------------------------------------------------------------------

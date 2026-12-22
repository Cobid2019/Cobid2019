"use strict";
// El servidor comprueba el rol del administrador, el estado del borrador
// y que la cuenta siga activa. Nunca sustituye un responsable existente.
async function rbLinkConfirmedLead(audit, draft) {
  if (
    currentAudit !== audit ||
    !rbCanLinkLead() ||
    !draft ||
    rbConfirmedLead()?.perfilId !== draft.perfilId ||
    rbAuditorDraft?.nombre !== draft.nombre
  ) {
    throw new Error("Revisa la cuenta del auditor antes de guardar.");
  }
  const { data, error } = await rbClient.rpc("asignar_auditor_institucional", {
    p_auditoria_id: audit.id,
    p_auditor_id: draft.perfilId,
  });
  if (error || data !== true) {
    throw new Error(
      "No se pudo vincular la cuenta. Abre de nuevo la auditoría y comprueba si el perfil está activo o si ya se asignó otro auditor.",
    );
  }
  if (currentAudit !== audit) return false;
  audit.auditor_id = draft.perfilId;
  rbApplyAuditorDraft(draft, true);
  rbCacheInstitutional();
  return true;
}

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
    (previousLookup.perfilId !== currentAudit.auditor_id || !profile)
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
}

// -----------------------------------------------------------------------
// NAVEGACIÓN ENTRE VISTAS SEPARADAS (BLOQUE A Y BLOQUE B)
// -----------------------------------------------------------------------

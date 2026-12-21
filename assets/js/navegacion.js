"use strict";
window.navigateTo = function (viewName) {
  if (viewName !== "sec1") rbResetCedula();
  if (!rbManager() || !currentAudit || !rbEl("roles-panel").hidden) return;
  try {
    if (!auditSelectedThisSession) {
      if (authSession.authenticated)
        toast(
          "Crea o abre una auditoría en Bienvenida para continuar.",
          "warning",
        );
      return;
    }
    if (
      (viewName === "sec2" || viewName === "sec3") &&
      (!state.sec1Completed || !currentAudit.auditor_id)
    ) {
      toast("Complete primero los Datos Institucionales.", "warning");
      return;
    }
    if (viewName === "sec3" && !state.actaSigned) {
      toast(
        "Suba el acta firmada en Cronograma y Gantt para habilitar Seguimiento.",
        "warning",
      );
      return;
    }
    if (viewName === "sec4" && (!state.sec1Completed || !state.actaSigned)) {
      toast(
        "Suba el Acta Firmada en la Sección 2 para habilitar los Resultados y Reportes PDF.",
        "warning",
      );
      return;
    }

    state.activeView = viewName;
    rbRoute(viewName, currentAudit.id);
    document
      .querySelectorAll(".workspace-view")
      .forEach((el) => el.classList.add("hidden"));

    if (viewName === "sec1") {
      document.getElementById("view-sec1").classList.remove("hidden");
    } else if (viewName === "sec2") {
      document.getElementById("view-sec2").classList.remove("hidden");
      renderSection2();
    } else if (viewName === "sec3") {
      document.getElementById("view-sec3").classList.remove("hidden");
      renderJiraBoard();
    } else if (viewName === "sec4") {
      document.getElementById("view-sec4").classList.remove("hidden");
      renderSection4();
    }

    renderLeftSidebar();
    window.closeMobileSidebar();
  } catch (e) {
    console.error(e);
  }
};

window.navigateToObjective = function (objId) {
  if (!rbManager() || !currentAudit || !rbEl("roles-panel").hidden) return;
  try {
    if (!auditSelectedThisSession) {
      if (authSession.authenticated)
        toast(
          "Crea o abre una auditoría en Bienvenida para continuar.",
          "warning",
        );
      return;
    }
    if (!state.sec1Completed || !state.actaSigned) {
      toast(
        "Complete los Datos Institucionales y suba el Acta Firmada para evaluar los objetivos COBIT 2019.",
        "warning",
      );
      return;
    }

    const idx = FLAT_40_OBJECTIVES.findIndex((o) => o.id === objId);
    if (idx === -1) return;

    const st = getObjectiveStatus(objId);
    if (st === "locked") {
      const prevObj = FLAT_40_OBJECTIVES[idx - 1];
      toast(
        `Acceso bloqueado: Debe completar primero el objetivo anterior (${prevObj.id} - ${prevObj.name}).`,
        "error",
      );
      return;
    }

    const meta = FLAT_40_OBJECTIVES[idx];
    state.openDomains[meta.domainCode] = true;
    state.activeView = "obj";
    state.activeObjectiveId = objId;
    rbRoute("obj", currentAudit.id, objId);

    document
      .querySelectorAll(".workspace-view")
      .forEach((el) => el.classList.add("hidden"));
    document.getElementById("view-objective").classList.remove("hidden");

    renderObjectiveDedicatedView(objId);
    renderLeftSidebar();
    window.closeMobileSidebar();
  } catch (e) {
    console.error(e);
  }
};

// -----------------------------------------------------------------------
// SECCIÓN 1: DATOS INSTITUCIONALES, MODALIDAD CONDICIONAL Y 4 DOCUMENTOS
// -----------------------------------------------------------------------

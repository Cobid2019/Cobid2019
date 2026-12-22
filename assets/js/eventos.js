"use strict";
async function rbPanelAction(e) {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  e.preventDefault();
  const { action, id, state: next } = b.dataset;
  if (action === "lookup-ruc") {
    await rbConsultarRuc(true);
    return;
  }
  rbEl("rb-panel-error").textContent = "";
  b.disabled = true;
  try {
    if (action?.startsWith("plan-")) await planAction(b);
    else if (action === "tab") await rbShowDashboard(id);
    else if (action === "open") await rbOpenAudit(id);
    else if (action === "schedule") await rbOpenAudit(id, "sec2");
    else if (action === "team") {
      rbAuditId = id;
      await rbShowDashboard("team");
    } else if (action === "audit-tasks") {
      rbAuditId = id;
      await rbShowDashboard("tasks");
    } else if (action === "remove-helper") {
      if (
        confirm(
          "¿Retirar al ayudante? Si tiene actividades asignadas, reasígnalas primero.",
        )
      ) {
        await rbQuery(
          rbClient
            .from("equipo_auditoria")
            .delete()
            .eq("auditoria_id", rbAuditId)
            .eq("ayudante_id", id),
        );
        await rbInvalidatePlan(rbAuditId);
        await rbShowDashboard("team");
      }
    } else if (action === "delete-task") {
      if (
        confirm(
          "¿Eliminar esta actividad? Si tiene evidencias, no se permitirá eliminarla.",
        )
      ) {
        await rbQuery(rbClient.from("actividades").delete().eq("id", id));
        await rbInvalidatePlan(rbAuditId);
        await rbShowDashboard("tasks");
      }
    } else if (action === "advance") {
      const task = rbTasks.find((t) => t.id === id);
      await rbRequirePlan(task?.auditoria_id);
      await rbQuery(
        rbClient.rpc("registrar_avance_actividad", {
          p_actividad_id: id,
          p_estado: next,
          p_observacion: rbVal("rb-obs-" + id),
        }),
      );
      rbDraftClear("observation", id);
      await rbShowDashboard("tasks");
      toast("Avance registrado.", "success");
    } else if (action === "download") {
      const f = await rbQuery(
        rbClient.from("evidencias").select("*").eq("id", id).single(),
      );
      const file = await rbDownload("storage:" + f.ruta_archivo);
      objectiveStartDownload(f.nombre_archivo, file);
    }
  } catch (err) {
    if (action === "plan-stage")
      await Swal.fire({
        icon: "warning",
        title: "Revisa la auditoría",
        text: err.message,
      });
    else rbError(err);
  } finally {
    b.disabled = false;
  }
}
async function rbPanelSubmit(e) {
  const form = e.target;
  if (!form.dataset.form) return;
  e.preventDefault();
  rbEl("rb-panel-error").textContent = "";
  const b = e.submitter || form.querySelector("button[type=submit]");
  if (b) b.disabled = true;
  try {
    switch (form.dataset.form) {
      case "audit":
        await rbCreateAudit();
        break;
      case "helper":
        await rbQuery(
          rbClient.from("equipo_auditoria").insert({
            auditoria_id: rbAuditId,
            ayudante_id: rbVal("rb-add-helper"),
          }),
        );
        await rbInvalidatePlan(rbAuditId);
        await rbShowDashboard("team");
        break;
      case "activity":
        await rbCreateTask();
        break;
      case "file": {
        const task = rbTasks.find((t) => t.id === form.dataset.id),
          file = form.elements.file.files[0];
        await rbRequirePlan(task?.auditoria_id);
        await rbUpload(task.auditoria_id, "actividad", file, task.id);
        await rbShowDashboard("tasks");
        toast("Evidencia registrada.", "success");
        break;
      }
      case "vincular":
        await planRPC("plan_identidad", {
          p_id: form.dataset.id,
          p_ci: planCI(form).cedula,
        });
        await rbShowDashboard("users");
        toast("Cédula guardada.", "success");
        break;
      case "register-user":
        await rbRegisterUser(form);
        break;
      case "change-password":
        await rbChangePassword(form);
        break;
      case "profile":
        await rbQuery(
          rbClient.rpc("administrar_perfil", {
            p_id: form.dataset.id,
            p_nombre: form.elements.nombre.value,
            p_rol: form.elements.rol.value,
            p_activo: form.elements.activo.value === "true",
          }),
        );
        await rbShowDashboard("users");
        break;
    }
  } catch (err) {
    rbError(err);
  } finally {
    if (b) b.disabled = false;
  }
}
async function rbPanelChange(e) {
  const t = e.target;
  try {
    if (t.id === "rb-select-audit") {
      rbAuditId = t.value;
      await rbShowDashboard(rbTab);
    } else if (t.id === "rb-filter-status") {
      rbFilterAuditList();
    } else if (t.id === "rb-act-phase") {
      const a = rbRows.find((a) => a.id === rbAuditId),
        p = (rbDetail?.estado_auditoria?.schedule?.phases ||
          rbFreshState(a).schedule.phases)[Number(t.value)];
      rbEl("rb-act-start").value = p?.start || "";
      rbEl("rb-act-end").value = p?.end || "";
      rbEl("rb-act-end").onchange?.();
    } else if (t.dataset.statusId) {
      const task = rbTasks.find((x) => x.id === t.dataset.statusId);
      await rbRequirePlan(task?.auditoria_id);
      await rbQuery(
        rbClient
          .from("actividades")
          .update({ estado: t.value, actualizado_en: new Date().toISOString() })
          .eq("id", t.dataset.statusId),
      );
      await rbShowDashboard("tasks");
    } else if (t.dataset.assigneeId) {
      const task = rbTasks.find((x) => x.id === t.dataset.assigneeId),
        audit = rbRows.find((x) => x.id === task.auditoria_id);
      if (task.estado !== "Completado")
        await planCheck(
          audit.id,
          t.value,
          task.fecha_inicio,
          task.fecha_fin,
          audit.estado,
        );
      const why = await askChangeReason(
        "Cambio de responsable",
        "Indica por qué se modifica la asignación. Habrá que volver a firmar el cronograma.",
      );
      if (!why) {
        t.value = task.ayudante_id || "";
        return;
      }
      await rbQuery(
        rbClient
          .from("actividades")
          .update({
            ayudante_id: t.value || null,
            motivo_cambio: why,
            actualizado_en: new Date().toISOString(),
          })
          .eq("id", t.dataset.assigneeId),
      );
      await rbInvalidatePlan(rbAuditId);
      await rbShowDashboard("tasks");
    }
  } catch (err) {
    const msg = err?.message || String(err);
    if (t.dataset.statusId || t.dataset.assigneeId)
      await rbShowDashboard("tasks");
    rbError(new Error(msg));
  }
}
function rbInitialize() {
  rbEl("btn-consultar-cedula").onclick = rbConsultarCedula;
  rbEl("btn-consultar-ruc").onclick = () => rbConsultarRuc(false);
  rbEl("ent-cedula").addEventListener("input", () => {
    rbApplyAuditorDraft(null);
    planPreview();
    rbCacheInstitutional();
    if (rbEl("ent-cedula").value)
      rbEl("cedula-status").textContent =
        "Consulta el número para recuperar el nombre.";
  });
  rbEl("privacy-reviewed").addEventListener("change", () => {
    if (!rbEl("privacy-reviewed").checked) {
      rbResetCedula();
      rbApplyAuditorDraft(null);
      planPreview();
      rbCacheInstitutional();
    }
  });
  rbEl("aud-confirmar-nombre").addEventListener("change", () => {
    rbApplyAuditorDraft(rbAuditorDraft, rbEl("aud-confirmar-nombre").checked);
    rbCacheInstitutional();
  });
  rbEl("rb-menu-toggle").onclick = () => {
    const open = rbEl("roles-panel").classList.toggle("rb-menu-open");
    rbEl("rb-menu-toggle").setAttribute("aria-expanded", String(open));
  };
  rbEl("rb-mobile-backdrop").onclick = rbCloseMenu;
  rbEl("roles-panel").addEventListener("input", (e) => {
    if (e.target.id === "rb-audit-search") rbFilterAuditList();
    if (e.target.id === "rb-new-ruc") {
      e.target.value = e.target.value.replace(/\D/g, "");
      rbRucChanged(true);
    }
  });
  rbEl("rb-login-form").addEventListener("submit", rbLogin);
  rbEl("rb-refresh").onclick = () => rbShowDashboard();
  rbEl("roles-panel").addEventListener("click", rbPanelAction);
  rbEl("roles-panel").addEventListener("submit", rbPanelSubmit);
  rbEl("roles-panel").addEventListener("change", rbPanelChange);
  rbEl("rb-back-to-panel").onclick = () => rbShowDashboard("home");
  rbEl("rb-audit-team").onclick = () => rbShowDashboard("team");
  rbEl("btn-load-test-data-top")?.remove();
  window.addEventListener("beforeunload", (e) => {
    if (rbSavePending || rbSaving) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  rbSetOverlay(true);
  restoreAuthSession();
}

// -----------------------------------------------------------------------
// INICIALIZACIÓN EN DOMCONTENTLOADED
// -----------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", async () => {
  try {
    await rbPreparePages();
    applyObjectiveScope();
    applyTheme("light");
    restoreSection1Form();
    updateGlobalProgress();
    rbInitialize();

    document
      .getElementById("form-sec-1")
      .addEventListener("submit", handleSubmitSection1);
    document
      .getElementById("form-activity")
      .addEventListener("submit", handleSaveActivity);
    document
      .getElementById("tracking-toggle-list")
      .addEventListener("click", () => {
        trackingListOpen = !trackingListOpen;
        renderObjectiveTracking();
      });
    document
      .getElementById("tracking-show-all")
      .addEventListener("click", () => {
        trackingFilter = "all";
        trackingListOpen = true;
        renderObjectiveTracking();
      });

    document.addEventListener("click", (e) => {
      const form = document.getElementById("form-objective-eval");
      if (!form || !form.contains(e.target)) return;
      const draft = state.objectivesData[state.activeObjectiveId],
        meta = FLAT_40_OBJECTIVES.find((o) => o.id === state.activeObjectiveId);
      if (!draft || !meta) return;
      const downloadFile = e.target.closest("[data-download-obj-file]");
      if (downloadFile) {
        window.downloadObjectiveEvidence(
          meta.id,
          downloadFile.dataset.downloadObjFile,
        );
        return;
      }
      const removeFile = e.target.closest("[data-remove-obj-file]");
      if (removeFile) {
        window.removeObjectiveEvidence(
          meta.id,
          removeFile.dataset.removeObjFile,
        );
        return;
      }
      if (e.target.closest("#obj-add-point")) {
        const input = document.getElementById("obj-extra-check"),
          value = input.value.trim().replace(/\s+/g, " ");
        if (value.length < 5) {
          toast(
            "Escribe un punto adicional de al menos 5 caracteres.",
            "warning",
          );
          input.focus();
          return;
        }
        if (
          objectivePractices(meta, draft).some(
            (s) => s.toLocaleLowerCase() === value.toLocaleLowerCase(),
          )
        ) {
          toast("Este punto ya existe en la ficha.", "warning");
          return;
        }
        collectObjectiveDraft();
        draft.extraPractices.push(value);
        draft.criteriaChecks.push("");
        draft.criteriaReasons.push("");
        draft.completed = false;
        draft.validatedSignature = "";
        persistState(false);
        renderObjectiveDedicatedView(meta.id);
        document.getElementById("obj-extra-check").focus();
        return;
      }
      const remove = e.target.closest("[data-remove-point]");
      if (remove) {
        const index = Number(remove.dataset.removePoint);
        if (
          index < meta.practices.length ||
          !window.confirm("¿Quitar este punto adicional y su valoración?")
        )
          return;
        collectObjectiveDraft();
        draft.extraPractices.splice(index - meta.practices.length, 1);
        draft.criteriaChecks.splice(index, 1);
        draft.criteriaReasons.splice(index, 1);
        draft.completed = false;
        draft.validatedSignature = "";
        persistState(false);
        renderObjectiveDedicatedView(meta.id);
        return;
      }
      const all = e.target.closest("#obj-mark-all"),
        clear = e.target.closest("#obj-clear-all");
      if (all || clear) {
        const selects = Array.from(
          form.querySelectorAll(".obj-practice-select"),
        );
        if (
          (clear
            ? selects.some((s) => s.value)
            : selects.some((s) => s.value && s.value !== "Cumple")) &&
          !window.confirm(
            clear
              ? "¿Limpiar las valoraciones de todos los puntos?"
              : "¿Reemplazar las valoraciones actuales por Cumple?",
          )
        )
          return;
        selects.forEach((s) => (s.value = all ? "Cumple" : ""));
        refreshObjectiveForm();
        saveObjectiveDraft();
      }
    });

    document.addEventListener("change", (e) => {
      if (
        e.target.name === "aud-modalidad" ||
        [
          "ent-tamano",
          "ent-sector",
          "scope-risk",
          "scope-ti",
          "scope-compliance",
        ].includes(e.target.id)
      ) {
        const prev = Array.from(
          document.querySelectorAll(".scope-checkbox:checked"),
          (el) => el.value,
        );
        renderScopeSelector(
          state.sec1Completed ? prev : scopeRecommendation(rbScopeInputs()).ids,
        );
      }
      if (
        e.target.name === "aud-modalidad" ||
        RB_INST_FIELDS.includes(e.target.id) ||
        e.target.classList.contains("scope-checkbox")
      )
        queueMicrotask(rbCacheInstitutional);
      if (
        RB_NEW_FIELDS.includes(e.target.id) ||
        RB_TASK_FIELDS.includes(e.target.id)
      )
        queueMicrotask(rbCacheDashboard);
      if (RB_MODAL_FIELDS.includes(e.target.id))
        queueMicrotask(rbCacheActivityModal);
      if (authSession.role === "ayudante" && e.target.id?.startsWith("rb-obs-"))
        rbDraftWrite("observation", e.target.id.slice(7), {
          value: e.target.value,
        });
      if (e.target.matches("#form-objective-eval [data-check-index]")) {
        const sel = document.getElementById(
          `obj-prac-${e.target.dataset.checkIndex}`,
        );
        if (sel) sel.value = e.target.checked ? "Cumple" : "";
        refreshObjectiveForm();
        saveObjectiveDraft();
      } else if (e.target.matches("#form-objective-eval select")) {
        refreshObjectiveForm();
        saveObjectiveDraft();
      } else if (e.target.id === "ent-fecha-inicio") {
        document.getElementById("ent-fecha-fin").min =
          e.target.value || todayLocalISO();
        document.getElementById("ent-fecha-fin").max = e.target.value
          ? addCalendarMonths(e.target.value, 12)
          : addCalendarMonths(todayLocalISO(), 12);
        rbSuggestInstitutionalEnd();
        updateEntityDuration();
        planPreview();
      } else if (
        e.target.id === "ent-fecha-fin" ||
        e.target.id === "ent-tamano"
      ) {
        if (e.target.id === "ent-tamano") rbSuggestInstitutionalEnd();
        else rbAutoInstitutionalEnd = "";
        updateEntityDuration();
        planPreview();
      } else if (e.target.classList.contains("scope-checkbox")) {
        updateScopeCount();
      } else if (e.target.name === "aud-modalidad") {
        updateModalidadPanels();
      } else if (e.target.id === "ent-area") {
        document
          .getElementById("wrap-ent-otra-area")
          .classList.toggle("hidden", e.target.value !== "Otra");
      } else if (e.target.classList.contains("doc-file-input")) {
        handleInitialDocChange(
          e.target.getAttribute("data-doc-key"),
          e.target.files[0],
        );
      } else if (e.target.classList.contains("phase-date-input")) {
        handlePhaseDateChange(
          Number(e.target.getAttribute("data-phase-idx")),
          e.target.getAttribute("data-phase-field"),
          e.target.value,
        );
      } else if (e.target.id === "input-acta-firmada") {
        handleActaSignedUpload(e.target.files[0]);
      } else if (e.target.name === "dictamen-opinion") {
        syncDictamenFields();
      }
    });

    document.addEventListener("input", (e) => {
      if (RB_INST_FIELDS.includes(e.target.id))
        queueMicrotask(rbCacheInstitutional);
      if (
        RB_NEW_FIELDS.includes(e.target.id) ||
        RB_TASK_FIELDS.includes(e.target.id)
      )
        queueMicrotask(rbCacheDashboard);
      if (RB_MODAL_FIELDS.includes(e.target.id))
        queueMicrotask(rbCacheActivityModal);
      if (authSession.role === "ayudante" && e.target.id?.startsWith("rb-obs-"))
        rbDraftWrite("observation", e.target.id.slice(7), {
          value: e.target.value,
        });
      if (
        e.target.matches(
          "#form-objective-eval #obj-extra-check, #form-objective-eval #obj-link-label, #form-objective-eval #obj-link-url",
        )
      ) {
        updateObjectiveValidationUi();
      } else if (
        e.target.matches(
          "#form-objective-eval textarea, #form-objective-eval input:not([type=checkbox]):not([type=file]):not(#obj-extra-check):not(#obj-link-label):not(#obj-link-url)",
        )
      ) {
        if (e.target.id === "obj-effectiveness") refreshObjectiveForm();
        saveObjectiveDraft();
      } else if (e.target.id === "ent-ruc") {
        e.target.value = e.target.value.replace(/\D/g, "");
        rbRucChanged(false);
        const res = validateEcuadorRuc(e.target.value);
        const msg = document.getElementById("msg-ent-ruc");
        if (msg) {
          msg.textContent = e.target.value
            ? res.msg
            : "13 dígitos; confirma el registro mediante la consulta.";
          msg.className = `text-[11px] mt-1 ${!e.target.value ? "text-slate-500" : res.ok ? "text-emerald-600 font-semibold" : "text-rose-500"}`;
        }
      } else if (e.target.id === "aud-ext-ruc") {
        e.target.value = e.target.value.replace(/\D/g, "");
      } else if (e.target.id === "dictamen-conclusion") {
        state.dictamen.conclusion = e.target.value;
        persistState(false, true);
      }
    });
  } catch (bootErr) {
    document.getElementById("inicio-carga").hidden = false;
    document.getElementById("inicio-carga").textContent =
      "No se pudo abrir la aplicación. Revisa que las carpetas assets y comun estén junto a los HTML. " +
      bootErr.message;
    console.error(bootErr);
  }
});

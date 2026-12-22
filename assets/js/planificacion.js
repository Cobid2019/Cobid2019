"use strict";
// Las comprobaciones de la interfaz orientan. Supabase decide al guardar e iniciar.
function planRPC(name, args) {
  return rbQuery(rbClient.rpc(name, args));
}
const planEsc = (v) => rbEscape(String(v ?? ""));
const planFecha = (d) =>
  d ? planEsc(d.slice(0, 10).split("-").reverse().join("/")) : "Sin fecha";
const planNombre = (id) => planEsc(rbNames(id));
const planBoton = (label, action, id, extra = "", primary = false) =>
  `<button type="button" class="rb-btn${primary ? " primary" : ""}" data-action="${action}" data-id="${planEsc(id)}" ${extra}>${planEsc(label)}</button>`;
const planCruce = (s, e, r) =>
  Boolean(s && e && r.inicio && r.fin && s <= r.fin && e >= r.inicio);
const planDias = (s, e) =>
  s && e && e >= s && e <= addCalendarMonths(s, 36)
    ? getBusinessDaysList(s, e).length
    : 0;
const planDisponibilidad = (id, lead = null) =>
  planRPC("plan_disponibilidad", { p_auditoria: id, p_auditor: lead });
function planFields(search) {
  return `<div class="plan-id"><label class="rb-label">Cédula ecuatoriana<input required name="cedula" inputmode="numeric" pattern="[0-9]{10}" maxlength="10" placeholder="10 dígitos" autocomplete="off"></label>
 <label class="plan-consent"><input type="checkbox" required name="base_legal_confirmada"> He verificado la base legal y he informado al titular cuando corresponde. La cédula se guardará en el registro privado.${search ? " Al consultar el nombre se enviará a Invoka." : ""}</label>
 ${search ? planBoton("Consultar nombre", "plan-lookup", "") : ""}</div>`;
}
function planLinkForm(p, masked) {
  if (p.rol === "admin") return "";
  return `<details class="plan-id-link"><summary>${planEsc(p.nombre)} · ${masked ? "Cédula " + planEsc(masked) : "Vincular cédula"}</summary><form data-form="vincular" data-id="${planEsc(p.id)}">${planFields(false)}<button class="rb-btn" type="submit">Guardar cédula</button></form></details>`;
}
function planCI(f) {
  const ci = f.elements.cedula.value.trim();
  if (!f.elements.base_legal_confirmada.checked || !rbValidCedula(ci))
    throw Error(
      "Revisa la cédula y marca la verificación de protección de datos.",
    );
  return { cedula: ci, base_legal_confirmada: true };
}
function planExecution() {
  return (
    currentAudit?.estado === "Finalizada" ||
    !!(currentAudit?.estado === "En progreso" && state.actaSigned)
  );
}
let planSeq = 0;
async function planPreview() {
  const seq = ++planSeq,
    el = rbEl("plan-avisos"),
    lead = rbAuditorDraft?.perfilId || currentAudit?.auditor_id;
  if (!el) return;
  el.innerHTML = "";
  if (!currentAudit || !lead || currentAudit.estado === "Finalizada") return;
  const audit = currentAudit;
  try {
    const { responsable, reservado } = await planDisponibilidad(audit.id, lead);
    if (seq !== planSeq || audit !== currentAudit) return;
    const s = rbVal("ent-fecha-inicio"),
      e = rbVal("ent-fecha-fin"),
      matches = responsable.filter((r) => r.estado === "En progreso");
    if (reservado) {
      el.innerHTML =
        '<div class="plan-info warn"><b>Auditor reservado</b><p>Hay una auditoría suspendida. Puedes planificar, pero deberá resolverse antes de iniciar otra.</p></div>';
      return;
    }
    if (!matches.length) {
      el.innerHTML =
        '<div class="plan-info good">El responsable no tiene otra auditoría en curso.</div>';
      return;
    }
    const overlap = matches.some((r) => planCruce(s, e, r));
    el.innerHTML = `<div class="plan-info warn"><b>Auditor ocupado</b>
 ${matches.map((r) => `<p>${planEsc(r.nombre)} · ${planEsc(r.estado)} · Fin estimado ${planFecha(r.fin)}</p>`).join("")}
 <p>Puedes guardar la planificación. Para iniciar, el responsable deberá haber finalizado su auditoría en curso. La fecha estimada no lo libera.</p>
 <div class="rb-actions">${overlap && audit.estado !== "En progreso" && !state.schedule.activities.length ? '<button type="button" class="rb-btn" id="plan-adjust">Ajustar fechas al siguiente período libre</button>' : ""}
 ${!audit.auditor_id ? '<button type="button" class="rb-btn" id="plan-other">Consultar otro auditor</button>' : ""}</div></div>`;
    if (rbEl("plan-other"))
      rbEl("plan-other").onclick = () => {
        rbApplyAuditorDraft(null);
        rbCacheInstitutional();
        rbEl("ent-cedula").focus();
        planPreview();
      };
    if (rbEl("plan-adjust"))
      rbEl("plan-adjust").onclick = () => {
        const days = planDias(s, e);
        if (!days) return toast("Revisa las fechas.", "warning");
        let start = s,
          end = e;
        for (const r of matches
          .filter((r) => r.fin)
          .sort((a, b) => a.fin.localeCompare(b.fin))) {
          if (r.fin >= start) {
            start = nextBusinessDay(addCalDays(r.fin, 1));
            end = addBusinessDays(start, days - 1);
          }
        }
        if (
          start > addCalendarMonths(todayLocalISO(), 12) ||
          end > addCalendarMonths(start, 12)
        )
          return toast(
            "El período sugerido supera el límite de un año. Ajusta las fechas manualmente.",
            "warning",
          );
        const from = rbEl("ent-fecha-inicio"),
          to = rbEl("ent-fecha-fin");
        from.value = start;
        from.dispatchEvent(new Event("change", { bubbles: true }));
        to.value = end;
        to.dispatchEvent(new Event("change", { bubbles: true }));
        rbCacheInstitutional();
        planPreview();
      };
  } catch (e) {
    if (seq === planSeq)
      el.textContent = "Disponibilidad sin confirmar. " + e.message;
  }
}
function planBusy(data, h, s, e, stage) {
  if (!h) return "";
  const match = data.reservas.find((r) => r.id === h && planCruce(s, e, r));
  if (match)
    return (
      match.titulo +
      " · " +
      planFecha(match.inicio) +
      " al " +
      planFecha(match.fin)
    );
  if (stage === "En progreso" && data.cupos[h] >= 2)
    return "Ya participa en dos auditorías activas.";
  return "";
}
async function planCheck(id, h, s, e, stage) {
  if (!h) return;
  const busy = planBusy(await planDisponibilidad(id), h, s, e, stage);
  if (busy) throw Error("Ayudante no disponible. " + busy);
}
async function planTeam(a, page) {
  const data = await planDisponibilidad(a.id);
  if (page !== rbPageSeq) return;
  const people = rbPeople.filter((p) => p.rol === "ayudante" && p.activo);
  const cards = people
    .map((p) => {
      const taken = data.reservas.filter(
        (r) =>
          r.id === p.id &&
          (!a.fecha_inicio || planCruce(a.fecha_inicio, a.fecha_fin, r)),
      );
      const count = data.cupos[p.id] || 0;
      return `<div class="plan-info ${taken.length || count >= 2 ? "warn" : "good"}"><b>${planEsc(p.nombre)}</b><p>${count}/2 en otras auditorías activas · ${count >= 2 ? "Sin cupo para iniciar" : taken.length ? "Con reservas" : "Disponible"}</p>
 ${taken.map((r) => `<p>${planFecha(r.inicio)} – ${planFecha(r.fin)} · ${planEsc(r.titulo)}</p>`).join("")}</div>`;
    })
    .join("");
  rbEl("rb-content").insertAdjacentHTML(
    "beforeend",
    `<section class="rb-panel"><h2>Disponibilidad de ayudantes</h2><p class="rb-muted">El equipo se puede preparar con anticipación. Cada actividad reserva sus días, incluidos el inicio y el fin. Se comprueban los cupos al iniciar.</p><div class="rb-grid">${cards || "No hay ayudantes activos."}</div></section>`,
  );
}
async function planDates(prefix, a) {
  const start = rbEl(prefix + "-start"),
    end = rbEl(prefix + "-end"),
    helper = rbEl(prefix + "-helper");
  if (!start || !end || !helper || !a) return;
  const key = prefix + "-days";
  if (!rbEl(key))
    end.parentElement.insertAdjacentHTML(
      "afterend",
      `<label class="rb-label plan-days">Duración en días hábiles<input type="number" min="1" max="600" step="1" id="${key}"></label><div class="plan-info full" role="status" id="${key}-info"></div>`,
    );
  const days = rbEl(key),
    info = rbEl(key + "-info");
  let data;
  function update(evt) {
    if (
      evt?.target === days &&
      days.valueAsNumber >= 1 &&
      days.valueAsNumber <= 600 &&
      Number.isInteger(days.valueAsNumber) &&
      isBusinessDay(start.value)
    ) {
      end.value = addBusinessDays(start.value, days.valueAsNumber - 1);
    } else if (evt?.target !== days)
      days.value = planDias(start.value, end.value) || "";
    if (!data) return;
    const s = start.value,
      e = end.value,
      unavailable = [];
    for (const o of helper.options) {
      if (!o.value) continue;
      const busy = planBusy(data, o.value, s, e, a.estado);
      o.disabled = !!busy;
      o.dataset.label ||= o.textContent;
      if (busy) unavailable.push(o.dataset.label + " · " + busy);
      o.textContent =
        o.dataset.label +
        (busy
          ? " · No disponible"
          : data.cupos[o.value] >= 2
            ? " · Sin cupo para iniciar"
            : " · Disponible");
    }
    const busy = planBusy(data, helper.value, s, e, a.estado);
    info.className = "plan-info full " + (busy ? "warn" : "");
    info.textContent = busy
      ? "Conflicto con " + busy
      : !s || !e || s > e || !isBusinessDay(s) || !isBusinessDay(e)
        ? "Elige inicio y fin hábiles."
        : !helper.value
          ? "Las opciones indican disponibilidad para estas fechas."
          : data.cupos[helper.value] >= 2
            ? "Reserva posible. Requiere un cupo libre para iniciar."
            : "Disponible para las fechas indicadas.";
    if (unavailable.length && !busy) {
      const msg = document.createElement("p");
      msg.textContent = "Sin disponibilidad · " + unavailable.join(" / ");
      info.append(msg);
    }
  }
  days.oninput = (event) => {
    update(event);
    if (prefix === "act") rbCacheActivityModal();
    else rbCacheDashboard();
  };
  start.onchange = end.onchange = helper.onchange = update;
  update();
  info.textContent = "Consultando reservas…";
  try {
    data = await planDisponibilidad(a.id);
    if (start.onchange === update) update();
  } catch (e) {
    if (start.onchange === update)
      info.textContent = "No se pudo comprobar la disponibilidad. " + e.message;
  }
}
function planExtra(old, end) {
  const more = planDias(addCalDays(old, 1), end);
  return `${planFecha(old)} → ${planFecha(end)} · +${more} día${more === 1 ? "" : "s"} hábil${more === 1 ? "" : "es"}`;
}
async function planReason(old, end, request = false, deadline = null) {
  const result = await Swal.fire({
    title: request
      ? "Solicitar ampliación"
      : "¿Por qué se amplía la actividad?",
    html: `<div class="plan-form"><label>Fecha de fin propuesta<input type="date" id="plan-end" value="${planEsc(end)}" min="${addCalDays(old, 1)}" max="${addCalendarMonths(old, 12)}" ${request ? "" : "readonly"}></label><div class="plan-info" id="plan-extra"></div>
 <label>Motivo<select id="plan-type"><option value="">Selecciona un motivo</option><option>Entrega tardía de documentos</option><option>Falta de disponibilidad</option><option>Problema técnico</option><option>Cambio de alcance</option><option>Imprevisto institucional</option><option>Otro</option></select></label>
 <label>Justificación<textarea id="plan-why" maxlength="1350" placeholder="Describe lo ocurrido y por qué necesitas más días."></textarea></label>
 <small>${request ? "El plazo cambiará solo si se aprueba la solicitud." : "El cambio se registrará y habrá que validar y firmar nuevamente el cronograma."}</small></div>`,
    showCancelButton: true,
    confirmButtonText: request ? "Enviar solicitud" : "Confirmar ampliación",
    cancelButtonText: "Cancelar",
    focusConfirm: false,
    didOpen: () => {
      const input = rbEl("plan-end");
      input.oninput = () => {
        const d = input.value;
        rbEl("plan-extra").textContent =
          d && d > old && input.validity.valid && isBusinessDay(d)
            ? planExtra(old, d) +
              (deadline && d > deadline
                ? " · Afecta al plazo general. Requiere aprobación del administrador."
                : "")
            : "Selecciona una fecha hábil posterior al vencimiento.";
      };
      input.oninput();
    },
    preConfirm: () => {
      const date = rbVal("plan-end"),
        type = rbVal("plan-type"),
        why = rbVal("plan-why");
      if (
        !date ||
        date <= old ||
        !rbEl("plan-end").validity.valid ||
        !isBusinessDay(date) ||
        !type ||
        why.length < 8
      ) {
        Swal.showValidationMessage(
          "Elige una fecha hábil posterior, un motivo y una justificación de al menos 8 caracteres.",
        );
        return false;
      }
      return { date, motivo: type + " · " + why };
    },
  });
  return result.isConfirmed ? result.value : null;
}
async function planRequest(a, t, end) {
  const old = t?.fecha_fin || a.fecha_fin;
  const answer = await planReason(
    old,
    end || addBusinessDays(old, 1),
    true,
    a.fecha_fin,
  );
  if (!answer) return false;
  await planRPC("plan_solicitar", {
    p_auditoria: a.id,
    p_actividad: t?.id || null,
    p_fin: answer.date,
    p_motivo: answer.motivo,
  });
  rbAuditId = a.id;
  toast("Solicitud enviada para revisión.", "success");
  return true;
}
function planSnapshot(s) {
  if (!s) return "—";
  return [
    planEsc(s.estado),
    s.inicio && planFecha(s.inicio),
    s.fin && planFecha(s.fin),
    s.responsable && planNombre(s.responsable),
    s.fase != null ? "Fase " + (Number(s.fase) + 1) : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
const planStamp = (d) =>
  d
    ? new Date(d).toLocaleString("es-EC", {
        timeZone: "America/Guayaquil",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";
let planLog = null;
async function planPlazos(page) {
  const a = rbRows.find((x) => x.id === rbAuditId);
  planLog = null;
  if (!a) {
    rbEl("rb-content").innerHTML =
      '<div class="rb-empty">No hay auditorías asignadas.</div>';
    return;
  }
  const manager = rbManager(),
    open = ["Planificada", "En progreso"].includes(a.estado);
  rbEl("rb-content").innerHTML = rbAuditSelector();
  const log = await planRPC("plan_bitacora", { p_auditoria: a.id });
  if (page !== rbPageSeq) return;
  planLog = log;
  const solicitudes = log.solicitudes
    .map((s) => {
      const decide =
        manager &&
        open &&
        s.estado === "Pendiente" &&
        (!s.general || authSession.role === "admin");
      return `<article class="rb-card plan-item"><div class="rb-split"><b>${planEsc(s.actividad || (s.actividad_id ? "Actividad retirada" : "Auditoría completa"))}</b>${rbStatus(s.estado)}</div>
 <p>${planExtra(s.anterior, s.propuesta)}${s.general ? " · Requiere administrador" : ""}</p>
 <p class="rb-muted">${planNombre(s.solicitante)} · ${planStamp(s.fecha)}</p><p>${planEsc(s.motivo)}</p>
 ${s.respuesta ? `<p><b>${planNombre(s.resuelto_por)}</b> · ${planStamp(s.resolucion)} · ${planEsc(s.respuesta)}</p>` : ""}
 ${decide ? `<div class="rb-actions">${planBoton("Aprobar", "plan-resolve", s.id, 'data-accept="yes"', true)}${planBoton("Rechazar", "plan-resolve", s.id)}</div>` : ""}</article>`;
    })
    .join("");
  const history = log.historial
    .map(
      (h) =>
        `<article class="plan-item"><b>${planEsc(h.cambio)}</b><p class="rb-muted">${planStamp(h.fecha)} · ${planNombre(h.usuario)}</p><p>${planSnapshot(h.anterior)} → ${planSnapshot(h.nuevo)}</p><p>${planEsc(h.motivo)}</p></article>`,
    )
    .join("");
  const versions = log.versiones
    .map(
      (
        v,
        i,
      ) => `<details class="plan-item"><summary>Versión ${log.versiones.length - i} · ${planStamp(v.fecha)} · ${planNombre(v.usuario)}</summary>
 ${(v.contenido?.fases || []).map((p) => `<p><b>${planEsc(p.name)}</b> · ${planFecha(p.start)} – ${planFecha(p.end)}</p>`).join("")}
 ${(v.contenido?.actividades || []).map((t) => `<p>${planEsc(t.nombre)} · ${planFecha(t.inicio)} – ${planFecha(t.fin)} · ${planNombre(t.ayudante)}</p>`).join("")}
 ${v.archivo ? planBoton("Descargar acta", "plan-file", i) : ""}</details>`,
    )
    .join("");
  rbEl("rb-content").innerHTML = rbView("plazos", {
    selector:
      rbAuditSelector() +
      `<p class="plan-info">${planEsc(a.estado)} · Fin original ${planFecha(a.fin_original || a.fecha_fin)} · Fin actual ${planFecha(a.fecha_fin)}</p>`,
    pedir:
      open && manager
        ? planBoton("Ampliar plazo general", "plan-request", a.id)
        : "",
    solicitudes:
      solicitudes ||
      '<p class="rb-muted">Sin solicitudes. Para pedir más días en una actividad, abre Actividades.</p>',
    historial: history || '<p class="rb-muted">Sin cambios registrados.</p>',
    versiones: manager
      ? `<section class="rb-panel"><h2>Cronogramas firmados</h2>${versions || '<p class="rb-muted">Todavía no hay versiones firmadas.</p>'}</section>`
      : "",
  });
}
async function planAction(btn) {
  const { action, id, accept } = btn.dataset;
  const a = rbRows.find((x) => x.id === rbAuditId);
  switch (action) {
    case "plan-lookup": {
      const f = btn.closest("form"),
        body = { accion: "consultar", ...planCI(f) };
      const { data, error } = await rbClient.functions.invoke(
        window.COBIT_CONFIG.registrarUsuarioFuncion || "bright-endpoint",
        { body },
      );
      if (error) throw Error(await rbLookupError(error));
      if (!data?.nombre)
        throw Error("Sin nombre disponible. Comprueba los datos del usuario.");
      if (
        f.isConnected &&
        f.elements.cedula.value.trim() === body.cedula &&
        f.elements.base_legal_confirmada.checked
      ) {
        f.elements.nombre.value = data.nombre;
        f.elements.nombre.focus();
      }
      break;
    }
    case "plan-events":
      await gestionHistorial(rbRows.find((x) => x.id === id));
      break;
    case "plan-stage":
      await planStage(
        rbRows.find((x) => x.id === id),
        false,
        btn.dataset.next,
      );
      break;
    case "plan-log":
      rbAuditId = id;
      await rbShowDashboard("plazos");
      break;
    case "plan-file": {
      const path = planLog.versiones[Number(id)].archivo;
      const blob = await rbDownload(
        path.startsWith("storage:") ? path : "storage:" + path,
      );
      objectiveStartDownload("Acta-" + path.split("/").pop(), blob);
      break;
    }
    case "plan-request": {
      const task = rbTasks.find((t) => t.id === id);
      const audit = rbRows.find((x) => x.id === (task?.auditoria_id || id));
      if (await planRequest(audit, task)) await rbShowDashboard("plazos");
      break;
    }
    case "plan-resolve": {
      const yes = accept === "yes",
        s = planLog.solicitudes.find((v) => v.id === id);
      if (yes && !isBusinessDay(s.propuesta))
        throw Error(
          "La fecha propuesta ya no es hábil. Rechaza la solicitud y pide otra fecha.",
        );
      let extra = "";
      if (yes && s.propuesta > a.fecha_fin) {
        // La advertencia al ampliar un plazo es independiente de la ocupación actual.
        const conflicts = rbRows
          .filter(
            (row) =>
              row.id !== a.id &&
              row.auditor_id === a.auditor_id &&
              row.estado === "Planificada",
          )
          .map((row) => ({
            nombre: row.nombre_auditoria || row.nombre_entidad,
            inicio: row.fecha_inicio,
            fin: row.fecha_fin,
          }))
          .filter((r) => planCruce(addCalDays(a.fecha_fin, 1), s.propuesta, r));
        if (conflicts.length)
          extra =
            " Coincide con " +
            conflicts
              .map((r) => r.nombre + " (" + planFecha(r.inicio) + ")")
              .join(", ") +
            ". Revisa la planificación del responsable.";
      }
      const answer = await Swal.fire({
        title: yes ? "¿Aprobar ampliación?" : "¿Rechazar solicitud?",
        text:
          planExtra(s.anterior, s.propuesta) +
          (yes
            ? " Se requiere una nueva validación y firma." + extra
            : " Se conservarán las fechas."),
        input: "textarea",
        inputLabel: "Motivo de la decisión",
        inputAttributes: { maxlength: "800" },
        showCancelButton: true,
        confirmButtonText: yes ? "Aprobar" : "Rechazar",
        cancelButtonText: "Cancelar",
        inputValidator: (v) =>
          !v || v.trim().length < 4 ? "Explica tu decisión." : undefined,
      });
      if (!answer.isConfirmed) return;
      await planRPC("plan_resolver", {
        p_id: id,
        p_aceptar: yes,
        p_respuesta: answer.value.trim(),
      });
      await rbShowDashboard("plazos");
      toast(
        yes
          ? "Plazo actualizado. Revisa las fases, valida y firma el nuevo cronograma."
          : "Solicitud rechazada.",
        "success",
      );
      break;
    }
  }
}

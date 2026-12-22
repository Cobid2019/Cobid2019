"use strict";
// La ficha y las transiciones se vuelven a comprobar en Supabase al confirmar.
let gestionSolicitudes = new Set();
const gestionNombre = (a) =>
  a.nombre_auditoria || a.nombre_entidad || "Auditoría";
const gestionUSD = (v) =>
  new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(
    v,
  );
const gestionAdmin = () => authSession.role === "admin";
const gestionPuedePedir = (a) =>
  authSession.role === "auditor" &&
  a.auditor_id === authSession.userId &&
  a.estado === "En progreso";
const gestionFicha = (a) => planRPC("gestion_ficha", { p_auditoria: a.id });
function planCard(a, helper) {
  const id = a.id,
    buttons = [],
    final = a.estado === "Finalizada",
    archivo = a.estado === "Archivada",
    cancel = a.estado === "Cancelada",
    pausa = a.estado === "Suspendida",
    pendiente = gestionSolicitudes.has(id) && a.estado === "En progreso";
  if (!archivo && !cancel && !pausa) {
    if (!helper) {
      buttons.push(
        planBoton(
          final ? "Ver resultados" : "Abrir evaluación COBIT",
          "open",
          id,
          "",
          true,
        ),
      );
      if (!final)
        buttons.push(
          planBoton("Equipo", "team", id),
          planBoton("Actividades", "audit-tasks", id),
        );
    }
    buttons.push(planBoton("Plazos y cambios", "plan-log", id));
  }
  if (!helper) {
    buttons.push(planBoton("Historial de estados", "plan-events", id));
    if (gestionAdmin() && !cancel)
      buttons.push(
        planBoton(
          archivo ? "Recuperar" : final ? "Archivar" : "Cambiar estado",
          "plan-stage",
          id,
          "",
          pausa,
        ),
      );
    if (gestionPuedePedir(a) && !pendiente)
      buttons.push(planBoton("Solicitar cierre", "plan-stage", id));
  }
  return (
    (pendiente && !helper
      ? '<p class="ge-pending">Cierre solicitado · Pendiente de revisión</p>'
      : "") +
    (buttons.length
      ? '<div class="rb-actions plan-gap">' + buttons.join("") + "</div>"
      : "")
  );
}

function planControls() {
  const el = rbEl("plan-controls"),
    a = currentAudit;
  if (!el || !a) return;
  const activa = a.estado === "En progreso",
    plan = a.estado === "Planificada";
  let txt = activa
    ? state.actaSigned
      ? "Seguimiento habilitado."
      : "Valida y firma de nuevo el cronograma para continuar."
    : plan
      ? "El administrador puede iniciar tras revisar el acta, las fechas y la disponibilidad del equipo."
      : a.estado === "Finalizada"
        ? "Expediente de solo lectura."
        : "Planificación pendiente de autorización.";
  const label =
    gestionAdmin() && (activa || plan)
      ? plan
        ? "Iniciar auditoría"
        : "Cambiar estado"
      : gestionPuedePedir(a)
        ? "Solicitar cierre"
        : "";
  el.innerHTML = `<div><b>${planEsc(a.estado)}</b><p>${txt}</p></div><div class="rb-actions"><button type="button" class="rb-btn" id="plan-log">Plazos y cambios</button>${label ? '<button type="button" class="rb-btn primary" id="plan-stage">' + label + "</button>" : ""}</div>`;
  rbEl("plan-log").onclick = () => {
    rbAuditId = a.id;
    rbShowDashboard("plazos");
  };
  const btn = rbEl("plan-stage");
  if (btn)
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        if (await rbFlushSave()) await planStage(a, true);
      } catch (e) {
        await Swal.fire({
          icon: "warning",
          title: "Revisa la auditoría",
          text: e.message,
        });
      } finally {
        btn.disabled = false;
      }
    };
}

function gestionOpciones(a, pendiente) {
  if (!gestionAdmin())
    return gestionPuedePedir(a) && !pendiente ? ["Solicitar cierre"] : [];
  switch (a.estado) {
    case "Borrador":
      return ["Planificada", "Cancelada"];
    case "Planificada":
      return ["En progreso", "Cancelada"];
    case "En progreso":
      return [
        "Finalizada",
        "Suspendida",
        "Cancelada",
        ...(pendiente ? ["Devolver solicitud"] : []),
      ];
    case "Suspendida":
      return ["En progreso", "Cancelada"];
    case "Finalizada":
      return ["Archivada"];
    case "Archivada":
      return [a.estado_previo || "Borrador"];
    default:
      return [];
  }
}
const gestionConsecuencia = {
  Planificada:
    "Se habilitarán las fases y actividades. El equipo podrá preparar el cronograma.",
  "En progreso":
    "Al iniciar se comprobarán las fechas, las actividades, el acta firmada y la disponibilidad del equipo.",
  Suspendida:
    "Se pausará el trabajo. El auditor y las actividades pendientes del equipo conservarán sus reservas.",
  Cancelada:
    "La cancelación es definitiva. El expediente pasará a Auditorías canceladas, se liberará al equipo y se rechazarán las ampliaciones pendientes.",
  Finalizada:
    "Para finalizar, completa las actividades y los objetivos, resuelve las ampliaciones y registra el acta, el dictamen y el informe vigente. Si la entidad desiste, elige Cancelada.",
  Archivada:
    "El expediente finalizado pasará a Auditorías archivadas y conservará su historial.",
  "Solicitar cierre":
    "El administrador revisará tu solicitud. La auditoría seguirá en progreso hasta que se autorice el cierre.",
  "Devolver solicitud":
    "La auditoría seguirá en progreso. El auditor podrá consultar la explicación en el historial y solicitar el cierre de nuevo.",
};
function gestionResumen(a, s) {
  return `<div class="ge-summary">
 <div class="ge-top"><strong>${planEsc(gestionNombre(a))}</strong><span>${planEsc(a.estado)}</span></div>
 <p>Auditor · ${planEsc(s.responsable || "Sin asignar")}</p>
 ${s.solicitudes ? "<p>Ampliaciones pendientes · " + planEsc(s.solicitudes) + "</p>" : ""}
 <div class="ge-stats"><div><b>${planEsc(s.avance)} %</b>Avance de objetivos</div><div><b>${planEsc(s.pendientes)} de ${planEsc(s.objetivos)}</b>Objetivos pendientes</div><div><b>${planEsc(s.abiertas)} de ${planEsc(s.actividades)}</b>Actividades pendientes</div></div>
 </div>`;
}
const gestionReferencia = (a) =>
  a.tipo_entidad === "Pública"
    ? 'Si corresponde al régimen de contratación pública, revisa la causal y el procedimiento aplicables en la <a target="_blank" rel="noopener noreferrer" href="https://institutodemocracia.gob.ec/wp-content/uploads/2025/10/Ley_organica_del_sistema_nacional_de_contratacion_public_LOSNCP.pdf-07102025.pdf#page=58">LOSNCP, arts. 106 a 109</a>.'
    : 'Revisa las obligaciones y la cláusula penal del contrato según el <a target="_blank" rel="noopener noreferrer" href="https://bomberosplayas.gob.ec/media/bomberosplayas/ConvocatoriaSesionActa_archivos/CODIGO-CIVIL.pdf#page=78">Código Civil, arts. 1551 y siguientes</a>.';
function gestionDescripcion(c) {
  return [
    c.firmado === "si" || c.ruta
      ? "Firmado"
      : c.firmado === "no"
        ? "Sin firma"
        : "Firma por verificar",
    c.fecha ? planFecha(c.fecha) : "",
    c.total ? "Total " + gestionUSD(c.total) : "",
    c.tipo === "fija"
      ? "Valor fijo " + gestionUSD(c.valor)
      : c.tipo === "porcentaje"
        ? c.valor + " % del total"
        : c.tipo === "ninguna"
          ? "Sin cláusula penal"
          : "Cláusula por revisar",
    c.referencia,
  ]
    .filter(Boolean)
    .join(" · ");
}
function gestionLegal(a, s, fin) {
  if (!s.externa)
    return "<p>Verifica la autorización para interrumpir la auditoría y conserva los documentos que la sustentan.</p>";
  return `<p><strong>Contrato ${planEsc(s.contrato || "sin número registrado")}</strong> · ${planEsc(gestionDescripcion(s.condiciones || {}))}</p>
 <p>${!fin ? "Revisa los plazos y las condiciones de suspensión." : s.estimacion == null ? "Sin estimación de penalización. Verifica las condiciones pactadas." : "Estimación según la cláusula registrada · <strong>" + gestionUSD(s.estimacion) + "</strong>. Confirma con asesoría jurídica si procede."}</p>
 <p>${gestionReferencia(a)} El cambio en el sistema no termina el contrato ni genera cobros.</p>`;
}
const gestionMotivos = [
  "Solicitud de la entidad",
  "Mutuo acuerdo",
  "Incumplimiento contractual",
  "Falta de recursos",
  "Falta de colaboración",
  "Fuerza mayor",
  "Decisión administrativa",
  "Otro",
];
const gestionLista = (values) =>
  values
    .map((v) => `<option value="${planEsc(v)}">${planEsc(v)}</option>`)
    .join("");
async function planStage(a, inside = false, initial) {
  if (!a || (!gestionAdmin() && !gestionPuedePedir(a)))
    throw Error("Tu perfil no tiene permiso para esta acción.");
  const ficha = await gestionFicha(a);
  if (ficha.estado !== a.estado)
    throw Error("El estado cambió. Actualiza el registro.");
  const s = ficha.resumen,
    sol =
      ficha.historial[0]?.accion === "Solicitar cierre"
        ? ficha.historial[0]
        : null;
  const opciones = gestionOpciones(a, !!sol);
  if (!opciones.length)
    throw Error(
      sol ? "Ya hay una solicitud pendiente." : "No hay cambios disponibles.",
    );
  const pedido = !gestionAdmin(),
    recupera = a.estado === "Archivada";
  const incompleta =
    !s.institucion ||
    !s.objetivos ||
    s.pendientes > 0 ||
    !s.actividades ||
    s.abiertas > 0 ||
    s.solicitudes > 0 ||
    !s.informe;
  let adjunto = null;
  const result = await Swal.fire({
    title: pedido
      ? "Solicitar cierre"
      : recupera
        ? "Recuperar auditoría"
        : "Cambiar estado",
    width: "40rem",
    customClass: { popup: "ge-modal" },
    focusConfirm: false,
    showCancelButton: true,
    cancelButtonText: "Volver",
    confirmButtonText: pedido ? "Enviar solicitud" : "Confirmar cambio",
    showLoaderOnConfirm: true,
    allowOutsideClick: () => !Swal.isLoading(),
    allowEscapeKey: () => !Swal.isLoading(),
    html: `<div class="ge-body">
   ${gestionResumen(a, s)}
   ${sol ? '<div class="ge-note"><strong>Solicitud de cierre de ' + planEsc(sol.nombre) + "</strong><p>" + planEsc(sol.justificacion) + "</p></div>" : ""}
   <div class="ge-grid">
   <label>${pedido ? "Acción" : recupera ? "Estado anterior" : "Nuevo estado"}<select id="ge-next" ${opciones.length === 1 ? "disabled" : ""}>${gestionLista(opciones)}</select></label>
   <label>Motivo<select id="ge-reason"></select></label></div>
   <div class="ge-note" aria-live="polite" id="ge-alert"></div>
   <label>${pedido ? "Explica por qué solicitas el cierre" : "Describe la razón del cambio"}<textarea id="ge-text" rows="3" minlength="8" maxlength="1600" placeholder="Describe la decisión y los antecedentes que la justifican." required></textarea></label>
   <label id="ge-upload" hidden><span id="ge-attach"></span><input type="file" id="ge-file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"><small>PDF, Word o imagen de hasta 25 MB</small></label>
   <label class="ge-check"><input type="checkbox" id="ge-check"><span id="ge-consent"></span></label></div>`,
    didOpen: () => {
      const next = rbEl("ge-next");
      if (opciones.includes(initial)) next.value = initial;
      const update = () => {
        const v = next.value,
          stop = !recupera && ["Cancelada", "Suspendida"].includes(v),
          closing = ["Devolver solicitud", "Solicitar cierre"].includes(v);
        const standard = recupera
          ? "Recuperación del archivo"
          : v === "Planificada"
            ? "Aprobación de la planificación"
            : v === "En progreso"
              ? a.estado === "Suspendida"
                ? "Reanudación del trabajo"
                : "Inicio autorizado"
              : v === "Archivada"
                ? "Archivo tras el cierre"
                : closing
                  ? v
                  : "Cierre de auditoría";
        rbEl("ge-reason").innerHTML =
          (stop
            ? '<option value="">Selecciona el motivo</option>'
            : gestionLista([standard])) + gestionLista(gestionMotivos);
        const warning =
          incompleta && !recupera && !closing && a.estado !== "Finalizada";
        const note = rbEl("ge-alert");
        note.classList.toggle("ge-warn", warning || stop);
        const msg =
          v === "Planificada" && !s.institucion && !recupera
            ? "Guarda primero la ficha institucional para poder aprobar la planificación."
            : recupera
              ? "Se recuperará el estado anterior registrado."
              : a.estado === "Suspendida" && v === "En progreso"
                ? "Se reanudará el trabajo con el equipo reservado."
                : gestionConsecuencia[v];
        note.innerHTML =
          (warning
            ? "<strong>Esta auditoría aún no está completa. ¿Seguro que quieres cambiar el estado?</strong>"
            : "") +
          "<p>" +
          planEsc(msg) +
          "</p>" +
          (stop ? gestionLegal(a, s, v === "Cancelada") : "");
        rbEl("ge-upload").hidden = !stop;
        rbEl("ge-attach").textContent =
          v === "Cancelada" && s.firmado
            ? "Respaldo de la terminación del contrato firmado (obligatorio)"
            : "Documento de respaldo (opcional)";
        rbEl("ge-check").checked = false;
        rbEl("ge-consent").textContent = pedido
          ? "Confirmo que revisé el expediente y solicito el cierre."
          : stop
            ? "He revisado la autorización, las condiciones aplicables y las consecuencias de esta decisión."
            : "He revisado el expediente y confirmo esta decisión.";
        const confirm = Swal.getConfirmButton();
        confirm.textContent = pedido
          ? "Enviar solicitud"
          : recupera
            ? "Recuperar"
            : v === "Cancelada"
              ? "Confirmar cancelación"
              : v === "Suspendida"
                ? "Suspender auditoría"
                : v === "Devolver solicitud"
                  ? v
                  : "Confirmar cambio";
        confirm.classList.toggle("ge-danger", v === "Cancelada");
        Swal.resetValidationMessage();
      };
      next.onchange = update;
      update();
    },
    preConfirm: async () => {
      const v = rbVal("ge-next"),
        motivo = rbVal("ge-reason"),
        razon = rbVal("ge-text");
      const file = ["Cancelada", "Suspendida"].includes(v)
        ? rbEl("ge-file").files[0]
        : null;
      try {
        if (!opciones.includes(v)) throw Error("Elige un estado disponible.");
        if (!motivo) throw Error("Selecciona el motivo.");
        if (razon.length < 8)
          throw Error("Describe la razón con al menos 8 caracteres.");
        if (!rbEl("ge-check").checked)
          throw Error("Confirma que revisaste el expediente.");
        if (v === "Cancelada" && s.firmado && !file)
          throw Error(
            "Adjunta el respaldo de la terminación del contrato firmado.",
          );
        if (v === "En progreso" && a.estado === "Planificada") {
          const disp = await planDisponibilidad(a.id, a.auditor_id);
          if (disp.reservado)
            throw Error(
              "El auditor tiene una auditoría suspendida que todavía lo mantiene reservado.",
            );
          if (disp.responsable?.length) {
            const b = disp.responsable[0];
            throw Error(
              "El auditor sigue en " +
                b.nombre +
                " (fin estimado " +
                planFecha(b.fin) +
                "). Debe resolverse antes de iniciar esta auditoría.",
            );
          }
        }
        if (file && adjunto?.file !== file) {
          const doc = await rbUpload(
            a.id,
            "institucional",
            file,
            null,
            null,
            "respaldo_estado",
          );
          adjunto = { file, path: doc.path };
        }
        return await planRPC("gestion_estado", {
          p_auditoria: a.id,
          p_actual: a.estado,
          p_destino: v,
          p_motivo: motivo,
          p_justificacion: razon,
          p_confirmar: true,
          p_archivo: file ? adjunto.path : null,
        });
      } catch (e) {
        Swal.showValidationMessage(planEsc(e.message));
        return false;
      }
    },
  });
  if (!result.isConfirmed || !result.value?.registro) return;
  const next = result.value.estado,
    changed = next !== a.estado;
  rbAuditId = a.id;
  if (
    inside &&
    currentAudit === a &&
    ["Planificada", "En progreso"].includes(next) &&
    a.estado !== next
  ) {
    a.estado = next;
    planControls();
    window.navigateTo(next === "Planificada" ? "sec2" : "sec3");
  } else
    await rbShowDashboard(
      next === "Cancelada"
        ? "cancelled"
        : next === "Archivada"
          ? "archive"
          : "audits",
    );
  toast(
    pedido
      ? "Solicitud enviada."
      : !changed
        ? "Decisión registrada."
        : "Estado actualizado a " + next + ".",
    "success",
  );
}

async function gestionDescargar(id, ruta, nombre) {
  if (!ruta || !ruta.startsWith(id + "/institucional/"))
    throw Error("La ruta del documento no corresponde a esta auditoría.");
  const blob = await rbDownload("storage:" + ruta);
  objectiveStartDownload(nombre || "respaldo.pdf", blob);
}
async function gestionHistorial(a) {
  if (!a || !rbManager()) return;
  const { historial } = await gestionFicha(a);
  const archivos = [];
  function enlace(path, nombre, label) {
    if (!path) return "";
    const pos = archivos.push({ path, nombre }) - 1;
    return `<button type="button" class="ge-link" data-archivo="${pos}"><i class="fa-solid fa-download"></i> ${label} · ${planEsc(nombre)}</button>`;
  }
  const items = historial
    .map((h) => {
      const r = h.resumen,
        c = r.condiciones;
      return `<article class="ge-entry">
     <strong>${h.accion === "Cambio de estado" ? planEsc(h.anterior) + " → " + planEsc(h.nuevo) : planEsc(h.accion)}</strong>
     <p>${planEsc(planStamp(h.fecha))} · ${planEsc(h.nombre)}</p>
     <b>${planEsc(h.motivo)}</b><p class="ge-text">${planEsc(h.justificacion)}</p>
     <p>${planEsc(r.avance)} % de objetivos completados · ${planEsc(r.abiertas)} actividades pendientes</p>
     <p>Auditor · ${planEsc(r.responsable || "Sin asignar")}</p>
     ${r.externa ? "<p>Contrato " + planEsc(r.contrato || "sin número") + " · " + planEsc(gestionDescripcion(c || {})) + (h.nuevo !== "Cancelada" || r.estimacion == null ? "" : " · Estimación " + gestionUSD(r.estimacion)) + "</p>" : ""}
     ${enlace(h.archivo, h.archivo_nombre, "Respaldo")} ${enlace(c?.ruta, c?.nombre, "Contrato")}
   </article>`;
    })
    .join("");
  await Swal.fire({
    title: "Historial de estados",
    width: "40rem",
    customClass: { popup: "ge-modal" },
    confirmButtonText: "Cerrar",
    html: `<div class="ge-body"><b>${planEsc(gestionNombre(a))}</b>${items || "<p>No hay decisiones registradas desde la actualización.</p>"}</div>`,
    didOpen: (popup) =>
      popup.querySelectorAll("[data-archivo]").forEach(
        (b) =>
          (b.onclick = async () => {
            const { path, nombre } = archivos[b.dataset.archivo];
            b.disabled = true;
            try {
              await gestionDescargar(a.id, path, nombre);
            } catch (e) {
              Swal.showValidationMessage(planEsc(e.message));
            } finally {
              b.disabled = false;
            }
          }),
      ),
  });
}

const gestionCampos = [
  "firmado",
  "fecha",
  "total",
  "tipo",
  "valor",
  "referencia",
];
const gestionArchivos = new WeakMap();
function gestionContratoVista() {
  const tipo = rbVal("gc-tipo"),
    aplica = ["fija", "porcentaje"].includes(tipo);
  rbEl("gc-valor-wrap").hidden = !aplica;
  rbEl("gc-ref-wrap").hidden = !aplica;
  rbEl("gc-valor-label").textContent =
    tipo === "fija"
      ? "Penalización fija (USD)"
      : "Porcentaje sobre el total (%)";
}
function gestionRestaurarContrato(c = {}) {
  for (const key of gestionCampos) rbEl("gc-" + key).value = c?.[key] || "";
  rbEl("gc-file").value = "";
  rbEl("gc-tipo").onchange = gestionContratoVista;
  const btn = rbEl("gc-get"),
    id = currentAudit?.id;
  btn.hidden = !c?.ruta;
  btn.textContent = c?.nombre ? "Descargar " + c.nombre : "Descargar contrato";
  btn.onclick = () =>
    gestionDescargar(id, c.ruta, c.nombre).catch((e) =>
      toast(e.message, "error"),
    );
  gestionContratoVista();
}
async function gestionGuardarContrato(id) {
  const c = Object.fromEntries(gestionCampos.map((k) => [k, rbVal("gc-" + k)]));
  const f = rbEl("gc-file").files[0],
    prev = state.entity.condiciones;
  if (!f && !prev?.ruta && !Object.values(c).some(Boolean)) return null;
  function normalizar(v) {
    v = v.replace(",", ".");
    if (!/^[0-9]{1,12}([.][0-9]{1,2})?$/.test(v) || Number(v) <= 0)
      throw Error(
        "Escribe un valor positivo con hasta dos decimales y sin separadores de miles.",
      );
    return v;
  }
  if (c.total) c.total = normalizar(c.total);
  if (c.fecha > todayLocalISO())
    throw Error("La fecha de firma no puede ser futura.");
  if (c.fecha || f || prev?.ruta) {
    if (c.firmado === "no")
      throw Error(
        "Revisa la firma del contrato. Hay un documento firmado o una fecha de firma.",
      );
    c.firmado = "si";
  }
  if (["fija", "porcentaje"].includes(c.tipo)) {
    if (!c.referencia || !c.valor)
      throw Error("Completa el valor y la referencia de la cláusula penal.");
    c.valor = normalizar(c.valor);
    if (c.tipo === "porcentaje" && (!c.total || Number(c.valor) > 100))
      throw Error("Indica el monto total y un porcentaje de hasta 100.");
  } else {
    c.valor = "";
    c.referencia = "";
  }
  if (f) {
    if (!f.name.toLowerCase().endsWith(".pdf"))
      throw Error("El contrato firmado debe ser un PDF.");
    if (!gestionArchivos.has(f))
      gestionArchivos.set(
        f,
        await rbUpload(id, "institucional", f, null, null, "contrato_firmado"),
      );
    c.ruta = gestionArchivos.get(f).path;
    c.nombre = f.name;
  } else if (prev?.ruta) {
    c.ruta = prev.ruta;
    c.nombre = prev.nombre;
  }
  return c;
}

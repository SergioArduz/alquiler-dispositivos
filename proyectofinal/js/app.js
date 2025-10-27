//js/app.js - VERSION CORREGIDA
/* =========================================================
   Orquestador: listeners, flujos de negocio, filtros y navegación
   + Utilidades para normalizar fechas y reparar datos previos
   ========================================================= */

/* ---------- Utils de fechas y reparación ---------- */
function parseMaybeISO(s){
  if (!s) return null;
  // Si ya es parseable por Date, devuélvelo en ISO
  const t = Date.parse(s);
  if (!Number.isNaN(t)) return new Date(s).toISOString();
  // Intentar DD/MM/YYYY HH:mm
  const m = String(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/);
  if (m){
    const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    const h = m[4] ? Number(m[4]) : 0, mi = m[5] ? Number(m[5]) : 0;
    const dt = new Date(y, mo-1, d, h, mi);
    return dt.toISOString();
  }
  return null;
}
function safeDate(d){ const t=Date.parse(d); return Number.isNaN(t)?null:new Date(d); }

/* Repara préstamos corruptos y recalcula disponibilidad de equipos */
function repairData(){
  // 1) normalizar préstamos y limpiar inválidos
  let prs = Repo.list(DB_KEYS.prestamos);
  prs = prs.map(p=>{
    const fi = parseMaybeISO(p.fechaInicio);
    const ff = parseMaybeISO(p.fechaFin);
    if (fi) p.fechaInicio = fi;
    if (ff) p.fechaFin = ff;
    if (!p.estado) p.estado = "Activo";
    return p;
  }).filter(p => p && p.usuarioCodigo && p.equipoCodigo && safeDate(p.fechaInicio) && safeDate(p.fechaFin));
  DB.write(DB_KEYS.prestamos, prs);

  // 2) recomputar disponibilidad
  const equipos = Repo.list(DB_KEYS.equipos);
  equipos.forEach(eq => { eq.disponibilidad = "Disponible"; });
  prs.forEach(p=>{
    if (p.estado !== "Devuelto"){
      const eq = equipos.find(e=>e.codigo===p.equipoCodigo);
      if (eq) eq.disponibilidad = "Prestado";
    }
  });
  DB.write(DB_KEYS.equipos, equipos);
}

/* ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  // Navegación por tabs
  document.querySelectorAll(".tabs button").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".tabs button").forEach(b=>b.classList.remove("active"));
      document.querySelectorAll(".tab").forEach(t=>t.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
      refreshAll(); // refresca KPIs/tab actual
    });
  });

  // ====== EQUIPOS ======
  const frmEq = document.getElementById("form-equipo");
  frmEq.addEventListener("submit", (e)=>{
    e.preventDefault();
    if(!V.validateEquipo(frmEq)) return;
    const data = Object.fromEntries(new FormData(frmEq));
    if (data.id){
      Repo.update(DB_KEYS.equipos, data);
    } else {
      Repo.create(DB_KEYS.equipos, data);
    }
    frmEq.reset();
    toast("Equipo guardado");
    UI.equipos(); loadDashboard();
  });
  frmEq.querySelector("[data-clear]").addEventListener("click", ()=>frmEq.reset());

  document.getElementById("eq-search").addEventListener("input", UI.equipos);
  document.getElementById("eq-filter-tipo").addEventListener("change", UI.equipos);
  document.getElementById("eq-filter-disp").addEventListener("change", UI.equipos);
  document.getElementById("tbl-equipos").addEventListener("click", (e)=>{
    const btn = e.target.closest("button"); if(!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action==="edit-eq"){
      const item = Repo.getById(DB_KEYS.equipos,id);
      Object.keys(item).forEach(k=>{ if (frmEq[k]!==undefined) frmEq[k].value = item[k]; });
      frmEq.scrollIntoView({behavior:"smooth"});
      frmEq.classList.add("highlight"); setTimeout(()=>frmEq.classList.remove("highlight"),700);
    } else if (btn.dataset.action==="del-eq"){
      Repo.remove(DB_KEYS.equipos,id);
      toast("Equipo eliminado");
      UI.equipos(); loadDashboard();
    }
  });

  // ====== USUARIOS ======
  const frmUs = document.getElementById("form-usuario");
  frmUs.addEventListener("submit",(e)=>{
    e.preventDefault();
    if(!V.validateUsuario(frmUs)) return;
    const data = Object.fromEntries(new FormData(frmUs));
    if (data.id){ Repo.update(DB_KEYS.usuarios, data); }
    else { Repo.create(DB_KEYS.usuarios, data); }
    frmUs.reset(); UI.usuarios(); toast("Usuario guardado");
  });
  frmUs.querySelector("[data-clear]").addEventListener("click", ()=>frmUs.reset());
  document.getElementById("us-search").addEventListener("input", UI.usuarios);
  document.getElementById("us-filter-tipo").addEventListener("change", UI.usuarios);
  document.getElementById("us-filter-estado").addEventListener("change", UI.usuarios);
  document.getElementById("tbl-usuarios").addEventListener("click",(e)=>{
    const btn=e.target.closest("button"); if(!btn) return;
    const id=btn.dataset.id;
    if(btn.dataset.action==="edit-us"){
      const it=Repo.getById(DB_KEYS.usuarios,id);
      Object.keys(it).forEach(k=>{ if (frmUs[k]!==undefined) frmUs[k].value=it[k]; });
      frmUs.scrollIntoView({behavior:"smooth"});
    } else if(btn.dataset.action==="del-us"){
      Repo.remove(DB_KEYS.usuarios,id); UI.usuarios(); toast("Usuario eliminado");
    }
  });

  // ====== PRÉSTAMOS ======
  const frmPr = document.getElementById("form-prestamo");
  frmPr.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!V.validatePrestamo(frmPr)) return;

    const data = Object.fromEntries(new FormData(frmPr));

    // Buscar usuario y equipo por código
    const usuario = Repo.list(DB_KEYS.usuarios).find(u => u.codigo === data.usuarioCodigo);
    const equipo = Repo.list(DB_KEYS.equipos).find(e => e.codigo === data.equipoCodigo);

    if (!usuario) return toast("Usuario no encontrado");
    if (!equipo) return toast("Equipo no encontrado");

    // Validar disponibilidad del equipo
    if (equipo.disponibilidad !== "Disponible") {
      return toast("El equipo no está disponible");
    }

    // Agregar IDs reales y normalizar fechas
    data.usuarioId = usuario.id;
    data.equipoId = equipo.id;
    data.fechaInicio = parseMaybeISO(data.fechaInicio) || new Date().toISOString();
    data.fechaFin = parseMaybeISO(data.fechaFin);
    data.estado = "Activo";

    const created = Repo.create(DB_KEYS.prestamos, data);

    // Cambiar estado del equipo a Prestado
    Domain.marcarDisponibilidad(equipo.codigo, "Prestado");

    frmPr.reset();
    repairData();
    UI.prestamos();
    loadDashboard();
    toast("Préstamo registrado correctamente");
  });

  document.getElementById("btn-devolver").addEventListener("click", ()=>{
    const pSel = pickRow("tbl-prestamos");
    if (!pSel) return toast("Selecciona un préstamo activo");
    const prest = Repo.getById(DB_KEYS.prestamos, pSel);
    if (!prest) return;
    prest.estado = "Devuelto";
    Repo.update(DB_KEYS.prestamos, prest);
    Domain.marcarDisponibilidad(prest.equipoCodigo, "Disponible");
    repairData();
    UI.prestamos(); loadDashboard(); toast("Devolución registrada");
  });

  document.getElementById("pr-search").addEventListener("input", UI.prestamos);
  document.getElementById("pr-filter-estado").addEventListener("change", UI.prestamos);
  document.getElementById("tbl-prestamos").addEventListener("click",(e)=>{
    const btn=e.target.closest("button"); if(!btn) return;
    const id=btn.dataset.id;
    if(btn.dataset.action==="devolver"){
      const p=Repo.getById(DB_KEYS.prestamos,id);
      if (p.estado==="Devuelto") return toast("Ya devuelto");
      p.estado="Devuelto"; Repo.update(DB_KEYS.prestamos,p);
      Domain.marcarDisponibilidad(p.equipoCodigo,"Disponible");
      repairData();
      UI.prestamos(); loadDashboard(); toast("Devolución registrada");
    } else if(btn.dataset.action==="del-pr"){
      const p=Repo.getById(DB_KEYS.prestamos,id);
      if (Domain.prestamoEstado(p)!=="Devuelto"){
        // si borras un préstamo activo, libera equipo
        Domain.marcarDisponibilidad(p.equipoCodigo,"Disponible");
      }
      Repo.remove(DB_KEYS.prestamos,id);
      repairData();
      UI.prestamos(); loadDashboard(); toast("Préstamo eliminado");
    }
  });

  // ====== RESERVAS ======
  const frmRs = document.getElementById("form-reserva");
  frmRs.addEventListener("submit",(e)=>{
    e.preventDefault();
    if(!V.validateReserva(frmRs)) return;
    const data=Object.fromEntries(new FormData(frmRs));
    data.fecha = parseMaybeISO(data.fecha) || new Date().toISOString();
    Repo.create(DB_KEYS.reservas, data);
    frmRs.reset(); UI.reservas(); loadDashboard(); toast("Reserva creada");
  });

  document.getElementById("rs-search").addEventListener("input", UI.reservas);
  document.getElementById("tbl-reservas").addEventListener("click",(e)=>{
    const btn=e.target.closest("button"); if(!btn) return;
    const id=btn.dataset.id;
    if(btn.dataset.action==="conv"){
      const rs = Repo.getById(DB_KEYS.reservas,id);
      // asignar primer equipo disponible del tipo
      const eq = Repo.list(DB_KEYS.equipos).find(e=>e.tipo===rs.tipo && e.disponibilidad==="Disponible");
      if (!eq) return toast("No hay equipo disponible de ese tipo");
      const now=new Date();
      const fin=new Date(now.getTime()+Number(rs.duracion)*3600*1000);
      Repo.create(DB_KEYS.prestamos,{
        usuarioCodigo:rs.usuarioCodigo,equipoCodigo:eq.codigo,
        fechaInicio:now.toISOString(),fechaFin:fin.toISOString(),
        proposito:rs.proposito,accesorios:"",observaciones:"Reserva convertida",estado:"Activo"
      });
      Domain.marcarDisponibilidad(eq.codigo,"Prestado");
      Repo.remove(DB_KEYS.reservas,id);
      repairData();
      UI.reservas(); UI.prestamos(); loadDashboard(); toast("Reserva convertida en préstamo");
    } else if(btn.dataset.action==="del-rs"){
      Repo.remove(DB_KEYS.reservas,id); UI.reservas(); toast("Reserva eliminada");
    }
  });

  document.getElementById("rs-convert").addEventListener("click",()=>{
    const id=pickRow("tbl-reservas"); if(!id) return toast("Selecciona una reserva");
    document.querySelector(`#tbl-reservas button[data-id="${id}"][data-action="conv"]`)?.click();
  });
  document.getElementById("rs-cancel").addEventListener("click",()=>{
    const id=pickRow("tbl-reservas"); if(!id) return toast("Selecciona una reserva");
    document.querySelector(`#tbl-reservas button[data-id="${id}"][data-action="del-rs"]`)?.click();
  });

  // ====== SANCIONES ======
  const frmSn = document.getElementById("form-sancion");
  frmSn.addEventListener("submit",(e)=>{
    e.preventDefault();
    if(!V.validateSancion(frmSn)) return;
    const data = Object.fromEntries(new FormData(frmSn));
    data.fecha = new Date().toISOString();
    Repo.create(DB_KEYS.sanciones, data);
    // marcar usuario sancionado
    const usr = Domain.usuarioByCodigo(data.usuarioCodigo);
    if (usr){ usr.estado="Sancionado"; Repo.update(DB_KEYS.usuarios, usr); }
    frmSn.reset(); UI.sanciones(); UI.usuarios(); toast("Sanción registrada");
  });

  document.getElementById("sn-levantar").addEventListener("click",()=>{
    const id=pickRow("tbl-sanciones"); if(!id) return toast("Selecciona una sanción");
    const sn=Repo.getById(DB_KEYS.sanciones,id);
    // levantar: borrar sanción y pasar usuario a Activo si no tiene más
    Repo.remove(DB_KEYS.sanciones,id);
    const quedan=Repo.list(DB_KEYS.sanciones).some(s=>s.usuarioCodigo===sn.usuarioCodigo);
    if(!quedan){
      const u=Domain.usuarioByCodigo(sn.usuarioCodigo);
      if (u){ u.estado="Activo"; Repo.update(DB_KEYS.usuarios,u); }
    }
    UI.sanciones(); UI.usuarios(); toast("Sanción levantada");
  });

  document.getElementById("sn-search").addEventListener("input", UI.sanciones);
  document.getElementById("tbl-sanciones").addEventListener("click",(e)=>{
    const btn=e.target.closest("button"); if(!btn) return;
    const id=btn.dataset.id;
    if(btn.dataset.action==="del-sn"){
      Repo.remove(DB_KEYS.sanciones,id); UI.sanciones(); toast("Sanción eliminada");
    }
  });

  // ====== Selección de filas (para acciones contextuales) ======
  document.querySelectorAll("table.table").forEach(tbl=>{
    tbl.addEventListener("click",(e)=>{
      const tr=e.target.closest("tr"); if(!tr || tr.parentElement.tagName!=="TBODY") return;
      tbl.querySelectorAll("tbody tr").forEach(r=>r.classList.remove("row-selected"));
      tr.classList.add("row-selected");
    });
  });

  // estilos de fila seleccionada
  const style = document.createElement("style");
  style.textContent = `.row-selected{outline:2px solid #22c55e;}`;
  document.head.appendChild(style);

  // Inicializar renders
  refreshAll();
});

/* Helper: mostrar notificación pequeña */
function toast(msg){
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.position="fixed"; el.style.right="12px"; el.style.bottom="12px";
  el.style.background="#111827"; el.style.border="1px solid #1f2937";
  el.style.padding="10px 12px"; el.style.borderRadius="10px"; el.style.color="#e5e7eb";
  el.style.opacity="0"; el.style.transition="opacity .2s, transform .2s"; el.style.transform="translateY(6px)";
  document.body.appendChild(el);
  requestAnimationFrame(()=>{ el.style.opacity="1"; el.style.transform="translateY(0)"; });
  setTimeout(()=>{ el.style.opacity="0"; el.style.transform="translateY(6px)"; setTimeout(()=>el.remove(),180); }, 1800);
}

/* Helper: obtener id de fila seleccionada de una tabla */
function pickRow(tblId){
  const tr = document.querySelector(`#${tblId} tbody tr.row-selected`);
  const btn = tr?.querySelector("button[data-id]");
  return btn?.dataset.id || null;
}

/* Refrescar todo según tab visible */
function refreshAll(){
  repairData(); // <-- asegura consistencia al cargar
  loadDashboard();
  UI.equipos();
  UI.usuarios();
  UI.prestamos();
  UI.reservas();
  UI.sanciones();
}
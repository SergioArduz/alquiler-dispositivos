//js/ui.js
/* Renderizado de tablas, dashboard, gráficas y helpers UI */

//Funcion para las fechas
function formatDate(d){
  if (!d) return "—"; // <-- evita undefined
  const dt = new Date(d);
  if (isNaN(dt)) return "—"; // <-- evita Invalid Date
  return dt.toLocaleString("es-BO", {
    year:"numeric", month:"2-digit", day:"2-digit",
    hour:"2-digit", minute:"2-digit"
  });
}


// Utilidad para construir tablas
function renderTable(el, columns, rows, actions=[]){
  const thead = `<thead><tr>${columns.map(c=>`<th>${c.label}</th>`).join("")}${actions.length?'<th>Acciones</th>':""}</tr></thead>`;
  const tbody = `<tbody>${
    rows.map(r=>{
      const tds = columns.map(c=>{
        const v = typeof c.value==="function" ? c.value(r) : r[c.value];
        return `<td>${v ?? ""}</td>`;
      }).join("");
      const acts = actions.map(a=>`<button class="ghost" data-action="${a.id}" data-id="${r.id}">${a.label}</button>`).join(" ");
      return `<tr>${tds}${actions.length?`<td>${acts}</td>`:""}</tr>`;
    }).join("")
  }</tbody>`;
  el.innerHTML = thead+tbody;
}

// KPI + alertas + charts
function loadDashboard(){
  const equipos = Repo.list(DB_KEYS.equipos);
  const prestamos = Repo.list(DB_KEYS.prestamos);
  const reservas = Repo.list(DB_KEYS.reservas);

  const disponibles = equipos.filter(e=>e.disponibilidad==="Disponible").length;
  const activos = prestamos.filter(p=>Domain.prestamoEstado(p)==="Activo").length;
  const hoyStr = new Date().toISOString().slice(0,10);
  const reservasHoy = reservas.filter(r=>r.fecha.slice(0,10)===hoyStr).length;
  const vencidos = prestamos.filter(p=>Domain.prestamoEstado(p)==="Vencido").length;

  document.getElementById("kpi-disponibles").textContent = disponibles;
  document.getElementById("kpi-prestamos").textContent = activos;
  document.getElementById("kpi-reservas").textContent = reservasHoy;
  document.getElementById("kpi-vencidos").textContent = vencidos;

  const alertas = [];
  const enMantenimiento = equipos.filter(e=>e.disponibilidad==="En mantenimiento");
  if (enMantenimiento.length) alertas.push(`⚠️ ${enMantenimiento.length} equipo(s) en mantenimiento.`);
  if (vencidos>0) alertas.push(`⏰ ${vencidos} préstamo(s) vencidos. Aplicar sanción si corresponde.`);
  if (disponibles===0) alertas.push(`❌ Sin equipos disponibles ahora mismo.`);
  document.getElementById("alertas").innerHTML = alertas.map(a=>`<li>${a}</li>`).join("") || "<li>Sin alertas</li>";

  drawChartEquipos(equipos);
  drawChartDemanda(prestamos);
}

// Gráfica 1: distribución por tipo
function drawChartEquipos(equipos){
  const ctx = document.getElementById("chartEquipos").getContext("2d");
  // sin librerías: gráfico de barras simple
  const tipos = ["Laptop","Tablet","Proyector","Cámara","Otro"];
  const data = tipos.map(t=>equipos.filter(e=>e.tipo===t).length);
  simpleBar(ctx, tipos, data, "Equipos por tipo");
}

// Gráfica 2: equipos más solicitados (top 5 por código)
function drawChartDemanda(prestamos){
  const ctx = document.getElementById("chartDemanda").getContext("2d");
  const map = {};
  prestamos.forEach(p=>map[p.equipoCodigo]=(map[p.equipoCodigo]||0)+1);
  const entries = Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const labels = entries.map(([k])=>k), data = entries.map(([,v])=>v);
  simpleBar(ctx, labels, data, "Top demanda (préstamos)");
}

// Dibujador de barras minimalista
function simpleBar(ctx, labels, values, title){
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const max = Math.max(1, ...values);
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#93c5fd"; ctx.font="12px sans-serif";
  ctx.fillText(title, 10, 14);
  const pad=30, bw=(W-pad*2)/values.length-10;
  values.forEach((v,i)=>{
    const h = (H-60) * (v/max);
    const x = pad + i*(bw+10);
    const y = H-30-h;
    ctx.fillStyle="#34d399";
    ctx.fillRect(x,y,bw,h);
    ctx.fillStyle="#cbd5e1";
    ctx.fillText(labels[i], x, H-12);
    ctx.fillText(String(v), x+bw/2-4, y-6);
  });
}

/* Renders por módulo */
const UI = {
  equipos(){
    const q = document.getElementById("eq-search").value.toLowerCase();
    const tipo = document.getElementById("eq-filter-tipo").value;
    const disp = document.getElementById("eq-filter-disp").value;

    let rows = Repo.list(DB_KEYS.equipos);
    rows = rows.filter(r =>
      (!q || [r.codigo,r.tipo,r.marcaModelo].join(" ").toLowerCase().includes(q)) &&
      (!tipo || r.tipo===tipo) &&
      (!disp || r.disponibilidad===disp)
    ).sort((a,b)=>a.codigo.localeCompare(b.codigo));

    renderTable(
      document.getElementById("tbl-equipos"),
      [
        {label:"#", value:"codigo"},
        {label:"Tipo", value:"tipo"},
        {label:"Marca/Modelo", value:"marcaModelo"},
        {label:"Estado", value:r=>`<span class="badge ${r.estadoFisico==='Excelente'?'green':r.estadoFisico==='Regular'?'yellow':'gray'}">${r.estadoFisico}</span>`},
        {label:"Disp.", value:r=>`<span class="badge ${r.disponibilidad==='Disponible'?'green':r.disponibilidad==='Prestado'?'orange':'gray'}">${r.disponibilidad}</span>`},
        {label:"Accesorios", value:"accesorios"},
      ],
      rows,
      [{id:"edit-eq",label:"Editar"},{id:"del-eq",label:"Eliminar"}]
    );
  },

  usuarios(){
    const q = document.getElementById("us-search").value.toLowerCase();
    const tipo = document.getElementById("us-filter-tipo").value;
    const est = document.getElementById("us-filter-estado").value;

    let rows = Repo.list(DB_KEYS.usuarios);
    rows = rows.filter(r =>
      (!q || [r.codigo,r.nombre].join(" ").toLowerCase().includes(q)) &&
      (!tipo || r.tipo===tipo) &&
      (!est || r.estado===est)
    ).sort((a,b)=>a.codigo.localeCompare(b.codigo));

    renderTable(
      document.getElementById("tbl-usuarios"),
      [
        {label:"Código", value:"codigo"},
        {label:"Nombre", value:"nombre"},
        {label:"Tipo", value:"tipo"},
        {label:"Dependencia", value:"dependencia"},
        {label:"Email", value:"email"},
        {label:"Estado", value:r=>`<span class="badge ${r.estado==='Activo'?'green':'orange'}">${r.estado}</span>`},
      ],
      rows,
      [{id:"edit-us",label:"Editar"},{id:"del-us",label:"Eliminar"}]
    );
  },

  prestamos(){
    const q = document.getElementById("pr-search").value.toLowerCase();
    const est = document.getElementById("pr-filter-estado").value;

    let rows = Repo.list(DB_KEYS.prestamos).map(p=>({...p, _estado:Domain.prestamoEstado(p)}));
    rows = rows.filter(r =>
      (!q || [r.usuarioCodigo,r.equipoCodigo].join(" ").toLowerCase().includes(q)) &&
      (!est || r._estado===est)
    ).sort((a,b)=>new Date(b.fechaInicio)-new Date(a.fechaInicio));

    renderTable(
      document.getElementById("tbl-prestamos"),
      [
        {label:"Usuario", value:"usuarioCodigo"},
        {label:"Equipo", value:"equipoCodigo"},
        {label:"Inicio", value: r => formatDate(r.fechaInicio)},
        {label:"Fin", value: r => formatDate(r.fechaFin)},
        {label:"Estado", value:r=>`<span class="badge ${r._estado==='Vencido'?'orange':r._estado==='Activo'?'green':'gray'}">${r._estado}</span>`},
        {label:"Propósito", value:"proposito"},
      ],
      [{id:"devolver",label:"Devolver"},{id:"del-pr",label:"Eliminar"}]
    );
  },

  reservas(){
    const q = document.getElementById("rs-search").value.toLowerCase();
    let rows = Repo.list(DB_KEYS.reservas)
      .filter(r => !q || [r.usuarioCodigo,r.tipo].join(" ").toLowerCase().includes(q))
      .sort((a,b)=>new Date(a.fecha)-new Date(b.fecha));

    renderTable(
      document.getElementById("tbl-reservas"),
      [
        {label:"Usuario", value:"usuarioCodigo"},
        {label:"Tipo", value:"tipo"},
        {label:"Fecha", value:r=>new Date(r.fecha).toLocaleString()},
        {label:"Duración (h)", value:"duracion"},
        {label:"Propósito", value:"proposito"},
      ],
      rows,
      [{id:"conv",label:"Convertir"},{id:"del-rs",label:"Eliminar"}]
    );
  },

  sanciones(){
    const q = document.getElementById("sn-search").value.toLowerCase();
    let rows = Repo.list(DB_KEYS.sanciones)
      .filter(r => !q || r.usuarioCodigo.toLowerCase().includes(q))
      .sort((a,b)=>new Date(b.fecha)-new Date(a.fecha));

    renderTable(
      document.getElementById("tbl-sanciones"),
      [
        {label:"Usuario", value:"usuarioCodigo"},
        {label:"Motivo", value:"motivo"},
        {label:"Bloqueo (d)", value:"bloqueoDias"},
        {label:"Multa (Bs)", value:r=>Number(r.multa||0).toFixed(2)},
        {label:"Fecha", value:r=>new Date(r.fecha).toLocaleDateString()},
      ],
      rows,
      [{id:"del-sn",label:"Eliminar"}]
    );
  }
};

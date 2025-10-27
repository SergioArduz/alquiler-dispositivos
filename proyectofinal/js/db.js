//js/db.js
/* Persistencia con LocalStorage + datos semilla */

document.addEventListener("DOMContentLoaded", () => {
  repairData(); // <-- esto normaliza todas las fechas
  refreshAll();
});


const DB_KEYS = {
  equipos: "cc_equipo_v1",
  usuarios: "cc_usuario_v1",
  prestamos: "cc_prestamo_v1",
  reservas: "cc_reserva_v1",
  sanciones: "cc_sancion_v1",
};

const DB = {
  read(key){ return JSON.parse(localStorage.getItem(key) || "[]"); },
  write(key, data){ localStorage.setItem(key, JSON.stringify(data)); },
  id(){ return crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random()); },
};

function seedIfEmpty(){
  if (!localStorage.getItem(DB_KEYS.equipos)){
    DB.write(DB_KEYS.equipos, [
      {id:DB.id(), codigo:"LT-001", tipo:"Laptop", marcaModelo:"Dell 5410", estadoFisico:"Excelente", disponibilidad:"Disponible", accesorios:"cargador", especificaciones:"i5, 8GB, 256SSD", observaciones:""},
      {id:DB.id(), codigo:"PR-010", tipo:"Proyector", marcaModelo:"Epson X05", estadoFisico:"Bueno", disponibilidad:"Disponible", accesorios:"control", especificaciones:"HDMI", observaciones:""},
      {id:DB.id(), codigo:"TB-002", tipo:"Tablet", marcaModelo:"Samsung A8", estadoFisico:"Excelente", disponibilidad:"Prestado", accesorios:"case", especificaciones:"10''", observaciones:""},
      {id:DB.id(), codigo:"CM-021", tipo:"Cámara", marcaModelo:"Canon T7", estadoFisico:"Regular", disponibilidad:"En mantenimiento", accesorios:"lens 18-55", especificaciones:"24MP", observaciones:""},
    ]);
  }
  if (!localStorage.getItem(DB_KEYS.usuarios)){
    DB.write(DB_KEYS.usuarios, [
      {id:DB.id(), codigo:"STU-100", nombre:"María Gómez", tipo:"Estudiante", dependencia:"Ing. Sistemas", email:"maria@uni.bo", telefono:"70000001", estado:"Activo"},
      {id:DB.id(), codigo:"DOC-200", nombre:"Luis Pérez", tipo:"Docente", dependencia:"Laboratorio", email:"luis@uni.bo", telefono:"70000002", estado:"Activo"},
      {id:DB.id(), codigo:"ADM-300", nombre:"Ana Rojas", tipo:"Administrativo", dependencia:"CTIC", email:"ana@uni.bo", telefono:"70000003", estado:"Bloqueado"},
    ]);
  }
  if (!localStorage.getItem(DB_KEYS.prestamos)){
    const now = new Date();
    const fin = new Date(now.getTime()+36*3600*1000);
    DB.write(DB_KEYS.prestamos, [
      {id:DB.id(), usuarioCodigo:"STU-100", equipoCodigo:"TB-002", fechaInicio:now.toISOString(), fechaFin:fin.toISOString(), proposito:"Proyecto clase", accesorios:"case", observaciones:"", estado:"Activo"}
    ]);
  }
  if (!localStorage.getItem(DB_KEYS.reservas)){
    DB.write(DB_KEYS.reservas, []);
  }
  if (!localStorage.getItem(DB_KEYS.sanciones)){
    DB.write(DB_KEYS.sanciones, []);
  }
}
seedIfEmpty();

/* CRUD genéricos */
const Repo = {
  list(key){ return DB.read(key); },
  getById(key, id){ return DB.read(key).find(x=>x.id===id); },
  create(key, item){ const list = DB.read(key); item.id = DB.id(); list.push(item); DB.write(key,list); return item; },
  update(key, item){ const list = DB.read(key); const i = list.findIndex(x=>x.id===item.id); if(i>=0){ list[i]=item; DB.write(key,list); return item; } throw new Error("No existe"); },
  remove(key, id){ const list=DB.read(key).filter(x=>x.id!==id); DB.write(key,list); },
  findBy(key, field, value){ return DB.read(key).find(x=>String(x[field]).toLowerCase()===String(value).toLowerCase()); },
};

/* Helpers dominio */
const Domain = {
  equipoByCodigo(codigo){
    return Repo.findBy(DB_KEYS.equipos,"codigo",codigo);
  },
  usuarioByCodigo(codigo){
    return Repo.findBy(DB_KEYS.usuarios,"codigo",codigo);
  },
  marcarDisponibilidad(codigo, disp){
    const eq = Domain.equipoByCodigo(codigo);
    if (!eq) throw new Error("Equipo no encontrado");
    eq.disponibilidad = disp;
    Repo.update(DB_KEYS.equipos, eq);
  },
  prestamoEstado(p){
    if (p.estado==="Devuelto") return "Devuelto";
    const vencido = new Date(p.fechaFin).getTime() < Date.now();
    return vencido ? "Vencido" : "Activo";
  }
};


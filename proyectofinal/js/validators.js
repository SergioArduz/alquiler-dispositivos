//js/validators.js
/* Validaciones reutilizables */
const V = {
  required(v){ return v!=null && String(v).trim().length>0; },
  email(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v||""); },
  phone(v){ return /^[0-9 +()\-]{6,}$/.test(v||""); },
  inSet(v, arr){ return arr.includes(v); },
  dateOrder(ini, fin){ return new Date(ini).getTime() < new Date(fin).getTime(); },
  numericBetween(v, min, max){ const n=Number(v); return !Number.isNaN(n) && n>=min && n<=max; },

  showFieldError(input, msg){
    input.setCustomValidity(msg||"");
    input.reportValidity();
    input.classList.add("highlight");
    setTimeout(()=>input.classList.remove("highlight"),700);
  },

  // Validadores específicos de formularios
  validateEquipo(form){
    const f = Object.fromEntries(new FormData(form));
    if (!V.required(f.codigo)) return V.showFieldError(form.codigo,"Requerido");
    if (!V.required(f.tipo)) return V.showFieldError(form.tipo,"Seleccione un tipo");
    if (!V.required(f.marcaModelo)) return V.showFieldError(form.marcaModelo,"Requerido");
    if (!V.required(f.estadoFisico)) return V.showFieldError(form.estadoFisico,"Seleccione estado");
    if (!V.required(f.disponibilidad)) return V.showFieldError(form.disponibilidad,"Seleccione disponibilidad");
    return true;
  },

  validateUsuario(form){
    const f = Object.fromEntries(new FormData(form));
    if (!V.required(f.codigo)) return V.showFieldError(form.codigo,"Requerido");
    if (!V.required(f.nombre)) return V.showFieldError(form.nombre,"Requerido");
    if (!V.required(f.tipo)) return V.showFieldError(form.tipo,"Seleccione tipo");
    if (!V.required(f.dependencia)) return V.showFieldError(form.dependencia,"Requerido");
    if (!V.email(f.email)) return V.showFieldError(form.email,"Email inválido");
    //if (!V.phone(f.telefono)) return V.showFieldError(form.telefono,"Teléfono inválido");
    return true;
  },

  validatePrestamo(form){
    const f = Object.fromEntries(new FormData(form));
    if (!V.required(f.usuarioCodigo)) return V.showFieldError(form.usuarioCodigo,"Ingrese código de usuario");
    //if (!V.required(f.equipoCodigo)) return V.showFieldError(form.equipoCodigo,"Ingrese código de equipo");
    if (!Domain.usuarioByCodigo(f.usuarioCodigo)) return V.showFieldError(form.usuarioCodigo,"Usuario no existe");
    const eq = Domain.equipoByCodigo(f.equipoCodigo);
    if (!eq) return V.showFieldError(form.equipoCodigo,"Equipo no existe");
    if (eq.disponibilidad!=="Disponible") return V.showFieldError(form.equipoCodigo,"Equipo no disponible");
    if (!V.dateOrder(f.fechaInicio, f.fechaFin)) return V.showFieldError(form.fechaFin,"Fin debe ser posterior");
    return true;
  },

  validateReserva(form){
    const f = Object.fromEntries(new FormData(form));
    if (!Domain.usuarioByCodigo(f.usuarioCodigo)) return V.showFieldError(form.usuarioCodigo,"Usuario no existe");
    if (!V.numericBetween(f.duracion,1,72)) return V.showFieldError(form.duracion,"1 a 72 h");
    if (new Date(f.fecha).getTime() < Date.now()-10*60*1000) return V.showFieldError(form.fecha,"Debe ser futura");
    return true;
  },

  validateSancion(form){
    const f = Object.fromEntries(new FormData(form));
    if (!Domain.usuarioByCodigo(f.usuarioCodigo)) return V.showFieldError(form.usuarioCodigo,"Usuario no existe");
    if (!V.numericBetween(f.bloqueoDias,1,90)) return V.showFieldError(form.bloqueoDias,"1 a 90");
    return true;
  }
};

// Reglas de negocio: validación y cálculo de la reposición.

const CAMPOS_NUMERICOS = {
  stock: { etiqueta: "El stock actual", entero: true, min: 0 },
  venta: { etiqueta: "La venta diaria", entero: false, min: 0 },
  entrega: { etiqueta: "Los días de entrega", entero: true, min: 0 },
  seguridad: { etiqueta: "El stock de seguridad", entero: true, min: 0 },
  costo: { etiqueta: "El costo por unidad", entero: false, min: 0.01 }
};
const MAXIMO = 1000000;

function validarNumero(texto, { etiqueta, entero, min, max = MAXIMO }) {
  const limpio = String(texto).trim();
  const numero = Number(limpio);
  if (limpio === "" || !Number.isFinite(numero)) return `${etiqueta}: escribe un número.`;
  if (numero < min) {
    return min === 0 ? `${etiqueta}: no puede ser negativo.` : `${etiqueta}: el mínimo es ${min}.`;
  }
  if (numero > max) return `${etiqueta}: el máximo es ${max}.`;
  if (entero && !Number.isInteger(numero)) return `${etiqueta}: usa un número entero.`;
  return "";
}

// Devuelve { errores, producto }. "producto" es null si hay algún error.
function validarProducto(valores, nombresExistentes) {
  const errores = {};
  const nombre = valores.nombre.trim();
  if (!nombre) {
    errores.nombre = "Escribe el nombre de la joya.";
  } else if (nombresExistentes.some((n) => n.toLowerCase() === nombre.toLowerCase())) {
    errores.nombre = "Ya existe una joya con ese nombre.";
  }
  for (const [campo, regla] of Object.entries(CAMPOS_NUMERICOS)) {
    const error = validarNumero(valores[campo], regla);
    if (error) errores[campo] = error;
  }
  if (Object.keys(errores).length) return { errores, producto: null };

  const producto = { nombre };
  for (const campo of Object.keys(CAMPOS_NUMERICOS)) producto[campo] = Number(valores[campo]);
  return { errores, producto };
}

function calcularProducto(p, cobertura) {
  const puntoReposicion = p.venta * p.entrega + p.seguridad;
  const diasRestantes = p.venta > 0 ? p.stock / p.venta : Infinity;
  // Se resta un margen mínimo para que los decimales no sumen una unidad de más.
  const faltante = Math.ceil(puntoReposicion + p.venta * cobertura - p.stock - 1e-9);
  const cantidad = p.stock <= puntoReposicion ? Math.max(0, faltante) : 0;

  let estado = "suficiente";
  if (cantidad > 0) estado = diasRestantes <= p.entrega ? "urgente" : "pronto";
  return { ...p, puntoReposicion, diasRestantes, cantidad, estado };
}

// "presupuesto" es un número, o null si no hay límite.
// El dinero se asigna en orden: primero las joyas que se agotarán antes.
function calcularReposicion(productos, cobertura, presupuesto = null) {
  let disponible = presupuesto === null ? Infinity : presupuesto;
  const filas = productos
    .map((p) => calcularProducto(p, cobertura))
    .sort((a, b) => {
      if ((a.cantidad > 0) !== (b.cantidad > 0)) return a.cantidad > 0 ? -1 : 1;
      if (a.diasRestantes === b.diasRestantes) return 0;
      return a.diasRestantes - b.diasRestantes;
    })
    .map((f) => {
      const pedir = Math.min(f.cantidad, Math.floor(disponible / f.costo + 1e-9));
      const subtotal = pedir * f.costo;
      disponible = Math.max(0, disponible - subtotal);
      return { ...f, pedir, subtotal, sinPedir: f.cantidad - pedir };
    });
  const sumar = (valor) => filas.reduce((suma, f) => suma + valor(f), 0);
  return {
    filas,
    total: sumar((f) => f.subtotal),
    unidades: sumar((f) => f.pedir),
    unidadesSinPedir: sumar((f) => f.sinPedir),
    costoSinPedir: sumar((f) => f.sinPedir * f.costo),
    sobrante: disponible,
    urgentes: filas.filter((f) => f.estado === "urgente").length
  };
}

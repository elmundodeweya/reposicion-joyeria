// Interfaz: inventario, formulario y resultado.

const CLAVE = "reposicion-joyeria";
const CAMPOS = ["nombre", ...Object.keys(CAMPOS_NUMERICOS)];
const ESTADOS = { urgente: "Urgente", pronto: "Pedir pronto", suficiente: "Suficiente" };
const $ = (id) => document.getElementById(id);

let productos = cargar();
let editando = null; // posición de la joya en edición, o null

function copiaEjemplo() {
  return DATOS_EJEMPLO.map((p) => ({ ...p }));
}

function cargar() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    const valido = Array.isArray(guardado) && guardado.every(
      (p) => p && typeof p.nombre === "string" && !Object.keys(validarProducto(p, []).errores).length
    );
    if (valido) return guardado;
  } catch { /* sin datos guardados o ilegibles: se usa el ejemplo */ }
  return copiaEjemplo();
}

function guardarDatos() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(productos));
  } catch { /* la app sigue funcionando sin guardar entre visitas */ }
}

const dinero = (n) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plural = (n, uno, varios) => `${n.toLocaleString("en-US")} ${n === 1 ? uno : varios}`;

function celda(texto, clase) {
  const td = document.createElement("td");
  td.textContent = texto;
  if (clase) td.className = clase;
  return td;
}

function boton(texto, descripcion, accion) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "secundario";
  b.textContent = texto;
  b.setAttribute("aria-label", descripcion);
  b.addEventListener("click", accion);
  return b;
}

function mostrarInventario() {
  const cuerpo = $("inventario");
  cuerpo.replaceChildren();
  if (!productos.length) {
    const td = celda("No hay joyas. Agrega una o restaura el ejemplo.", "vacio");
    td.colSpan = 7;
    const tr = document.createElement("tr");
    tr.append(td);
    cuerpo.append(tr);
    return;
  }
  productos.forEach((p, i) => {
    const tr = document.createElement("tr");
    const acciones = document.createElement("td");
    acciones.append(
      boton("Editar", `Editar ${p.nombre}`, () => editar(i)),
      boton("Quitar", `Quitar ${p.nombre}`, () => quitar(i))
    );
    tr.append(
      celda(p.nombre, "joya"), celda(p.stock, "num"), celda(p.venta, "num"),
      celda(p.entrega, "num"), celda(p.seguridad, "num"), celda(dinero(p.costo), "num"), acciones
    );
    cuerpo.append(tr);
  });
}

// Un resultado calculado con datos anteriores confundiría, así que se oculta.
function ocultarResultado(mensaje) {
  $("resultado").hidden = true;
  $("pendiente").textContent = mensaje;
  $("pendiente").hidden = !mensaje;
}

function actualizar(aviso) {
  guardarDatos();
  mostrarInventario();
  ocultarResultado("Los datos cambiaron. Vuelve a calcular la reposición.");
  $("aviso").textContent = aviso;
}

function mostrarErrores(errores) {
  for (const campo of CAMPOS) {
    $("error-" + campo).textContent = errores[campo] || "";
    $(campo).setAttribute("aria-invalid", String(Boolean(errores[campo])));
  }
}

function terminarEdicion() {
  editando = null;
  $("formulario").reset();
  mostrarErrores({});
  $("titulo-formulario").textContent = "Agregar joya";
  $("guardar").textContent = "Agregar joya";
  $("cancelar").hidden = true;
}

function editar(i) {
  editando = i;
  for (const campo of CAMPOS) $(campo).value = productos[i][campo];
  mostrarErrores({});
  $("aviso").textContent = "";
  $("titulo-formulario").textContent = "Editar joya";
  $("guardar").textContent = "Guardar cambios";
  $("cancelar").hidden = false;
  $("nombre").focus();
}

function quitar(i) {
  const [quitada] = productos.splice(i, 1);
  terminarEdicion();
  actualizar(`Se quitó «${quitada.nombre}».`);
}

$("formulario").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const valores = Object.fromEntries(CAMPOS.map((c) => [c, $(c).value]));
  const otros = productos.filter((_, i) => i !== editando).map((p) => p.nombre);
  const { errores, producto } = validarProducto(valores, otros);
  mostrarErrores(errores);
  if (!producto) {
    $("aviso").textContent = "No se guardó. Corrige los campos marcados.";
    $(CAMPOS.find((c) => errores[c])).focus();
    return;
  }
  const esEdicion = editando !== null;
  if (esEdicion) productos[editando] = producto;
  else productos.push(producto);
  terminarEdicion();
  actualizar(esEdicion ? `Se actualizó «${producto.nombre}».` : `Se agregó «${producto.nombre}».`);
});

$("cancelar").addEventListener("click", () => {
  terminarEdicion();
  $("aviso").textContent = "";
});

$("restaurar").addEventListener("click", () => {
  if (!confirm("¿Reemplazar el inventario actual por los datos de ejemplo?")) return;
  productos = copiaEjemplo();
  terminarEdicion();
  actualizar("Se restauraron los datos de ejemplo.");
});

for (const id of ["cobertura", "presupuesto"]) {
  $(id).addEventListener("input", () => {
    if (!$("resultado").hidden) ocultarResultado("Los datos cambiaron. Vuelve a calcular la reposición.");
  });
}

function marcarError(id, error) {
  $("error-" + id).textContent = error;
  $(id).setAttribute("aria-invalid", String(Boolean(error)));
}

function textoResumen(r, presupuesto) {
  if (!r.unidades && !r.unidadesSinPedir) return "No hace falta pedir nada por ahora.";
  if (!r.unidades) return `Con ${dinero(presupuesto)} no alcanza para ninguna de las unidades necesarias.`;
  return `Pedir ${plural(r.unidades, "unidad", "unidades")} por ${dinero(r.total)}. ` +
    `${plural(r.urgentes, "joya urgente", "joyas urgentes")}.`;
}

function textoPresupuesto(r, presupuesto) {
  if (presupuesto === null || (!r.unidades && !r.unidadesSinPedir)) return "";
  const sobrante = `Del presupuesto de ${dinero(presupuesto)} sobran ${dinero(r.sobrante)}.`;
  if (!r.unidadesSinPedir) return `${sobrante} Alcanza para todo el pedido.`;
  return `${sobrante} Sin pedir: ${plural(r.unidadesSinPedir, "unidad", "unidades")}, ` +
    `con un costo de ${dinero(r.costoSinPedir)}.`;
}

$("calculo").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const errorCobertura = validarNumero($("cobertura").value, {
    etiqueta: "Los días por cubrir", entero: true, min: 1, max: 365
  });
  // Vacío significa sin límite. Un texto que no es número también llega vacío: badInput los distingue.
  const campo = $("presupuesto");
  const sinLimite = campo.value === "" && !campo.validity.badInput;
  const errorPresupuesto = sinLimite ? "" : validarNumero(campo.value, {
    etiqueta: "El presupuesto", entero: false, min: 0.01, max: 1000000000
  });
  marcarError("cobertura", errorCobertura);
  marcarError("presupuesto", errorPresupuesto);
  if (errorCobertura || errorPresupuesto) return ocultarResultado("");
  if (!productos.length) return ocultarResultado("No hay joyas para calcular. Agrega al menos una.");

  const presupuesto = sinLimite ? null : Number(campo.value);
  const r = calcularReposicion(productos, Number($("cobertura").value), presupuesto);
  $("resumen").textContent = textoResumen(r, presupuesto);
  $("detalle-presupuesto").textContent = textoPresupuesto(r, presupuesto);
  $("columna-sin-pedir").hidden = sinLimite;

  $("filas-resultado").replaceChildren(...r.filas.map((f) => {
    const tr = document.createElement("tr");
    const dias = f.diasRestantes === Infinity
      ? "Sin ventas"
      : plural(Math.floor(f.diasRestantes + 1e-9), "día", "días");
    tr.append(
      celda(ESTADOS[f.estado], `estado ${f.estado}`), celda(f.nombre, "joya"), celda(dias, "num"),
      celda(f.cantidad ? f.pedir : "—", "num")
    );
    if (!sinLimite) tr.append(celda(f.sinPedir || "—", "num"));
    tr.append(celda(f.pedir ? dinero(f.subtotal) : "—", "num"));
    return tr;
  }));
  $("pendiente").hidden = true;
  $("resultado").hidden = false;
});

mostrarInventario();

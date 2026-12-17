# Reposición de joyería

Simulador web que ayuda a la encargada de una joyería pequeña a decidir qué joyas reponer, cuántas unidades pedir y cuánto costará el pedido.

**Aplicación publicada:** [PEGAR AQUÍ EL ENLACE DE GITHUB PAGES]

## Problema

La encargada controla el stock a ojo. A veces se queda sin las piezas más vendidas y otras veces inmoviliza dinero en piezas que casi no rotan. Necesita un pedido claro que además respete el dinero disponible.

## Cómo ejecutarla

No necesita instalación, servidor, contraseñas ni claves de API.

1. En GitHub, presiona **Code** y luego **Download ZIP**.
2. Descomprime el archivo.
3. Abre `index.html` en un navegador actualizado.

## Cómo usarla

1. Revisa el inventario. Puedes agregar, editar o quitar joyas.
2. En **Pedido sugerido**, indica los días de venta por cubrir.
3. Si tienes un límite de dinero, escribe el **Presupuesto máximo**. Si lo dejas vacío, no hay límite.
4. Presiona **Calcular reposición**.

Los cambios del inventario se guardan solo en tu navegador. **Restaurar ejemplo** recupera los datos iniciales.

## Cómo calcula

- **Punto de reposición** = venta diaria × días de entrega + stock de seguridad. Una joya se pide cuando su stock no supera ese punto.
- **Cantidad necesaria** = venta diaria × (días de entrega + días por cubrir) + stock de seguridad − stock actual, redondeada hacia arriba.
- **Presupuesto:** el dinero se asigna primero a las joyas que se agotarán antes. Si no alcanza para toda la cantidad, se piden las unidades que se puedan pagar.

| Estado | Significado |
|---|---|
| Urgente | Se agota antes de que llegue el pedido, o justo ese día |
| Pedir pronto | Ya llegó al punto de reposición |
| Suficiente | No hace falta pedir |

## Datos de ejemplo

Están en `datos.js`: 8 joyas ficticias con stock, venta diaria, días de entrega, stock de seguridad y costo. No corresponden a ninguna joyería real.

## Pruebas

| Caso | Datos | Resultado esperado | Qué ocurrió |
|---|---|---|---|
| Uso habitual | Las 8 joyas de ejemplo, 15 días por cubrir, sin presupuesto | Pedir 41 anillos de plata por $1,845 y mostrar el total del pedido | Pidió los 41 anillos por $1,845. Total: 90 unidades por $4,075 |
| Datos inválidos | Joya nueva con stock -3, seguridad 1.5 y costo 0 | Mostrar los errores y no guardar | Marcó los 3 campos con su error y no guardó la joya |
| Mejora | Las 8 joyas, 15 días por cubrir, presupuesto de $1,000 | No pasar de $1,000, priorizar lo que se agota antes e indicar lo que falta | Pidió 31 unidades por $990. Quedaron 59 sin pedir, con un costo de $3,085 |

## Archivos

| Archivo | Contenido |
|---|---|
| `index.html` | Estructura de la página |
| `estilos.css` | Diseño |
| `datos.js` | Datos ficticios de ejemplo |
| `calculo.js` | Validaciones y cálculo de la reposición |
| `app.js` | Interacción con la página |

Aplicación construida y mejorada con Claude Code.

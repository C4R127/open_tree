# Trazado, fase 7: cotización y PDF

## Intención

Pasar del despiece al precio, y entregar dos documentos: uno para el taller y otro para el cliente. El del
cliente nunca muestra costos ni margen.

## Enfoque

El costo es una función pura sobre lo que ya calculan las fases anteriores: planchas, metros de canto y
herrajes. Lo que ve el cliente es un objeto aparte que **no contiene** costos ni margen; la pantalla, el PDF
y el texto para copiar solo reciben ese objeto, así que no pueden filtrarlos por error.

Los PDF se hacen con pdf-lib, con texto y dibujos vectoriales, y la librería se descarga al pedir el primero.
Se descartó imprimir la pantalla: el resultado depende del navegador y no separa bien las hojas.

## Ejemplo de la especificación

Con todos los decimales da 733.53. La tabla del documento usa los metros netos redondeados al centímetro
(4.62 y 5.37 m) y da 733.54. La cotización redondea los metros así, para coincidir con lo que se ve.

## Precios

- La web empieza con todos los precios en cero. Se cargan una vez en Configuración.
- En una cotización se puede cambiar un precio solo para ese proyecto, y volver al de Configuración.
- Si falta un precio, la pantalla lo dice: el total estaría incompleto.

## Decisiones tomadas donde la especificación no dice nada

1. **Área usada:** se cobra la fracción de plancha equivalente al área de las piezas más la merma, con el
   mismo precio por plancha. Merma inicial: 15 %, como en el diseño.
2. **Madera maciza:** se cobra por pie tablar, más la merma.
3. **Tubo:** por metro. **Corredera:** un precio por cada largo. **Canto:** un precio para el grueso y otro
   para el delgado, sin distinguir color.
4. **Corte, mano de obra y otros:** un importe por proyecto.
5. **Valores iniciales:** margen 30 %, impuesto 18 %, moneda S/, plazo “Por acordar” y vigencia de 15 días.
6. **PDF de taller:** advertencias, despiece numerado, piezas, plano de corte, cantos y herrajes. Sin precios.
7. **No se hace el PDF de costos internos** del diseño de pantalla: la especificación pide solo dos.
8. **Caracteres que la tipografía del PDF no tiene** (por ejemplo, emojis) se cambian por “?”.

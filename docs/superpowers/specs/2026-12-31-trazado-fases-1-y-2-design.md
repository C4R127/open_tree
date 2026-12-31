# Trazado, fases 1 y 2: diseño aprobado

## Intención

Web en español para carpinteros, diseñadores y personas que mandan a cortar tableros.
Se elige un mueble, se escriben largo, alto y ancho en milímetros, y se obtiene la lista
de piezas con su medida de corte. Evita los errores de calcular el despiece a mano.

La especificación del proyecto manda en reglas y cifras; los diseños de pantalla mandan en el aspecto.

## Qué entra

- Mueble bajo de cocina (con puertas o con cajones) y mueble alto de cocina.
- Pantallas Inicio, Configurar mueble, Piezas y Configuración, en computadora y celular.
- Recálculo al escribir, errores y advertencias, guardado automático en el equipo,
  copia del proyecto en archivo JSON y exportación a CSV.

## Qué no entra

- Ropero, estante, cómoda, escritorio y mesa (fase 3): visibles como "Próximamente".
- Metros de canto y herrajes (4), plano de corte (5), 3D (6), cotización y PDF (7):
  marcados como pendientes, **sin cifras de ejemplo**.

## Enfoques considerados

| Enfoque | A favor | En contra |
| --- | --- | --- |
| **Fases 1 y 2 juntas (elegido)** | Se puede probar en pantalla | Entrega algo mayor |
| Solo la fase 1 | Sigue el documento al pie de la letra | No hay nada que ver |
| Las siete fases | Todo de una vez | Se acumulan dudas sin confirmar en un taller |

## Reglas de construcción (provisionales, por confirmar en el taller)

- Fondo clavado por detrás, piso entre laterales, canto grueso de 2 mm descontado del corte.
- Los cajones usan el tablero del cuerpo; su fondo, el material del fondo.

## Decisiones tomadas al construir

1. `e`, `f` y `b` salen del material elegido, no de un parámetro aparte.
2. `Material` lleva `admiteCanto`. El MDF crudo se sella, así que sus piezas salen sin
   canto y sin descuento. El triplay admite canto de inicio y se puede cambiar.
3. Un fondo que no entra entero en la plancha se divide a lo largo del mueble. Para
   2440 × 1220 el útil es 1200 mm, como pide la regla; otras planchas usan su propio útil.
   Un fondo con veta no se gira, así que se divide cuando su ancho supera ese útil.
4. Cada unión del fondo sin divisor agrega un listón de alto interior × 100 y una advertencia.
5. Sin límite de pandeo definido por debajo de 15 mm, se avisa en vez de inventar un número.
6. Solo hay densidad para MDP y RH. En los demás materiales el peso de la puerta no se evalúa
   hasta que el usuario escriba la densidad en Configuración.
7. Las cantidades de piezas incluyen la cantidad de muebles.
8. Precio, posición 3D y herrajes se agregan al modelo de datos en su fase.
9. El CSV no se genera si algún mueble incluido tiene errores: faltarían piezas sin avisar.

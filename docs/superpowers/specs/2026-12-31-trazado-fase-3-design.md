# Trazado, fase 3: los demás muebles

## Intención

Completar los siete muebles de la versión 1: ropero o clóset, estante, cómoda, escritorio y mesa.
Se usan las fórmulas de la especificación tal como están escritas.

## Enfoque

Cada mueble es una función pura registrada en una tabla, igual que los de cocina. Las partes
comunes (caja de cajón, fondo dividido, validaciones) se comparten. Se descartó una sola función
con condiciones por tipo: las fórmulas de un mueble se mezclarían con las de otro.

## Decisiones tomadas donde la especificación no dice nada

1. **Hojas corredizas:** llevan canto grueso en 4 lados, como las batientes.
2. **Límites de puerta (600 mm, 2400 mm, 22 kg):** solo se avisan en puertas con bisagras. Para las
   corredizas el límite lo pone el kit.
3. **Descuentos de 90, 45 y 25 mm:** provisionales y editables; la pantalla lo recuerda.
4. **Alto del techo:** 2400 mm, editable. Si se midió un hueco que llega al techo, se usa el alto del hueco.
5. **Uniones del fondo:** se comprueba si cada una cae sobre un divisor; solo las que no, llevan listón.
6. **Repisas:** en el ropero, `r` es el total; en el estante, por módulo.
7. **Repisas o cajones que no entran en el alto interior:** es un error, aunque ninguna pieza salga negativa.
8. **Mesa:** el espesor de la tapa sale de la madera elegida; patas, faldones y vuelo se editan en
   Configuración. La madera es a medida, así que no se compara con una plancha.
9. **Tubo de colgar:** se muestra con su medida y cantidad, pero no es una pieza de tablero. Pasa a la lista
   de herrajes en la fase 4.
10. **Datos ya guardados:** los proyectos y archivos de las fases 1 y 2 se abren igual; lo que les falta
    toma su valor inicial.

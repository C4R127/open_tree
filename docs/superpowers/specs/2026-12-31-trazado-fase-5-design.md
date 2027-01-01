# Trazado, fase 5: plano de corte

## Intención

Mostrar cómo cortar las piezas de todo el proyecto en el menor número de planchas que se encuentre, con
cortes de lado a lado, y qué retazos sobran.

## Enfoque

Se usa el algoritmo de la especificación: cuatro órdenes por dos sentidos de división, y se conserva la
combinación con menos planchas. Se descartó buscar el óptimo exacto: tarda demasiado para recalcular al
escribir y la especificación pide un método aproximado.

El cálculo es una función pura (`src/corte/optimizador.ts`) que corre en un Web Worker. Si el navegador no
permite crearlo, se calcula en la página. Mientras se escribe, solo se atiende el último cambio.

## Diferencia con el diseño de pantalla

El diseño muestra 2 planchas de fondo de 3 mm para el ropero de ejemplo. Son 3: el paño ocupa 899 de los
1200 mm útiles y los fondos de cajón, de 847 × 500, no entran en lo que sobra.

## Decisiones tomadas donde la especificación no dice nada

1. **“Donde sobre menos”:** se compara el área libre que queda en el rectángulo.
2. **Veta de los frentes de cajón:** se elige por mueble, horizontal o vertical. Solo aparece si el tablero
   de los frentes tiene veta. El CSV dice si la veta corre a lo largo o a lo ancho.
3. **Tiras más angostas que el disco:** cuentan como corte, no como retazo.
4. **Madera maciza:** no entra en el plano, porque se pide a medida. La pantalla lo dice.
5. **Más de 3000 piezas de un mismo material:** no se calcula el plano y se avisa, para no bloquear el equipo.
6. **Muebles con errores:** quedan fuera del plano y se avisa.

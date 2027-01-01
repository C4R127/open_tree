# Trazado, fase 4: tapacantos y herrajes

## Intención

Convertir la lista de piezas en una lista de compra: metros de canto por espesor y color, y herrajes con
cantidades sugeridas que el usuario puede cambiar.

## Enfoque

Todo sale de la misma lista de piezas del motor; la pantalla solo suma los muebles del proyecto. Se descartó
calcular los herrajes en la interfaz, porque la cotización (fase 7) necesitará los mismos números.

## Diferencia con el diseño de pantalla

El diseño muestra 28.23 m y 20.20 m como total con 10 %. Según la especificación esos son los metros
netos; la compra es 31.06 m y 22.22 m. También muestra 7 jaladores y 30 tornillos para el ropero de
ejemplo; con las reglas escritas salen 10 y 24.

## Decisiones tomadas donde la especificación no dice nada

1. **Jaladores:** los 800 mm se comparan con el ancho del frente, no con su alto.
2. **Tornillos:** se cuenta una unión por cada extremo de una pieza fija que llega a un lateral o divisor,
   y por cada lateral o divisor que toca la tapa, el piso o el techo. No cuentan las repisas (llevan
   soportes), las cajas de cajón ni la mesa.
3. **Peso desconocido:** si el material no tiene densidad, las bisagras se calculan solo por alto y se avisa.
4. **Puerta fuera de la tabla:** se sugieren 5 bisagras y se mantiene el aviso de puerta grande.
5. **Color del canto:** es el del tablero de cada pieza.
6. **Modo de tapacantos:** se elige por mueble; la pantalla de herrajes lo cambia en todo el proyecto.
7. **Cantidades cambiadas a mano:** se guardan en el proyecto y se conservan aunque cambie el mueble; se ve la
   sugerida al lado y se puede volver a ella.

# Trazado, fase 6: vista 3D

## Intención

Ver el mueble armado o en despiece, con las mismas piezas de la lista. Sirve para comprobar de un vistazo
que la configuración es la esperada y para reconocer cada pieza al armar.

## Enfoque

El motor da, además de las medidas, dónde va cada unidad: la esquina de la pieza y su orientación. El
visor 3D (Three.js con React Three Fiber) y las vistas planas (SVG) leen esos datos y nunca calculan
medidas propias. Se descartó hacer las vistas planas también con Three.js: en SVG las cotas se leen
mejor, se prueban mejor y siguen disponibles si el equipo no tiene aceleración 3D.

El visor se descarga aparte, solo al abrir una pantalla que lo usa.

## Ejes

`x` va de izquierda a derecha, `y` del suelo hacia arriba y `z` de la pared hacia el frente. El mueble
ocupa de 0 a largo, alto y ancho.

## Decisiones tomadas donde la especificación no dice nada

1. **Orientación en vez de rotación:** todas las piezas van paralelas a los ejes, así que se guarda qué eje
   sigue cada lado. Equivale al campo `rotacion` de la especificación y evita errores de redondeo.
2. **Dónde va lo que no tiene posición definida:** repisas repartidas a igual distancia; en el ropero, los
   cajones se apilan desde el piso del primer módulo y las repisas se alternan entre módulos; en el
   escritorio, la cajonera va a la derecha. Es una ilustración: no cambia ninguna medida de corte.
3. **Se dibuja una unidad,** aunque la cantidad de muebles sea mayor.
4. **No se dibuja lo que no es pieza:** patas, encimera, tubo y herrajes. El contorno punteado de las vistas
   planas marca la medida exterior, con la encimera incluida.
5. **Listón de unión del fondo:** se dibuja contra el fondo, donde cruza las repisas. En el taller hay que
   rebajar la repisa o adelantarla; la especificación no lo contempla.

import type { Caja, Eje } from '../motor/posicion';

export interface PuntoPlano {
  x: number;
  /** Hacia arriba. */
  y: number;
}

const COS30 = Math.cos(Math.PI / 6);

/** Proyección isométrica, mirando desde el frente, la derecha y arriba. */
const proyectar = (x: number, y: number, z: number): PuntoPlano => ({ x: (x - z) * COS30, y: y - (x + z) / 2 });

/** Las tres caras visibles de una caja: costado derecho, cara superior y frente. */
export function caras({ min, tamano }: Caja): PuntoPlano[][] {
  const [x0, y0, z0] = [min.x, min.y, min.z];
  const [x1, y1, z1] = [x0 + tamano.x, y0 + tamano.y, z0 + tamano.z];
  return [
    [proyectar(x1, y0, z0), proyectar(x1, y1, z0), proyectar(x1, y1, z1), proyectar(x1, y0, z1)],
    [proyectar(x0, y1, z0), proyectar(x1, y1, z0), proyectar(x1, y1, z1), proyectar(x0, y1, z1)],
    [proyectar(x0, y0, z1), proyectar(x1, y0, z1), proyectar(x1, y1, z1), proyectar(x0, y1, z1)],
  ];
}

const EJES: Eje[] = ['x', 'y', 'z'];
const TOLERANCIA = 0.01;

/** Orden de dibujo, de la más lejana a la más cercana: cada caja va después de las que tiene detrás. */
export function ordenIsometrico(cajas: Caja[]): number[] {
  const detrasDe = (a: Caja, b: Caja) => {
    const antes = EJES.some((e) => a.min[e] + a.tamano[e] <= b.min[e] + TOLERANCIA);
    const despues = EJES.some((e) => b.min[e] + b.tamano[e] <= a.min[e] + TOLERANCIA);
    return antes && !despues;
  };
  const orden: number[] = [];
  const vistas = new Set<number>();
  const visitar = (i: number) => {
    if (vistas.has(i)) return;
    vistas.add(i);
    cajas.forEach((otra, j) => j !== i && detrasDe(otra, cajas[i]!) && visitar(j));
    orden.push(i);
  };
  cajas.forEach((_, i) => visitar(i));
  return orden;
}

/** Aleja cada caja del centro del mueble, sin cambiar su tamaño. */
export function separar(cajas: Caja[], centro: Record<Eje, number>, cuanto: number): Caja[] {
  const mover = (c: Caja, e: Eje) => c.min[e] + (c.min[e] + c.tamano[e] / 2 - centro[e]) * cuanto;
  return cajas.map((c) => ({ tamano: c.tamano, min: { x: mover(c, 'x'), y: mover(c, 'y'), z: mover(c, 'z') } }));
}

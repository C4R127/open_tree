import type { Cantos, Pieza } from '../motor/tipos';

export const plural = (n: number, uno: string, varios = `${uno}s`) => `${n} ${n === 1 ? uno : varios}`;

/** “G 4 lados”, “D 1 largo y 1 ancho”, o “–” si no lleva. */
export function describirCantos(cantos: Cantos): string {
  const partes = (['grueso', 'delgado'] as const).flatMap((tipo) => {
    const largos = [cantos.largo1, cantos.largo2].filter((c) => c === tipo).length;
    const anchos = [cantos.ancho1, cantos.ancho2].filter((c) => c === tipo).length;
    if (largos + anchos === 0) return [];
    const sigla = tipo === 'grueso' ? 'G' : 'D';
    if (largos + anchos === 4) return [`${sigla} 4 lados`];
    const lados = [largos && plural(largos, 'largo'), anchos && plural(anchos, 'ancho')].filter(Boolean).join(' y ');
    return [`${sigla} ${lados}`];
  });
  return partes.join(' · ') || '–';
}

export const medida = ({ largo, ancho }: { largo: number; ancho: number }) => `${largo} × ${ancho}`;
export const metros = (m: number) => `${m.toFixed(2)} m`;
export const contar = (piezas: Pieza[]) => piezas.reduce((suma, p) => suma + p.cantidad, 0);

interface GrupoMaterial {
  clave: string;
  materialId: string;
  espesor: number;
  /** Superficie de corte, en m². */
  area: number;
  unidades: number;
}

/** Agrupa por material y espesor: la madera de una mesa sale en varios espesores. */
export function areaPorMaterial(piezas: Pieza[]): GrupoMaterial[] {
  const grupos = new Map<string, GrupoMaterial>();
  for (const { materialId, cantidad, corte, final: { espesor } } of piezas) {
    const clave = `${materialId}:${espesor}`;
    const g = grupos.get(clave) ?? { clave, materialId, espesor, area: 0, unidades: 0 };
    g.area += (cantidad * corte.largo * corte.ancho) / 1e6;
    g.unidades += cantidad;
    grupos.set(clave, g);
  }
  return [...grupos.values()];
}

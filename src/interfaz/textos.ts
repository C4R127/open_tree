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
export const contar = (piezas: Pieza[]) => piezas.reduce((suma, p) => suma + p.cantidad, 0);

/** Superficie de corte por material, en m². */
export function areaPorMaterial(piezas: Pieza[]): { materialId: string; area: number; unidades: number }[] {
  const grupos = new Map<string, { area: number; unidades: number }>();
  for (const { materialId, cantidad, corte } of piezas) {
    const g = grupos.get(materialId) ?? { area: 0, unidades: 0 };
    grupos.set(materialId, {
      area: g.area + (cantidad * corte.largo * corte.ancho) / 1e6,
      unidades: g.unidades + cantidad,
    });
  }
  return [...grupos].map(([materialId, g]) => ({ materialId, ...g }));
}

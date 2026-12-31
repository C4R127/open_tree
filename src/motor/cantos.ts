import type { Canto, Configuracion, Pieza } from './tipos';

export interface MetrosCanto {
  canto: Exclude<Canto, 'ninguno'>;
  /** Espesor de la cinta, en mm. */
  espesor: number;
  color: string;
  /** Metros que llevan las piezas. */
  netos: number;
  /** Metros a comprar, con el despunte. */
  compra: number;
}

/** Metros de canto por espesor y color. Primero los gruesos. */
export function metrosDeCanto(piezas: Pieza[], { parametros: p, materiales }: Configuracion): MetrosCanto[] {
  const milimetros = new Map<string, { canto: MetrosCanto['canto']; color: string; total: number }>();
  for (const { cantos, final, cantidad, materialId } of piezas) {
    const color = materiales.find((m) => m.id === materialId)?.color ?? '';
    const lados = [[cantos.largo1, final.largo], [cantos.largo2, final.largo], [cantos.ancho1, final.ancho], [cantos.ancho2, final.ancho]] as const;
    for (const [canto, medida] of lados) {
      if (canto === 'ninguno') continue;
      const clave = `${canto}:${color}`;
      const grupo = milimetros.get(clave) ?? { canto, color, total: 0 };
      grupo.total += cantidad * medida;
      milimetros.set(clave, grupo);
    }
  }
  return [...milimetros.values()]
    .map(({ canto, color, total }) => ({
      canto,
      color,
      espesor: canto === 'grueso' ? p.cg : p.cd,
      netos: total / 1000,
      compra: (total / 1000) * (1 + p.despunte / 100),
    }))
    .sort((a, b) => b.canto.localeCompare(a.canto) || a.color.localeCompare(b.color));
}

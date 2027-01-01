import type { Material, Parametros } from './tipos';

/** Área de la plancha que queda tras el refilado. La madera a medida no tiene límite. */
export const areaUtil = ({ plancha }: Material, { refilado }: Parametros) => ({
  largo: plancha ? plancha.largo - 2 * refilado : Infinity,
  ancho: plancha ? plancha.ancho - 2 * refilado : Infinity,
});

/** El largo de la pieza sigue el largo de la plancha; solo sin veta puede girarse. */
export function cabeEnPlancha(largo: number, ancho: number, material: Material, p: Parametros): boolean {
  const util = areaUtil(material, p);
  const derecha = largo <= util.largo && ancho <= util.ancho;
  const girada = ancho <= util.largo && largo <= util.ancho;
  return derecha || (!material.conVeta && girada);
}

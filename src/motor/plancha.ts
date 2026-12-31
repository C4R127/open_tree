import type { Material, Parametros } from './tipos';

/** Área de la plancha que queda tras el refilado de los cuatro bordes. */
export const areaUtil = ({ plancha }: Material, { refilado }: Parametros) => ({
  largo: plancha.largo - 2 * refilado,
  ancho: plancha.ancho - 2 * refilado,
});

/** El largo de la pieza sigue el largo de la plancha; solo sin veta puede girarse. */
export function cabeEnPlancha(largo: number, ancho: number, material: Material, p: Parametros): boolean {
  const util = areaUtil(material, p);
  const derecha = largo <= util.largo && ancho <= util.ancho;
  const girada = ancho <= util.largo && largo <= util.ancho;
  return derecha || (!material.conVeta && girada);
}

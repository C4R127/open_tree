import { redondearAbajo } from './numeros';
import type { Medidas, Mueble, Parametros } from './tipos';

/** Medidas exteriores del mueble terminado. Si se midió el hueco, descuenta las holguras. */
export function medidasDelMueble(
  { medidas, origen, opciones }: Pick<Mueble, 'medidas' | 'origen' | 'opciones'>,
  p: Parametros,
): Medidas {
  if (origen === 'mueble') return medidas;
  const holguraSuperior = opciones.llegaAlTecho ? p.holguraTecho : p.holguraSinTecho;
  return {
    largo: redondearAbajo(medidas.largo - 2 * p.holguraLateral),
    alto: redondearAbajo(medidas.alto - holguraSuperior),
    ancho: medidas.ancho,
  };
}

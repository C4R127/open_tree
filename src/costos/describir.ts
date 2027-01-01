import { plural } from '../textos';
import type { Configuracion, Material, Mueble } from '../motor/tipos';

const unir = (partes: string[]) => (partes.length < 2 ? (partes[0] ?? '') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`);

/** Frase para el cliente: qué mueble es y qué lleva. */
export function describirMueble({ tipo, opciones: o }: Mueble): string {
  const con = (base: string, partes: [cantidad: number, uno: string, varios: string][]) => {
    const lleva = partes.filter(([n]) => n > 0).map(([n, uno, varios]) => plural(n, uno, varios));
    return `${base}${lleva.length ? ` con ${unir(lleva)}` : ''}.`;
  };
  const puertas: [number, string, string] = [o.puertas, 'puerta', 'puertas'];
  const repisas: [number, string, string] = [o.repisas, 'repisa', 'repisas'];
  const cajones: [number, string, string] = [o.cajones, 'cajón', 'cajones'];
  switch (tipo) {
    case 'bajo':
      return con('Mueble bajo de cocina', o.frente === 'cajones' ? [cajones] : [puertas, repisas]);
    case 'alto':
      return con('Mueble alto de cocina', [puertas, repisas]);
    case 'ropero': {
      const sistema = o.sistema === 'batientes' ? ['batiente', 'batientes'] : ['corrediza', 'corredizas'];
      const base = o.sistema === 'abierto' ? 'Ropero abierto' : `Ropero de ${plural(o.puertas, `puerta ${sistema[0]}`, `puertas ${sistema[1]}`)}`;
      return con(base, [repisas, [o.cajones, 'cajón interior', 'cajones interiores'], [o.tubos, 'tubo de colgar', 'tubos de colgar']]);
    }
    case 'estante':
      return con('Estante', [[o.repisas * o.modulos, 'repisa', 'repisas']]);
    case 'comoda':
      return con('Cómoda', [[o.cajones * o.columnas, 'cajón', 'cajones']]);
    case 'escritorio':
      return con('Escritorio', o.cajonera ? [cajones] : []);
    case 'mesa':
      return 'Mesa de madera maciza.';
  }
}

export const nombreCompleto = (m: Material | undefined, espesor = m?.espesor) => (m ? `${m.nombre} ${m.color} ${espesor} mm` : '');

/** Material del mueble, y el de los frentes si es otro y el mueble los lleva. */
export function describirMaterial({ tipo, opciones, materiales: ids }: Mueble, { materiales }: Configuracion): string {
  const buscar = (id: string) => materiales.find((m) => m.id === id);
  const cuerpo = buscar(ids.cuerpo);
  if (tipo === 'mesa') return cuerpo ? `${cuerpo.nombre} ${cuerpo.color}` : '';
  const sinFrentes =
    tipo === 'estante' || (tipo === 'escritorio' && !opciones.cajonera) || (tipo === 'ropero' && opciones.sistema === 'abierto' && !opciones.cajones);
  return sinFrentes || ids.frente === ids.cuerpo
    ? nombreCompleto(cuerpo)
    : `${nombreCompleto(cuerpo)}; frentes de ${nombreCompleto(buscar(ids.frente))}`;
}

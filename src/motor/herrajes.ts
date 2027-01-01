import type { Despiece } from './despiece';
import type { Contexto } from './piezas';
import type { Herraje, Parametros, Pieza } from './tipos';
import { pesoDePieza } from './validar';

export interface Bisagras {
  porAlto: number;
  /** `null` si no se conoce la densidad del material. */
  porPeso: number | null;
  peso: number | null;
  /** El mayor de los dos. */
  total: number;
}

/** Bisagras de una puerta batiente. Fuera de la tabla son 5, y el motor avisa aparte. */
export function bisagrasDePuerta(puerta: Pieza['final'], densidad: number | null, p: Parametros): Bisagras {
  const segun = (valor: number, hasta: number[]) => {
    const tramo = hasta.findIndex((limite) => valor <= limite);
    return tramo === -1 ? 5 : tramo + 2;
  };
  const peso = pesoDePieza(puerta, densidad);
  const porAlto = segun(puerta.largo, [p.bisagra2Alto, p.bisagra3Alto, p.bisagra4Alto]);
  const porPeso = peso === null ? null : segun(peso, [p.bisagra2Peso, p.bisagra3Peso, p.bisagra4Peso]);
  return { porAlto, porPeso, peso, total: Math.max(porAlto, porPeso ?? 0) };
}

/** Ancho visible de un frente: en los cajones, el largo de la pieza corre a lo ancho del mueble. */
const anchoDeFrente = ({ nombre, final }: Pieza) => (nombre.startsWith('Frente de cajón') ? final.largo : final.ancho);

/** Cantidades sugeridas de herrajes para todas las unidades de un mueble. */
export function calcularHerrajes({ mueble, frente, medidas, parametros: p }: Contexto, { piezas, datos, uniones }: Despiece): Herraje[] {
  const herrajes: Herraje[] = [];
  const agregar = (id: string, nombre: string, detalle: string, cantidad: number, unidad: Herraje['unidad'] = 'u.', precioClave = id, factor = 1) => {
    if (cantidad > 0) herrajes.push({ id, nombre, detalle, cantidad, unidad, precioClave, factor });
  };
  const buscar = (nombre: string) => piezas.find((x) => x.nombre === nombre);

  const puerta = buscar('Puerta');
  if (puerta) {
    agregar('bisagra', 'Bisagra', 'Cazoleta de 35 mm', puerta.cantidad * bisagrasDePuerta(puerta.final, frente.densidad, p).total);
  }

  const hoja = buscar('Hoja corrediza');
  if (hoja) {
    const hojas = hoja.cantidad / mueble.cantidad;
    agregar(`kit-corredizo-${medidas.largo}-${hojas}`, 'Kit corredizo', `Largo ${medidas.largo} mm, ${hojas} hojas`, mueble.cantidad, 'u.', 'kit-corredizo');
  }

  if (datos.corredera) {
    agregar(`corredera-${datos.corredera}`, 'Corredera', `${datos.corredera} mm, ${p.hc} mm por lado`, buscar('Fondo de cajón')?.cantidad ?? 0, 'pares');
  }

  const jaladores = piezas
    .filter((x) => x.grupo === 'frentes')
    .reduce((suma, x) => suma + x.cantidad * (anchoDeFrente(x) > p.jaladorLimite ? 2 : 1), 0);
  agregar('jalador', 'Jalador', `1 por puerta o cajón; 2 si pasa de ${p.jaladorLimite} mm de ancho`, jaladores);

  if (mueble.tipo === 'bajo') {
    agregar('pata', 'Pata regulable', `${p.patas} por mueble; ${p.patasLargo} si pasa de ${p.patasLimite} mm`,
      mueble.cantidad * (medidas.largo > p.patasLimite ? p.patasLargo : p.patas));
  }
  agregar('soporte-repisa', 'Soporte de repisa', `${p.soportesPorRepisa} por repisa`, (buscar('Repisa')?.cantidad ?? 0) * p.soportesPorRepisa);
  if (datos.tubo) {
    agregar(`tubo-${datos.tubo.largo}`, 'Tubo de colgar', `Cortado a ${datos.tubo.largo} mm`, datos.tubo.cantidad, 'u.', 'tubo', datos.tubo.largo / 1000);
    agregar('soporte-tubo', 'Soporte de tubo', `${p.soportesPorTubo} por tubo`, datos.tubo.cantidad * p.soportesPorTubo);
  }
  if (mueble.tipo === 'alto') agregar('soporte-colgar', 'Soporte de colgar', `${p.soportesColgar} por mueble`, mueble.cantidad * p.soportesColgar);
  agregar('tornillo', 'Tornillo de armado', `4 × 50 mm, ${p.tornillosPorUnion} por unión`, mueble.cantidad * uniones * p.tornillosPorUnion);
  return herrajes;
}

/** Junta los herrajes iguales de varios muebles. */
export function sumarHerrajes(listas: Herraje[][]): Herraje[] {
  const total = new Map<string, Herraje>();
  for (const h of listas.flat()) {
    const previo = total.get(h.id);
    total.set(h.id, previo ? { ...previo, cantidad: previo.cantidad + h.cantidad } : h);
  }
  return [...total.values()];
}

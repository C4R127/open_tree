import type { FormulaMueble } from './despiece';
import { esCantidadValida, esMedidaValida } from './numeros';
import type { Contexto } from './piezas';
import { areaUtil, cabeEnPlancha } from './plancha';
import type { Aviso, Mueble, Parametros, Pieza } from './tipos';

const error = (codigo: string, titulo: string, mensaje: string): Aviso => ({ nivel: 'error', codigo, titulo, mensaje });
const advertencia = (codigo: string, titulo: string, mensaje: string): Aviso => ({
  nivel: 'advertencia', codigo, titulo, mensaje,
});

export const avisoFrenteBajo = (hf: number, { frenteCajonMin }: Parametros) =>
  error('frente-cajon-bajo', 'Frentes de cajón muy bajos',
    `Cada frente mediría ${hf} mm y el mínimo es ${frenteCajonMin} mm. Usa menos cajones o más alto.`);

export const avisoSinCorredera = (Pd: number) =>
  error('sin-corredera', 'No hay corredera para esa profundidad',
    `Quedan ${Pd} mm libres y la corredera más corta necesita 260 mm. Aumenta el ancho.`);

export const avisoFijarPared = (mueble: string, riesgo: string) =>
  advertencia('fijar-pared', 'Fijar a la pared', `${mueble} debe fijarse a la pared para que no ${riesgo}.`);

export const avisoPuertasModulos = (modulos: number) =>
  error('puertas-modulos', 'Revisa el número de puertas',
    `Con ${modulos} módulos, usa un múltiplo de ${modulos} para que cierren sobre laterales y divisores.`);

export const avisoNoEntran = (que: string, maximo: number) =>
  error('no-entran', `Demasiad${que === 'repisas' ? 'as' : 'os'} ${que}`, `En ese alto entran como máximo ${maximo} ${que} por módulo.`);

export const avisoArmarDePie = (diagonal: number, techo: number) =>
  advertencia('armar-de-pie', 'Hay que armarlo de pie',
    `Para levantarlo ya armado necesita ${diagonal} mm de alto y el techo está a ${techo} mm.`);

export const avisoCajonesTrasPuertas = () =>
  advertencia('cajones-tras-puertas', 'Cajones detrás de puertas batientes',
    'Necesitan bisagras de gran apertura o un suplemento lateral para que el cajón salga.');

export const avisoRoperoAngosto = (minimo: number) =>
  advertencia('ropero-angosto', 'La ropa colgada puede no caber', `Conviene que el ancho (profundidad) sea de al menos ${minimo} mm.`);

export const errorMaterialNoSirve = (esMesa: boolean) =>
  error('material-no-sirve', 'Elige otro material',
    esMesa ? 'La mesa se calcula solo en madera maciza.' : 'La madera maciza se usa solo en mesas.');

/** Tope de puertas, repisas o cajones en un mueble: muy por encima de uno real. */
const CANTIDAD_MAXIMA = 500;

/** Revisa lo que escribió el usuario, antes de calcular nada. */
export function validarEntrada({ medidas, cantidad, opciones }: Mueble, { cantidades }: FormulaMueble): Aviso[] {
  const nombres = [['Largo', medidas.largo], ['Alto', medidas.alto], ['Ancho', medidas.ancho]] as const;
  const malas = nombres.filter(([, valor]) => !esMedidaValida(valor)).map(([nombre]) => nombre);
  if (malas.length) {
    return [error('medida-invalida', 'Revisa las medidas', `${malas.join(', ')}: escribe un número mayor que cero.`)];
  }

  const todas: ReturnType<typeof cantidades> = [['Cantidad de muebles', cantidad, 1], ...cantidades(opciones)];
  const mala = todas.find(([, valor, minimo]) => !esCantidadValida(valor, minimo));
  if (mala) return [error('cantidad-invalida', 'Revisa las cantidades', `${mala[0]}: escribe un número entero desde ${mala[2]}.`)];
  const excesiva = cantidades(opciones).find(([, valor]) => valor > CANTIDAD_MAXIMA);
  return excesiva ? [error('cantidad-invalida', 'Revisa las cantidades', `${excesiva[0]}: el máximo es ${CANTIDAD_MAXIMA}.`)] : [];
}

/** Revisa las piezas ya calculadas. Es común a todos los muebles. */
export function validarPiezas(piezas: Pieza[], ctx: Contexto): Aviso[] {
  const { cuerpo, frente, fondo, parametros: p } = ctx;
  const materialDe = (pieza: Pieza) => [cuerpo, frente, fondo].find((m) => m.id === pieza.materialId)!;

  const sinMedida = piezas.filter(({ corte }) => !(corte.largo > 0 && corte.ancho > 0));
  if (sinMedida.length) {
    return [
      error('pieza-sin-medida', 'El mueble es demasiado pequeño',
        `Estas piezas quedarían con medida cero o negativa: ${sinMedida.map((x) => x.nombre).join(', ')}.`),
    ];
  }

  const avisos: Aviso[] = [];
  for (const pieza of piezas) {
    const material = materialDe(pieza);
    const { largo, ancho } = pieza.corte;
    if (pieza.veta === 'largo' ? cabeEnPlancha(largo, ancho, material, p) : cabeEnPlancha(ancho, largo, material, p)) continue;
    const util = areaUtil(material, p);
    avisos.push(
      error('pieza-no-cabe', `${pieza.nombre}: no cabe en la plancha`,
        `Mide ${pieza.corte.largo} × ${pieza.corte.ancho} mm y ${material.nombre} ${material.espesor} mm deja ${util.largo} × ${util.ancho} mm útiles` +
          `${material.conVeta ? ', sin poder girarla por la veta' : ''}. Si tu plancha es más grande, cambia su medida en Plano de corte.`),
    );
  }

  const repisa = piezas.find((x) => x.nombre === 'Repisa');
  if (repisa) avisos.push(...avisosDeRepisa(repisa, p));

  // Los límites de puerta son por las bisagras: no valen para hojas corredizas.
  const puerta = piezas.find((x) => x.nombre === 'Puerta');
  if (puerta) avisos.push(...avisosDePuerta(puerta, materialDe(puerta).densidad, p));
  return avisos;
}

function avisosDeRepisa({ final }: Pieza, p: Parametros): Aviso[] {
  if (final.espesor < 15) {
    return [
      advertencia('repisa-sin-limite', 'Repisa sin límite de pandeo definido',
        `No hay un largo máximo definido para tableros de ${final.espesor} mm. Confírmalo con tu taller.`),
    ];
  }
  const maximo = final.espesor >= 18 ? p.repisaMax18 : p.repisaMax15;
  return final.largo > maximo
    ? [
        advertencia('repisa-pandeo', 'La repisa puede pandearse',
          `Mide ${final.largo} mm de largo y en ${final.espesor} mm conviene no pasar de ${maximo} mm.`),
      ]
    : [];
}

/** Peso en kg, o `null` si no se conoce la densidad. */
export const pesoDePieza = ({ largo, ancho, espesor }: Pieza['final'], densidad: number | null): number | null =>
  densidad === null ? null : (largo * ancho * espesor * densidad) / 1e9;

function avisosDePuerta({ final }: Pieza, densidad: number | null, p: Parametros): Aviso[] {
  const peso = pesoDePieza(final, densidad) ?? 0;
  const motivos = [
    final.ancho > p.puertaAnchoMax && `${final.ancho} mm de ancho (máximo ${p.puertaAnchoMax})`,
    final.largo > p.puertaAltoMax && `${final.largo} mm de alto (máximo ${p.puertaAltoMax})`,
    peso > p.puertaPesoMax && `${peso.toFixed(1)} kg (máximo ${p.puertaPesoMax})`,
  ].filter(Boolean);
  return motivos.length
    ? [advertencia('puerta-grande', 'Puerta muy grande', `Cada puerta tiene ${motivos.join(' y ')}. Conviene dividirla.`)]
    : [];
}

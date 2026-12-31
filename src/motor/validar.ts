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

/** Revisa lo que escribió el usuario, antes de calcular nada. */
export function validarEntrada({ medidas, cantidad, tipo, opciones }: Mueble): Aviso[] {
  const nombres = [['Largo', medidas.largo], ['Alto', medidas.alto], ['Ancho', medidas.ancho]] as const;
  const malas = nombres.filter(([, valor]) => !esMedidaValida(valor)).map(([nombre]) => nombre);
  if (malas.length) {
    return [error('medida-invalida', 'Revisa las medidas', `${malas.join(', ')}: escribe un número mayor que cero.`)];
  }

  const conCajones = tipo === 'bajo' && opciones.frente === 'cajones';
  const cantidades: [string, number, number][] = [
    ['Cantidad de muebles', cantidad, 1],
    ...(conCajones
      ? ([['Cajones', opciones.cajones, 1]] as [string, number, number][])
      : ([['Puertas', opciones.puertas, 0], ['Repisas', opciones.repisas, 0]] as [string, number, number][])),
  ];
  const mala = cantidades.find(([, valor, minimo]) => !esCantidadValida(valor, minimo));
  return mala
    ? [error('cantidad-invalida', 'Revisa las cantidades', `${mala[0]}: escribe un número entero desde ${mala[2]}.`)]
    : [];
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
    if (cabeEnPlancha(pieza.corte.largo, pieza.corte.ancho, material, p)) continue;
    const util = areaUtil(material, p);
    avisos.push(
      error('pieza-no-cabe', `${pieza.nombre}: no cabe en la plancha`,
        `Mide ${pieza.corte.largo} × ${pieza.corte.ancho} mm y ${material.nombre} ${material.espesor} mm deja ${util.largo} × ${util.ancho} mm útiles` +
          `${material.conVeta ? ', sin poder girarla por la veta' : ''}.`),
    );
  }

  const repisa = piezas.find((x) => x.nombre === 'Repisa');
  if (repisa) avisos.push(...avisosDeRepisa(repisa, p));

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

function avisosDePuerta({ final }: Pieza, densidad: number | null, p: Parametros): Aviso[] {
  const peso = densidad === null ? 0 : (final.largo * final.ancho * final.espesor * densidad) / 1e9;
  const motivos = [
    final.ancho > p.puertaAnchoMax && `${final.ancho} mm de ancho (máximo ${p.puertaAnchoMax})`,
    final.largo > p.puertaAltoMax && `${final.largo} mm de alto (máximo ${p.puertaAltoMax})`,
    peso > p.puertaPesoMax && `${peso.toFixed(1)} kg (máximo ${p.puertaPesoMax})`,
  ].filter(Boolean);
  return motivos.length
    ? [advertencia('puerta-grande', 'Puerta muy grande', `Cada puerta tiene ${motivos.join(' y ')}. Conviene dividirla.`)]
    : [];
}

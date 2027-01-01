import type { MetrosCanto } from '../motor/cantos';
import type { Canto, Configuracion, Herraje, Mueble, Pieza } from '../motor/tipos';

export interface PiezasDeMueble {
  mueble: Mueble;
  piezas: Pieza[];
}

const COLUMNAS = [
  'Mueble', 'Pieza', 'Cantidad', 'Largo de corte (mm)', 'Ancho de corte (mm)', 'Espesor (mm)', 'Material', 'Veta',
  'Canto largo 1', 'Canto largo 2', 'Canto ancho 1', 'Canto ancho 2', 'Largo final (mm)', 'Ancho final (mm)',
];

function celda(valor: string | number): string {
  if (typeof valor === 'number') return String(valor);
  // Una hoja de cálculo ejecutaría como fórmula un nombre que empiece así.
  const texto = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[",\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

// La marca inicial hace que Excel lea bien las tildes.
const aCsv = (filas: (string | number)[][]): string =>
  `\uFEFF${filas.map((fila) => fila.map(celda).join(',')).join('\r\n')}\r\n`;

/** Una fila por tipo de pieza, para enviar al servicio de corte. */
export function generarCsv(muebles: PiezasDeMueble[], { materiales, parametros }: Configuracion): string {
  const textoCanto: Record<Canto, string> = {
    ninguno: '',
    delgado: `Delgado ${parametros.cd} mm`,
    grueso: `Grueso ${parametros.cg} mm`,
  };
  const filas = muebles.flatMap(({ mueble, piezas }) =>
    piezas.map((p) => {
      const material = materiales.find((m) => m.id === p.materialId);
      return [
        mueble.nombre, p.nombre, p.cantidad, p.corte.largo, p.corte.ancho, p.final.espesor,
        material ? `${material.nombre} ${material.color}` : '', p.puedeGirar ? 'No' : p.veta === 'largo' ? 'A lo largo' : 'A lo ancho',
        textoCanto[p.cantos.largo1], textoCanto[p.cantos.largo2], textoCanto[p.cantos.ancho1], textoCanto[p.cantos.ancho2],
        p.final.largo, p.final.ancho,
      ];
    }),
  );
  return aCsv([COLUMNAS, ...filas]);
}

/** Lista de compra: metros de canto con despunte y herrajes. */
export const generarCsvCompra = (cantos: MetrosCanto[], herrajes: Herraje[]): string =>
  aCsv([
    ['Concepto', 'Detalle', 'Cantidad', 'Unidad'],
    ...cantos.map(({ canto, espesor, color, compra }) => [`Canto ${canto} ${espesor} mm`, color, Number(compra.toFixed(2)), 'm']),
    ...herrajes.map(({ nombre, detalle, cantidad, unidad }) => [nombre, detalle, cantidad, unidad]),
  ]);

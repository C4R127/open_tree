import { MARGEN_MAXIMO } from '../catalogo/precios';
import type { Plano } from '../corte/optimizador';
import { metrosDeCanto } from '../motor/cantos';
import type { Comercial, Configuracion, Taller } from '../motor/tipos';
import type { Proyecto } from '../proyecto';
import { describirMaterial, describirMueble, nombreCompleto } from './describir';
import { herrajesDelProyecto, type MuebleCalculado } from './herrajes';

/** Un pie tablar (1 × 12 × 12 pulgadas), en mm³. */
const PIE_TABLAR = 25.4 ** 3 * 144;

export interface Concepto {
  clave: string;
  nombre: string;
  /** Cómo se llega a la cantidad. */
  detalle: string;
  cantidad: number;
  unidad: string;
  precio: number;
  /** El de Configuración, que `precio` puede reemplazar en este proyecto. */
  precioBase: number;
  importe: number;
}

export interface Cotizacion {
  conceptos: Concepto[];
  costo: number;
  /** Lo que queda sobre el costo, antes del impuesto. */
  utilidad: number;
  subtotal: number;
  impuesto: number;
  total: number;
  /** Nombres de los conceptos con precio en cero. */
  sinPrecio: string[];
  /** Ajustes que se aplicaron: los de Configuración con los cambios del proyecto. */
  comercial: Comercial;
}

interface Entrada {
  proyecto: Proyecto;
  muebles: MuebleCalculado[];
  plano: Plano;
  configuracion: Configuracion;
}

const alCentimetro = (metros: number) => Math.round(metros * 100) / 100;

/** Costo y precio del proyecto completo. Usa todos los decimales: se redondea solo al mostrar. */
export function calcularCotizacion({ proyecto, muebles, plano, configuracion }: Entrada): Cotizacion {
  const { materiales, precios, parametros } = configuracion;
  const { cotizacion } = proyecto;
  const comercial = { ...configuracion.comercial, ...cotizacion.ajustes };
  const merma = 1 + comercial.merma / 100;
  const piezas = muebles.flatMap((m) => m.resultado.piezas);

  const conceptos: Concepto[] = [];
  const agregar = (clave: string, nombre: string, detalle: string, cantidad: number, unidad: string, precioBase: number, factor = 1) => {
    const precio = cotizacion.precios[clave] ?? precioBase;
    conceptos.push({ clave, nombre, detalle, cantidad, unidad, precio, precioBase, importe: cantidad * factor * precio });
  };

  for (const id of new Set(piezas.map((p) => p.materialId))) {
    const material = materiales.find((m) => m.id === id)!;
    const suyas = piezas.filter((p) => p.materialId === id);
    const clave = `material-${id}`;
    const nombre = nombreCompleto(material);
    if (!material.plancha) {
      const volumen = suyas.reduce((s, p) => s + p.cantidad * p.corte.largo * p.corte.ancho * p.final.espesor, 0);
      agregar(clave, `${material.nombre} ${material.color}`, `incluye ${comercial.merma} % de merma`, (volumen / PIE_TABLAR) * merma, 'pies tablares', material.precio);
    } else if (comercial.cobro === 'area') {
      const area = suyas.reduce((s, p) => s + p.cantidad * p.corte.largo * p.corte.ancho, 0);
      const planchas = (area * merma) / (material.plancha.largo * material.plancha.ancho);
      agregar(clave, nombre, `${(area / 1e6).toFixed(2)} m² + ${comercial.merma} % de merma`, planchas, 'planchas', material.precio);
    } else {
      const planchas = plano.grupos.find((g) => g.materialId === id)?.planchas.length ?? 0;
      agregar(clave, nombre, 'planchas enteras', planchas, planchas === 1 ? 'plancha' : 'planchas', material.precio);
    }
  }

  // Un solo precio por tipo de canto, sin distinguir color. Los metros van al centímetro, como se muestran.
  const cantos = metrosDeCanto(piezas, configuracion);
  for (const tipo of ['grueso', 'delgado'] as const) {
    const netos = alCentimetro(cantos.filter((c) => c.canto === tipo).reduce((s, c) => s + c.netos, 0));
    if (netos === 0) continue;
    const clave = `canto-${tipo}`;
    agregar(clave, `Canto ${tipo}`, `${netos.toFixed(2)} m + ${parametros.despunte} %`, netos * (1 + parametros.despunte / 100), 'm', precios[clave] ?? 0);
  }

  for (const h of herrajesDelProyecto(proyecto, muebles)) {
    if (h.cantidad > 0) agregar(h.id, h.nombre, h.detalle, h.cantidad, h.unidad, precios[h.precioClave] ?? 0, h.factor);
  }
  const sinPrecio = conceptos.filter((c) => c.precio === 0).map((c) => (c.clave.startsWith('corredera-') ? `${c.nombre} ${c.clave.slice(10)} mm` : c.nombre));

  for (const [clave, nombre, importe] of [
    ['corte', 'Servicio de corte', cotizacion.corte],
    ['mano-obra', 'Mano de obra', cotizacion.manoObra],
    ['otros', 'Otros', cotizacion.otros],
  ] as const) {
    conceptos.push({ clave, nombre, detalle: 'todo el proyecto', cantidad: 1, unidad: '', precio: importe, precioBase: importe, importe });
  }

  const costo = conceptos.reduce((s, c) => s + c.importe, 0);
  const subtotal = costo / (1 - Math.min(comercial.margen, MARGEN_MAXIMO) / 100);
  const impuesto = (subtotal * comercial.impuesto) / 100;
  return { conceptos, costo, utilidad: subtotal - costo, subtotal, impuesto, total: subtotal + impuesto, sinPrecio, comercial };
}

/** Todo lo que ve el cliente, y nada más: aquí no hay costos ni margen. */
export interface VistaCliente {
  taller: Taller;
  numero: string;
  fecha: string;
  cliente: string;
  muebles: { nombre: string; cantidad: number; descripcion: string; medidas: string; material: string }[];
  notas: string;
  plazo: string;
  vigencia: string;
  moneda: string;
  subtotal: number;
  /** Porcentaje del impuesto. */
  tasa: number;
  impuesto: number;
  total: number;
}

export function paraCliente({
  proyecto, muebles, cotizacion, configuracion, fecha,
}: Omit<Entrada, 'plano'> & { cotizacion: Cotizacion; fecha: Date }): VistaCliente {
  const { comercial, subtotal, impuesto, total } = cotizacion;
  const dos = (n: number) => String(n).padStart(2, '0');
  return {
    taller: configuracion.taller,
    numero: proyecto.cotizacion.numero,
    fecha: `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()}`,
    cliente: proyecto.cotizacion.cliente,
    muebles: muebles.map(({ mueble, resultado: { medidas } }) => ({
      nombre: mueble.nombre,
      cantidad: mueble.cantidad,
      descripcion: describirMueble(mueble),
      medidas: `${[medidas.largo, medidas.alto, medidas.ancho].map((n) => (Number.isNaN(n) ? '–' : n)).join(' × ')} mm`,
      material: describirMaterial(mueble, configuracion),
    })),
    notas: proyecto.cotizacion.notas,
    plazo: comercial.plazo,
    vigencia: comercial.vigencia,
    moneda: comercial.moneda,
    subtotal,
    tasa: comercial.impuesto,
    impuesto,
    total,
  };
}

/** "S/ 1,452.32" */
export const dinero = (moneda: string, valor: number) =>
  `${moneda} ${valor.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.trim();

/** Resumen para pegar en un chat. */
export function textoParaCopiar(v: VistaCliente): string {
  return [
    [v.taller.nombre, `Cotización${v.numero && ` N.º ${v.numero}`}`].filter(Boolean).join(' · '),
    `${v.fecha}${v.cliente && ` · ${v.cliente}`}`,
    '',
    ...v.muebles.map((m) => `• ${m.cantidad > 1 ? `${m.cantidad} × ` : ''}${m.nombre}: ${m.descripcion} ${m.medidas}. ${m.material}.`),
    ...(v.notas ? ['', v.notas] : []),
    '',
    `Subtotal: ${dinero(v.moneda, v.subtotal)}`,
    `Impuesto (${v.tasa} %): ${dinero(v.moneda, v.impuesto)}`,
    `*Total: ${dinero(v.moneda, v.total)}*`,
    '',
    `Plazo: ${v.plazo} · Vigencia: ${v.vigencia}`,
  ].join('\n');
}

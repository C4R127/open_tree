import { dinero, type VistaCliente } from '../../costos/cotizacion';
import { ACENTO, Documento, GRIS, TINTA } from './hoja';

/** Cotización para entregar. Solo recibe lo que el cliente puede ver. */
export async function pdfCliente(v: VistaCliente): Promise<Uint8Array> {
  const titulo = `Cotización${v.numero && ` N.º ${v.numero}`}`;
  const doc = await Documento.crear(titulo, [v.taller.nombre, v.taller.contacto].filter(Boolean).join(' · ') || titulo);
  const derecha = doc.izquierda + doc.ancho;

  if (v.taller.nombre) doc.parrafo(v.taller.nombre, { tamano: 15, negrita: true });
  if (v.taller.contacto) doc.parrafo(v.taller.contacto, { color: GRIS });
  if (v.taller.nombre || v.taller.contacto) doc.espacio(14);

  doc.parrafo(titulo, { tamano: 20, negrita: true });
  doc.parrafo(`Fecha: ${v.fecha}`, { color: GRIS });
  if (v.cliente) doc.parrafo(`Cliente: ${v.cliente}`, { tamano: 11 });
  doc.espacio(14);

  doc.tabla(
    [
      { titulo: 'Cant.', ancho: 0.08 },
      { titulo: 'Descripción', ancho: 0.42 },
      { titulo: 'Medidas (largo × alto × ancho)', ancho: 0.24 },
      { titulo: 'Material', ancho: 0.26 },
    ],
    v.muebles.map((m) => [String(m.cantidad), `${m.nombre}\n${m.descripcion}`, m.medidas, m.material]),
  );
  if (v.notas) {
    doc.parrafo(v.notas);
    doc.espacio(10);
  }

  doc.reservar(120);
  const renglon = (nombre: string, valor: string, grande = false) => {
    const estilo = grande ? { tamano: 15, negrita: true } : { tamano: 10 };
    doc.espacio(grande ? 24 : 16);
    doc.escribir(nombre, doc.izquierda + doc.ancho * 0.5, doc.y, { ...estilo, color: grande ? TINTA : GRIS });
    doc.escribirALaDerecha(valor, derecha, doc.y, { ...estilo, color: grande ? ACENTO : TINTA });
  };
  renglon('Subtotal', dinero(v.moneda, v.subtotal));
  renglon(`Impuesto (${v.tasa} %)`, dinero(v.moneda, v.impuesto));
  renglon('Total', dinero(v.moneda, v.total), true);
  doc.espacio(24);
  doc.linea();
  doc.espacio(6);
  doc.parrafo(`Plazo de entrega: ${v.plazo}`, { tamano: 10 });
  doc.parrafo(`Vigencia de la cotización: ${v.vigencia}`, { tamano: 10 });
  return doc.guardar();
}

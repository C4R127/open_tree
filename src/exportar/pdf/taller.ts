import { rgb } from 'pdf-lib';
import type { Plancha, Plano } from '../../corte/optimizador';
import { nombreCompleto } from '../../costos/describir';
import { herrajesDelProyecto, type MuebleCalculado } from '../../costos/herrajes';
import { metrosDeCanto } from '../../motor/cantos';
import { cajasDePieza } from '../../motor/posicion';
import type { Configuracion } from '../../motor/tipos';
import type { Proyecto } from '../../proyecto';
import { contar, describirCantos, medida, metros, plural } from '../../textos';
import { caras, ordenIsometrico, separar } from '../../visor3d/isometrica';
import { ACENTO, BLANCO, Documento, GRIS, LINEA, SUAVE } from './hoja';

interface Entrada {
  proyecto: Proyecto;
  muebles: MuebleCalculado[];
  plano: Plano;
  configuracion: Configuracion;
  fecha: Date;
}

/** Tonos de las caras derecha, superior y frontal. */
const TONOS = [rgb(0.84, 0.84, 0.85), rgb(0.93, 0.93, 0.93), BLANCO];

/** Piezas, despiece, plano de corte, cantos y herrajes. No lleva precios. */
export async function pdfTaller({ proyecto, muebles, plano, configuracion, fecha }: Entrada): Promise<Uint8Array> {
  const doc = await Documento.crear(`Taller: ${proyecto.nombre}`, `${proyecto.nombre} · PDF de taller`);
  const { parametros: p, materiales } = configuracion;
  const materialDe = (id: string) => materiales.find((m) => m.id === id);

  doc.parrafo(proyecto.nombre, { tamano: 18, negrita: true });
  const piezas = muebles.flatMap((m) => m.resultado.piezas);
  // Con varios muebles, una letra dice de cuál es cada pieza en el plano.
  const marca = new Map(muebles.length > 1 ? muebles.map(({ mueble }, i) => [mueble.id, letra(i)]) : []);
  doc.parrafo(
    `${fecha.toLocaleDateString('es-PE')} · ${plural(muebles.length, 'mueble')} · ${plural(contar(piezas), 'pieza')} · Medidas en mm`,
    { color: GRIS },
  );
  doc.espacio(12);

  muebles.forEach((m, i) => {
    if (i > 0) doc.nuevaHoja();
    dibujarMueble(doc, m, configuracion, marca.get(m.mueble.id));
  });

  for (const grupo of plano.grupos) {
    const material = materialDe(grupo.materialId);
    if (!material?.plancha) continue;
    doc.nuevaHoja();
    doc.titulo(`Plano de corte: ${nombreCompleto(material, grupo.espesor)}`);
    if (grupo.demasiadas) {
      doc.parrafo('Este material tiene demasiadas piezas y su plano no se calculó.');
      continue;
    }
    doc.parrafo(
      `${plural(grupo.planchas.length, 'plancha')} · ${grupo.aprovechamiento.toFixed(1)} % de aprovechamiento · disco de ${p.disco} mm · refilado de ${p.refilado} mm por lado` +
        `${material.conVeta ? ' · con veta a lo largo' : ''}`,
      { color: GRIS },
    );
    doc.espacio(8);
    grupo.planchas.forEach((plancha, i) => dibujarPlancha(doc, plancha, material.plancha!, `Plancha ${i + 1} de ${grupo.planchas.length} · ${medida(material.plancha!)}`, marca));
  }

  const cantos = metrosDeCanto(piezas, configuracion);
  const herrajes = herrajesDelProyecto(proyecto, muebles).filter((h) => h.cantidad > 0);
  if (cantos.length || herrajes.length) {
    doc.nuevaHoja();
    doc.titulo('Cantos y herrajes');
    doc.tabla(
      [{ titulo: 'Concepto', ancho: 0.3 }, { titulo: 'Detalle', ancho: 0.5 }, { titulo: 'Cantidad', ancho: 0.2, derecha: true }],
      [
        ...cantos.map((c) => [`Canto ${c.canto} ${c.espesor} mm`, `${c.color}, ${metros(c.netos)} + ${p.despunte} % de despunte`, metros(c.compra)]),
        ...herrajes.map((h) => [h.nombre, h.detalle, `${h.cantidad} ${h.unidad}`]),
      ],
    );
  }
  return doc.guardar();
}

function dibujarMueble(doc: Documento, { mueble, resultado }: MuebleCalculado, { materiales }: Configuracion, marca?: string) {
  const { piezas, avisos, medidas } = resultado;
  doc.titulo(`${marca ? `${marca}. ` : ''}${mueble.nombre || 'Sin nombre'}`, 14);
  doc.parrafo(
    `${medidas.largo} × ${medidas.alto} × ${medidas.ancho} mm (largo × alto × ancho)${mueble.cantidad > 1 ? ` · ${mueble.cantidad} unidades` : ''}`,
    { color: GRIS },
  );
  doc.espacio(6);
  for (const aviso of avisos) doc.parrafo(`Atención: ${aviso.titulo}. ${aviso.mensaje}`, { color: ACENTO });

  dibujarDespiece(doc, resultado);
  doc.tabla(
    [
      { titulo: 'N.º', ancho: 0.05 },
      { titulo: 'Pieza', ancho: 0.21 },
      { titulo: 'Cant.', ancho: 0.07, derecha: true },
      { titulo: 'Corte', ancho: 0.13, derecha: true },
      { titulo: 'Final', ancho: 0.13, derecha: true },
      { titulo: 'Esp.', ancho: 0.06, derecha: true },
      { titulo: 'Material', ancho: 0.2 },
      { titulo: 'Cantos', ancho: 0.15 },
    ],
    piezas.map((p, i) => {
      const material = materiales.find((m) => m.id === p.materialId);
      return [
        String(i + 1), p.nombre, String(p.cantidad), medida(p.corte), medida(p.final), String(p.final.espesor),
        `${material?.nombre} ${material?.color}`, describirCantos(p.cantos),
      ];
    }),
  );
  doc.parrafo('La medida de corte ya descuenta el canto grueso. Cantos: G grueso, D delgado. Los números del dibujo son los de la tabla.', { tamano: 7.5, color: GRIS });
}

/** Despiece con cada pieza numerada como en la tabla. */
function dibujarDespiece(doc: Documento, { piezas, medidas }: MuebleCalculado['resultado']) {
  const alto = 290;
  const unidades = piezas.flatMap((pieza, i) => cajasDePieza(pieza).map((caja) => ({ caja, numero: String(i + 1) })));
  const centro = { x: medidas.largo / 2, y: medidas.alto / 2, z: medidas.ancho / 2 };
  const cajas = separar(unidades.map((u) => u.caja), centro, 0.75);
  const dibujo = cajas.map(caras);
  const puntos = dibujo.flat(2);
  const [x0, x1] = [Math.min(...puntos.map((q) => q.x)), Math.max(...puntos.map((q) => q.x))];
  const [y0, y1] = [Math.min(...puntos.map((q) => q.y)), Math.max(...puntos.map((q) => q.y))];
  const escala = Math.min(doc.ancho / (x1 - x0), alto / (y1 - y0));

  doc.reservar(alto + 16);
  const dx = doc.izquierda + (doc.ancho - (x1 - x0) * escala) / 2;
  const dy = doc.y - 8 - (alto + (y1 - y0) * escala) / 2;
  const enHoja = ({ x, y }: { x: number; y: number }) => ({ x: dx + (x - x0) * escala, y: dy + (y - y0) * escala });

  for (const i of ordenIsometrico(cajas)) {
    const lados = dibujo[i]!.map((cara) => cara.map(enHoja));
    lados.forEach((cara, n) => doc.poligono(cara, TONOS[n]!));
    // El número va en la cara más grande; si otra pieza la tapa, también tapa el número.
    const mayor = lados.reduce((a, b) => (superficie(b) > superficie(a) ? b : a));
    const medio = { x: promedio(mayor.map((q) => q.x)), y: promedio(mayor.map((q) => q.y)) };
    const { numero } = unidades[i]!;
    const ancho = doc.medir(numero, { tamano: 7, negrita: true });
    doc.rectangulo(medio.x - ancho / 2 - 2, medio.y - 4.5, ancho + 4, 9, BLANCO, ACENTO, 0.5);
    doc.escribir(numero, medio.x - ancho / 2, medio.y - 2.5, { tamano: 7, negrita: true, color: ACENTO });
  }
  doc.espacio(alto + 16);
}

const promedio = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
const superficie = (q: { x: number; y: number }[]) =>
  Math.abs(q.reduce((s, a, i) => s + a.x * q[(i + 1) % q.length]!.y - q[(i + 1) % q.length]!.x * a.y, 0)) / 2;

function dibujarPlancha(doc: Documento, { piezas, retazos }: Plancha, tamano: { largo: number; ancho: number }, titulo: string, marca: Map<string, string>) {
  // Dos planchas por hoja.
  const escala = Math.min(doc.ancho / tamano.largo, 310 / tamano.ancho);
  const alto = tamano.ancho * escala;
  doc.reservar(alto + 34);
  doc.parrafo(titulo, { negrita: true });
  doc.espacio(3);
  const arriba = doc.y;
  const rect = (r: { x: number; y: number; largo: number; ancho: number }, relleno = BLANCO, borde = GRIS) =>
    doc.rectangulo(doc.izquierda + r.x * escala, arriba - (r.y + r.ancho) * escala, r.largo * escala, r.ancho * escala, relleno, borde);

  rect({ x: 0, y: 0, ...tamano });
  for (const r of retazos) {
    rect(r, r.util ? LINEA : SUAVE, r.util ? GRIS : SUAVE);
    if (r.util) rotular(doc, [`Retazo ${Math.floor(r.largo)} × ${Math.floor(r.ancho)}`], r, arriba, escala);
  }
  for (const p of piezas) {
    rect(p);
    const deCual = marca.get(p.muebleId);
    rotular(doc, [`${deCual ? `${deCual} ` : ''}${p.nombre}`, medida(p.corte)], p, arriba, escala);
  }
  doc.espacio(alto + 16);
}

/** Escribe los renglones que entren, centrados; en piezas angostas, girados. Reduce la letra hasta 4 puntos. */
function rotular(doc: Documento, textos: string[], r: { x: number; y: number; largo: number; ancho: number }, arriba: number, escala: number) {
  const [w, h] = [r.largo * escala - 3, r.ancho * escala - 2];
  const cx = doc.izquierda + (r.x + r.largo / 2) * escala;
  const cy = arriba - (r.y + r.ancho / 2) * escala;
  for (const renglones of [textos, [textos.join(' ')], textos.slice(0, 1)]) {
    for (let tamano = 7; tamano >= 4; tamano -= 0.5) {
      const paso = tamano * 1.15;
      const bloque = renglones.length * paso;
      const largo = Math.max(...renglones.map((t) => doc.medir(t, { tamano })));
      const girado = !(bloque <= h && largo <= w);
      if (girado && !(bloque <= w && largo <= h)) continue;
      renglones.forEach((t, i) => {
        const inicio = -doc.medir(t, { tamano }) / 2;
        const base = bloque / 2 - (i + 0.82) * paso;
        if (girado) doc.escribir(t, cx - base, cy + inicio, { tamano, girado });
        else doc.escribir(t, cx + inicio, cy + base, { tamano });
      });
      return;
    }
  }
}

/** A, B… Z, AA, AB… */
const letra = (i: number): string => (i < 26 ? '' : letra(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

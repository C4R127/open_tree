import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import type { PuntoPlano } from '../../visor3d/isometrica';

export const TINTA = rgb(0.1, 0.11, 0.11);
export const GRIS = rgb(0.38, 0.38, 0.4);
export const LINEA = rgb(0.78, 0.77, 0.8);
export const SUAVE = rgb(0.95, 0.95, 0.95);
export const BLANCO = rgb(1, 1, 1);
export const ACENTO = rgb(0.71, 0.14, 0.23);

/** A4 vertical, en puntos. */
const ANCHO = 595.28;
const ALTO = 841.89;
const MARGEN = 42;
const PIE = 30;

interface Estilo {
  tamano?: number;
  negrita?: boolean;
  color?: RGB;
  /** De abajo hacia arriba. */
  girado?: boolean;
}

export interface Columna {
  titulo: string;
  /** Parte del ancho de la tabla. */
  ancho: number;
  derecha?: boolean;
}

/** Documento A4 que se llena de arriba hacia abajo y pasa de hoja solo. */
export class Documento {
  readonly ancho = ANCHO - 2 * MARGEN;
  readonly izquierda = MARGEN;
  /** Altura, desde abajo, a la que sigue el contenido. */
  y = 0;
  pagina!: PDFPage;
  private readonly cache = new Map<string, string>();

  private constructor(
    private readonly pdf: PDFDocument,
    private readonly normal: PDFFont,
    private readonly fuerte: PDFFont,
    private readonly pie: string,
  ) {
    this.nuevaHoja();
  }

  static async crear(titulo: string, pie: string): Promise<Documento> {
    const pdf = await PDFDocument.create();
    const normal = await pdf.embedFont(StandardFonts.Helvetica);
    const fuerte = await pdf.embedFont(StandardFonts.HelveticaBold);
    pdf.setTitle(titulo);
    pdf.setProducer('Trazado');
    pdf.setCreator('Trazado');
    return new Documento(pdf, normal, fuerte, pie);
  }

  nuevaHoja() {
    this.pagina = this.pdf.addPage([ANCHO, ALTO]);
    this.y = ALTO - MARGEN;
  }

  /** Pasa de hoja si no quedan `alto` puntos. */
  reservar(alto: number) {
    if (this.y - alto < MARGEN + PIE) this.nuevaHoja();
  }

  espacio(alto: number) {
    this.y -= alto;
  }

  /** Cambia por “?” lo que la tipografía no puede dibujar. */
  private limpiar(texto: string): string {
    return Array.from(texto.replace(/[\t\r\n]+/g, ' '), (caracter) => {
      let limpio = this.cache.get(caracter);
      if (limpio === undefined) {
        try {
          this.normal.encodeText(caracter);
          limpio = caracter;
        } catch {
          limpio = '?';
        }
        this.cache.set(caracter, limpio);
      }
      return limpio;
    }).join('');
  }

  medir(texto: string, { tamano = 9, negrita = false }: Estilo = {}): number {
    return (negrita ? this.fuerte : this.normal).widthOfTextAtSize(this.limpiar(texto), tamano);
  }

  /** Escribe en un punto fijo, sin mover el cursor. */
  escribir(texto: string, x: number, y: number, estilo: Estilo = {}) {
    const { tamano = 9, negrita = false, color = TINTA, girado = false } = estilo;
    this.pagina.drawText(this.limpiar(texto), { x, y, size: tamano, font: negrita ? this.fuerte : this.normal, color, rotate: degrees(girado ? 90 : 0) });
  }

  escribirALaDerecha(texto: string, x: number, y: number, estilo: Estilo = {}) {
    this.escribir(texto, x - this.medir(texto, estilo), y, estilo);
  }

  /** Divide en renglones que entran en `ancho`; una palabra más larga se corta. */
  renglones(texto: string, ancho: number, estilo: Estilo = {}): string[] {
    return texto.split(/\r?\n/).flatMap((parrafo) => {
      const filas: string[] = [];
      let fila = '';
      for (let palabra of this.limpiar(parrafo).split(' ')) {
        const junta = fila ? `${fila} ${palabra}` : palabra;
        if (this.medir(junta, estilo) <= ancho) {
          fila = junta;
          continue;
        }
        if (fila) filas.push(fila);
        while (palabra.length > 1 && this.medir(palabra, estilo) > ancho) {
          let n = palabra.length - 1;
          while (n > 1 && this.medir(palabra.slice(0, n), estilo) > ancho) n--;
          filas.push(palabra.slice(0, n));
          palabra = palabra.slice(n);
        }
        fila = palabra;
      }
      return [...filas, fila];
    });
  }

  parrafo(texto: string, estilo: Estilo = {}, ancho = this.ancho) {
    const { tamano = 9 } = estilo;
    for (const fila of this.renglones(texto, ancho, estilo)) {
      this.reservar(tamano * 1.4);
      this.y -= tamano * 1.4;
      this.escribir(fila, this.izquierda, this.y + tamano * 0.3, estilo);
    }
  }

  titulo(texto: string, tamano = 13) {
    // Un título no se queda solo al final de la hoja.
    this.reservar(tamano * 1.6 + 40);
    this.parrafo(texto, { tamano, negrita: true });
    this.espacio(3);
  }

  linea(color: RGB = LINEA) {
    this.pagina.drawLine({ start: { x: this.izquierda, y: this.y }, end: { x: this.izquierda + this.ancho, y: this.y }, thickness: 0.7, color });
  }

  rectangulo(x: number, y: number, ancho: number, alto: number, relleno: RGB, borde: RGB = TINTA, grosor = 0.6) {
    this.pagina.drawRectangle({ x, y, width: ancho, height: alto, color: relleno, borderColor: borde, borderWidth: grosor });
  }

  poligono(puntos: PuntoPlano[], relleno: RGB) {
    const trazo = puntos.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${(-y).toFixed(2)}`).join('');
    this.pagina.drawSvgPath(`${trazo}Z`, { x: 0, y: 0, color: relleno, borderColor: TINTA, borderWidth: 0.45 });
  }

  /** Tabla que repite el encabezado en cada hoja. */
  tabla(columnas: Columna[], filas: string[][]) {
    const aire = 5;
    const estilo = { tamano: 8 };
    const interlineado = 10.5;
    const anchos = columnas.map((c) => c.ancho * this.ancho);
    const inicios = anchos.map((_, i) => this.izquierda + anchos.slice(0, i).reduce((s, a) => s + a, 0));

    const celda = (texto: string, i: number, y: number, e: Estilo) =>
      columnas[i]!.derecha
        ? this.escribirALaDerecha(texto, inicios[i]! + anchos[i]! - aire, y, e)
        : this.escribir(texto, inicios[i]! + aire, y, e);
    const encabezado = () => {
      this.pagina.drawRectangle({ x: this.izquierda, y: this.y - 16, width: this.ancho, height: 16, color: SUAVE });
      columnas.forEach((c, i) => celda(c.titulo, i, this.y - 11, { tamano: 7.5, negrita: true, color: GRIS }));
      this.y -= 16;
    };

    this.reservar(50);
    encabezado();
    for (const fila of filas) {
      const partes = fila.map((texto, i) => this.renglones(texto, anchos[i]! - 2 * aire, estilo));
      const alto = Math.max(...partes.map((p) => p.length)) * interlineado + 6;
      const hoja = this.pagina;
      this.reservar(alto);
      if (this.pagina !== hoja) encabezado();
      partes.forEach((renglones, i) => renglones.forEach((r, n) => celda(r, i, this.y - 11 - n * interlineado, estilo)));
      this.y -= alto;
      this.linea();
    }
    this.espacio(10);
  }

  async guardar(): Promise<Uint8Array> {
    const hojas = this.pdf.getPages();
    hojas.forEach((hoja, i) => {
      this.pagina = hoja;
      this.escribir(this.pie, this.izquierda, MARGEN - 8, { tamano: 7.5, color: GRIS });
      this.escribirALaDerecha(`Hoja ${i + 1} de ${hojas.length}`, this.izquierda + this.ancho, MARGEN - 8, { tamano: 7.5, color: GRIS });
    });
    return this.pdf.save();
  }
}

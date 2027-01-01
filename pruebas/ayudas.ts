import { fichaDe } from '../src/catalogo/muebles';
import { MATERIALES_INICIALES } from '../src/catalogo/materiales';
import { COMERCIAL_INICIAL, TALLER_INICIAL } from '../src/catalogo/precios';
import { PARAMETROS_INICIALES } from '../src/catalogo/parametros';
import type { Configuracion, Mueble, Opciones, Parametros, Resultado } from '../src/motor/tipos';

export const configuracion = (cambios: Partial<Parametros> = {}): Configuracion => ({
  parametros: { ...PARAMETROS_INICIALES, ...cambios },
  materiales: structuredClone(MATERIALES_INICIALES),
  precios: {},
  comercial: { ...COMERCIAL_INICIAL },
  taller: { ...TALLER_INICIAL },
});

type Cambios = Partial<Omit<Mueble, 'opciones' | 'medidas' | 'materiales'>> & {
  medidas?: [number, number, number];
  materiales?: Partial<Mueble['materiales']>;
  opciones?: Partial<Opciones>;
};

/** Mueble bajo de 800 × 900 × 600, 2 puertas y 1 repisa, salvo lo que se cambie. */
export function mueble({ medidas = [800, 900, 600], materiales, opciones, ...resto }: Cambios = {}): Mueble {
  return {
    id: 'm1',
    tipo: 'bajo',
    nombre: 'Prueba',
    cantidad: 1,
    origen: 'mueble',
    ...resto,
    medidas: { largo: medidas[0], alto: medidas[1], ancho: medidas[2] },
    materiales: { cuerpo: 'mdp-blanco-18', frente: 'mdp-blanco-18', fondo: 'mdf-blanco-3', ...materiales },
    opciones: { ...fichaDe('bajo').opciones, ...opciones },
  };
}

/** Piezas como filas «cantidad, medida final, medida de corte», para comparar con la especificación. */
export const tabla = (r: Resultado) =>
  Object.fromEntries(
    r.piezas.map((p) => [
      p.nombre,
      [p.cantidad, `${p.final.largo} × ${p.final.ancho}`, `${p.corte.largo} × ${p.corte.ancho}`],
    ]),
  );

export const errores = (r: Resultado) => r.avisos.filter((a) => a.nivel === 'error').map((a) => a.codigo);
export const advertencias = (r: Resultado) =>
  r.avisos.filter((a) => a.nivel === 'advertencia').map((a) => a.codigo);

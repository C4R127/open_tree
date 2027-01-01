import type { Material } from '../motor/tipos';

type Base = Omit<Material, 'id' | 'espesor' | 'precio' | 'activo'>;

const serie = (prefijo: string, espesores: number[], base: Base): Material[] =>
  espesores.map((espesor) => ({ ...base, id: `${prefijo}-${espesor}`, espesor, precio: 0, activo: true }));

const MELAMINA = { largo: 2440, ancho: 2150 };
const CHICA = { largo: 2440, ancho: 1220 };

/**
 * Catálogo inicial. Las densidades de MDF y triplay quedan en `null` porque la
 * especificación solo da las de MDP y RH.
 */
export const MATERIALES_INICIALES: Material[] = [
  ...serie('mdp-blanco', [18, 15], {
    nombre: 'Melamina MDP', color: 'Blanco', tipo: 'tablero', plancha: MELAMINA,
    conVeta: false, admiteCanto: true, resisteHumedad: false, densidad: 550,
  }),
  ...serie('mdp-roble', [18, 15], {
    nombre: 'Melamina MDP', color: 'Roble', tipo: 'tablero', plancha: MELAMINA,
    conVeta: true, admiteCanto: true, resisteHumedad: false, densidad: 550,
  }),
  ...serie('rh-blanco', [18, 15], {
    nombre: 'Melamina RH', color: 'Blanco', tipo: 'tablero', plancha: MELAMINA,
    conVeta: false, admiteCanto: true, resisteHumedad: true, densidad: 600,
  }),
  ...serie('mdf-crudo', [18, 15, 12], {
    nombre: 'MDF crudo', color: 'Para pintar', tipo: 'tablero', plancha: { largo: 2440, ancho: 2135 },
    conVeta: false, admiteCanto: false, resisteHumedad: false, densidad: null,
  }),
  ...serie('triplay', [18, 15, 12], {
    nombre: 'Triplay', color: 'Natural', tipo: 'tablero', plancha: CHICA,
    conVeta: true, admiteCanto: true, resisteHumedad: false, densidad: null,
  }),
  ...serie('mdf-blanco', [3], {
    nombre: 'MDF', color: 'Blanco', tipo: 'fondo', plancha: CHICA,
    conVeta: false, admiteCanto: false, resisteHumedad: false, densidad: null,
  }),
  ...serie('melamina-delgada', [6], {
    nombre: 'Melamina delgada', color: 'Blanco', tipo: 'fondo', plancha: { largo: 2500, ancho: 1830 },
    conVeta: false, admiteCanto: false, resisteHumedad: false, densidad: null,
  }),
  ...serie('triplay-fondo', [4, 6, 8, 9], {
    nombre: 'Triplay', color: 'Natural', tipo: 'fondo', plancha: CHICA,
    conVeta: true, admiteCanto: false, resisteHumedad: false, densidad: null,
  }),
  ...(['Pino', 'Cedro', 'Tornillo'] as const).flatMap((nombre) =>
    serie(nombre.toLowerCase(), [25], {
      nombre, color: 'Natural', tipo: 'madera', plancha: null,
      conVeta: true, admiteCanto: false, resisteHumedad: false, densidad: null,
    }),
  ),
];

import type { Parametros } from '../motor/tipos';

/** Valores de partida del proyecto. No son normas: todos se editan en Configuración. */
export const PARAMETROS_INICIALES: Parametros = {
  holguraLateral: 5,
  holguraTecho: 10,
  holguraSinTecho: 0,
  z: 100,
  tc: 40,
  g: 3,
  t: 2,
  hc: 13,
  cg: 2,
  cd: 0.45,
  refilado: 10,
  frenteCajonMin: 120,
  repisaMax18: 800,
  repisaMax15: 600,
  puertaAnchoMax: 600,
  puertaAltoMax: 2400,
  puertaPesoMax: 22,
};

/** Largos de corredera del catálogo. */
export const CORREDERAS = [250, 300, 350, 400, 450, 500, 550, 600];

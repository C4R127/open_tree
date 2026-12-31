import type { Parametros } from '../motor/tipos';

/** Valores de partida del proyecto. No son normas: todos se editan en Configuración. */
export const PARAMETROS_INICIALES: Parametros = {
  holguraLateral: 5,
  holguraTecho: 10,
  holguraSinTecho: 0,
  z: 100,
  zEstante: 60,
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
  roperoAnchoMin: 550,
  techo: 2400,
  frenteRopero: 180,
  // Provisionales: dependen del kit de puertas corredizas.
  corredizaRieles: 90,
  corredizaAlto: 45,
  corredizaTraslape: 25,
  cajoneraLargo: 400,
  cajoneraAlto: 450,
  mesaPata: 70,
  mesaFaldonAlto: 100,
  mesaFaldonEspesor: 20,
  mesaVuelo: 30,
};

/** Largos de corredera del catálogo. */
export const CORREDERAS = [250, 300, 350, 400, 450, 500, 550, 600];

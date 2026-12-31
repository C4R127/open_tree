/** Absorbe el error de coma flotante: 250.29999… es 250.3, no 250.2. */
const TOLERANCIA = 1e-6;

/** Redondea hacia abajo a 0.1 mm. */
export const redondearAbajo = (valor: number): number => Math.floor(valor * 10 + TOLERANCIA) / 10;

export const esMedidaValida = (valor: number): boolean => Number.isFinite(valor) && valor > 0;

export const esCantidadValida = (valor: number, minimo: number): boolean =>
  Number.isInteger(valor) && valor >= minimo;

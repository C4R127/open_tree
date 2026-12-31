/**
 * Lee un número escrito a mano, con punto o coma decimal. Devuelve `NaN` si no lo es.
 * Con `miles`, "1,800" y "1.800" valen 1800: en milímetros nadie escribe tres decimales.
 */
export function leerNumero(texto: string, { miles = false } = {}): number {
  let limpio = texto.trim();
  if (miles && /^[1-9]\d{0,2}([.,])\d{3}(?:(?!\1)[.,]\d+)?$/.test(limpio)) {
    limpio = limpio.replace(/[.,]/, '');
  }
  limpio = limpio.replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(limpio) ? Number(limpio) : NaN;
}

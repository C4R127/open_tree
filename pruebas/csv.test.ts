import { expect, it } from 'vitest';
import { generarCsv } from '../src/exportar/csv';
import { calcular } from '../src/motor';
import { configuracion, mueble } from './ayudas';

const conf = configuracion();
const csv = (nombre: string) => {
  const m = mueble({ nombre });
  return generarCsv([{ mueble: m, piezas: calcular(m, conf).piezas }], conf);
};

it('genera una fila por tipo de pieza, con medidas de corte y cantos', () => {
  const lineas = csv('Lavadero').split('\r\n');
  expect(lineas[0]).toBe(
    '\uFEFFMueble,Pieza,Cantidad,Largo de corte (mm),Ancho de corte (mm),Espesor (mm),Material,Veta,Canto largo 1,Canto largo 2,Canto ancho 1,Canto ancho 2,Largo final (mm),Ancho final (mm)',
  );
  expect(lineas).toHaveLength(1 + 7 + 1);
  expect(lineas).toContain(
    'Lavadero,Puerta,2,753,393,18,Melamina MDP Blanco,No,Grueso 2 mm,Grueso 2 mm,Grueso 2 mm,Grueso 2 mm,757,397',
  );
  expect(lineas).toContain('Lavadero,Lateral,2,760,577,18,Melamina MDP Blanco,No,Delgado 0.45 mm,,,,760,577');
  expect(lineas.at(-1)).toBe('');
});

it('protege comas, comillas y textos que una hoja de cálculo tomaría por fórmulas', () => {
  expect(csv('Cocina, "A"')).toContain('"Cocina, ""A""",Lateral');
  expect(csv('=1+1')).toContain("'=1+1,Lateral");
});

import { expect, it } from 'vitest';
import { proyectar, tamanoDeVista } from '../src/visor3d/proyeccion';

const medidas = { largo: 800, alto: 900, ancho: 600 };
const fondo = { nombre: 'fondo', min: { x: 1, y: 101, z: 0 }, tamano: { x: 798, y: 758, z: 3 } };
const puerta = { nombre: 'puerta', min: { x: 1.5, y: 101.5, z: 582 }, tamano: { x: 397, y: 757, z: 18 } };
const ver = (vista: 'frontal' | 'lateral' | 'superior') =>
  proyectar([puerta, fondo], vista, medidas).map(({ caja, rect }) => [caja.nombre, rect.x, rect.y, rect.ancho, rect.alto]);

it('frontal: la puerta tapa al fondo y el suelo queda abajo', () => {
  expect(tamanoDeVista('frontal', medidas)).toEqual({ ancho: 800, alto: 900 });
  expect(ver('frontal')).toEqual([['fondo', 1, 41, 798, 758], ['puerta', 1.5, 41.5, 397, 757]]);
});
it('lateral: el fondo a la izquierda y la puerta a la derecha', () => {
  expect(tamanoDeVista('lateral', medidas)).toEqual({ ancho: 600, alto: 900 });
  expect(Object.fromEntries(ver('lateral').map(([n, x]) => [n, x]))).toEqual({ fondo: 0, puerta: 582 });
});
it('superior: el frente queda abajo', () => {
  expect(tamanoDeVista('superior', medidas)).toEqual({ ancho: 800, alto: 600 });
  expect(Object.fromEntries(ver('superior').map(([n, , y]) => [n, y]))).toEqual({ fondo: 0, puerta: 582 });
});

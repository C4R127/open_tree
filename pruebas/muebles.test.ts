import { describe, expect, it } from 'vitest';
import { fichaDe } from '../src/catalogo/muebles';
import { calcular } from '../src/motor';
import type { Mueble, Opciones, TipoMueble } from '../src/motor/tipos';
import { advertencias, configuracion, errores, mueble, tabla } from './ayudas';

const conf = configuracion();

const armar = (
  tipo: TipoMueble,
  medidas: [number, number, number],
  opciones: Partial<Opciones> = {},
  materiales: Partial<Mueble['materiales']> = {},
) =>
  mueble({
    tipo, medidas,
    opciones: { ...fichaDe(tipo).opciones, ...opciones },
    materiales: { ...(tipo === 'mesa' && { cuerpo: 'pino-25' }), ...materiales },
  });
const total = (r: ReturnType<typeof calcular>) => r.piezas.reduce((s, p) => s + p.cantidad, 0);

describe('prueba completa 2: ropero', () => {
  const datos = { modulos: 2, sistema: 'batientes', puertas: 4, repisas: 2, cajones: 3, tubos: 1 } as const;
  const r = calcular(armar('ropero', [1800, 2400, 600], datos), conf);

  it('da las 32 piezas de la especificación', () => {
    expect(tabla(r)).toEqual({
      Lateral: [2, '2400 × 577', '2400 × 577'],
      'Piso y techo': [2, '1764 × 577', '1764 × 577'],
      Divisor: [1, '2264 × 577', '2264 × 577'],
      Repisa: [2, '871 × 557', '871 × 557'],
      Zócalo: [1, '1764 × 100', '1764 × 100'],
      'Paño de fondo': [2, '2298 × 899', '2298 × 899'],
      Puerta: [4, '2297 × 447', '2293 × 443'],
      'Lateral de cajón': [6, '500 × 140', '500 × 140'],
      'Frente interior y trasera': [6, '811 × 140', '811 × 140'],
      'Fondo de cajón': [3, '847 × 500', '847 × 500'],
      'Frente de cajón interior': [3, '867 × 180', '863 × 176'],
    });
    expect(total(r)).toBe(32);
  });
  it('corredera de 500, un tubo de 869, 28.23 m de canto grueso y 20.20 m de delgado', () => {
    expect(r.datos).toMatchObject({ corredera: 500, tubo: { largo: 869, cantidad: 1 } });
    const metros = { delgado: 0, grueso: 0, ninguno: 0 };
    for (const p of r.piezas)
      for (const [lado, canto] of Object.entries(p.cantos))
        metros[canto] += (p.cantidad * (lado.startsWith('largo') ? p.final.largo : p.final.ancho)) / 1000;
    expect(metros.grueso).toBeCloseTo(28.23, 2);
    expect(metros.delgado).toBeCloseTo(20.2, 2);
  });
  it('avisa del techo, de los cajones tras puertas y de la repisa', () => {
    expect(advertencias(r).toSorted()).toEqual(['armar-de-pie', 'cajones-tras-puertas', 'repisa-pandeo']);
  });

  it('corredizas: hoja 2219 × 894.5, divisor 2264 × 507 y corredera 450', () => {
    const c = calcular(armar('ropero', [1800, 2400, 600], { ...datos, sistema: 'corredizas', puertas: 2 }), conf);
    const t = tabla(c);
    expect(t['Hoja corrediza']).toEqual([2, '2219 × 894.5', '2215 × 890.5']);
    expect(t.Divisor?.[1]).toBe('2264 × 507');
    expect(t.Lateral?.[1]).toBe('2400 × 597');
    expect(c.datos.corredera).toBe(450);
    expect(advertencias(c)).not.toContain('cajones-tras-puertas');
    expect(advertencias(c)).not.toContain('puerta-grande');
  });
  it('abierto: la repisa usa todo el fondo y no hay puertas', () => {
    const t = tabla(calcular(armar('ropero', [1800, 2400, 600], { ...datos, sistema: 'abierto' }), conf));
    expect(t.Repisa?.[1]).toBe('871 × 597');
    expect(t.Puerta).toBeUndefined();
  });
  it('un solo módulo no lleva divisor, y sin cajones ni tubo no los lista', () => {
    const c = calcular(armar('ropero', [900, 2000, 600], { modulos: 1, puertas: 2, cajones: 0, tubos: 0 }), conf);
    expect(tabla(c).Divisor).toBeUndefined();
    expect(tabla(c)['Lateral de cajón']).toBeUndefined();
    expect(c.datos.tubo).toBeUndefined();
    expect(errores(c)).toEqual([]);
  });

  it('las puertas deben ser múltiplo de los módulos, solo si son batientes', () => {
    expect(errores(calcular(armar('ropero', [1800, 2400, 600], { ...datos, puertas: 3 }), conf))).toEqual(['puertas-modulos']);
    expect(errores(calcular(armar('ropero', [1800, 2400, 600], { ...datos, sistema: 'corredizas', puertas: 3 }), conf))).toEqual([]);
  });
  it.each([
    [{ modulos: 0 }], [{ repisas: 99999999 }], [{ puertas: 0 }], [{ cajones: -1 }], [{ tubos: 1.5 }], [{ sistema: 'corredizas', puertas: 1 }],
  ] as Partial<Opciones>[][])('cantidad no válida: %j', (opciones) => {
    expect(errores(calcular(armar('ropero', [1800, 2400, 600], { ...datos, ...opciones }), conf))).toEqual(['cantidad-invalida']);
  });
  it('menos de 550 mm de ancho avisa por la ropa colgada', () => {
    const con = (ancho: number) => advertencias(calcular(armar('ropero', [1800, 2000, ancho], datos), conf));
    expect(con(549)).toContain('ropero-angosto');
    expect(con(550)).not.toContain('ropero-angosto');
  });
  it('cajones que no entran en el alto interior', () => {
    // Hi = 2264 y cada frente ocupa 180 + 3: entran 12 por módulo.
    const con = (cajones: number) => errores(calcular(armar('ropero', [1800, 2400, 600], { ...datos, cajones }), conf));
    expect(con(24)).toEqual([]);
    expect(con(25)).toEqual(['no-entran']);
  });

  describe('levantarlo armado', () => {
    const avisa = (m: Mueble, techo = 2400) => advertencias(calcular(m, configuracion({ techo }))).includes('armar-de-pie');
    it('compara la diagonal con el techo de Configuración', () => {
      const m = armar('ropero', [1800, 2390, 600], datos); // diagonal 2464.2
      expect(avisa(m, 2464)).toBe(true);
      expect(avisa(m, 2465)).toBe(false);
    });
    it('si el hueco llega al techo, el techo es el alto del hueco', () => {
      const m = { ...armar('ropero', [1800, 2400, 600], { ...datos, llegaAlTecho: true }), origen: 'hueco' as const };
      expect(avisa(m, 3000)).toBe(true);
    });
  });

  describe('uniones del fondo', () => {
    const listones = (modulos: number, largo = 1800) =>
      tabla(calcular(armar('ropero', [largo, 2400, 600], { ...datos, modulos, puertas: modulos * 2 }), conf))['Listón de unión del fondo'];
    it('sobre un divisor no hace falta listón', () => {
      expect(listones(2)).toBeUndefined();
      expect(listones(4)).toBeUndefined();
    });
    it('sin divisor en ese punto agrega un listón de Hi × 100', () => {
      expect(listones(1)).toEqual([1, '2264 × 100', '2264 × 100']);
      expect(listones(3)).toEqual([1, '2264 × 100', '2264 × 100']);
    });
    it('cuenta solo las uniones sin apoyo', () => {
      // 2440 pide 3 paños; con 2 módulos el divisor central no coincide con ninguna unión.
      expect(listones(2, 2440)?.[0]).toBe(2);
      expect(listones(3, 2440)).toBeUndefined();
    });
  });
});

describe('estante', () => {
  const r = calcular(armar('estante', [900, 1800, 300], { modulos: 1, repisas: 4 }), conf);
  it('repisa 862 × 297, luz 326.4 y aviso de pandeo', () => {
    expect(tabla(r).Repisa).toEqual([4, '862 × 297', '862 × 297']);
    expect(r.datos.luz).toBe(326.4);
    expect(advertencias(r)).toEqual(['repisa-pandeo']);
  });
  it('usa zócalo de 60 y no lleva puertas ni cajones', () => {
    expect(tabla(r)).toEqual({
      Lateral: [2, '1800 × 297', '1800 × 297'],
      'Piso y techo': [2, '864 × 297', '864 × 297'],
      Repisa: [4, '862 × 297', '862 × 297'],
      Zócalo: [1, '864 × 60', '864 × 60'],
      Fondo: [1, '1738 × 898', '1738 × 898'],
    });
  });
  it('las repisas se cuentan por módulo', () => {
    expect(tabla(calcular(armar('estante', [1200, 1800, 300], { modulos: 2, repisas: 4 }), conf)).Repisa?.[0]).toBe(8);
  });
  it('demasiadas repisas para el alto', () => {
    expect(errores(calcular(armar('estante', [900, 1800, 300], { repisas: 95 }), conf))).toEqual(['no-entran']);
  });
});

describe('cómoda', () => {
  const r = calcular(armar('comoda', [1000, 900, 450], { columnas: 1, cajones: 4 }), conf);
  it('frente 997 × 192.5, lateral de cajón 400 × 152 y corredera 400', () => {
    expect(tabla(r)).toEqual({
      Tapa: [1, '1000 × 450', '996 × 448'],
      Lateral: [2, '882 × 427', '882 × 427'],
      Piso: [1, '964 × 427', '964 × 427'],
      Zócalo: [1, '964 × 100', '964 × 100'],
      Fondo: [1, '998 × 780', '998 × 780'],
      'Frente de cajón': [4, '997 × 192.5', '993 × 188.5'],
      'Lateral de cajón': [8, '400 × 152', '400 × 152'],
      'Frente interior y trasera': [8, '902 × 152', '902 × 152'],
      'Fondo de cajón': [4, '938 × 400', '938 × 400'],
    });
    expect(r.datos.corredera).toBe(400);
  });
  it('recuerda fijarla a la pared', () => expect(advertencias(r)).toEqual(['fijar-pared']));
  it('con dos columnas agrega divisor y reparte los cajones', () => {
    const t = tabla(calcular(armar('comoda', [1000, 900, 450], { columnas: 2, cajones: 4 }), conf));
    expect(t.Divisor).toEqual([1, '764 × 427', '764 × 427']);
    expect(t['Frente de cajón']?.slice(0, 2)).toEqual([8, '497 × 192.5']);
    // Wo = (964 − 18) ÷ 2 = 473
    expect(t['Fondo de cajón']?.[1]).toBe('447 × 400');
  });
  it('frentes de menos de 120 mm', () => {
    expect(errores(calcular(armar('comoda', [1000, 900, 450], { cajones: 7 }), conf))).toEqual(['frente-cajon-bajo']);
  });
});

describe('escritorio', () => {
  const r = calcular(armar('escritorio', [1200, 750, 600], { cajonera: true, cajones: 3 }), conf);
  it('lateral 732 × 580, faldón 746 × 300, frente 394 × 146 y corredera 500', () => {
    expect(tabla(r)).toEqual({
      Tapa: [1, '1200 × 600', '1196 × 596'],
      Lateral: [2, '732 × 580', '732 × 580'],
      'Faldón trasero': [1, '746 × 300', '746 × 300'],
      'Divisor de cajonera': [1, '732 × 580', '732 × 580'],
      'Piso de cajonera': [1, '400 × 580', '400 × 580'],
      'Trasera de cajonera': [1, '450 × 400', '450 × 400'],
      'Frente de cajón': [3, '394 × 146', '390 × 142'],
      'Lateral de cajón': [6, '500 × 106', '500 × 106'],
      'Frente interior y trasera': [6, '338 × 106', '338 × 106'],
      'Fondo de cajón': [3, '374 × 500', '374 × 500'],
    });
    expect(r.datos.corredera).toBe(500);
    expect(r.avisos).toEqual([]);
  });
  it('sin cajonera el faldón mide Li y desaparecen sus piezas', () => {
    const t = tabla(calcular(armar('escritorio', [1200, 750, 600], { cajonera: false }), conf));
    expect(Object.keys(t)).toEqual(['Tapa', 'Lateral', 'Faldón trasero']);
    expect(t['Faldón trasero']?.[1]).toBe('1164 × 300');
  });
});

describe('mesa', () => {
  const r = calcular(armar('mesa', [1600, 750, 900]), conf);
  it('pata 725 × 70 × 70 y faldones 1400 × 100 y 700 × 100', () => {
    expect(tabla(r)).toEqual({
      Tapa: [1, '1600 × 900', '1600 × 900'],
      Pata: [4, '725 × 70', '725 × 70'],
      'Faldón largo': [2, '1400 × 100', '1400 × 100'],
      'Faldón corto': [2, '700 × 100', '700 × 100'],
    });
    expect(r.piezas.map((p) => p.final.espesor)).toEqual([25, 70, 20, 20]);
    expect(r.avisos).toEqual([]);
  });
  it('la madera es a medida: no se compara con una plancha', () => {
    expect(errores(calcular(armar('mesa', [3000, 750, 1100]), conf))).toEqual([]);
  });
  it('un tablero no sirve para la mesa, ni la madera para un mueble de tablero', () => {
    expect(errores(calcular(armar('mesa', [1600, 750, 900], {}, { cuerpo: 'mdp-blanco-18' }), conf))).toEqual(['material-no-sirve']);
    expect(errores(calcular(armar('bajo', [800, 900, 600], {}, { cuerpo: 'pino-25' }), conf))).toEqual(['material-no-sirve']);
  });
});

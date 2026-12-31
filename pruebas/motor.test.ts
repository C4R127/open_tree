import { describe, expect, it } from 'vitest';
import { calcular } from '../src/motor';
import { calcularCajon } from '../src/motor/cajon';
import { medidasDelMueble } from '../src/motor/medidas';
import { redondearAbajo } from '../src/motor/numeros';
import { advertencias, configuracion, errores, mueble, tabla } from './ayudas';

const conf = configuracion();

describe('números', () => {
  it('redondea hacia abajo a 0.1 sin perder décimas por coma flotante', () => {
    expect(redondearAbajo(760 / 3)).toBe(253.3);
    expect(redondearAbajo(253.3 - 3)).toBe(250.3);
    expect(redondearAbajo(0.1 + 0.7)).toBe(0.8);
  });
});

describe('del hueco al mueble', () => {
  const hueco = (llegaAlTecho: boolean) =>
    medidasDelMueble(mueble({ medidas: [1800, 2400, 600], origen: 'hueco', opciones: { llegaAlTecho } }), conf.parametros);

  it('descuenta holguras laterales y superior', () => {
    expect(hueco(true)).toEqual({ largo: 1790, alto: 2390, ancho: 600 });
  });
  it('no descuenta arriba si no llega al techo', () => {
    expect(hueco(false)).toEqual({ largo: 1790, alto: 2400, ancho: 600 });
  });
  it('usa las medidas tal cual si es el mueble terminado', () => {
    const m = mueble({ opciones: { llegaAlTecho: true } });
    expect(medidasDelMueble(m, conf.parametros)).toEqual(m.medidas);
  });
});

describe('prueba completa 1: mueble bajo de cocina', () => {
  it('800 × 900 × 600, 2 puertas y 1 repisa da las 10 piezas de la especificación', () => {
    const r = calcular(mueble(), conf);
    expect(tabla(r)).toEqual({
      Lateral: [2, '760 × 577', '760 × 577'],
      Piso: [1, '764 × 577', '764 × 577'],
      'Amarre superior': [2, '764 × 100', '764 × 100'],
      Repisa: [1, '762 × 557', '762 × 557'],
      Fondo: [1, '758 × 798', '758 × 798'],
      Zócalo: [1, '800 × 98', '800 × 98'],
      Puerta: [2, '757 × 397', '753 × 393'],
    });
    expect(r.piezas.reduce((s, p) => s + p.cantidad, 0)).toBe(10);
    expect(r.avisos).toEqual([]);
    expect(r.datos).toMatchObject({ Li: 764, Pc: 577 });
  });

  it('los cantos suman 4.62 m de grueso y 5.37 m de delgado', () => {
    const metros = { delgado: 0, grueso: 0, ninguno: 0 };
    for (const p of calcular(mueble(), conf).piezas) {
      for (const [lado, canto] of Object.entries(p.cantos)) {
        metros[canto] += (p.cantidad * (lado.startsWith('largo') ? p.final.largo : p.final.ancho)) / 1000;
      }
    }
    expect(metros.grueso).toBeCloseTo(4.62, 2);
    expect(metros.delgado).toBeCloseTo(5.37, 2);
  });

  it('en 15 mm el piso pasa a 770 × 580 y la repisa a 768 × 560', () => {
    const t = tabla(calcular(mueble({ materiales: { cuerpo: 'mdp-blanco-15', frente: 'mdp-blanco-15' } }), conf));
    expect(t.Piso?.[1]).toBe('770 × 580');
    expect(t.Repisa?.[1]).toBe('768 × 560');
  });

  it('sin puertas aprovecha toda la profundidad', () => {
    const r = calcular(mueble({ opciones: { puertas: 0 } }), conf);
    expect(tabla(r).Lateral?.[1]).toBe('760 × 597');
    expect(tabla(r).Puerta).toBeUndefined();
  });

  it('multiplica las piezas por la cantidad de muebles', () => {
    expect(tabla(calcular(mueble({ cantidad: 3 }), conf)).Lateral?.[0]).toBe(6);
  });
});

describe('mueble bajo con cajones', () => {
  const r = calcular(mueble({ medidas: [600, 900, 600], opciones: { frente: 'cajones', cajones: 3 } }), conf);

  it('frente 597 × 250.3, lateral de cajón 550 × 210 y corredera 550', () => {
    const t = tabla(r);
    expect(t['Frente de cajón']).toEqual([3, '597 × 250.3', '593 × 246.3']);
    expect(t['Lateral de cajón']).toEqual([6, '550 × 210', '550 × 210']);
    expect(r.datos.corredera).toBe(550);
  });
  it('la caja descuenta correderas y espesores', () => {
    const t = tabla(r);
    expect(t['Frente interior y trasera']?.[1]).toBe('502 × 210');
    expect(t['Fondo de cajón']).toEqual([3, '538 × 550', '538 × 550']);
  });
  it('no lleva puertas ni repisas', () => {
    expect(tabla(r).Puerta).toBeUndefined();
    expect(tabla(r).Repisa).toBeUndefined();
  });
});

describe('mueble alto de cocina', () => {
  const r = calcular(mueble({ tipo: 'alto', medidas: [800, 700, 320] }), conf);

  it('800 × 700 × 320 da las medidas de la especificación', () => {
    expect(tabla(r)).toEqual({
      Lateral: [2, '700 × 297', '700 × 297'],
      'Piso y techo': [2, '764 × 297', '764 × 297'],
      Repisa: [1, '762 × 277', '762 × 277'],
      'Listón de colgar': [1, '764 × 100', '764 × 100'],
      Fondo: [1, '698 × 798', '698 × 798'],
      Puerta: [2, '697 × 397', '693 × 393'],
    });
  });
  it('el lateral lleva canto en un largo y un ancho', () => {
    expect(r.piezas.find((p) => p.nombre === 'Lateral')?.cantos).toEqual({
      largo1: 'delgado', largo2: 'ninguno', ancho1: 'delgado', ancho2: 'ninguno',
    });
  });
  it('recuerda fijarlo a la pared', () => {
    expect(advertencias(r)).toEqual(['fijar-pared']);
  });
});

describe('caja de cajón', () => {
  const caja = (Wo: number, Pd: number, hf: number) => calcularCajon({ Wo, Pd, hf, e: 18 }, conf.parametros);

  it('coincide con los cajones de los demás muebles de la especificación', () => {
    expect(caja(873, 557, 180)).toMatchObject({ Lc: 500, hb: 140, largoFrente: 811, anchoFondo: 847 });
    expect(caja(964, 427, 192.5)).toMatchObject({ Lc: 400, hb: 152 });
  });
  it('acepta Pd de 260 y rechaza menos', () => {
    expect(caja(500, 260, 180)?.Lc).toBe(250);
    expect(caja(500, 259.9, 180)).toBeNull();
  });
  it('limita el alto de la caja entre 80 y 250', () => {
    expect(caja(500, 500, 110)?.hb).toBe(80);
    expect(caja(500, 500, 400)?.hb).toBe(250);
  });
});

describe('materiales', () => {
  it('el MDF crudo no lleva canto, así que corte y final son iguales', () => {
    const r = calcular(mueble({ materiales: { frente: 'mdf-crudo-18' } }), conf);
    expect(tabla(r).Puerta).toEqual([2, '757 × 397', '757 × 397']);
    expect(Object.values(r.piezas.find((p) => p.nombre === 'Puerta')!.cantos)).toEqual(Array(4).fill('ninguno'));
  });
  it('un material con veta no puede girar', () => {
    const r = calcular(mueble({ materiales: { frente: 'mdp-roble-18' } }), conf);
    expect(r.piezas.find((p) => p.nombre === 'Puerta')?.puedeGirar).toBe(false);
    expect(r.piezas.find((p) => p.nombre === 'Lateral')?.puedeGirar).toBe(true);
  });
  it('un material desactivado sigue calculando los muebles que ya lo usan', () => {
    const c = configuracion();
    c.materiales.find((m) => m.id === 'mdp-blanco-18')!.activo = false;
    expect(errores(calcular(mueble(), c))).toEqual([]);
  });
  it('un material que ya no existe da un error claro', () => {
    const r = calcular(mueble({ materiales: { fondo: 'borrado' } }), conf);
    expect(errores(r)).toEqual(['material-no-existe']);
    expect(r.piezas).toEqual([]);
  });
});

describe('fondos más grandes que la plancha', () => {
  it('no divide si un lado cabe en 1200', () => {
    expect(tabla(calcular(mueble({ medidas: [1800, 900, 600], opciones: { puertas: 4 } }), conf)).Fondo?.[1]).toBe('758 × 1798');
  });
  it('divide en paños iguales, agrega listón en cada unión y avisa', () => {
    const r = calcular(mueble({ tipo: 'alto', medidas: [1800, 1300, 320], opciones: { puertas: 4 } }), conf);
    expect(tabla(r)['Paño de fondo']).toEqual([2, '1298 × 899', '1298 × 899']);
    expect(tabla(r)['Listón de unión del fondo']).toEqual([1, '1264 × 100', '1264 × 100']);
    expect(advertencias(r)).toContain('fondo-dividido');
  });
  it('con veta divide cuando el ancho no entra sin girar', () => {
    const r = calcular(mueble({ medidas: [1800, 900, 600], materiales: { fondo: 'triplay-fondo-4' }, opciones: { puertas: 4 } }), conf);
    expect(tabla(r)['Paño de fondo']?.[1]).toBe('758 × 899');
    expect(errores(r)).toEqual([]);
  });
});

describe('errores', () => {
  it.each([
    ['vacía o no numérica', NaN],
    ['cero', 0],
    ['negativa', -5],
    ['infinita', Infinity],
  ])('medida %s', (_, largo) => {
    const r = calcular(mueble({ medidas: [largo, 900, 600] }), conf);
    expect(errores(r)).toEqual(['medida-invalida']);
    expect(r.piezas).toEqual([]);
  });
  it('alguna pieza sale con medida cero o negativa', () => {
    const r = calcular(mueble({ medidas: [36, 900, 600] }), conf);
    expect(errores(r)).toContain('pieza-sin-medida');
    expect(r.piezas).toEqual([]);
  });
  it('una pieza no cabe en la plancha', () => {
    expect(errores(calcular(mueble({ medidas: [2600, 900, 600], opciones: { puertas: 6 } }), conf))).toContain('pieza-no-cabe');
  });
  it('una pieza con veta que solo cabría girada tampoco vale', () => {
    // Triplay de 2440 × 1220: el lateral de 760 × 1277 solo entra girado.
    const r = calcular(mueble({ medidas: [800, 900, 1300], materiales: { cuerpo: 'triplay-18' } }), conf);
    expect(errores(r)).toContain('pieza-no-cabe');
  });
  it('no hay corredera para tan poca profundidad', () => {
    expect(errores(calcular(mueble({ medidas: [600, 900, 280], opciones: { frente: 'cajones' } }), conf))).toEqual(['sin-corredera']);
  });
  it('frente de cajón menor que 120 mm', () => {
    expect(errores(calcular(mueble({ opciones: { frente: 'cajones', cajones: 7 } }), conf))).toEqual(['frente-cajon-bajo']);
  });
  it.each([
    ['puertas', { puertas: 1.5 }],
    ['repisas', { repisas: -1 }],
    ['cajones', { frente: 'cajones', cajones: 0 }],
    ['cajones vacío', { frente: 'cajones', cajones: NaN }],
  ] as const)('cantidad de %s no válida', (_, opciones) => {
    expect(errores(calcular(mueble({ opciones }), conf))).toEqual(['cantidad-invalida']);
  });
  it('cantidad de muebles no válida', () => {
    expect(errores(calcular(mueble({ cantidad: 0 }), conf))).toEqual(['cantidad-invalida']);
  });
  it('un mueble de una fase posterior no se calcula a medias', () => {
    const r = calcular(mueble({ tipo: 'ropero' }), conf);
    expect(errores(r)).toEqual(['tipo-pendiente']);
    expect(r.piezas).toEqual([]);
  });
});

describe('advertencias', () => {
  it('repisa de más de 800 mm en 18 mm', () => {
    // La repisa mide L − 38: 838 da justo 800 y 839 lo pasa.
    expect(advertencias(calcular(mueble({ medidas: [838, 900, 600] }), conf))).toEqual([]);
    expect(advertencias(calcular(mueble({ medidas: [839, 900, 600] }), conf))).toEqual(['repisa-pandeo']);
  });
  it('repisa de más de 600 mm en 15 mm', () => {
    const r = calcular(mueble({ medidas: [800, 900, 600], materiales: { cuerpo: 'mdp-blanco-15' } }), conf);
    expect(advertencias(r)).toEqual(['repisa-pandeo']);
  });
  it('repisa de 12 mm: avisa que no hay límite definido', () => {
    const r = calcular(mueble({ medidas: [400, 900, 600], materiales: { cuerpo: 'mdf-crudo-12' }, opciones: { puertas: 1 } }), conf);
    expect(advertencias(r)).toEqual(['repisa-sin-limite']);
  });
  it('sin repisas no hay aviso de pandeo', () => {
    expect(advertencias(calcular(mueble({ medidas: [1000, 900, 600], opciones: { repisas: 0 } }), conf))).toEqual([]);
  });
  it('puerta de más de 600 mm de ancho', () => {
    expect(advertencias(calcular(mueble({ medidas: [700, 900, 600], opciones: { puertas: 1 } }), conf))).toEqual(['puerta-grande']);
  });
  it('puerta más pesada que el límite', () => {
    // 0.757 × 0.397 × 0.018 × 550 = 2.98 kg
    expect(advertencias(calcular(mueble(), configuracion({ puertaPesoMax: 2.9 })))).toEqual(['puerta-grande']);
  });
});

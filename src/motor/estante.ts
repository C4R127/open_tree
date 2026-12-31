import type { FormulaMueble } from './despiece';
import { redondearAbajo } from './numeros';
import { calcularCasco } from './ropero';
import { avisoNoEntran } from './validar';

/** Estante o librero: el casco de un ropero abierto, sin cajones ni tubo. */
export const ESTANTE: FormulaMueble = {
  cantidades: ({ modulos, repisas }) => [['Módulos', modulos, 1], ['Repisas por módulo', repisas, 0]],
  calcular(ctx) {
    const { cuerpo, fondo, parametros, mueble, medidas } = ctx;
    const { modulos, repisas: r } = mueble.opciones;
    const Pc = medidas.ancho - fondo.espesor;
    const { Hi, despiece } = calcularCasco(ctx, {
      modulos, z: parametros.zEstante, Pc, Pi: Pc, repisas: { cantidad: r * modulos, ancho: Pc },
    });

    const luz = redondearAbajo((Hi - r * cuerpo.espesor) / (r + 1));
    if (r > 0 && luz <= 0) despiece.avisos.push(avisoNoEntran('repisas', Math.max(0, Math.ceil(Hi / cuerpo.espesor) - 1)));
    else if (r > 0) despiece.datos.luz = luz;
    return despiece;
  },
};

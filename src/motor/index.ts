import { ALTO } from './alto';
import { BAJO } from './bajo';
import { COMODA } from './comoda';
import type { FormulaMueble } from './despiece';
import { ESCRITORIO } from './escritorio';
import { ESTANTE } from './estante';
import { calcularHerrajes } from './herrajes';
import { medidasDelMueble } from './medidas';
import { MESA } from './mesa';
import type { Contexto } from './piezas';
import { ROPERO } from './ropero';
import type { Aviso, Configuracion, Mueble, Resultado, TipoMueble } from './tipos';
import { errorMaterialNoSirve, validarEntrada, validarPiezas } from './validar';

const FORMULAS: Record<TipoMueble, FormulaMueble> = {
  bajo: BAJO,
  alto: ALTO,
  ropero: ROPERO,
  estante: ESTANTE,
  comoda: COMODA,
  escritorio: ESCRITORIO,
  mesa: MESA,
};

/** Calcula las piezas de un mueble. Función pura: no guarda ni modifica nada. */
export function calcular(mueble: Mueble, { parametros, materiales }: Configuracion): Resultado {
  const medidas = medidasDelMueble(mueble, parametros);
  const fallo = (avisos: Aviso[]): Resultado => ({ piezas: [], herrajes: [], avisos, medidas, datos: {} });
  const formula = FORMULAS[mueble.tipo];

  // Se validan las medidas del mueble terminado: un hueco menor que sus holguras tampoco vale.
  const deEntrada = validarEntrada({ ...mueble, medidas }, formula);
  if (deEntrada.length) return fallo(deEntrada);

  const buscar = (id: string) => materiales.find((m) => m.id === id);
  const cuerpo = buscar(mueble.materiales.cuerpo);
  const frente = buscar(mueble.materiales.frente);
  const fondo = buscar(mueble.materiales.fondo);
  if (!cuerpo || !frente || !fondo) {
    const faltan = [!cuerpo && 'cuerpo', !frente && 'frentes', !fondo && 'fondo'].filter(Boolean).join(', ');
    return fallo([
      { nivel: 'error', codigo: 'material-no-existe', titulo: 'Elige otro material', mensaje: `El material de ${faltan} ya no está en el catálogo.` },
    ]);
  }
  const esMesa = mueble.tipo === 'mesa';
  if ((cuerpo.tipo === 'madera') !== esMesa) return fallo([errorMaterialNoSirve(esMesa)]);

  const ctx: Contexto = { mueble, parametros, medidas, cuerpo, frente, fondo };
  const despiece = formula.calcular(ctx);
  const { piezas, avisos, datos } = despiece;
  const todos = [...avisos, ...validarPiezas(piezas, ctx)];
  const hayError = todos.some((a) => a.nivel === 'error');
  if (hayError) return { ...fallo(todos), datos };
  return { piezas, herrajes: calcularHerrajes(ctx, despiece), avisos: todos, medidas, datos };
}

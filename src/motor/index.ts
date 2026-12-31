import { calcularAlto } from './alto';
import { calcularBajo } from './bajo';
import type { Despiece } from './despiece';
import { medidasDelMueble } from './medidas';
import type { Contexto } from './piezas';
import type { Aviso, Configuracion, Mueble, Resultado, TipoMueble } from './tipos';
import { validarEntrada, validarPiezas } from './validar';

const FORMULAS: Partial<Record<TipoMueble, (ctx: Contexto) => Despiece>> = {
  bajo: calcularBajo,
  alto: calcularAlto,
};

export const tieneFormula = (tipo: TipoMueble): boolean => tipo in FORMULAS;

/** Calcula las piezas de un mueble. Función pura: no guarda ni modifica nada. */
export function calcular(mueble: Mueble, { parametros, materiales }: Configuracion): Resultado {
  const medidas = medidasDelMueble(mueble, parametros);
  const fallo = (avisos: Aviso[]): Resultado => ({ piezas: [], avisos, medidas, datos: {} });

  const formula = FORMULAS[mueble.tipo];
  if (!formula) {
    return fallo([
      { nivel: 'error', codigo: 'tipo-pendiente', titulo: 'Mueble no disponible', mensaje: 'Este tipo de mueble todavía no se puede calcular.' },
    ]);
  }

  // Se validan las medidas del mueble terminado: un hueco menor que sus holguras tampoco vale.
  const deEntrada = validarEntrada({ ...mueble, medidas });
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

  const ctx: Contexto = { mueble, parametros, medidas, cuerpo, frente, fondo };
  const { piezas, avisos, datos } = formula(ctx);
  const todos = [...avisos, ...validarPiezas(piezas, ctx)];
  const hayError = todos.some((a) => a.nivel === 'error');
  return { piezas: hayError ? [] : piezas, avisos: todos, medidas, datos };
}

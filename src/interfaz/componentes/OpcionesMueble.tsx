import type { ReactNode } from 'react';
import { esCantidadValida } from '../../motor/numeros';
import type { Mueble, Opciones, TipoMueble } from '../../motor/tipos';
import { plural } from '../../textos';
import { CampoNumero, Casilla, Segmentos } from './campos';

export const TITULO_OPCIONES: Record<TipoMueble, string> = {
  bajo: 'Puertas, cajones y repisas',
  alto: 'Puertas y repisas',
  ropero: 'Módulos, puertas e interior',
  estante: 'Módulos y repisas',
  comoda: 'Columnas y cajones',
  escritorio: 'Cajonera',
  mesa: '',
};

const cuantos = (n: number, uno: string, varios?: string) => (Number.isNaN(n) ? `– ${varios ?? `${uno}s`}` : plural(n, uno, varios));

/** Lo elegido, en una línea, para la cabecera de la sección. */
export function resumenOpciones({ tipo, opciones: o }: Mueble): string {
  const cajones = cuantos(o.cajones, 'cajón', 'cajones');
  const repisas = cuantos(o.repisas, 'repisa');
  switch (tipo) {
    case 'bajo':
      return o.frente === 'cajones' ? cajones : `${cuantos(o.puertas, 'puerta')} · ${repisas}`;
    case 'alto':
      return `${cuantos(o.puertas, 'puerta')} · ${repisas}`;
    case 'ropero':
      return `${o.modulos} mód. · ${o.sistema === 'abierto' ? 'abierto' : cuantos(o.puertas, 'puerta')} · ${cajones}`.replace('NaN', '–');
    case 'estante':
      return `${cuantos(o.modulos, 'módulo')} · ${repisas}`;
    case 'comoda':
      return `${cuantos(o.columnas, 'columna')} · ${cajones}`;
    case 'escritorio':
      return o.cajonera ? cajones : 'Sin cajonera';
    case 'mesa':
      return '';
  }
}

type Cantidad = 'puertas' | 'repisas' | 'cajones' | 'modulos' | 'tubos' | 'columnas';

/** Campos propios de cada tipo de mueble. */
export function OpcionesMueble({ mueble: { tipo, opciones: o }, alCambiar }: { mueble: Mueble; alCambiar: (cambios: Partial<Opciones>) => void }) {
  const campo = (clave: Cantidad, etiqueta: string, minimo: number, ayuda?: string) => (
    <CampoNumero
      key={clave}
      etiqueta={etiqueta}
      ayuda={ayuda}
      unidad="u."
      entero
      esValido={(v) => esCantidadValida(v, minimo)}
      valor={o[clave]}
      alCambiar={(valor) => alCambiar({ [clave]: valor })}
    />
  );
  const rejilla = (hijos: ReactNode) => <div className="grid grid-cols-2 items-end gap-3">{hijos}</div>;

  switch (tipo) {
    case 'bajo':
      return (
        <>
          <Segmentos
            etiqueta="Frente del mueble"
            valor={o.frente}
            opciones={[['puertas', 'Puertas y repisas'], ['cajones', 'Cajones']]}
            alCambiar={(frente) => alCambiar({ frente })}
          />
          {rejilla(o.frente === 'cajones' ? campo('cajones', 'Cajones', 1) : [campo('puertas', 'Puertas', 0), campo('repisas', 'Repisas', 0)])}
        </>
      );
    case 'alto':
      return rejilla([campo('puertas', 'Puertas', 0), campo('repisas', 'Repisas', 0)]);
    case 'ropero':
      return (
        <>
          <Segmentos
            etiqueta="Sistema de puertas"
            valor={o.sistema}
            opciones={[['batientes', 'Batientes'], ['corredizas', 'Corredizas'], ['abierto', 'Sin puertas']]}
            alCambiar={(sistema) => alCambiar({ sistema })}
          />
          {rejilla([
            campo('modulos', 'Módulos', 1),
            o.sistema === 'batientes' && campo('puertas', 'Puertas', 1),
            o.sistema === 'corredizas' && campo('puertas', 'Hojas', 2),
            campo('repisas', 'Repisas', 0, 'En total'),
            campo('cajones', 'Cajones', 0, 'En total'),
            campo('tubos', 'Tubos', 0, 'En total'),
          ])}
          {o.sistema === 'corredizas' && (
            <p className="text-chico text-tinta-2">
              Los descuentos de rieles, alto y traslape son provisionales. Tómalos de la ficha de tu kit y cámbialos en Configuración antes de cortar.
            </p>
          )}
        </>
      );
    case 'estante':
      return rejilla([campo('modulos', 'Módulos', 1), campo('repisas', 'Repisas', 0, 'Por módulo')]);
    case 'comoda':
      return rejilla([campo('columnas', 'Columnas', 1), campo('cajones', 'Cajones', 1, 'Por columna')]);
    case 'escritorio':
      return (
        <>
          <Casilla etiqueta="Lleva cajonera" valor={o.cajonera} alCambiar={(cajonera) => alCambiar({ cajonera })} />
          {o.cajonera && rejilla(campo('cajones', 'Cajones', 1))}
        </>
      );
    case 'mesa':
      return null;
  }
}

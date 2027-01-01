import { useState } from 'react';
import type { GrupoPieza, Material, Pieza } from '../../motor/tipos';
import { BotonCsv } from '../componentes/BotonCsv';
import { BotonPdfTaller } from '../componentes/BotonPdf';
import { CampoLista } from '../componentes/campos';
import { Icono } from '../componentes/Icono';
import { ListaIncompleta } from '../componentes/ListaIncompleta';
import { Avisos, Cabecera, Cifra } from '../componentes/marco';
import { Visor } from '../../visor3d/Visor';
import { useEstado } from '../estado';
import { areaPorMaterial, contar, describirCantos, medida, plural } from '../../textos';
import { SinProyecto } from './SinProyecto';

const GRUPOS: [GrupoPieza, string][] = [
  ['cuerpo', 'Cuerpo'],
  ['frentes', 'Frentes'],
  ['cajones', 'Cajones'],
  ['fondo', 'Fondo'],
];

const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cambia = (p: Pieza) => p.corte.largo !== p.final.largo || p.corte.ancho !== p.final.ancho;

export function PantallaPiezas() {
  const { proyecto, muebles, configuracion } = useEstado();
  const [alcance, setAlcance] = useState('todos');
  const [grupo, setGrupo] = useState<GrupoPieza | 'todos'>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [elegida, setElegida] = useState<string>();

  if (!proyecto) return <SinProyecto titulo="Lista de piezas" />;

  const visibles = muebles.filter((m) => alcance === 'todos' || m.mueble.id === alcance);
  const piezas = visibles.flatMap((m) => m.resultado.piezas);
  const conAvisos = visibles.filter((m) => m.resultado.avisos.length > 0);
  const filtradas = piezas.filter(
    (p) => (grupo === 'todos' || p.grupo === grupo) && sinTildes(p.nombre).includes(sinTildes(busqueda.trim())),
  );
  const seleccion = filtradas.find((p) => p.id === elegida);
  const materialDe = (p: Pieza) => configuracion.materiales.find((m) => m.id === p.materialId);
  const nombreMueble = (p: Pieza) => muebles.find((m) => m.mueble.id === p.muebleId)?.mueble.nombre;
  const varios = visibles.length > 1;
  // El modelo es de un solo mueble: el de la pieza elegida o el primero que tenga piezas.
  const enModelo = visibles.find((m) => m.mueble.id === seleccion?.muebleId) ?? visibles.find((m) => m.resultado.piezas.length > 0);

  return (
    <>
      <Cabecera
        titulo="Lista de piezas"
        detalle={`La medida de corte es la que se pide al taller: ya descuenta el canto grueso de ${configuracion.parametros.cg} mm.`}
      >
        <BotonPdfTaller />
        <BotonCsv muebles={visibles} nombre={varios ? proyecto.nombre : `${proyecto.nombre} ${visibles[0]?.mueble.nombre ?? ''}`} />
      </Cabecera>

      {muebles.length > 1 && (
        <div className="sm:max-w-xs">
          <CampoLista etiqueta="Mostrar" valor={alcance} alCambiar={setAlcance}>
            <option value="todos">Todo el proyecto ({plural(muebles.length, 'mueble')})</option>
            {muebles.map(({ mueble }) => <option key={mueble.id} value={mueble.id}>{mueble.nombre || 'Sin nombre'}</option>)}
          </CampoLista>
        </div>
      )}

      <ListaIncompleta muebles={visibles} falta="sus piezas no aparecen" />
      {conAvisos.map(({ mueble, resultado }) => (
        <section key={mueble.id} aria-label={`Avisos de ${mueble.nombre}`} className="flex flex-col gap-1">
          {varios && <h2 className="text-etiqueta">{mueble.nombre}</h2>}
          <Avisos avisos={resultado.avisos} />
        </section>
      ))}

      {piezas.length === 0 ? (
        <p className="panel p-4">
          {muebles.length === 0 ? 'Este proyecto todavía no tiene muebles.' : 'No hay piezas para mostrar.'}{' '}
          <a href="#configurar" className="font-semibold text-acento underline underline-offset-2">Ir a Configurar mueble</a>
        </p>
      ) : (
        <>
          <section aria-label="Totales" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra etiqueta="Total de piezas" valor={String(contar(piezas))} detalle={plural(piezas.length, 'tipo')} />
            {areaPorMaterial(piezas).map(({ clave, materialId, espesor, area, unidades }) => {
              const m = configuracion.materiales.find((x) => x.id === materialId);
              return (
                <Cifra key={clave} etiqueta={`${m?.nombre} ${m?.color} ${espesor} mm`} valor={`${unidades} u.`} detalle={`${area.toFixed(2)} m²`} />
              );
            })}
          </section>

          <section aria-label="Filtros" className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Filtrar por grupo" className="flex flex-wrap gap-1">
              {([['todos', 'Todas'], ...GRUPOS] as const).map(([clave, nombre]) => {
                const cuantas = clave === 'todos' ? piezas.length : piezas.filter((p) => p.grupo === clave).length;
                if (!cuantas && grupo !== clave) return null;
                return (
                  <button
                    key={clave}
                    type="button"
                    aria-pressed={grupo === clave}
                    onClick={() => setGrupo(clave)}
                    className={`min-h-9 rounded-sm border px-3 text-etiqueta-chica ${
                      grupo === clave ? 'border-primario bg-primario text-sobre-primario' : 'border-linea bg-papel text-tinta-2 hover:text-tinta'
                    }`}
                  >
                    {nombre} ({cuantas})
                  </button>
                );
              })}
            </div>
            <label className="relative flex w-full items-center sm:w-64">
              <span className="sr-only">Buscar pieza</span>
              <Icono nombre="search" className="pointer-events-none absolute left-3 size-[18px] text-tinta-2" />
              <input type="search" placeholder="Buscar pieza…" className="campo texto pl-10" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </label>
          </section>

          {filtradas.length === 0 ? (
            <p className="panel p-4">Ninguna pieza coincide con el filtro.</p>
          ) : (
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="panel hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-linea bg-papel-2 text-etiqueta-chica text-tinta-2">
                    <tr>
                      <th className="px-3 py-2">Pieza</th>
                      <th className="px-2 py-2 text-right">Cant.</th>
                      <th className="px-3 py-2 text-right">Medida final</th>
                      <th className="px-3 py-2 text-right">Medida de corte</th>
                      <th className="px-2 py-2 text-right">Esp.</th>
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2">Cantos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-linea">
                    {filtradas.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => setElegida(p.id)}
                        className={`cursor-pointer transition-colors ${p.id === seleccion?.id ? 'bg-acento-suave' : 'hover:bg-papel-2'}`}
                      >
                        <td className="px-3 py-2">
                          <button type="button" aria-pressed={p.id === seleccion?.id} className="rounded-sm text-left font-semibold">{p.nombre}</button>
                          {varios && <span className="block text-chico text-tinta-2">{nombreMueble(p)}</span>}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-cifra-chica tabular-nums">{p.cantidad}</td>
                        <td className="px-3 py-2 text-right font-mono text-cifra-chica whitespace-nowrap text-tinta-2 tabular-nums">{medida(p.final)}</td>
                        <td className={`px-3 py-2 text-right font-mono text-cifra-chica font-semibold whitespace-nowrap tabular-nums ${cambia(p) ? 'text-acento' : ''}`}>
                          {medida(p.corte)}
                        </td>
                        <td className="px-2 py-2 text-right font-mono text-cifra-chica whitespace-nowrap text-tinta-2 tabular-nums">{p.final.espesor} mm</td>
                        <td className="px-3 py-2 text-chico">{materialDe(p)?.nombre} {materialDe(p)?.color}</td>
                        <td className="px-3 py-2 font-mono text-cifra-chica text-tinta-2">{describirCantos(p.cantos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* En celular, cada pieza es una tarjeta */}
              <ul className="flex flex-col gap-2 md:hidden">
                {filtradas.map((p) => (
                  <li key={p.id} className={`panel flex flex-col gap-2 p-3 ${p.id === seleccion?.id ? 'border-acento bg-acento-suave' : ''}`}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-titulo text-titulo">
                        <button type="button" aria-pressed={p.id === seleccion?.id} className="min-h-8 rounded-sm text-left" onClick={() => setElegida(p.id)}>{p.nombre}</button>
                      </h3>
                      <span className="shrink-0 rounded-xs bg-acento-suave px-2 py-0.5 font-mono text-cifra-chica text-sobre-acento-suave">{plural(p.cantidad, 'unidad', 'unidades')}</span>
                    </div>
                    {varios && <p className="text-chico text-tinta-2">{nombreMueble(p)}</p>}
                    <Detalle pieza={p} material={materialDe(p)} />
                  </li>
                ))}
              </ul>

              {/* En celular, el modelo va antes que la lista */}
              <div className="order-first flex min-w-0 flex-col gap-3 xl:sticky xl:top-6 xl:order-none">
              {enModelo && varios && <p className="text-etiqueta">{enModelo.mueble.nombre}</p>}
              {enModelo && <Visor key={enModelo.mueble.id} actual={enModelo} elegida={seleccion?.id} alElegir={setElegida} />}
              <aside className="panel hidden p-4 xl:block" aria-label="Pieza elegida" aria-live="polite">
                {seleccion ? (
                  <div className="flex flex-col gap-3">
                    <h2 className="flex items-center justify-between gap-2 border-b border-linea pb-2 font-titulo text-titulo">
                      {seleccion.nombre}
                      <span className="rounded-xs bg-acento-suave px-2 py-1 font-mono text-cifra-chica text-sobre-acento-suave">{plural(seleccion.cantidad, 'unidad', 'unidades')}</span>
                    </h2>
                    <Detalle pieza={seleccion} material={materialDe(seleccion)} />
                  </div>
                ) : (
                  <p className="text-chico text-tinta-2">Elige una pieza de la tabla para ver su detalle y ubicarla en el modelo.</p>
                )}
              </aside>
              </div>
            </div>
          )}
          <p className="text-chico text-tinta-2">
            Cantos: <strong>G</strong> es grueso ({configuracion.parametros.cg} mm) y se descuenta del corte; <strong>D</strong> es delgado (
            {configuracion.parametros.cd} mm) y no se descuenta. Las cantidades ya incluyen todos los muebles iguales.
          </p>
        </>
      )}
    </>
  );
}

const Detalle = ({ pieza, material }: { pieza: Pieza; material?: Material }) => (
  <dl className="grid grid-cols-2 gap-x-3 gap-y-2 [&_dt]:text-etiqueta-chica [&_dt]:text-tinta-2">
    <div>
      <dt>Medida de corte</dt>
      <dd className={`font-mono font-semibold tabular-nums ${cambia(pieza) ? 'text-acento' : ''}`}>{medida(pieza.corte)}</dd>
    </div>
    <div>
      <dt>Medida final</dt>
      <dd className="font-mono tabular-nums">{medida(pieza.final)}</dd>
    </div>
    <div>
      <dt>Material</dt>
      <dd className="text-chico">{material?.nombre} {material?.color} {pieza.final.espesor} mm</dd>
    </div>
    <div>
      <dt>Cantos</dt>
      <dd className="text-chico">{describirCantos(pieza.cantos)}</dd>
    </div>
    {!pieza.puedeGirar && material?.plancha && <p className="col-span-2 text-chico text-tinta-2">Con veta: el largo sigue el largo de la plancha.</p>}
  </dl>
);

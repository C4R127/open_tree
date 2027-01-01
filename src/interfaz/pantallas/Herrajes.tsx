import { generarCsvCompra } from '../../exportar/csv';
import { metrosDeCanto } from '../../motor/cantos';
import { herrajesDelProyecto } from '../../costos/herrajes';
import { bisagrasDePuerta } from '../../motor/herrajes';
import { BotonPdfTaller } from '../componentes/BotonPdf';
import { CampoNumero, Segmentos } from '../componentes/campos';
import { Icono } from '../componentes/Icono';
import { ListaIncompleta, tieneError } from '../componentes/ListaIncompleta';
import { Cabecera, Cifra, Marca } from '../componentes/marco';
import { descargar, nombreArchivo } from '../descargar';
import { useEstado } from '../estado';
import { medida, metros, plural } from '../../textos';
import { SinProyecto } from './SinProyecto';

export function PantallaHerrajes() {
  const { proyecto, muebles, configuracion, cambiarHerraje, restablecerHerrajes, cambiarCantos } = useEstado();
  if (!proyecto) return <SinProyecto titulo="Herrajes y cantos" />;

  const { parametros: p } = configuracion;
  const cantos = metrosDeCanto(muebles.flatMap((m) => m.resultado.piezas), configuracion);
  const herrajes = herrajesDelProyecto(proyecto, muebles);
  const hayCambios = herrajes.some((h) => h.cantidad !== h.sugerida);

  const compra = (canto: 'grueso' | 'delgado') => cantos.filter((c) => c.canto === canto).reduce((s, c) => s + c.compra, 0);
  const cuantos = (prefijo: string) => herrajes.filter((h) => h.id.startsWith(prefijo)).reduce((s, h) => s + h.cantidad, 0);
  const modos = new Set(muebles.filter((m) => m.mueble.tipo !== 'mesa').map((m) => m.mueble.opciones.cantos));
  const conPuertas = muebles.flatMap(({ mueble, resultado }) => {
    const puerta = resultado.piezas.find((x) => x.nombre === 'Puerta');
    return puerta ? [{ mueble, puerta }] : [];
  });

  return (
    <>
      <Cabecera
        titulo="Herrajes y cantos"
        marca={<Marca>Lista de compra</Marca>}
        detalle="Suma todos los muebles del proyecto. Las cantidades de herrajes son sugeridas y puedes cambiarlas."
      >
        <BotonPdfTaller />
        <button
          type="button"
          className="boton boton-primario"
          disabled={muebles.some(tieneError) || (!cantos.length && !herrajes.length)}
          onClick={() =>
            descargar(
              `${nombreArchivo(proyecto.nombre)}-compra.csv`,
              generarCsvCompra(cantos, herrajes.filter((h) => h.cantidad > 0)),
              'text/csv;charset=utf-8',
            )
          }
        >
          <Icono nombre="download" /> Exportar lista
        </button>
      </Cabecera>

      <ListaIncompleta muebles={muebles} falta="sus cantos y herrajes no se suman" />

      {!cantos.length && !herrajes.length ? (
        <p className="panel p-4">
          {muebles.length ? 'Los muebles de este proyecto no llevan cantos ni herrajes.' : 'Este proyecto todavía no tiene muebles.'}{' '}
          <a href="#configurar" className="font-semibold text-acento underline underline-offset-2">Ir a Configurar mueble</a>
        </p>
      ) : (
        <>
          <section aria-label="Totales" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra etiqueta={`Canto grueso (${p.cg} mm)`} valor={metros(compra('grueso'))} detalle={`incluye ${p.despunte} %`} />
            <Cifra etiqueta={`Canto delgado (${p.cd} mm)`} valor={metros(compra('delgado'))} detalle={`incluye ${p.despunte} %`} />
            <Cifra etiqueta="Bisagras" valor={`${cuantos('bisagra')} u.`} />
            <Cifra etiqueta="Correderas" valor={plural(cuantos('corredera-'), 'par', 'pares')} />
          </section>

          {modos.size > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-titulo text-seccion">Tapacantos por espesor y color</h2>
                  <p className="text-chico text-tinta-2">
                    {modos.size > 1
                      ? 'Hay muebles con modos distintos. Elige uno para aplicarlo a todos.'
                      : 'El modo se aplica a todos los muebles del proyecto.'}
                  </p>
                </div>
                <Segmentos
                  etiqueta="Modo de tapacantos"
                  valor={modos.size === 1 ? [...modos][0]! : ('' as 'visibles')}
                  opciones={[['visibles', 'Solo visibles'], ['todos', 'Todos los cantos']]}
                  alCambiar={cambiarCantos}
                />
              </div>
              {cantos.length === 0 ? (
                <p className="panel p-4">Los materiales elegidos no llevan canto.</p>
              ) : (
                <div className="panel overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead className="border-b border-linea bg-papel-2 text-etiqueta-chica text-tinta-2">
                      <tr>
                        <th className="px-3 py-2">Canto</th>
                        <th className="px-3 py-2">Color</th>
                        <th className="px-3 py-2 text-right">Netos</th>
                        <th className="hidden px-3 py-2 text-right sm:table-cell">+{p.despunte} % despunte</th>
                        <th className="px-3 py-2 text-right">A comprar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-linea">
                      {cantos.map((c) => (
                        <tr key={`${c.canto}${c.color}`}>
                          <td className="px-3 py-2 font-semibold">
                            {c.canto === 'grueso' ? 'Grueso' : 'Delgado'}
                            <span className="block text-chico font-normal text-tinta-2">{c.espesor} mm</span>
                          </td>
                          <td className="px-3 py-2 text-chico">{c.color}</td>
                          <td className="px-3 py-2 text-right font-mono text-cifra-chica whitespace-nowrap tabular-nums">{metros(c.netos)}</td>
                          <td className="hidden px-3 py-2 text-right font-mono text-cifra-chica whitespace-nowrap text-tinta-2 tabular-nums sm:table-cell">{metros(c.compra - c.netos)}</td>
                          <td className="px-3 py-2 text-right font-mono text-cifra whitespace-nowrap text-acento tabular-nums">{metros(c.compra)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {herrajes.length > 0 && (
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
              <section className="flex min-w-0 flex-col gap-3">
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                  <h2 className="font-titulo text-seccion">Lista de herrajes</h2>
                  {hayCambios && (
                    <button type="button" className="boton" onClick={restablecerHerrajes}>
                      <Icono nombre="restart_alt" /> Volver a las sugeridas
                    </button>
                  )}
                </div>
                <div className="panel">
                  <table className="w-full border-collapse text-left">
                    <thead className="border-b border-linea bg-papel-2 text-etiqueta-chica text-tinta-2">
                      <tr>
                        <th className="px-3 py-2">Herraje</th>
                        <th className="px-2 py-2 text-right">Sugerida</th>
                        <th className="w-32 px-3 py-2 text-right sm:w-36">Cantidad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-linea">
                      {herrajes.map((h) => (
                        <tr key={h.id} className={h.cantidad !== h.sugerida ? 'bg-acento-suave' : ''}>
                          <td className="px-3 py-2">
                            <span className="font-semibold">{h.nombre}</span>
                            <span className="block text-chico text-tinta-2">{h.detalle}</span>
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-cifra-chica whitespace-nowrap text-tinta-2 tabular-nums">{h.sugerida}</td>
                          <td className="px-3 py-2">
                            <CampoNumero
                              etiqueta={`Cantidad de ${h.nombre.toLowerCase()}, ${h.detalle}`}
                              etiquetaOculta
                              unidad={h.unidad}
                              entero
                              soloValidos
                              esValido={(v) => Number.isInteger(v) && v >= 0}
                              valor={h.cantidad}
                              alCambiar={(v) => cambiarHerraje(h.id, v === h.sugerida ? undefined : v)}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {conPuertas.length > 0 && (
                <section className="esquinas flex flex-col gap-4 p-4">
                  <div>
                    <h2 className="font-titulo text-titulo">Cálculo de bisagras</h2>
                    <p className="text-chico text-tinta-2">Se calcula por alto y por peso, y se usa el mayor.</p>
                  </div>
                  {conPuertas.map(({ mueble, puerta }) => {
                    const densidad = configuracion.materiales.find((m) => m.id === puerta.materialId)?.densidad ?? null;
                    const b = bisagrasDePuerta(puerta.final, densidad, p);
                    return (
                      <div key={mueble.id} className="flex flex-col gap-1 border-t border-linea pt-3">
                        <h3 className="text-etiqueta">{mueble.nombre || 'Sin nombre'}</h3>
                        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-chico [&_dd]:text-right [&_dd]:font-mono [&_dd]:tabular-nums [&_dt]:text-tinta-2">
                          <dt>Puerta</dt>
                          <dd>{medida(puerta.final)} × {puerta.final.espesor}</dd>
                          <dt>Peso</dt>
                          <dd>{b.peso === null ? 'Sin dato' : `${b.peso.toFixed(2)} kg`}</dd>
                          <dt>Por alto</dt>
                          <dd>{b.porAlto}</dd>
                          <dt>Por peso</dt>
                          <dd>{b.porPeso ?? '–'}</dd>
                          <dt className="font-semibold">Total</dt>
                          <dd className="font-semibold text-acento">{b.total} × {puerta.cantidad} = {b.total * puerta.cantidad}</dd>
                        </dl>
                        {b.peso === null && (
                          <p className="text-chico text-tinta-2">Este material no tiene densidad, así que solo cuenta el alto. Agrégala en Configuración.</p>
                        )}
                      </div>
                    );
                  })}
                </section>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}

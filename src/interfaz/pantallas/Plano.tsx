import { useState } from 'react';
import type { GrupoPlano, Plancha } from '../../corte/optimizador';
import { MAXIMO_PIEZAS } from '../../corte/optimizador';
import { areaUtil } from '../../motor/plancha';
import type { Material } from '../../motor/tipos';
import { BotonCsv } from '../componentes/BotonCsv';
import { BotonPdfTaller } from '../componentes/BotonPdf';
import { DibujoPlancha } from '../componentes/DibujoPlancha';
import { ListaIncompleta } from '../componentes/ListaIncompleta';
import { Cabecera, Cifra, Marca } from '../componentes/marco';
import { useEstado } from '../estado';
import { medida, plural } from '../../textos';
import { SinProyecto } from './SinProyecto';

const nombreGrupo = (g: GrupoPlano, m?: Material) => `${m?.nombre} ${m?.color} ${g.espesor} mm`;
const porciento = (n: number) => `${n.toFixed(1)} %`;
const usoDe = ({ piezas }: Plancha, { largo, ancho }: { largo: number; ancho: number }) =>
  (piezas.reduce((s, p) => s + p.largo * p.ancho, 0) / (largo * ancho)) * 100;

const claseBoton = (activo: boolean) =>
  `min-h-9 rounded-sm border px-3 text-etiqueta-chica ${
    activo ? 'border-primario bg-primario text-sobre-primario' : 'border-linea bg-papel text-tinta-2 hover:text-tinta'
  }`;

export function PantallaPlano() {
  const { proyecto, muebles, configuracion, plano, calculando } = useEstado();
  const [materialId, setMaterialId] = useState<string>();
  const [indice, setIndice] = useState(0);
  const [elegida, setElegida] = useState<string>();
  if (!proyecto) return <SinProyecto titulo="Plano de corte" />;

  const { parametros: p, materiales } = configuracion;
  const materialDe = (g: GrupoPlano) => materiales.find((m) => m.id === g.materialId);
  const grupo = plano.grupos.find((g) => g.materialId === materialId) ?? plano.grupos[0];
  const material = grupo && materialDe(grupo);
  const numero = Math.min(indice, (grupo?.planchas.length ?? 1) - 1);
  const plancha = grupo?.planchas[numero];
  const pieza = plancha?.piezas.find((x) => x.id === elegida);
  const utiles = plancha?.retazos.filter((r) => r.util) ?? [];
  const retazosUtiles = plano.grupos.flatMap((g) => g.planchas.flatMap((x) => x.retazos)).filter((r) => r.util).length;

  return (
    <>
      <Cabecera
        titulo="Plano de corte"
        marca={<Marca>Disco {p.disco} mm</Marca>}
        detalle={`Junta todos los muebles del proyecto. Cortes de lado a lado, con refilado de ${p.refilado} mm por borde.`}
      >
        <BotonPdfTaller />
        <BotonCsv muebles={muebles} nombre={proyecto.nombre} />
      </Cabecera>

      <ListaIncompleta muebles={muebles} falta="no entra en el plano" />
      {plano.aMedida > 0 && (
        <p className="text-chico text-tinta-2">
          {plural(plano.aMedida, 'pieza')} de madera maciza no {plano.aMedida === 1 ? 'aparece' : 'aparecen'} aquí: se {plano.aMedida === 1 ? 'pide' : 'piden'} a medida.
        </p>
      )}

      {!grupo || !material?.plancha ? (
        <p className="panel p-4">
          {calculando ? 'Calculando el plano…' : 'No hay piezas de tablero para cortar.'}{' '}
          {!calculando && <a href="#configurar" className="font-semibold text-acento underline underline-offset-2">Ir a Configurar mueble</a>}
        </p>
      ) : (
        <div aria-busy={calculando} className={`flex flex-col gap-4 transition-opacity ${calculando ? 'opacity-60' : ''}`}>
          <section aria-label="Totales" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {plano.grupos.map((g) => (
              <Cifra
                key={g.materialId}
                etiqueta={nombreGrupo(g, materialDe(g))}
                valor={g.demasiadas ? '–' : plural(g.planchas.length, 'plancha')}
                detalle={g.demasiadas ? 'sin calcular' : `${porciento(g.aprovechamiento)} usado`}
              />
            ))}
            <Cifra etiqueta="Retazos útiles" valor={String(retazosUtiles)} detalle={`desde ${p.retazoMin} × ${p.retazoMin} mm`} />
          </section>

          {plano.grupos.length > 1 && (
            <div role="group" aria-label="Material" className="flex flex-wrap gap-1">
              {plano.grupos.map((g) => (
                <button
                  key={g.materialId}
                  type="button"
                  aria-pressed={g === grupo}
                  className={claseBoton(g === grupo)}
                  onClick={() => {
                    setMaterialId(g.materialId);
                    setIndice(0);
                  }}
                >
                  {nombreGrupo(g, materialDe(g))} ({g.planchas.length})
                </button>
              ))}
            </div>
          )}

          {grupo.demasiadas || !plancha ? (
            <p className="panel p-4">
              Hay más de {MAXIMO_PIEZAS} piezas de este material, demasiadas para calcular el plano aquí. Divide el pedido en varios proyectos.
            </p>
          ) : (
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
              <section className="flex min-w-0 flex-col gap-3">
                <div role="group" aria-label="Plancha" className="flex max-h-32 flex-wrap gap-1 overflow-y-auto p-0.5">
                  {grupo.planchas.map((x, i) => (
                    <button key={i} type="button" aria-pressed={i === numero} className={claseBoton(i === numero)} onClick={() => setIndice(i)}>
                      Plancha {i + 1} ({porciento(usoDe(x, material.plancha!))})
                    </button>
                  ))}
                </div>
                <figure className="esquinas flex flex-col gap-3 p-3 sm:p-4">
                  <figcaption className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-chico text-tinta-2">
                    <span className="font-mono text-cifra-chica text-tinta">
                      Plancha {numero + 1} de {grupo.planchas.length} · {medida(material.plancha)} mm
                    </span>
                    <span className="flex items-center gap-3">
                      <Muestra clase="bg-papel border-tinta">Pieza</Muestra>
                      <Muestra clase="bg-linea border-linea">Retazo útil</Muestra>
                      <Muestra clase="bg-papel-2 border-linea">Sobrante</Muestra>
                    </span>
                  </figcaption>
                  <DibujoPlancha
                    plancha={plancha}
                    tamano={material.plancha}
                    refilado={p.refilado}
                    elegida={pieza?.id}
                    alElegir={setElegida}
                    descripcion={`Plancha ${numero + 1} con ${plural(plancha.piezas.length, 'pieza')}. El detalle está en la lista.`}
                  />
                  <p className="text-chico text-tinta-2">
                    Área útil de {medida(areaUtil(material, p))} mm.{' '}
                    {material.conVeta ? 'La veta corre de izquierda a derecha y las piezas no se giran.' : 'Sin veta: las piezas pueden girarse.'}{' '}
                    Toca una pieza para ver su nombre y medida.
                  </p>
                </figure>
              </section>

              <aside className="flex min-w-0 flex-col gap-3">
                {pieza && (
                  <section aria-label="Pieza elegida" aria-live="polite" className="panel flex flex-col gap-2 p-3">
                    <h2 className="border-b border-linea pb-2 font-titulo text-titulo">
                      {pieza.nombre} <span className="block text-chico font-normal text-tinta-2">{pieza.mueble}</span>
                    </h2>
                    <dl className="grid grid-cols-2 gap-2 [&_dd]:font-mono [&_dd]:text-cifra-chica [&_dt]:text-etiqueta-chica [&_dt]:text-tinta-2">
                      <div><dt>Medida de corte</dt><dd>{medida(pieza.corte)}</dd></div>
                      <div><dt>Desde la esquina</dt><dd>{pieza.x.toFixed(1)}, {pieza.y.toFixed(1)}</dd></div>
                    </dl>
                    {pieza.girada && <p className="text-chico text-tinta-2">Va girada en la plancha.</p>}
                  </section>
                )}
                <section className="panel overflow-hidden">
                  <h2 className="flex justify-between border-b border-linea bg-papel-2 px-3 py-2 text-etiqueta">
                    Piezas en esta plancha <span className="font-mono text-cifra-chica">{plancha.piezas.length}</span>
                  </h2>
                  <ul className="max-h-96 divide-y divide-linea overflow-y-auto">
                    {plancha.piezas.map((x) => (
                      <li key={x.id}>
                        <button
                          type="button"
                          aria-pressed={x.id === pieza?.id}
                          onClick={() => setElegida(x.id)}
                          className={`flex min-h-9 w-full items-center justify-between gap-3 px-3 py-1 text-left text-chico -outline-offset-2 ${
                            x.id === pieza?.id ? 'bg-acento-suave' : 'hover:bg-papel-2'
                          }`}
                        >
                          <span className="font-semibold">{x.nombre}</span>
                          <span className="font-mono text-cifra-chica whitespace-nowrap tabular-nums">{medida(x.corte)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="panel overflow-hidden">
                  <h2 className="flex justify-between border-b border-linea bg-papel-2 px-3 py-2 text-etiqueta">
                    Retazos útiles <span className="font-mono text-cifra-chica">{utiles.length}</span>
                  </h2>
                  {utiles.length ? (
                    <ul className="divide-y divide-linea">
                      {utiles.map((r) => (
                        <li key={`${r.x},${r.y}`} className="px-3 py-2 font-mono text-cifra-chica tabular-nums">
                          {Math.floor(r.largo * 10 + 1e-6) / 10} × {Math.floor(r.ancho * 10 + 1e-6) / 10} mm
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-2 text-chico text-tinta-2">Ninguno de al menos {p.retazoMin} × {p.retazoMin} mm.</p>
                  )}
                </section>
              </aside>
            </div>
          )}
          <p className="text-chico text-tinta-2">
            Es un método aproximado: da un buen plano, pero no garantiza que sea el mejor posible. Aprovechamiento es el área de las piezas sobre el área total de las planchas.
          </p>
        </div>
      )}
    </>
  );
}

const Muestra = ({ clase, children }: { clase: string; children: string }) => (
  <span className="flex items-center gap-1"><span aria-hidden="true" className={`size-3 border ${clase}`} />{children}</span>
);

import { useState } from 'react';
import { MARGEN_MAXIMO } from '../../catalogo/precios';
import { calcularCotizacion, dinero, paraCliente, textoParaCopiar, type VistaCliente } from '../../costos/cotizacion';
import type { Comercial } from '../../motor/tipos';
import { BotonPdf } from '../componentes/BotonPdf';
import { CampoNumero, CampoTexto, Segmentos } from '../componentes/campos';
import { Icono } from '../componentes/Icono';
import { ListaIncompleta, tieneError } from '../componentes/ListaIncompleta';
import { Cabecera, Cifra } from '../componentes/marco';
import { useEstado } from '../estado';
import { SinProyecto } from './SinProyecto';

const desdeCero = (v: number) => v >= 0;
export const esMargen = (v: number) => v >= 0 && v <= MARGEN_MAXIMO;

/** Importes del proyecto que se escriben directamente, con su campo guardado. */
const IMPORTES = { corte: 'corte', 'mano-obra': 'manoObra', otros: 'otros' } as const;

export function PantallaCotizacion() {
  const { proyecto, muebles, plano, calculando, configuracion, cambiarCotizacion } = useEstado();
  if (!proyecto) return <SinProyecto titulo="Cotización" />;
  if (!muebles.length) {
    return (
      <>
        <Cabecera titulo="Cotización" detalle="Este proyecto todavía no tiene muebles." />
        <p><a href="#configurar" className="boton boton-primario">Ir a Configurar mueble</a></p>
      </>
    );
  }

  const datos = proyecto.cotizacion;
  const q = calcularCotizacion({ proyecto, muebles, plano, configuracion });
  const { comercial } = q;
  const $ = (valor: number) => dinero(comercial.moneda, valor);
  const vista = paraCliente({ proyecto, muebles, cotizacion: q, configuracion, fecha: new Date() });
  const sinPlano = comercial.cobro === 'plancha' && plano.grupos.some((g) => g.demasiadas);
  const motivo = muebles.some(tieneError)
    ? 'Corrige los errores para crear el PDF'
    : calculando
      ? 'Calculando el plano'
      : sinPlano
        ? 'Falta el plano de corte de un material'
        : undefined;

  const ajustar = (cambios: Partial<Comercial>) => cambiarCotizacion({ ajustes: { ...datos.ajustes, ...cambios } });
  const cambiarPrecio = (clave: string, precio: number, base: number) => {
    const { [clave]: _, ...otros } = datos.precios;
    cambiarCotizacion({ precios: precio === base ? otros : { ...otros, [clave]: precio } });
  };
  const hayCambios = Object.keys(datos.precios).length > 0 || Object.keys(datos.ajustes).length > 0;

  return (
    <>
      <Cabecera titulo="Cotización" detalle="Costos internos del proyecto completo y lo que recibe el cliente.">
        <BotonPdf
          texto="PDF para el cliente"
          archivo={`${proyecto.nombre} cotizacion`}
          principal
          motivo={motivo}
          crear={async () => (await import('../../exportar/pdf/cliente')).pdfCliente(vista)}
        />
      </Cabecera>

      <ListaIncompleta muebles={muebles} falta="no entra en la cotización" />
      {sinPlano && (
        <p role="alert" className="rounded-sm border border-error bg-error-suave px-3 py-2 text-sobre-error-suave">
          Un material tiene demasiadas piezas y no se sabe cuántas planchas usa. Cobra por área usada o divide el proyecto.
        </p>
      )}
      {q.sinPrecio.length > 0 && (
        <p className="flex gap-2 rounded-sm border border-aviso bg-aviso-suave px-3 py-2 text-chico text-sobre-aviso-suave">
          <Icono nombre="warning" />
          <span>
            El total está incompleto. Falta el precio de: {q.sinPrecio.join(', ')}.{' '}
            <a href="#configuracion" className="font-semibold underline underline-offset-2">Cargar precios en Configuración</a>
          </span>
        </p>
      )}

      <section aria-label="Totales" aria-busy={calculando} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra etiqueta="Costo" valor={$(q.costo)} detalle="interno" />
        <Cifra etiqueta={`Utilidad (${comercial.margen} %)`} valor={$(q.utilidad)} detalle="sobre la venta" />
        <Cifra etiqueta="Subtotal" valor={$(q.subtotal)} detalle="sin impuesto" />
        <Cifra etiqueta="Total para el cliente" valor={$(q.total)} detalle={`impuesto ${$(q.impuesto)}`} />
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="panel flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-titulo text-seccion">Cómo se cobra</h2>
              {hayCambios && (
                <button type="button" className="boton" onClick={() => cambiarCotizacion({ precios: {}, ajustes: {} })}>
                  <Icono nombre="restart_alt" /> Volver a Configuración
                </button>
              )}
            </div>
            <Segmentos
              etiqueta="Cobro de tableros"
              valor={comercial.cobro}
              opciones={[['plancha', 'Plancha entera'], ['area', 'Área usada + merma']]}
              alCambiar={(cobro) => ajustar({ cobro })}
            />
            <CamposComerciales valores={comercial} alCambiar={ajustar} />
            <p className="rounded-sm border border-linea bg-papel-2 px-3 py-2 text-chico text-tinta-2">
              El margen se calcula sobre el precio de venta: con {comercial.margen} %, un costo de {$(100)} se vende a{' '}
              {$(100 / (1 - comercial.margen / 100))}. No es lo mismo que sumar {comercial.margen} % al costo.
            </p>
          </section>

          <section className="flex min-w-0 flex-col gap-3">
            <div>
              <h2 className="font-titulo text-seccion">Costos internos</h2>
              <p className="text-chico text-tinta-2">Un precio que cambies aquí vale solo para este proyecto. Los de siempre se cargan en Configuración.</p>
            </div>
            <div className="panel">
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-linea bg-papel-2 text-etiqueta-chica text-tinta-2">
                  <tr>
                    <th className="px-3 py-2">Concepto</th>
                    <th className="hidden px-2 py-2 text-right sm:table-cell">Cantidad</th>
                    <th className="w-32 px-2 py-2 text-right sm:w-36">Precio</th>
                    <th className="px-3 py-2 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linea">
                  {q.conceptos.map((c) => {
                    const importe = IMPORTES[c.clave as keyof typeof IMPORTES];
                    const cantidad = importe ? '' : `${Number(c.cantidad.toFixed(2))} ${c.unidad}`;
                    return (
                      <tr key={c.clave} className={c.precio !== c.precioBase ? 'bg-acento-suave' : ''}>
                        <td className="px-3 py-2">
                          <span className="font-semibold">{c.nombre}</span>
                          <span className="block text-chico text-tinta-2">{c.detalle}</span>
                          <span className="font-mono text-cifra-chica sm:hidden">{cantidad}</span>
                        </td>
                        <td className="hidden px-2 py-2 text-right font-mono text-cifra-chica whitespace-nowrap tabular-nums sm:table-cell">{cantidad}</td>
                        <td className="px-2 py-2">
                          <CampoNumero
                            etiqueta={importe ? `Importe de ${c.nombre.toLowerCase()}` : `Precio de ${c.nombre}, ${c.detalle}`}
                            etiquetaOculta
                            unidad={comercial.moneda}
                            soloValidos
                            esValido={desdeCero}
                            valor={c.precio}
                            alCambiar={(v) => (importe ? cambiarCotizacion({ [importe]: v }) : cambiarPrecio(c.clave, v, c.precioBase))}
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-cifra-chica whitespace-nowrap tabular-nums">{$(c.importe)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-linea">
                  {([['Costo', q.costo], [`Subtotal, con margen de ${comercial.margen} %`, q.subtotal], [`Impuesto, ${comercial.impuesto} %`, q.impuesto], ['Total', q.total]] as const).map(
                    ([nombre, valor]) => (
                      <tr key={nombre} className={nombre === 'Total' ? 'font-semibold text-acento' : 'bg-papel-2'}>
                        <th scope="row" colSpan={2} className="px-3 py-2 text-left font-semibold">{nombre}</th>
                        <td colSpan={2} className={`px-3 py-2 text-right font-mono whitespace-nowrap tabular-nums ${nombre === 'Total' ? 'text-cifra' : 'text-cifra-chica'}`}>{$(valor)}</td>
                      </tr>
                    ),
                  )}
                </tfoot>
              </table>
            </div>
            <p className="text-chico text-tinta-2">Se calcula con todos los decimales y se redondea solo al mostrar: la suma visible puede variar en un céntimo.</p>
          </section>
        </div>

        <section aria-label="Para el cliente" className="esquinas flex min-w-0 flex-col gap-3 p-4 xl:sticky xl:top-6">
          <div>
            <h2 className="font-titulo text-seccion">Para el cliente</h2>
            <p className="text-chico text-tinta-2">Aquí nunca aparecen costos ni margen.</p>
          </div>
          <div className="grid grid-cols-[1fr_110px] gap-3">
            <CampoTexto etiqueta="Cliente" valor={datos.cliente} alCambiar={(cliente) => cambiarCotizacion({ cliente })} />
            <CampoTexto etiqueta="Número" valor={datos.numero} alCambiar={(numero) => cambiarCotizacion({ numero })} />
            <div className="col-span-2 grid grid-cols-2 gap-3">
              <CampoTexto etiqueta="Plazo" valor={comercial.plazo} alCambiar={(plazo) => ajustar({ plazo })} />
              <CampoTexto etiqueta="Vigencia" valor={comercial.vigencia} alCambiar={(vigencia) => ajustar({ vigencia })} />
            </div>
            <div className="col-span-2">
              <CampoTexto etiqueta="Notas" ayuda="Opcional" multilinea valor={datos.notas} alCambiar={(notas) => cambiarCotizacion({ notas })} />
            </div>
          </div>
          <VistaPrevia vista={vista} />
          <BotonCopiar texto={textoParaCopiar(vista)} motivo={motivo} />
          {!configuracion.taller.nombre && (
            <p className="text-chico text-tinta-2">
              Agrega el nombre y el contacto de tu taller en <a href="#configuracion" className="font-semibold text-acento underline underline-offset-2">Configuración</a> para que salgan en la cotización.
            </p>
          )}
        </section>
      </div>
    </>
  );
}

/** Margen, impuesto, merma y moneda. Se usan aquí y, como valores iniciales, en Configuración. */
export const CamposComerciales = ({ valores, alCambiar }: { valores: Comercial; alCambiar: (cambios: Partial<Comercial>) => void }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    <CampoNumero etiqueta="Margen" unidad="%" soloValidos esValido={esMargen} valor={valores.margen} alCambiar={(margen) => alCambiar({ margen })} />
    <CampoNumero etiqueta="Impuesto" unidad="%" soloValidos esValido={desdeCero} valor={valores.impuesto} alCambiar={(impuesto) => alCambiar({ impuesto })} />
    <CampoNumero etiqueta="Merma" unidad="%" soloValidos esValido={desdeCero} valor={valores.merma} alCambiar={(merma) => alCambiar({ merma })} />
    <CampoTexto etiqueta="Moneda" valor={valores.moneda} alCambiar={(moneda) => alCambiar({ moneda })} />
  </div>
);

const VistaPrevia = ({ vista: v }: { vista: VistaCliente }) => (
  <article aria-label="Vista previa" className="panel flex flex-col gap-3 p-3 text-chico">
    <header className="border-b border-linea pb-2">
      {v.taller.nombre && <p className="font-semibold">{v.taller.nombre}</p>}
      <p className="flex justify-between gap-3">
        <span className="font-titulo text-titulo">Cotización{v.numero && ` N.º ${v.numero}`}</span>
        <span className="font-mono text-cifra-chica">{v.fecha}</span>
      </p>
      {v.cliente && <p className="break-words">{v.cliente}</p>}
    </header>
    <ul className="flex flex-col gap-2">
      {v.muebles.map((m, i) => (
        <li key={i}>
          <strong>{m.cantidad > 1 && `${m.cantidad} × `}{m.nombre}</strong>
          <span className="block">{m.descripcion}</span>
          <span className="block font-mono text-cifra-chica">{m.medidas}</span>
          <span className="block text-tinta-2">{m.material}</span>
        </li>
      ))}
    </ul>
    {v.notas && <p className="break-words whitespace-pre-line">{v.notas}</p>}
    <dl className="grid grid-cols-[1fr_auto] gap-1 border-t border-linea pt-2 [&_dd]:text-right [&_dd]:font-mono">
      <dt>Subtotal</dt><dd>{dinero(v.moneda, v.subtotal)}</dd>
      <dt>Impuesto ({v.tasa} %)</dt><dd>{dinero(v.moneda, v.impuesto)}</dd>
      <dt className="font-titulo text-titulo">Total</dt><dd className="text-cifra text-acento">{dinero(v.moneda, v.total)}</dd>
    </dl>
    <p className="border-t border-linea pt-2 text-tinta-2">Plazo: {v.plazo} · Vigencia: {v.vigencia}</p>
  </article>
);

function BotonCopiar({ texto, motivo }: { texto: string; motivo?: string }) {
  const [aviso, setAviso] = useState('');
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        className="boton"
        disabled={motivo !== undefined}
        title={motivo}
        onClick={() =>
          // En páginas sin conexión segura el portapapeles no existe.
          Promise.resolve(navigator.clipboard?.writeText(texto) ?? Promise.reject(new Error('sin portapapeles'))).then(
            () => setAviso('Copiado. Ya puedes pegarlo en el chat.'),
            () => setAviso('Este navegador no permite copiar. Usa el PDF.'),
          )
        }
      >
        <Icono nombre="content_copy" /> Copiar resumen para WhatsApp
      </button>
      <span role="status" className="text-chico text-tinta-2">{aviso}</span>
    </div>
  );
}

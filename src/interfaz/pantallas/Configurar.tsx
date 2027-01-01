import { useState } from 'react';
import { esDeCocina, MUEBLES, partesQueUsa, tieneCajones } from '../../catalogo/muebles';
import { esCantidadValida } from '../../motor/numeros';
import { metrosDeCanto } from '../../motor/cantos';
import type { Mueble, Opciones } from '../../motor/tipos';
import { cambiarTipo } from '../../proyecto';
import { OpcionesMueble, resumenOpciones, TITULO_OPCIONES } from '../componentes/OpcionesMueble';
import { BotonCsv } from '../componentes/BotonCsv';
import { CampoLista, CampoMaterial, CampoNumero, CampoTexto, Casilla, Segmentos } from '../componentes/campos';
import { DiagramaEjes, type Eje } from '../componentes/DiagramaEjes';
import { Icono } from '../componentes/Icono';
import { Acordeon, Avisos, Cabecera, Cifra, Confirmar, Dialogo, Marca } from '../componentes/marco';
import { TarjetasMueble } from '../componentes/TiposMueble';
import { Visor } from '../../visor3d/Visor';
import type { MuebleCalculado } from '../../costos/herrajes';
import { useEstado } from '../estado';
import { areaPorMaterial, contar, medida, metros, plural } from '../../textos';
import { SinProyecto } from './SinProyecto';

export function PantallaConfigurar() {
  const estado = useEstado();
  const { proyecto, muebles, actual } = estado;
  const [agregando, setAgregando] = useState(false);
  const [borrando, setBorrando] = useState(false);

  if (!proyecto) return <SinProyecto titulo="Configurar mueble" />;
  if (!actual) {
    return (
      <>
        <Cabecera titulo="Elige el primer mueble" detalle={`El proyecto «${proyecto.nombre}» todavía no tiene muebles.`} />
        <TarjetasMueble alElegir={estado.agregarMueble} />
      </>
    );
  }

  const { mueble } = actual;
  return (
    <>
      <Cabecera
        titulo="Configurar mueble"
        marca={<Marca className="text-exito">Recálculo en vivo</Marca>}
        detalle="Todas las medidas van en milímetros (mm) y se actualizan al escribir."
      >
        <button type="button" className="boton" onClick={() => setBorrando(true)}>
          <Icono nombre="delete" /> Eliminar
        </button>
        <button type="button" className="boton" onClick={() => estado.duplicarMueble(mueble)}>
          <Icono nombre="content_copy" /> Duplicar
        </button>
        <BotonCsv muebles={[actual]} nombre={`${proyecto.nombre} ${mueble.nombre}`} />
      </Cabecera>

      <div role="group" aria-label="Muebles del proyecto" className="flex flex-wrap gap-2">
        {muebles.map(({ mueble: m, resultado }) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={m.id === mueble.id}
            onClick={() => estado.elegirMueble(m.id)}
            className={`inline-flex min-h-10 max-w-full items-center gap-2 rounded-sm border px-3 text-etiqueta ${
              m.id === mueble.id ? 'border-primario bg-primario text-sobre-primario' : 'border-linea bg-papel hover:bg-papel-2'
            }`}
          >
            <span className="truncate">{m.nombre || 'Sin nombre'}</span>
            {resultado.avisos.some((a) => a.nivel === 'error') && (
              <>
                <Icono nombre="error" className="size-4" />
                <span className="sr-only">Tiene errores</span>
              </>
            )}
          </button>
        ))}
        <button type="button" className="boton border-dashed" onClick={() => setAgregando(true)}>
          <Icono nombre="add" /> Agregar mueble
        </button>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* La clave reinicia los campos al cambiar de mueble. */}
        <Formulario key={mueble.id} actual={actual} />
        <Resumen key={`resumen-${mueble.id}`} actual={actual} />
      </div>

      {agregando && (
        <Dialogo titulo="Agregar mueble" alCerrar={() => setAgregando(false)}>
          <div className="flex flex-col gap-2">
            {MUEBLES.map(({ tipo, nombre }) => (
              <button
                key={tipo}
                type="button"
                className="boton justify-start"
                onClick={() => {
                  estado.agregarMueble(tipo);
                  setAgregando(false);
                }}
              >
                {nombre}
              </button>
            ))}
            <button type="button" className="boton mt-2" onClick={() => setAgregando(false)}>Cancelar</button>
          </div>
        </Dialogo>
      )}
      {borrando && (
        <Confirmar
          titulo="Eliminar mueble"
          mensaje={`Se eliminará «${mueble.nombre}» de este proyecto. No se puede deshacer.`}
          accion="Eliminar"
          alAceptar={() => estado.borrarMueble(mueble.id)}
          alCerrar={() => setBorrando(false)}
        />
      )}
    </>
  );
}

const desdeUno = (v: number) => esCantidadValida(v, 1);

function Formulario({ actual: { mueble, resultado } }: { actual: MuebleCalculado }) {
  const { cambiarMueble, configuracion } = useEstado();
  const { parametros: p, materiales } = configuracion;
  const [eje, setEje] = useState<Eje>();

  const cambiar = (cambios: Partial<Mueble>) => cambiarMueble({ ...mueble, ...cambios });
  const opcion = (cambios: Partial<Opciones>) => cambiar({ opciones: { ...mueble.opciones, ...cambios } });
  const material = (cambios: Partial<Mueble['materiales']>) => cambiar({ materiales: { ...mueble.materiales, ...cambios } });
  const espesor = (id: string) => materiales.find((m) => m.id === id)?.espesor ?? '–';

  const { opciones, medidas } = mueble;
  const esMesa = mueble.tipo === 'mesa';
  const partes = partesQueUsa(mueble);
  const usaFondo = partes.includes('fondo');
  const usaFrente = partes.includes('frente');
  const { cuerpo: idCuerpo, frente: idFrente, fondo: idFondo } = mueble.materiales;
  const cuerpo = materiales.find((m) => m.id === mueble.materiales.cuerpo);
  const paraHumedad = materiales.find((m) => m.activo && m.tipo === 'tablero' && m.resisteHumedad && m.espesor === cuerpo?.espesor);
  const ver = (v: number) => (Number.isNaN(v) ? '–' : v);
  const exteriores = `${ver(resultado.medidas.largo)} × ${ver(resultado.medidas.alto)} × ${ver(resultado.medidas.ancho)}`;

  const campoMedida = (clave: Eje, etiqueta: string, ayuda: string) => (
    <CampoNumero
      etiqueta={etiqueta}
      ayuda={ayuda}
      unidad="mm"
      miles
      valor={medidas[clave]}
      alCambiar={(valor) => cambiar({ medidas: { ...medidas, [clave]: valor } })}
      alEnfocar={(enfocado) => setEje(enfocado ? clave : undefined)}
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid grid-cols-[1fr_96px] gap-3 sm:grid-cols-[1fr_120px]">
        <CampoTexto etiqueta="Nombre del mueble" valor={mueble.nombre} alCambiar={(nombre) => cambiar({ nombre })} />
        <CampoNumero etiqueta="Cantidad" unidad="u." entero esValido={desdeUno} valor={mueble.cantidad} alCambiar={(cantidad) => cambiar({ cantidad })} />
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="text-etiqueta">Tipo de mueble</h2>
        <div role="group" aria-label="Tipo de mueble" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MUEBLES.map(({ tipo, corto }) => (
            <button
              key={tipo}
              type="button"
              aria-pressed={tipo === mueble.tipo}
              onClick={() => tipo !== mueble.tipo && cambiarMueble(cambiarTipo(mueble, tipo))}
              className={`min-h-10 rounded-sm border px-3 py-1 text-left text-etiqueta transition-colors ${
                tipo === mueble.tipo ? 'border-primario bg-primario text-sobre-primario' : 'border-linea bg-papel hover:bg-papel-2'
              }`}
            >
              {corto}
            </button>
          ))}
        </div>
      </div>

      <Avisos avisos={resultado.avisos} />

      <Acordeon numero="01" titulo="Medidas y holguras" resumen={`${exteriores} mm`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmentos
            etiqueta="Qué mediste"
            valor={mueble.origen}
            opciones={[['mueble', 'Mueble terminado'], ['hueco', 'Hueco de obra']]}
            alCambiar={(origen) => cambiar({ origen })}
          />
          {mueble.origen === 'hueco' && (
            <Casilla etiqueta="Llega al techo" valor={opciones.llegaAlTecho} alCambiar={(llegaAlTecho) => opcion({ llegaAlTecho })} />
          )}
        </div>
        {mueble.origen === 'hueco' && (
          <p className="flex flex-wrap justify-between gap-x-3 rounded-sm border border-linea bg-papel-2 px-3 py-2 text-chico text-tinta-2">
            <span>
              Se descuentan {p.holguraLateral} mm por lado y {opciones.llegaAlTecho ? p.holguraTecho : p.holguraSinTecho} mm arriba.
            </span>
            <span className="font-mono text-tinta">Mueble: {exteriores} mm</span>
          </p>
        )}
        <div className="grid items-start gap-4 md:grid-cols-[1fr_220px]">
          <div className="flex flex-col gap-3">
            {campoMedida('largo', 'Largo (L)', 'Frente, de izquierda a derecha')}
            {campoMedida('alto', 'Alto (H)', mueble.tipo === 'bajo' ? 'Del suelo a la encimera, incluida' : 'Vertical total')}
            {campoMedida('ancho', 'Ancho (A)', 'Profundidad')}
          </div>
          <DiagramaEjes eje={eje} interior={esMesa ? undefined : resultado.datos} />
        </div>
        {mueble.tipo === 'bajo' && (
          <p className="text-chico text-tinta-2">
            Del alto se descuentan {p.tc} mm de encimera y {p.z} mm de zócalo. Se cambian en Configuración.
          </p>
        )}
      </Acordeon>

      <Acordeon
        numero="02"
        titulo="Materiales"
        resumen={`${[idCuerpo, ...(usaFrente ? [idFrente] : []), ...(usaFondo ? [idFondo] : [])].map(espesor).join(' · ')} mm`}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <CampoMaterial etiqueta={esMesa ? 'Madera' : 'Cuerpo'} tipo={esMesa ? 'madera' : 'tablero'} materiales={materiales} valor={mueble.materiales.cuerpo} alCambiar={(id) => material({ cuerpo: id })} />
          {usaFrente && (
            <CampoMaterial etiqueta="Puertas y frentes" tipo="tablero" materiales={materiales} valor={mueble.materiales.frente} alCambiar={(id) => material({ frente: id })} />
          )}
          {usaFondo && (
            <CampoMaterial etiqueta="Fondo" tipo="fondo" materiales={materiales} valor={mueble.materiales.fondo} alCambiar={(id) => material({ fondo: id })} />
          )}
          {!esMesa && (
            <CampoLista
              etiqueta="Tapacantos"
              ayuda={esDeCocina(mueble.tipo) ? 'En cocina conviene en todos' : undefined}
              valor={opciones.cantos}
              alCambiar={(cantos) => opcion({ cantos: cantos as Opciones['cantos'] })}
            >
              <option value="visibles">Solo cantos visibles</option>
              <option value="todos">Todos los cantos, frena la humedad</option>
            </CampoLista>
          )}
          {usaFrente && tieneCajones(mueble) && materiales.find((m) => m.id === idFrente)?.conVeta && (
            <CampoLista
              etiqueta="Veta en frentes de cajón"
              valor={opciones.vetaCajones}
              alCambiar={(vetaCajones) => opcion({ vetaCajones: vetaCajones as Opciones['vetaCajones'] })}
            >
              <option value="horizontal">Horizontal</option>
              <option value="vertical">Vertical</option>
            </CampoLista>
          )}
        </div>
        {esDeCocina(mueble.tipo) && cuerpo && !cuerpo.resisteHumedad && paraHumedad && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-chico text-tinta-2">
            En cocina conviene un tablero resistente a la humedad.
            <button type="button" className="min-h-8 font-semibold text-acento underline underline-offset-2" onClick={() => material({ cuerpo: paraHumedad.id })}>
              Usar {paraHumedad.nombre} en el cuerpo
            </button>
          </p>
        )}
      </Acordeon>

      {!esMesa && (
        <Acordeon numero="03" titulo={TITULO_OPCIONES[mueble.tipo]} resumen={resumenOpciones(mueble)}>
          <OpcionesMueble mueble={mueble} alCambiar={opcion} />
        </Acordeon>
      )}
      {esMesa && (
        <p className="text-chico text-tinta-2">
          Patas de {p.mesaPata} × {p.mesaPata} mm y vuelo de {p.mesaVuelo} mm por lado; se cambian en Configuración. Los faldones van a tope:
          si los unes con espiga, súmales dos veces el largo de la espiga.
        </p>
      )}
    </div>
  );
}

function Resumen({ actual }: { actual: MuebleCalculado }) {
  const { configuracion } = useEstado();
  const { piezas, datos } = actual.resultado;
  const [elegida, setElegida] = useState<string>();
  return (
    <section className="flex min-w-0 flex-col gap-3 xl:sticky xl:top-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-titulo text-titulo">Resumen de corte</h2>
        <a href="#piezas" className="flex min-h-8 items-center gap-1 text-etiqueta-chica text-acento hover:underline">
          Ver todas las piezas <Icono nombre="arrow_forward" className="size-4" />
        </a>
      </div>
      {piezas.length === 0 ? (
        <p className="panel p-4 text-tinta-2">Corrige los errores marcados para ver las piezas.</p>
      ) : (
        <>
          <Visor actual={actual} elegida={elegida} alElegir={setElegida} />
          <div className="grid grid-cols-2 gap-2">
            <Cifra etiqueta="Total de piezas" valor={String(contar(piezas))} detalle={plural(piezas.length, 'tipo')} />
            {datos.corredera && <Cifra etiqueta="Corredera" valor={`${datos.corredera} mm`} detalle="1 par por cajón" />}
            {datos.tubo && <Cifra etiqueta="Tubo de colgar" valor={`${datos.tubo.largo} mm`} detalle={plural(datos.tubo.cantidad, 'unidad', 'unidades')} />}
            {datos.luz && <Cifra etiqueta="Luz entre repisas" valor={`${datos.luz} mm`} />}
            {metrosDeCanto(piezas, configuracion).map((c) => (
              <Cifra key={`${c.canto}${c.color}`} etiqueta={`Canto ${c.canto} ${c.color.toLowerCase()}`} valor={metros(c.compra)} detalle={`+${configuracion.parametros.despunte} %`} />
            ))}
            {areaPorMaterial(piezas).map(({ clave, materialId, espesor, area }) => {
              const m = configuracion.materiales.find((x) => x.id === materialId);
              return <Cifra key={clave} etiqueta={`${m?.nombre} ${espesor} mm`} valor={`${area.toFixed(2)} m²`} detalle={m?.color} />;
            })}
          </div>
          <div className="panel overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-linea bg-papel-2 text-etiqueta-chica text-tinta-2">
                <tr>
                  <th className="px-3 py-2">Pieza</th>
                  <th className="px-2 py-2 text-right">Cant.</th>
                  <th className="px-3 py-2 text-right">Corte (mm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {piezas.map((p) => (
                  <tr key={p.id} onClick={() => setElegida(p.id)} className={`cursor-pointer ${p.id === elegida ? 'bg-acento-suave' : 'hover:bg-papel-2'}`}>
                    <td className="px-3 py-1.5 text-chico">
                      <button type="button" aria-pressed={p.id === elegida} className="rounded-sm text-left">{p.nombre}</button>
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-cifra-chica tabular-nums">{p.cantidad}</td>
                    <td className="px-3 py-1.5 text-right font-mono text-cifra-chica whitespace-nowrap tabular-nums">{medida(p.corte)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

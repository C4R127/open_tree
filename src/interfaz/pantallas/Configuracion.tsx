import { useState } from 'react';
import { MATERIALES_INICIALES } from '../../catalogo/materiales';
import { PARAMETROS_INICIALES } from '../../catalogo/parametros';
import { PRECIOS } from '../../catalogo/precios';
import { esCantidadValida } from '../../motor/numeros';
import type { Material, Parametros } from '../../motor/tipos';
import { nuevoId } from '../../proyecto';
import { CamposComerciales } from './Cotizacion';
import { CampoLista, CampoNumero, CampoTexto, Casilla, nombreMaterial, Segmentos } from '../componentes/campos';
import { Icono } from '../componentes/Icono';
import { Cabecera, Confirmar } from '../componentes/marco';
import { useEstado } from '../estado';

type Fila = [clave: keyof Parametros, etiqueta: string, ayuda?: string, unidad?: string];

const GRUPOS: [titulo: string, filas: Fila[]][] = [
  ['Holguras del hueco', [
    ['holguraLateral', 'Lateral', 'Por lado'],
    ['holguraTecho', 'Arriba, con techo', 'Si llega al techo'],
    ['holguraSinTecho', 'Arriba, sin techo', 'Si no llega'],
  ]],
  ['Construcción', [
    ['z', 'Zócalo o patas', 'z'],
    ['zEstante', 'Zócalo de estante', 'z'],
    ['tc', 'Encimera', 'tc'],
    ['g', 'Entre puertas o frentes', 'g'],
    ['t', 'Entre cuerpo y puerta', 't'],
    ['hc', 'Holgura de corredera', 'hc, por lado'],
  ]],
  ['Cantos y corte', [
    ['cg', 'Canto grueso', 'cg'],
    ['cd', 'Canto delgado', 'cd'],
    ['refilado', 'Refilado de la plancha', 'Por lado'],
    ['disco', 'Espesor del disco', 'Por corte'],
    ['retazoMin', 'Retazo útil', 'Lado mínimo'],
    ['despunte', 'Despunte de canto', 'Compra de más', '%'],
  ]],
  ['Límites para avisar', [
    ['frenteCajonMin', 'Frente de cajón', 'Alto mín.'],
    ['repisaMax18', 'Repisa en 18 mm', 'Largo máx.'],
    ['repisaMax15', 'Repisa en 15 mm', 'Largo máx.'],
    ['puertaAnchoMax', 'Ancho de puerta', 'Máximo'],
    ['puertaAltoMax', 'Alto de puerta', 'Máximo'],
    ['puertaPesoMax', 'Peso de puerta', 'Máximo', 'kg'],
    ['roperoAnchoMin', 'Ancho de ropero', 'Mínimo'],
  ]],
  ['Ropero', [
    ['techo', 'Alto del techo', 'Para armarlo'],
    ['frenteRopero', 'Frente de cajón interior', 'hf'],
    ['corredizaRieles', 'Rieles de corrediza', 'Según el kit'],
    ['corredizaAlto', 'Descuento de alto', 'Según el kit'],
    ['corredizaTraslape', 'Traslape de hojas', 'Según el kit'],
  ]],
  ['Bisagras por puerta', [
    ['bisagra2Alto', '2 bisagras', 'Alto hasta'],
    ['bisagra2Peso', '2 bisagras', 'Peso hasta', 'kg'],
    ['bisagra3Alto', '3 bisagras', 'Alto hasta'],
    ['bisagra3Peso', '3 bisagras', 'Peso hasta', 'kg'],
    ['bisagra4Alto', '4 bisagras', 'Alto hasta'],
    ['bisagra4Peso', '4 bisagras', 'Peso hasta', 'kg'],
  ]],
  ['Herrajes', [
    ['tornillosPorUnion', 'Tornillos', 'Por unión', 'u.'],
    ['jaladorLimite', 'Dos jaladores', 'Frente desde'],
    ['soportesPorRepisa', 'Soportes', 'Por repisa', 'u.'],
    ['soportesPorTubo', 'Soportes', 'Por tubo', 'u.'],
    ['patas', 'Patas', 'Por mueble bajo', 'u.'],
    ['patasLargo', 'Patas si es largo', 'Mueble bajo', 'u.'],
    ['patasLimite', 'Es largo desde', 'Mueble bajo'],
    ['soportesColgar', 'Soportes', 'Por mueble alto', 'u.'],
  ]],
  ['Escritorio y mesa', [
    ['cajoneraLargo', 'Largo de cajonera', 'wc, interior'],
    ['cajoneraAlto', 'Alto de cajonera', 'hj'],
    ['mesaPata', 'Pata de mesa', 's, por lado'],
    ['mesaVuelo', 'Vuelo de la tapa', 'v, por lado'],
    ['mesaFaldonAlto', 'Alto del faldón'],
    ['mesaFaldonEspesor', 'Espesor del faldón'],
  ]],
];

const desdeCero = (v: number) => v >= 0;
const enteroDesdeCero = (v: number) => esCantidadValida(v, 0);
const USOS: Record<Material['tipo'], string> = { tablero: 'Tablero', fondo: 'Fondo', madera: 'Madera' };
const PLANCHA = { largo: 2440, ancho: 2150 };

export function PantallaConfiguracion() {
  const { configuracionBase: configuracion, cambiarConfiguracion } = useEstado();
  const { parametros, materiales, precios, comercial, taller } = configuracion;
  const cambiarComercial = (cambios: Partial<typeof comercial>) => cambiarConfiguracion({ ...configuracion, comercial: { ...comercial, ...cambios } });
  const [abierto, setAbierto] = useState<string>();
  const [restablecer, setRestablecer] = useState<'parametros' | 'materiales'>();

  const cambiarMaterial = (material: Material) =>
    cambiarConfiguracion({ ...configuracion, materiales: materiales.map((m) => (m.id === material.id ? material : m)) });

  const agregar = () => {
    const nuevo: Material = {
      id: nuevoId(), nombre: 'Material nuevo', color: 'Blanco', tipo: 'tablero', espesor: 18,
      plancha: PLANCHA, conVeta: false, admiteCanto: true, resisteHumedad: false, densidad: null, precio: 0, activo: true,
    };
    cambiarConfiguracion({ ...configuracion, materiales: [...materiales, nuevo] });
    setAbierto(nuevo.id);
  };

  return (
    <>
      <Cabecera titulo="Configuración" detalle="Los cambios se aplican al instante a todos tus proyectos. Son valores de partida, no normas: ajústalos a tu taller." />

      <div className="grid items-start gap-3 md:grid-cols-2">
        <section className="panel flex flex-col gap-3 p-4">
          <div>
            <h2 className="font-titulo text-seccion">Tu taller</h2>
            <p className="text-chico text-tinta-2">Sale en la cotización. Se guarda solo en este equipo.</p>
          </div>
          <CampoTexto etiqueta="Nombre del taller" valor={taller.nombre} alCambiar={(nombre) => cambiarConfiguracion({ ...configuracion, taller: { ...taller, nombre } })} />
          <CampoTexto etiqueta="Contacto" ayuda="Teléfono, correo o dirección" valor={taller.contacto} alCambiar={(contacto) => cambiarConfiguracion({ ...configuracion, taller: { ...taller, contacto } })} />
        </section>
        <section className="panel flex flex-col gap-3 p-4">
          <div>
            <h2 className="font-titulo text-seccion">Cotización</h2>
            <p className="text-chico text-tinta-2">Valores iniciales. Cada proyecto puede cambiarlos.</p>
          </div>
          <Segmentos
            etiqueta="Cobro de tableros" valor={comercial.cobro} alCambiar={(cobro) => cambiarComercial({ cobro })}
            opciones={[['plancha', 'Plancha entera'], ['area', 'Área usada + merma']]}
          />
          <CamposComerciales valores={comercial} alCambiar={cambiarComercial} />
          <div className="grid grid-cols-2 gap-3">
            <CampoTexto etiqueta="Plazo" valor={comercial.plazo} alCambiar={(plazo) => cambiarComercial({ plazo })} />
            <CampoTexto etiqueta="Vigencia" valor={comercial.vigencia} alCambiar={(vigencia) => cambiarComercial({ vigencia })} />
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-titulo text-seccion">Precios</h2>
          <p className="text-chico text-tinta-2">Empiezan en cero: carga los de tus proveedores, sin impuesto.</p>
        </div>
        <div className="grid items-start gap-3 md:grid-cols-2">
          <fieldset className="panel p-4">
            <legend className="contents"><span className="font-titulo text-titulo">Materiales</span></legend>
            <div className="mt-3 flex flex-col gap-3">
              {materiales.filter((m) => m.activo).map((m) => (
                <CampoNumero
                  key={m.id} etiqueta={nombreMaterial(m)} ayuda={m.plancha ? 'Por plancha' : 'Por pie tablar'} unidad={comercial.moneda}
                  soloValidos esValido={desdeCero} valor={m.precio} alCambiar={(precio) => cambiarMaterial({ ...m, precio })}
                />
              ))}
            </div>
          </fieldset>
          <fieldset className="panel p-4">
            <legend className="contents"><span className="font-titulo text-titulo">Cantos y herrajes</span></legend>
            <div className="mt-3 flex flex-col gap-3">
              {PRECIOS.map(({ clave, nombre, por }) => (
                <CampoNumero
                  key={clave} etiqueta={nombre} ayuda={`Por ${por}`} unidad={comercial.moneda} soloValidos esValido={desdeCero}
                  valor={precios[clave] ?? 0} alCambiar={(v) => cambiarConfiguracion({ ...configuracion, precios: { ...precios, [clave]: v } })}
                />
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-titulo text-seccion">Parámetros</h2>
          <button type="button" className="boton" onClick={() => setRestablecer('parametros')}>
            <Icono nombre="restart_alt" /> Restablecer parámetros
          </button>
        </div>
        <div className="grid items-start gap-3 md:grid-cols-2">
          {GRUPOS.map(([titulo, filas]) => (
            <fieldset key={titulo} className="panel p-4">
              <legend className="contents"><span className="font-titulo text-titulo">{titulo}</span></legend>
              <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                {filas.map(([clave, etiqueta, ayuda, unidad = 'mm']) => (
                  <CampoNumero
                    key={clave}
                    etiqueta={etiqueta}
                    ayuda={ayuda}
                    unidad={unidad}
                    soloValidos
                    entero={unidad === 'u.'}
                    esValido={unidad === 'u.' ? enteroDesdeCero : desdeCero}
                    valor={parametros[clave]}
                    alCambiar={(valor) => cambiarConfiguracion({ ...configuracion, parametros: { ...parametros, [clave]: valor } })}
                  />
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <p className="text-chico text-tinta-2">Los espesores del cuerpo, los frentes y el fondo salen del material que elijas en cada mueble.</p>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-titulo text-seccion">Materiales</h2>
            <p className="text-chico text-tinta-2">La medida de plancha de aquí es la inicial. En Plano de corte puedes cambiarla para un solo proyecto.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="boton" onClick={() => setRestablecer('materiales')}>
              <Icono nombre="restart_alt" /> Restablecer materiales
            </button>
            <button type="button" className="boton boton-primario" onClick={agregar}>
              <Icono nombre="add" /> Agregar material
            </button>
          </div>
        </div>
        <div className="panel divide-y divide-linea">
          {materiales.map((m) => (
            <details key={m.id} open={abierto === m.id} className="group">
              <summary
                className="flex items-center gap-3 px-4 py-3 hover:bg-papel-2"
                onClick={(e) => {
                  e.preventDefault();
                  setAbierto(abierto === m.id ? undefined : m.id);
                }}
              >
                <span className={`flex-1 ${m.activo ? '' : 'text-tinta-2 line-through'}`}>
                  <span className="font-semibold">{nombreMaterial(m)}</span>
                </span>
                <span className="hidden font-mono text-cifra-chica text-tinta-2 sm:inline">
                  {USOS[m.tipo]} · {m.plancha ? `${m.plancha.largo} × ${m.plancha.ancho}` : 'A medida'}{m.conVeta ? ' · Veta' : ''}
                </span>
                {!m.activo && <span className="font-mono text-cifra-chica">Desactivado</span>}
                <Icono nombre="keyboard_arrow_down" className="size-[18px] text-tinta-2 transition-transform group-open:rotate-180" />
              </summary>
              {abierto === m.id && <EditorMaterial material={m} moneda={comercial.moneda} alCambiar={cambiarMaterial} />}
            </details>
          ))}
        </div>
      </section>

      {restablecer && (
        <Confirmar
          titulo={`Restablecer ${restablecer === 'parametros' ? 'parámetros' : 'materiales'}`}
          mensaje={
            restablecer === 'parametros'
              ? 'Todos los parámetros vuelven a sus valores iniciales y las medidas de tus proyectos se recalculan.'
              : 'Los materiales iniciales vuelven a sus valores de partida y su precio se conserva. Los que agregaste no cambian.'
          }
          accion="Restablecer"
          alCerrar={() => setRestablecer(undefined)}
          alAceptar={() =>
            cambiarConfiguracion(
              restablecer === 'parametros'
                ? { ...configuracion, parametros: PARAMETROS_INICIALES }
                : {
                    ...configuracion,
                    materiales: [
                      ...MATERIALES_INICIALES.map((i) => ({ ...i, precio: materiales.find((m) => m.id === i.id)?.precio ?? 0 })),
                      ...materiales.filter((m) => !MATERIALES_INICIALES.some((i) => i.id === m.id)),
                    ],
                  },
            )
          }
        />
      )}
    </>
  );
}

function EditorMaterial({ material: m, moneda, alCambiar }: { material: Material; moneda: string; alCambiar: (m: Material) => void }) {
  const cambiar = (cambios: Partial<Material>) => alCambiar({ ...m, ...cambios });
  return (
    <div className="flex flex-col gap-3 border-t border-linea bg-fondo p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <CampoTexto etiqueta="Nombre" valor={m.nombre} alCambiar={(nombre) => cambiar({ nombre })} />
        <CampoTexto etiqueta="Color" valor={m.color} alCambiar={(color) => cambiar({ color })} />
        <CampoLista etiqueta="Uso" valor={m.tipo} alCambiar={(valor) => {
            const tipo = valor as Material['tipo'];
            cambiar({ tipo, plancha: tipo === 'madera' ? null : (m.plancha ?? PLANCHA) });
          }}>
          <option value="tablero">Cuerpo y frentes</option>
          <option value="fondo">Fondo</option>
          <option value="madera">Madera maciza, para mesas</option>
        </CampoLista>
        <CampoNumero etiqueta="Espesor" ayuda={m.tipo === 'madera' ? 'De la tapa' : undefined} unidad="mm" soloValidos valor={m.espesor} alCambiar={(espesor) => cambiar({ espesor })} />
        {m.plancha && (
          <>
            <CampoNumero etiqueta="Largo de plancha" ayuda="Sigue la veta" unidad="mm" miles soloValidos valor={m.plancha.largo} alCambiar={(largo) => cambiar({ plancha: { ...m.plancha!, largo } })} />
            <CampoNumero etiqueta="Ancho de plancha" unidad="mm" miles soloValidos valor={m.plancha.ancho} alCambiar={(ancho) => cambiar({ plancha: { ...m.plancha!, ancho } })} />
          </>
        )}
        <CampoNumero
          etiqueta="Densidad"
          ayuda="Opcional"
          unidad="kg/m³"
          valor={m.densidad ?? NaN}
          esValido={(v) => Number.isNaN(v) || v > 0}
          alCambiar={(v) => cambiar({ densidad: v > 0 ? v : null })}
        />
        <CampoNumero etiqueta="Precio" ayuda={m.plancha ? 'Por plancha' : 'Por pie tablar'} unidad={moneda} soloValidos esValido={desdeCero} valor={m.precio} alCambiar={(precio) => cambiar({ precio })} />
      </div>
      <div className="flex flex-wrap gap-x-5">
        <Casilla etiqueta="Tiene veta" valor={m.conVeta} alCambiar={(conVeta) => cambiar({ conVeta })} />
        <Casilla etiqueta="Lleva canto" valor={m.admiteCanto} alCambiar={(admiteCanto) => cambiar({ admiteCanto })} />
        <Casilla etiqueta="Resiste humedad" valor={m.resisteHumedad} alCambiar={(resisteHumedad) => cambiar({ resisteHumedad })} />
        <Casilla etiqueta="Activo" valor={m.activo} alCambiar={(activo) => cambiar({ activo })} />
      </div>
      {m.densidad === null && m.tipo === 'tablero' && (
        <p className="text-chico text-tinta-2">Sin densidad no se puede avisar si una puerta pesa demasiado. Pídela a tu proveedor.</p>
      )}
    </div>
  );
}

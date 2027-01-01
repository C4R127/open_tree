import { useState } from 'react';
import { MATERIALES_INICIALES } from '../../catalogo/materiales';
import { PARAMETROS_INICIALES } from '../../catalogo/parametros';
import { esCantidadValida } from '../../motor/numeros';
import type { Material, Parametros } from '../../motor/tipos';
import { nuevoId } from '../../proyecto';
import { CampoLista, CampoNumero, CampoTexto, Casilla, nombreMaterial } from '../componentes/campos';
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
  const { configuracion, cambiarConfiguracion } = useEstado();
  const { parametros, materiales } = configuracion;
  const [abierto, setAbierto] = useState<string>();
  const [restablecer, setRestablecer] = useState<'parametros' | 'materiales'>();

  const cambiarMaterial = (material: Material) =>
    cambiarConfiguracion({ ...configuracion, materiales: materiales.map((m) => (m.id === material.id ? material : m)) });

  const agregar = () => {
    const nuevo: Material = {
      id: nuevoId(), nombre: 'Material nuevo', color: 'Blanco', tipo: 'tablero', espesor: 18,
      plancha: PLANCHA, conVeta: false, admiteCanto: true, resisteHumedad: false, densidad: null, activo: true,
    };
    cambiarConfiguracion({ ...configuracion, materiales: [...materiales, nuevo] });
    setAbierto(nuevo.id);
  };

  return (
    <>
      <Cabecera titulo="Configuración" detalle="Los cambios se aplican al instante a todos tus proyectos. Son valores de partida, no normas: ajústalos a tu taller." />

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
          <h2 className="font-titulo text-seccion">Materiales</h2>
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
              {abierto === m.id && <EditorMaterial material={m} alCambiar={cambiarMaterial} />}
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
              : 'Los materiales iniciales vuelven a sus valores de partida. Los que agregaste se conservan.'
          }
          accion="Restablecer"
          alCerrar={() => setRestablecer(undefined)}
          alAceptar={() =>
            cambiarConfiguracion(
              restablecer === 'parametros'
                ? { ...configuracion, parametros: PARAMETROS_INICIALES }
                : {
                    ...configuracion,
                    materiales: [...MATERIALES_INICIALES, ...materiales.filter((m) => !MATERIALES_INICIALES.some((i) => i.id === m.id))],
                  },
            )
          }
        />
      )}
    </>
  );
}

function EditorMaterial({ material: m, alCambiar }: { material: Material; alCambiar: (m: Material) => void }) {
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

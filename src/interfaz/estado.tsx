import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { borrarProyecto, guardarAjuste, guardarProyecto, leerTodo } from '../almacen';
import { MATERIALES_INICIALES } from '../catalogo/materiales';
import { PARAMETROS_INICIALES } from '../catalogo/parametros';
import { COMERCIAL_INICIAL, TALLER_INICIAL } from '../catalogo/precios';
import type { MuebleCalculado } from '../costos/herrajes';
import type { ContenidoArchivo } from '../exportar/archivo';
import type { Plano } from '../corte/optimizador';
import { calcular } from '../motor';
import type { Configuracion, Mueble, TipoMueble } from '../motor/tipos';
import {
  completarConfiguracion, completarProyecto, configuracionDelProyecto, crearMueble, crearProyecto, duplicarMueble, nuevoId, type DatosCotizacion, type MedidaPlancha, type Proyecto,
} from '../proyecto';
import { usePlano } from './usePlano';

export const CONFIGURACION_INICIAL: Configuracion = {
  parametros: PARAMETROS_INICIALES,
  materiales: MATERIALES_INICIALES,
  precios: {},
  comercial: COMERCIAL_INICIAL,
  taller: TALLER_INICIAL,
};

interface Datos {
  proyectos: Proyecto[];
  configuracion: Configuracion;
  proyectoId?: string;
  muebleId?: string;
}


function crearAcciones(cambiar: (paso: (d: Datos) => Datos) => void) {
  const enProyecto = (paso: (p: Proyecto) => Proyecto) => (d: Datos): Datos => ({
    ...d,
    proyectos: d.proyectos.map((p) => (p.id === d.proyectoId ? { ...paso(p), modificado: Date.now() } : p)),
  });
  const agregar = (proyecto: Proyecto) =>
    cambiar((d) => ({
      ...d,
      proyectos: [...d.proyectos, proyecto],
      proyectoId: proyecto.id,
      muebleId: proyecto.muebles[0]?.id,
    }));

  return {
    crearProyecto: (nombre: string, tipo?: TipoMueble) => agregar(crearProyecto(nombre, tipo ? [crearMueble(tipo)] : [])),
    abrirProyecto: (id: string) =>
      cambiar((d) => ({ ...d, proyectoId: id, muebleId: d.proyectos.find((p) => p.id === id)?.muebles[0]?.id })),
    renombrarProyecto: (id: string, nombre: string) =>
      cambiar((d) => ({
        ...d,
        proyectos: d.proyectos.map((p) => (p.id === id ? { ...p, nombre, modificado: Date.now() } : p)),
      })),
    borrarProyecto: (id: string) =>
      cambiar((d) => ({
        ...d,
        proyectos: d.proyectos.filter((p) => p.id !== id),
        ...(d.proyectoId === id && { proyectoId: undefined, muebleId: undefined }),
      })),
    /** Siempre entra como proyecto nuevo: nunca reemplaza uno guardado. */
    importar: ({ proyecto, configuracion }: ContenidoArchivo, usarSuConfiguracion: boolean) => {
      agregar({ ...proyecto, id: nuevoId() });
      if (usarSuConfiguracion) cambiar((d) => ({ ...d, configuracion }));
    },
    elegirMueble: (muebleId: string) => cambiar((d) => ({ ...d, muebleId })),
    agregarMueble: (tipo: TipoMueble) => {
      const mueble = crearMueble(tipo);
      cambiar((d) => ({ ...enProyecto((p) => ({ ...p, muebles: [...p.muebles, mueble] }))(d), muebleId: mueble.id }));
    },
    duplicarMueble: (original: Mueble) => {
      const mueble = duplicarMueble(original);
      cambiar((d) => ({ ...enProyecto((p) => ({ ...p, muebles: [...p.muebles, mueble] }))(d), muebleId: mueble.id }));
    },
    cambiarMueble: (mueble: Mueble) =>
      cambiar(enProyecto((p) => ({ ...p, muebles: p.muebles.map((m) => (m.id === mueble.id ? mueble : m)) }))),
    borrarMueble: (id: string) =>
      cambiar((d) => {
        const siguiente = enProyecto((p) => ({ ...p, muebles: p.muebles.filter((m) => m.id !== id) }))(d);
        const muebles = siguiente.proyectos.find((p) => p.id === d.proyectoId)?.muebles;
        return { ...siguiente, muebleId: muebles?.at(-1)?.id };
      }),
    /** Sin cantidad, vuelve a la sugerida. */
    cambiarHerraje: (id: string, cantidad?: number) =>
      cambiar(
        enProyecto((p) => {
          const { [id]: _, ...otros } = p.herrajes;
          return { ...p, herrajes: cantidad === undefined ? otros : { ...otros, [id]: cantidad } };
        }),
      ),
    restablecerHerrajes: () => cambiar(enProyecto((p) => ({ ...p, herrajes: {} }))),
    cambiarCotizacion: (cambios: Partial<DatosCotizacion>) =>
      cambiar(enProyecto((p) => ({ ...p, cotizacion: { ...p.cotizacion, ...cambios } }))),
    /** Medida de plancha solo para este proyecto. Sin medida, vuelve a la de Configuración. */
    cambiarPlancha: (materialId: string, medida?: MedidaPlancha) =>
      cambiar(
        enProyecto((p) => {
          const { [materialId]: _, ...otras } = p.planchas;
          return { ...p, planchas: medida ? { ...otras, [materialId]: medida } : otras };
        }),
      ),
    /** Cambia el modo de tapacantos en todos los muebles del proyecto. */
    cambiarCantos: (cantos: Mueble['opciones']['cantos']) =>
      cambiar(enProyecto((p) => ({ ...p, muebles: p.muebles.map((m) => ({ ...m, opciones: { ...m.opciones, cantos } })) }))),
    cambiarConfiguracion: (configuracion: Configuracion) => cambiar((d) => ({ ...d, configuracion })),
  };
}

type Estado = ReturnType<typeof crearAcciones> & {
  proyectos: Proyecto[];
  /** Con las medidas de plancha del proyecto activo: es la que se usa para calcular. */
  configuracion: Configuracion;
  /** La que se edita en Configuración, igual para todos los proyectos. */
  configuracionBase: Configuracion;
  proyecto?: Proyecto;
  /** Muebles del proyecto activo con sus piezas. */
  muebles: MuebleCalculado[];
  /** Mueble que se está configurando. */
  actual?: MuebleCalculado;
  plano: Plano;
  /** El plano mostrado es de antes del último cambio. */
  calculando: boolean;
  /** Falso si el navegador no deja guardar. */
  guarda: boolean;
};

/** Guarda solo lo que cambió. */
const guardarCambios = (antes: Datos, ahora: Datos) =>
  Promise.all([
    ...ahora.proyectos.filter((p) => !antes.proyectos.includes(p)).map(guardarProyecto),
    ...antes.proyectos.filter((p) => !ahora.proyectos.some((q) => q.id === p.id)).map((p) => borrarProyecto(p.id)),
    ahora.configuracion !== antes.configuracion && guardarAjuste('configuracion', ahora.configuracion),
    ahora.proyectoId !== antes.proyectoId && guardarAjuste('proyectoId', ahora.proyectoId),
  ]);

const ContextoEstado = createContext<Estado | null>(null);

export function useEstado(): Estado {
  const estado = use(ContextoEstado);
  if (!estado) throw new Error('useEstado se usa dentro de ProveedorEstado');
  return estado;
}

export function ProveedorEstado({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<Datos>();
  const [guarda, setGuarda] = useState(true);
  const ultimos = useRef<Datos>(undefined);

  useEffect(() => {
    let vigente = true;
    const iniciar = (d: Datos) => {
      if (!vigente) return;
      ultimos.current = d;
      setDatos(d);
    };
    leerTodo().then(
      ({ proyectos: guardados, configuracion, proyectoId }) => {
        const proyectos = guardados.map(completarProyecto);
        const activo = proyectos.find((p) => p.id === proyectoId);
        iniciar({
          proyectos,
          configuracion: configuracion ? completarConfiguracion(configuracion) : CONFIGURACION_INICIAL,
          proyectoId: activo?.id,
          muebleId: activo?.muebles[0]?.id,
        });
      },
      () => {
        setGuarda(false);
        iniciar({ proyectos: [], configuracion: CONFIGURACION_INICIAL });
      },
    );
    return () => {
      vigente = false;
    };
  }, []);

  const acciones = useMemo(
    () =>
      crearAcciones((paso) => {
        const antes = ultimos.current;
        if (!antes) return;
        const ahora = paso(antes);
        ultimos.current = ahora;
        // Se guarda antes de redibujar: así no se pierde lo último si se cierra la página enseguida.
        guardarCambios(antes, ahora).then(
          () => setGuarda(true),
          () => setGuarda(false),
        );
        setDatos(ahora);
      }),
    [],
  );

  const proyecto = datos?.proyectos.find((p) => p.id === datos.proyectoId);
  const configuracionBase = datos?.configuracion;
  const configuracion = useMemo(
    () => (proyecto && configuracionBase ? configuracionDelProyecto(proyecto, configuracionBase) : configuracionBase),
    [proyecto, configuracionBase],
  );
  const muebles = useMemo(
    () =>
      proyecto && configuracion
        ? proyecto.muebles.map((mueble) => ({ mueble, resultado: calcular(mueble, configuracion) }))
        : [],
    [proyecto, configuracion],
  );

  const solicitud = useMemo(
    () => ({
      muebles: muebles.map(({ mueble, resultado }) => ({ nombre: mueble.nombre, piezas: resultado.piezas })),
      configuracion: configuracion ?? CONFIGURACION_INICIAL,
    }),
    [muebles, configuracion],
  );
  const { plano, calculando } = usePlano(solicitud);

  if (!datos) return null;
  return (
    <ContextoEstado
      value={{
        ...acciones,
        proyectos: datos.proyectos,
        configuracion: configuracion ?? datos.configuracion,
        configuracionBase: datos.configuracion,
        proyecto,
        muebles,
        actual: muebles.find((m) => m.mueble.id === datos.muebleId) ?? muebles[0],
        plano,
        calculando,
        guarda,
      }}
    >
      {children}
    </ContextoEstado>
  );
}

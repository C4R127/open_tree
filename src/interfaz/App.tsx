import { useEffect } from 'react';
import { Icono } from './componentes/Icono';
import type { NombreIcono } from './componentes/iconos';
import { useEstado } from './estado';
import { PantallaConfiguracion } from './pantallas/Configuracion';
import { PantallaConfigurar } from './pantallas/Configurar';
import { PantallaCotizacion } from './pantallas/Cotizacion';
import { PantallaHerrajes } from './pantallas/Herrajes';
import { PantallaInicio } from './pantallas/Inicio';
import { PantallaPiezas } from './pantallas/Piezas';
import { PantallaPlano } from './pantallas/Plano';
import { usePantalla, type Pantalla } from './ruta';
import { contar, plural } from '../textos';

const MENU: { pantalla: Pantalla; nombre: string; corto: string; icono: NombreIcono }[] = [
  { pantalla: 'inicio', nombre: 'Inicio', corto: 'Inicio', icono: 'home' },
  { pantalla: 'configurar', nombre: 'Configurar mueble', corto: 'Mueble', icono: 'tune' },
  { pantalla: 'piezas', nombre: 'Piezas', corto: 'Piezas', icono: 'table_rows' },
  { pantalla: 'plano', nombre: 'Plano de corte', corto: 'Plano', icono: 'dashboard' },
  { pantalla: 'herrajes', nombre: 'Herrajes y cantos', corto: 'Herrajes', icono: 'hardware' },
  { pantalla: 'cotizacion', nombre: 'Cotización', corto: 'Precio', icono: 'receipt_long' },
  { pantalla: 'configuracion', nombre: 'Configuración', corto: 'Ajustes', icono: 'settings' },
];

const CONTENIDO: Record<Pantalla, () => React.ReactNode> = {
  inicio: PantallaInicio,
  configurar: PantallaConfigurar,
  piezas: PantallaPiezas,
  plano: PantallaPlano,
  herrajes: PantallaHerrajes,
  cotizacion: PantallaCotizacion,
  configuracion: PantallaConfiguracion,
};

export function App() {
  const pantalla = usePantalla();
  const { proyecto, muebles, plano, guarda } = useEstado();
  const planchas = plano.grupos.reduce((suma, g) => suma + g.planchas.length, 0);
  const Contenido = CONTENIDO[pantalla];
  const total = contar(muebles.flatMap((m) => m.resultado.piezas));

  useEffect(() => {
    document.title = `${MENU.find((m) => m.pantalla === pantalla)!.nombre} · Trazado`;
    scrollTo(0, 0);
  }, [pantalla]);

  const enlace = ({ pantalla: destino, nombre, icono }: (typeof MENU)[number]) => (
    <a
      key={destino}
      href={`#${destino}`}
      aria-current={pantalla === destino ? 'page' : undefined}
      className={`flex items-center gap-2 rounded-sm px-3 py-2 text-etiqueta transition-colors ${
        pantalla === destino ? 'bg-primario text-sobre-primario' : 'text-tinta-2 hover:bg-papel-2 hover:text-tinta'
      }`}
    >
      <Icono nombre={icono} />
      <span className="flex-1">{nombre}</span>
      {destino === 'piezas' && total > 0 && <span className="font-mono text-cifra-chica tabular-nums">{total}</span>}
      {destino === 'plano' && planchas > 0 && <span className="font-mono text-cifra-chica tabular-nums">{planchas} pl.</span>}
    </a>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[220px_minmax(0,1fr)]">
      {/* Columna lateral en computadora */}
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between overflow-y-auto border-r border-linea bg-papel p-4 lg:flex">
        <div className="flex flex-col gap-6">
          <Logo />
          <ProyectoActivo />
        </div>
        <nav aria-label="Principal" className="mt-6 flex flex-1 flex-col justify-between gap-6">
          <div className="flex flex-col gap-1">
            {MENU.filter((m) => m.pantalla !== 'configuracion').map(enlace)}
          </div>
          <div className="flex flex-col gap-1 border-t border-linea pt-4">
            {MENU.filter((m) => m.pantalla === 'configuracion').map(enlace)}
            <span className="px-3 text-chico text-tinta-2">{guarda ? 'Se guarda en este equipo' : 'Sin guardar'}</span>
          </div>
        </nav>
      </aside>

      {/* Barra superior en celular */}
      <div className="flex items-center justify-between gap-3 border-b border-linea bg-papel px-4 py-3 lg:hidden">
        <Logo />
        {proyecto && (
          <span className="min-w-0 flex-1 truncate text-right text-chico text-tinta-2">
            {proyecto.nombre} · {plural(proyecto.muebles.length, 'mueble')}
          </span>
        )}
        <a
          href="#configuracion"
          aria-label="Configuración"
          aria-current={pantalla === 'configuracion' ? 'page' : undefined}
          className={`-my-1 grid size-10 shrink-0 place-items-center rounded-sm ${pantalla === 'configuracion' ? 'bg-primario text-sobre-primario' : 'text-tinta-2'}`}
        >
          <Icono nombre="settings" className="size-[22px]" />
        </a>
      </div>

      <main className="flex min-w-0 flex-col gap-4 p-4 pb-28 lg:p-6">
        {!guarda && (
          <p role="alert" className="flex gap-2 rounded-sm border border-error bg-error-suave px-3 py-2 text-chico text-sobre-error-suave">
            <Icono nombre="cloud_off" />
            Este navegador no deja guardar. Descarga tu proyecto desde Inicio antes de cerrar la página.
          </p>
        )}
        <Contenido />
      </main>

      {/* Menú inferior en celular */}
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-6 border-t border-linea bg-papel pb-[env(safe-area-inset-bottom)] lg:hidden">
        {MENU.filter((m) => m.pantalla !== 'configuracion').map(({ pantalla: destino, corto, icono }) => (
          <a
            key={destino}
            href={`#${destino}`}
            aria-current={pantalla === destino ? 'page' : undefined}
            className={`flex flex-col items-center gap-1 border-t-2 py-2 text-etiqueta-chica ${
              pantalla === destino ? 'border-acento text-tinta' : 'border-transparent text-tinta-2'
            }`}
          >
            <Icono nombre={icono} className="size-[22px]" />
            {corto}
          </a>
        ))}
      </nav>
    </div>
  );
}

const Logo = () => (
  <span className="flex shrink-0 items-center gap-2 font-titulo text-seccion tracking-tight">
    <span aria-hidden="true" className="size-2.5 rounded-xs bg-acento" />
    TRAZADO
  </span>
);

function ProyectoActivo() {
  const { proyecto } = useEstado();
  return (
    <div className="flex flex-col gap-1 rounded-md border border-linea bg-fondo p-3">
      <span className="text-etiqueta-chica text-tinta-2">Proyecto activo</span>
      <span className="font-titulo text-titulo break-words">{proyecto?.nombre ?? 'Ninguno'}</span>
      {proyecto && <span className="font-mono text-cifra-chica text-tinta-2">{plural(proyecto.muebles.length, 'mueble')}</span>}
    </div>
  );
}

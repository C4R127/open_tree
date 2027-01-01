import { partesQueUsa } from '../../catalogo/muebles';
import { nombreCompleto } from '../../costos/describir';
import type { Material } from '../../motor/tipos';
import { medida, plural } from '../../textos';
import { useEstado } from '../estado';
import { CampoNumero } from './campos';
import { Icono } from './Icono';
import { tieneError } from './ListaIncompleta';

/** Cuántas planchas pide cada material y de qué medida. La medida se puede cambiar para este proyecto. */
export function PlanchasAComprar({ retazosUtiles }: { retazosUtiles: number }) {
  const { proyecto, muebles, plano, calculando, configuracion, configuracionBase } = useEstado();
  const { retazoMin } = configuracion.parametros;

  // Si una medida deja piezas sin lugar, su material sale del plano: aquí sigue visible para corregirla.
  const usados = new Set([
    ...plano.grupos.map((g) => g.materialId),
    ...muebles.filter(tieneError).flatMap(({ mueble }) => partesQueUsa(mueble).map((parte) => mueble.materiales[parte])),
  ]);
  const materiales = configuracion.materiales.filter((m) => m.plancha && usados.has(m.id));
  if (!proyecto || !materiales.length) return null;

  return (
    <section aria-label="Planchas a comprar" aria-busy={calculando} className="flex flex-col gap-3">
      <div>
        <h2 className="font-titulo text-seccion">Planchas a comprar</h2>
        <p className="text-chico text-tinta-2">
          Si donde cortas tienen otra medida, escríbela aquí: el plano y la cantidad se recalculan solo para este proyecto.
        </p>
      </div>
      <div className="panel divide-y divide-linea">
        {materiales.map((m) => (
          <Fila key={m.id} material={m} inicial={configuracionBase.materiales.find((x) => x.id === m.id)!.plancha!} />
        ))}
      </div>
      <p className="text-chico text-tinta-2">
        {plural(retazosUtiles, 'retazo útil', 'retazos útiles')}, desde {retazoMin} × {retazoMin} mm.
      </p>
    </section>
  );
}

function Fila({ material, inicial }: { material: Material; inicial: { largo: number; ancho: number } }) {
  const { plano, configuracion, cambiarPlancha } = useEstado();
  const grupo = plano.grupos.find((g) => g.materialId === material.id);
  const actual = material.plancha!;
  const cambiada = actual.largo !== inicial.largo || actual.ancho !== inicial.ancho;
  // Debe quedar algo de plancha después de refilar los dos bordes.
  const esValido = (v: number) => v > 2 * configuracion.parametros.refilado;

  const cambiar = (cambios: Partial<typeof actual>) => {
    const nueva = { ...actual, ...cambios };
    cambiarPlancha(material.id, nueva.largo === inicial.largo && nueva.ancho === inicial.ancho ? undefined : nueva);
  };

  return (
    <article aria-label={nombreCompleto(material)} className={`grid grid-cols-2 items-end gap-3 p-3 md:grid-cols-[minmax(0,1fr)_150px_150px_150px] ${cambiada ? 'bg-acento-suave' : ''}`}>
      <div className="col-span-2 self-center md:col-span-1">
        <h3 className="font-titulo text-titulo">{nombreCompleto(material)}</h3>
        {cambiada ? (
          <button type="button" className="inline-flex min-h-8 items-center gap-1 text-left text-etiqueta-chica text-acento underline underline-offset-2" onClick={() => cambiarPlancha(material.id)}>
            <Icono nombre="restart_alt" className="size-4" /> Volver a {medida(inicial)} mm
          </button>
        ) : (
          <p className="text-chico text-tinta-2">{material.conVeta ? 'La veta sigue el largo' : 'Sin veta'}</p>
        )}
      </div>
      <CampoNumero etiqueta="Largo de plancha" unidad="mm" miles soloValidos esValido={esValido} valor={actual.largo} alCambiar={(largo) => cambiar({ largo })} />
      <CampoNumero etiqueta="Ancho de plancha" unidad="mm" miles soloValidos esValido={esValido} valor={actual.ancho} alCambiar={(ancho) => cambiar({ ancho })} />
      <p className="col-span-2 flex items-baseline gap-x-2 md:col-span-1 md:flex-col md:items-end">
        <span className="font-mono text-cifra tabular-nums">{!grupo || grupo.demasiadas ? '–' : plural(grupo.planchas.length, 'plancha')}</span>
        <span className="text-chico text-tinta-2">{!grupo || grupo.demasiadas ? 'sin calcular' : `${grupo.aprovechamiento.toFixed(1)} % usado`}</span>
      </p>
      {cambiada && (
        <p className="col-span-2 text-chico text-tinta-2 md:col-span-4">
          Si esta plancha cuesta distinto, cambia su precio en <a href="#cotizacion" className="font-semibold text-acento underline underline-offset-2">Cotización</a>.
        </p>
      )}
    </article>
  );
}

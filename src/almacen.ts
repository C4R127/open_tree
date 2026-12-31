import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Configuracion } from './motor/tipos';
import type { Proyecto } from './proyecto';

interface Esquema extends DBSchema {
  proyectos: { key: string; value: Proyecto };
  ajustes: { key: string; value: unknown };
}

export interface DatosGuardados {
  proyectos: Proyecto[];
  configuracion?: Configuracion;
  proyectoId?: string;
}

let conexion: Promise<IDBPDatabase<Esquema>> | undefined;

const abrir = () =>
  (conexion ??= openDB<Esquema>('trazado', 1, {
    upgrade(db) {
      db.createObjectStore('proyectos', { keyPath: 'id' });
      db.createObjectStore('ajustes');
    },
  }));

export async function leerTodo(): Promise<DatosGuardados> {
  const db = await abrir();
  const [proyectos, configuracion, proyectoId] = await Promise.all([
    db.getAll('proyectos'),
    db.get('ajustes', 'configuracion'),
    db.get('ajustes', 'proyectoId'),
  ]);
  return {
    proyectos,
    configuracion: configuracion as Configuracion | undefined,
    proyectoId: proyectoId as string | undefined,
  };
}

export const guardarProyecto = async (proyecto: Proyecto) => void (await (await abrir()).put('proyectos', proyecto));
export const borrarProyecto = async (id: string) => (await abrir()).delete('proyectos', id);
export const guardarAjuste = async (clave: 'configuracion' | 'proyectoId', valor: unknown) =>
  void (await (await abrir()).put('ajustes', valor, clave));

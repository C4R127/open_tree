import type { Configuracion } from '../motor/tipos';
import { calcularPlano, type PiezasDelPlano } from './optimizador';

export interface Solicitud {
  muebles: PiezasDelPlano[];
  configuracion: Configuracion;
}

self.onmessage = ({ data }: MessageEvent<Solicitud>) => {
  self.postMessage(calcularPlano(data.muebles, data.configuracion));
};

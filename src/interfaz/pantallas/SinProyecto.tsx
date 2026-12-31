import { Cabecera } from '../componentes/marco';

export const SinProyecto = ({ titulo }: { titulo: string }) => (
  <>
    <Cabecera titulo={titulo} detalle="No hay ningún proyecto abierto." />
    <p>
      <a href="#inicio" className="boton boton-primario">Ir a Inicio</a>
    </p>
  </>
);

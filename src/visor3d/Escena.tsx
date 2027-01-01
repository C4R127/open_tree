import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, EdgesGeometry, PerspectiveCamera, Spherical, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { cajasDePieza, type Caja } from '../motor/posicion';
import type { GrupoPieza, Medidas, Pieza } from '../motor/tipos';

interface Props {
  piezas: Pieza[];
  medidas: Medidas;
  /** De 0 (armado) a 1 (explotado). */
  despiece: number;
  acercamiento: number;
  elegida?: string;
  alElegir: (id?: string) => void;
}

/** La escena va en metros: Three.js trabaja mejor con números cercanos a 1. */
const M = 0.001;
/** Cuánto se alejan las piezas del centro con el despiece al máximo. */
const SEPARACION = 0.9;

const COLORES: Record<GrupoPieza, string> = { cuerpo: '#eceae6', frentes: '#ffffff', cajones: '#f6f1e9', fondo: '#d5d3d9' };

/** Modelo del mueble, hecho con las mismas piezas de la lista. Se carga aparte por el peso de Three.js. */
export default function Escena({ piezas, medidas, despiece, acercamiento, elegida, alElegir }: Props) {
  const centro = new Vector3(medidas.largo, medidas.alto, medidas.ancho).multiplyScalar(M / 2);
  const radio = centro.length() * (1 + SEPARACION * despiece);
  return (
    <Canvas frameloop="demand" flat dpr={[1, 2]} camera={{ fov: 30 }} onPointerMissed={() => alElegir(undefined)}>
      <ambientLight intensity={2.1} />
      <directionalLight position={[2, 4, 5]} intensity={1.3} />
      <directionalLight position={[-4, 1, -2]} intensity={0.4} />
      <Camara radio={radio / acercamiento} />
      <group position={centro.clone().negate()}>
        {piezas.flatMap((pieza) =>
          cajasDePieza(pieza).map((caja, i) => (
            <Bloque
              key={`${pieza.id}:${i}`} pieza={pieza} caja={caja} centro={centro} despiece={despiece}
              estado={!elegida ? 'normal' : elegida === pieza.id ? 'elegida' : 'atenuada'} alElegir={alElegir}
            />
          )),
        )}
      </group>
    </Canvas>
  );
}

interface PropsBloque {
  pieza: Pieza;
  caja: Caja;
  centro: Vector3;
  despiece: number;
  estado: 'normal' | 'elegida' | 'atenuada';
  alElegir: (id: string) => void;
}

function Bloque({ pieza, caja, centro, despiece, estado, alElegir }: PropsBloque) {
  const { x, y, z } = caja.tamano;
  const { bloque, bordes } = useMemo(() => {
    const bloque = new BoxGeometry(x * M, y * M, z * M);
    return { bloque, bordes: new EdgesGeometry(bloque) };
  }, [x, y, z]);
  useEffect(() => () => {
    bloque.dispose();
    bordes.dispose();
  }, [bloque, bordes]);

  const enSuLugar = new Vector3(caja.min.x + x / 2, caja.min.y + y / 2, caja.min.z + z / 2).multiplyScalar(M);
  const posicion = enSuLugar.add(enSuLugar.clone().sub(centro).multiplyScalar(SEPARACION * despiece));
  const atenuada = estado === 'atenuada';
  return (
    <group position={posicion}>
      <mesh
        geometry={bloque}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          // Arrastrar para girar no debe elegir una pieza.
          if (e.delta < 5) alElegir(pieza.id);
        }}
      >
        <meshLambertMaterial
          key={estado} color={estado === 'elegida' ? '#f2a5ae' : COLORES[pieza.grupo]}
          transparent={atenuada} opacity={atenuada ? 0.3 : 1} depthWrite={!atenuada}
          polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1}
        />
      </mesh>
      <lineSegments geometry={bordes}>
        <lineBasicMaterial key={estado} color={estado === 'elegida' ? '#b5233a' : '#1a1c1c'} transparent={atenuada} opacity={atenuada ? 0.35 : 1} />
      </lineSegments>
    </group>
  );
}

/** Mantiene el mueble entero en cuadro y deja girarlo alrededor. */
function Camara({ radio }: { radio: number }) {
  const { camera, gl, size, invalidate } = useThree();
  const controles = useRef<OrbitControls>(undefined);

  useEffect(() => {
    camera.position.setFromSpherical(new Spherical(1, 1.25, 0.6));
    const c = new OrbitControls(camera, gl.domElement);
    // Sin rueda ni desplazamiento, para no atrapar a quien recorre la página.
    c.enableZoom = false;
    c.enablePan = false;
    gl.domElement.style.touchAction = 'pan-y';
    const alCambiar = () => invalidate();
    c.addEventListener('change', alCambiar);
    controles.current = c;
    return () => c.dispose();
  }, [camera, gl, invalidate]);

  useEffect(() => {
    const camara = camera as PerspectiveCamera;
    const medioAlto = (camara.fov * Math.PI) / 360;
    const medioAncho = Math.atan(Math.tan(medioAlto) * (size.width / size.height));
    camara.position.setLength(radio / Math.sin(Math.min(medioAlto, medioAncho)));
    camara.near = radio / 50;
    camara.far = radio * 50;
    camara.updateProjectionMatrix();
    controles.current?.update();
    invalidate();
  }, [camera, radio, size, invalidate]);
  return null;
}

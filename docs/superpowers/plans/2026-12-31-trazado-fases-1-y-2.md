# Trazado fases 1 y 2: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** que una persona obtenga desde el celular las piezas de un mueble de cocina.

**Architecture:** el motor son funciones puras (`src/motor`), sin acceso a la interfaz. La interfaz
guarda proyectos y configuración, y recalcula con cada cambio. CSV y JSON leen la misma lista de piezas.

**Tech Stack:** React, TypeScript, Vite, Tailwind 4, idb, Vitest, Playwright 1.63.

**Spec:** `docs/superpowers/specs/2026-12-31-trazado-fases-1-y-2-design.md`

## Global Constraints

- Interfaz en español; todas las medidas en mm, con un decimal y división redondeada hacia abajo a 0.1.
- Todo valor por defecto se edita en Configuración.
- Un error detiene el cálculo del mueble; una advertencia queda visible.
- Funciona sin servidor y sin conexión: tipografías e iconos incluidos en el proyecto.

## Review Focus

- Campo vacío o con texto: error claro, nunca `NaN` en pantalla. (Tarea 1 y 4)
- Decimal con coma y miles ("1800,5", "1,800"): se interpretan bien. (Tarea 2)
- Archivo JSON ajeno o dañado: mensaje y proyecto actual intacto. (Tarea 2)
- Material borrado o desactivado que un mueble todavía usa: error o cálculo, sin caída. (Tarea 1)
- Navegador sin almacenamiento: la web funciona y avisa que no guarda. (Tarea 3)

### Tarea 1: motor de cocina

**Files:** `src/motor/{tipos,numeros,piezas,medidas,fondo,cajon,bajo,alto,validar,index}.ts`, `src/catalogo/{materiales,parametros}.ts`, `pruebas/motor.test.ts`

**Produces:** `calcular(mueble: Mueble, parametros: Parametros): Resultado`; `calcularCajon({Wo, Pd, hf, e}, parametros)`; `medidasDelMueble(mueble, parametros)`

- [ ] Pruebas: bajo 800×900×600 (tabla completa, 10 piezas; con 15 mm piso 770×580 y repisa 768×560);
      bajo 600×900×600 con 3 cajones (frente 597×250.3, lateral 550×210, corredera 550);
      alto 800×700×320 (lateral 700×297, repisa 762×277, puerta 697×397);
      hueco 1800×2400×600 → 1790×2390×600; cada error y advertencia que aplica a cocina.
- [ ] Verlas fallar, implementar, verlas pasar (`npm test`), commit.

### Tarea 2: exportar, archivo y lectura de números

**Files:** `src/exportar/{csv,archivo}.ts`, `src/interfaz/numero.ts`, `src/proyecto.ts`, `pruebas/{csv,archivo,proyecto}.test.ts`

**Produces:** `generarCsv(filas): string`; `leerArchivo(texto): {proyecto, configuracion}` (lanza `ErrorArchivo`); `escribirArchivo(proyecto, configuracion): string`; `leerNumero(texto, {miles}): number`; `crearMueble(tipo)`, `cambiarTipo(mueble, tipo)`

- [ ] Pruebas, implementación, commit.

### Tarea 3: guardado y pantallas

**Files:** `src/almacen.ts`, `src/interfaz/**`

- [ ] Estado con guardado inmediato en IndexedDB; si falla, aviso visible.
- [ ] Inicio, Configurar, Piezas (tabla y tarjetas) y Configuración; commit.

### Tarea 4: recorrido en navegador

**Files:** `pruebas/e2e/recorrido.spec.ts`, `playwright.config.ts`

- [ ] En computadora y celular: crear, configurar, ver piezas, exportar, recargar y comprobar que sigue ahí; campo vacío; importar archivo dañado.
- [ ] Capturas, revisión del diff, README, commit y push.

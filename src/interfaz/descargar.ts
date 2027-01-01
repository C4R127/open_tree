export function descargar(nombre: string, contenido: string | Uint8Array, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido as BlobPart], { type: tipo }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  // Algunos navegadores leen el archivo después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** "Casa Ñuñoa 2" → "casa-nunoa-2" */
export const nombreArchivo = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'proyecto';

export const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ACCEPTED_IMAGE_MIME_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
];

export const ACCEPTED_IMAGE_ATTR = 'image/jpeg,image/png,image/webp,image/avif';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_MIME_TYPES.includes(file.type)) {
    return 'Formato no compatible. Sube una imagen JPG, PNG, WebP o AVIF.';
  }
  if (file.size === 0) {
    return 'El archivo seleccionado está vacío.';
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return `La imagen supera el límite de ${formatFileSize(MAX_IMAGE_FILE_BYTES)}.`;
  }
  return null;
}

export function validateImageUrl(url: string): string | null {
  const clean = url.trim();
  if (!clean) return 'Ingresa una URL de imagen válida.';
  if (clean.startsWith('/dishes/') || clean.startsWith('data:image/')) {
    return null;
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'Solo se permiten enlaces http:// o https://.';
    }
    return null;
  } catch {
    return 'La URL no tiene un formato válido (ej: https://dominio.com/plato.jpg).';
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

function compressDataUrlInBrowser(
  rawDataUrl: string,
  maxDimension: number,
): Promise<string> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(rawDataUrl);
  }

  // Skip canvas compression in jsdom/test environments where Image doesn't decode real pixels
  if (navigator.userAgent.toLowerCase().includes('jsdom')) {
    return Promise.resolve(rawDataUrl);
  }

  return new Promise((resolve) => {
    const img = new Image();
    const fallbackTimer = window.setTimeout(() => resolve(rawDataUrl), 2500);

    img.onload = () => {
      window.clearTimeout(fallbackTimer);
      try {
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.width || 1, img.height || 1),
        );
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const optimized = canvas.toDataURL('image/jpeg', 0.84);
        resolve(optimized.length < rawDataUrl.length ? optimized : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };

    img.onerror = () => {
      window.clearTimeout(fallbackTimer);
      resolve(rawDataUrl);
    };

    img.src = rawDataUrl;
  });
}

export type ImageUploadResult =
  | { readonly ok: true; readonly dataUrl: string; readonly sizeLabel: string }
  | { readonly ok: false; readonly error: string };

export async function readAndOptimizeImageFile(
  file: File,
  maxDimension = 960,
): Promise<ImageUploadResult> {
  const error = validateImageFile(file);
  if (error) return { ok: false, error };

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const optimized = await compressDataUrlInBrowser(rawDataUrl, maxDimension);
    const estimatedBytes = Math.round((optimized.length * 3) / 4);
    return {
      ok: true,
      dataUrl: optimized,
      sizeLabel: formatFileSize(estimatedBytes),
    };
  } catch {
    return {
      ok: false,
      error: 'No fue posible procesar la imagen. Intenta con otro archivo.',
    };
  }
}

export function getImageSourceLabel(url: string): string {
  if (!url) return 'Sin imagen';
  if (url.startsWith('data:image/')) return 'Imagen cargada desde tu equipo';
  if (url.startsWith('/dishes/')) return 'Galería Brasa & Olivo';
  return 'Imagen desde URL';
}

const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024;

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Captured photo is not a valid image.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
  const mime = mimeMatch?.[1] ?? 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function compressImageBlob(
  blob: Blob,
  maxDim = 1024,
  quality = 0.78,
): Promise<{ dataUrl: string; width: number; height: number; byteLength: number }> {
  if (blob.size > MAX_ORIGINAL_BYTES) {
    throw new Error('Original image exceeds 15 MB. Please choose a smaller photo.');
  }

  const bitmap = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas compression is unavailable on this device.');
    ctx.drawImage(bitmap, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (!dataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('Failed to encode compressed image.');
    }
    return { dataUrl, width, height, byteLength: dataUrl.length };
  } finally {
    bitmap.close();
  }
}

export async function compressFoodImage(
  file: File,
  maxDim = 1024,
  quality = 0.78,
): Promise<{ dataUrl: string; width: number; height: number; byteLength: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPEG, PNG, or WebP).');
  }
  return compressImageBlob(file, maxDim, quality);
}

export async function compressFoodDataUrl(
  dataUrl: string,
  maxDim = 1024,
  quality = 0.78,
): Promise<{ dataUrl: string; width: number; height: number; byteLength: number }> {
  if (!dataUrl.startsWith('data:image/')) {
    throw new Error('Captured photo is not a valid image.');
  }
  const blob = dataUrlToBlob(dataUrl);
  return compressImageBlob(blob, maxDim, quality);
}

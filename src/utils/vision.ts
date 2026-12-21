import { VisionOrderResult } from '../types/shipping';

export interface CompressedImagePayload {
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  previewDataUrl: string;
}

const MAX_DIMENSION = 1024;
const JPEG_QUALITY = 0.82;

/**
 * Compresses and downscales an image file on the client before upload
 * so mobile camera photos transfer quickly and smoothly.
 */
export async function compressImageForVision(file: File): Promise<CompressedImagePayload> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh (JPG, PNG hoặc WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không đọc được ảnh này. Bạn thử ảnh khác nhé.'));
      el.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalW, naturalH, 1));
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const previewDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const base64 = previewDataUrl.split(',')[1] ?? '';
    if (!base64) {
      throw new Error('Không thể nén ảnh để gửi phân tích.');
    }

    return {
      base64,
      mimeType: 'image/jpeg',
      previewDataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function analyzeOrderImage(
  payload: CompressedImagePayload,
  hint: string,
  signal?: AbortSignal,
): Promise<VisionOrderResult> {
  const response = await fetch('/api/vision/parse-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      imageBase64: payload.base64,
      mimeType: payload.mimeType,
      hint: hint.trim(),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<VisionOrderResult> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Không thể phân tích ảnh lúc này.');
  }

  return {
    serviceType: data.serviceType || 'Lấy Hàng — Giao Hàng',
    pickup: data.pickup || '',
    dropoff: data.dropoff || '',
    note: data.note || '',
    estimatedKm: typeof data.estimatedKm === 'number' ? data.estimatedKm : 4,
    summary: data.summary || 'Đã điền thông tin đơn hàng từ hình ảnh.',
  };
}

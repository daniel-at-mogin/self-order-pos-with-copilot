export const MENU_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export const MENU_IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type MenuImageMimeType = keyof typeof MENU_IMAGE_TYPES;

export type MenuImageCheck =
  | { ok: true; mimeType: MenuImageMimeType; extension: string }
  | { ok: false; code: "IMAGE_TOO_LARGE" | "UNSUPPORTED_IMAGE_TYPE" };

function startsWith(bytes: Uint8Array, signature: number[], offset = 0) {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

/** Detects JPEG, PNG, or WebP from the file signature rather than the declared type. */
export function detectImageType(bytes: Uint8Array): MenuImageMimeType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return null;
}

export function checkMenuImage(
  declaredType: string,
  bytes: Uint8Array,
): MenuImageCheck {
  if (bytes.byteLength > MENU_IMAGE_MAX_BYTES) {
    return { ok: false, code: "IMAGE_TOO_LARGE" };
  }
  const detected = detectImageType(bytes);
  if (!detected || detected !== declaredType) {
    return { ok: false, code: "UNSUPPORTED_IMAGE_TYPE" };
  }
  return {
    ok: true,
    mimeType: detected,
    extension: MENU_IMAGE_TYPES[detected],
  };
}

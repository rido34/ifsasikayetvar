const SIZE = 32;
const XOR_BYTES = SIZE * SIZE * 4;
const MASK_BYTES = SIZE * 4;
const IMAGE_BYTES = 40 + XOR_BYTES + MASK_BYTES;

function makeIcon(): Uint8Array {
  const bytes = new Uint8Array(22 + IMAGE_BYTES);
  const view = new DataView(bytes.buffer);

  // ICO header and directory entry.
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, 1, true);
  bytes[6] = SIZE;
  bytes[7] = SIZE;
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, IMAGE_BYTES, true);
  view.setUint32(18, 22, true);

  // 32-bit BMP image embedded in the ICO container.
  let offset = 22;
  view.setUint32(offset, 40, true);
  view.setInt32(offset + 4, SIZE, true);
  view.setInt32(offset + 8, SIZE * 2, true);
  view.setUint16(offset + 12, 1, true);
  view.setUint16(offset + 14, 32, true);
  view.setUint32(offset + 20, XOR_BYTES, true);
  offset += 40;

  // Bottom-up BGRA pixels: deep red tile with a white exclamation mark.
  for (let y = SIZE - 1; y >= 0; y--) {
    for (let x = 0; x < SIZE; x++) {
      const mark =
        (x >= 14 && x <= 17 && y >= 7 && y <= 21) ||
        (x >= 14 && x <= 17 && y >= 24 && y <= 27);
      bytes[offset++] = mark ? 255 : 25;
      bytes[offset++] = mark ? 255 : 18;
      bytes[offset++] = mark ? 255 : 150;
      bytes[offset++] = 255;
    }
  }

  // The AND mask is all zeroes (fully opaque).
  return bytes;
}

export function GET() {
  // Use an owned ArrayBuffer so the Response body matches the DOM BodyInit type.
  const icon = makeIcon();
  const body = new ArrayBuffer(icon.byteLength);
  new Uint8Array(body).set(icon);

  return new Response(body, {
    headers: {
      "Content-Type": "image/x-icon",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

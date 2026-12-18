/**
 * Pemeriksaan & pembersihan gambar upload – tanpa paket tambahan.
 *
 * 1. detectImageType(): cek "tanda tangan" (byte awal) file. Header Content-Type dari browser
 *    bisa dipalsukan, isi file tidak.
 * 2. stripMetadata(): hapus metadata yang bisa membocorkan privasi (lokasi GPS, merek HP,
 *    tanggal foto, nama perangkat lunak):
 *    - JPEG : segmen APP1 (EXIF/XMP) & APP13 (IPTC). Orientasi foto dipertahankan agar foto
 *             dari HP tidak tampil miring.
 *    - PNG  : chunk eXIf, tEXt, iTXt, zTXt, tIME.
 *    - WEBP : chunk EXIF & XMP.
 *    - GIF  : tidak membawa EXIF, tidak diubah.
 */

/** @returns {'image/jpeg'|'image/png'|'image/webp'|'image/gif'|null} */
function detectImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.length >= 6 && ['GIF87a', 'GIF89a'].includes(buf.toString('ascii', 0, 6))) return 'image/gif';
  return null;
}

// ---------- JPEG ----------
/** Baca tag Orientation (0x0112) dari payload APP1 Exif. 1 = normal. */
function readJpegOrientation(app1) {
  try {
    if (app1.toString('ascii', 0, 6) !== 'Exif\0\0') return 1;
    const tiff = app1.subarray(6);
    const le = tiff.toString('ascii', 0, 2) === 'II';
    const u16 = (o) => (le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
    const u32 = (o) => (le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o));
    const ifd = u32(4);
    const count = u16(ifd);
    for (let i = 0; i < count; i += 1) {
      const entry = ifd + 2 + i * 12;
      if (u16(entry) === 0x0112) {
        const value = u16(entry + 8);
        return value >= 1 && value <= 8 ? value : 1;
      }
    }
  } catch {
    // EXIF rusak → anggap normal
  }
  return 1;
}

/** Segmen APP1 Exif minimal yang hanya berisi Orientation. */
function orientationSegment(orientation) {
  const payload = Buffer.alloc(6 + 8 + 2 + 12 + 4);
  payload.write('Exif\0\0', 0, 'ascii');
  payload.write('MM', 6, 'ascii'); // big-endian
  payload.writeUInt16BE(42, 8);
  payload.writeUInt32BE(8, 10); // offset IFD0
  payload.writeUInt16BE(1, 14); // 1 entri
  payload.writeUInt16BE(0x0112, 16); // tag Orientation
  payload.writeUInt16BE(3, 18); // tipe SHORT
  payload.writeUInt32BE(1, 20); // jumlah
  payload.writeUInt16BE(orientation, 24); // nilai (+2 byte padding)
  payload.writeUInt32BE(0, 28); // tidak ada IFD berikutnya
  const header = Buffer.from([0xff, 0xe1, 0, 0]);
  header.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([header, payload]);
}

function stripJpeg(buf) {
  const keep = [buf.subarray(0, 2)]; // SOI
  let orientation = 1;
  let pos = 2;
  let insertAt = 1; // sisipkan orientasi setelah SOI (dan APP0/JFIF bila ada)
  while (pos + 4 <= buf.length) {
    if (buf[pos] !== 0xff) return buf; // struktur tidak dikenal → biarkan apa adanya
    const marker = buf[pos + 1];
    if (marker === 0xd9) break; // EOI
    if (marker === 0xda) {
      keep.push(buf.subarray(pos)); // SOS: sisanya data gambar
      pos = buf.length;
      break;
    }
    if (marker === 0xff) {
      pos += 1; // byte pengisi
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      keep.push(buf.subarray(pos, pos + 2));
      pos += 2;
      continue;
    }
    const len = buf.readUInt16BE(pos + 2);
    const segment = buf.subarray(pos, pos + 2 + len);
    if (marker === 0xe1) {
      orientation = Math.max(orientation, readJpegOrientation(segment.subarray(4)));
    } else if (marker !== 0xed) {
      keep.push(segment);
      if (marker === 0xe0) insertAt = keep.length;
    }
    pos += 2 + len;
  }
  if (pos < buf.length) keep.push(buf.subarray(pos));
  if (orientation > 1) keep.splice(insertAt, 0, orientationSegment(orientation));
  return Buffer.concat(keep);
}

// ---------- PNG ----------
const PNG_DROP = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME']);
function stripPng(buf) {
  const keep = [buf.subarray(0, 8)];
  let pos = 8;
  while (pos + 12 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const end = pos + 12 + len;
    if (end > buf.length) return buf;
    if (!PNG_DROP.has(type)) keep.push(buf.subarray(pos, end));
    pos = end;
    if (type === 'IEND') break;
  }
  return Buffer.concat(keep);
}

// ---------- WEBP ----------
function stripWebp(buf) {
  const chunks = [];
  let pos = 12;
  while (pos + 8 <= buf.length) {
    const type = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    const end = pos + 8 + size + (size % 2);
    if (pos + 8 + size > buf.length) return buf;
    if (type !== 'EXIF' && type !== 'XMP ') chunks.push(Buffer.from(buf.subarray(pos, Math.min(end, buf.length))));
    pos = end;
  }
  const vp8x = chunks.find((c) => c.toString('ascii', 0, 4) === 'VP8X');
  if (vp8x) vp8x[8] &= ~0x0c; // matikan penanda EXIF (0x08) & XMP (0x04)
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(body.length + 4, 4);
  header.write('WEBP', 8, 'ascii');
  return Buffer.concat([header, body]);
}

function stripMetadata(buf, type) {
  try {
    if (type === 'image/jpeg') return stripJpeg(buf);
    if (type === 'image/png') return stripPng(buf);
    if (type === 'image/webp') return stripWebp(buf);
  } catch {
    // bila gagal diproses, kembalikan file asli (tetap sudah lolos cek tipe)
  }
  return buf;
}

module.exports = { detectImageType, stripMetadata };

/**
 * IP asli pengunjung.
 * Di balik proxy Vercel → Railway, header X-Forwarded-For hanya berisi IP server Vercel & Railway,
 * jadi IP pengunjung dibaca dari header yang diisi proxy (mis. CLIENT_IP_HEADER=x-vercel-forwarded-for).
 * Kosong → memakai req.ip (lokal / tanpa proxy; diatur oleh TRUST_PROXY).
 */
const net = require('net');

const HEADER = String(process.env.CLIENT_IP_HEADER || '').trim().toLowerCase();

function clientIp(req) {
  if (HEADER) {
    const raw = req?.headers?.[HEADER];
    const first = String(Array.isArray(raw) ? raw[0] : raw || '').split(',')[0].trim();
    if (net.isIP(first)) return first;
  }
  return req?.ip || req?.socket?.remoteAddress || 'unknown';
}

module.exports = { clientIp };

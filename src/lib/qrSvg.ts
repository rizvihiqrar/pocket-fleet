import QRCode from 'qrcode';

// SVG markup for a QR code, used by the printable label sheet.
export function qrSvg(payload: string, quiet = 2): string {
  const q = QRCode.create(payload, { errorCorrectionLevel: 'M' });
  const n = q.modules.size;
  const size = n + quiet * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.get(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

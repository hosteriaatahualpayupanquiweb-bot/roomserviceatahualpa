import QRCode from 'qrcode';

export async function makeQRDataURL(text: string): Promise<string> {
  return QRCode.toDataURL(text, { width: 320, margin: 2, color: { dark: '#5B2A1F', light: '#FFFFFF' } });
}

export async function makeQRSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: 'svg', width: 320, margin: 2, color: { dark: '#5B2A1F', light: '#FFFFFF' } });
}
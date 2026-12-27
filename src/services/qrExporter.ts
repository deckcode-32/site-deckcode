import QRCode from 'qrcode';

export interface QrRenderConfig {
  text: string;
  size: number;
  fgColor: string;
  bgColor: string;
  transparentBg: boolean;
  margin: number;
  logoDataUrl?: string | null;
}

export const MAX_QR_LOGO_BYTES = 200 * 1024; // 200KB conforme especificação original

export function validateQrLogoFile(file: File): string | null {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return 'Formato inválido. Use PNG, JPG ou WebP.';
  }
  if (file.size > MAX_QR_LOGO_BYTES) {
    return 'A imagem deve ter no máximo 200KB.';
  }
  return null;
}

export async function renderQrToDataUrl(config: QrRenderConfig): Promise<string> {
  const size = Math.max(128, Math.min(1024, config.size || 300));
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  await QRCode.toCanvas(canvas, config.text, {
    width: size,
    margin: config.margin,
    errorCorrectionLevel: config.logoDataUrl ? 'H' : 'M',
    color: {
      dark: config.fgColor,
      light: config.transparentBg ? '#00000000' : config.bgColor,
    },
  });

  if (config.logoDataUrl) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const logoBox = Math.round(size * 0.22);
          const pad = Math.round(logoBox * 0.14);
          const x = Math.round((size - logoBox) / 2);
          const y = Math.round((size - logoBox) / 2);

          ctx.save();
          ctx.fillStyle = config.transparentBg ? '#FFFFFF' : config.bgColor;
          const r = Math.round(logoBox * 0.18);
          ctx.beginPath();
          ctx.roundRect(x - pad, y - pad, logoBox + pad * 2, logoBox + pad * 2, r);
          ctx.fill();
          ctx.drawImage(img, x, y, logoBox, logoBox);
          ctx.restore();
          resolve();
        };
        img.onerror = () => resolve();
        img.src = config.logoDataUrl!;
      });
    }
  }

  return canvas.toDataURL('image/png');
}

export async function renderQrToSvg(config: QrRenderConfig): Promise<string> {
  const svgString = await QRCode.toString(config.text, {
    type: 'svg',
    width: Math.max(128, Math.min(1024, config.size || 300)),
    margin: config.margin,
    errorCorrectionLevel: config.logoDataUrl ? 'H' : 'M',
    color: {
      dark: config.fgColor,
      light: config.transparentBg ? '#00000000' : config.bgColor,
    },
  });

  if (!config.logoDataUrl) return svgString;

  // Inject center logo safely into SVG
  const viewBoxMatch = svgString.match(/viewBox="0 0 (\d+) (\d+)"/);
  const dim = viewBoxMatch ? Number(viewBoxMatch[1]) : 33;
  const logoSize = dim * 0.22;
  const pad = logoSize * 0.14;
  const pos = (dim - logoSize) / 2;
  const bg = config.transparentBg ? '#FFFFFF' : config.bgColor;

  const overlay = `<rect x="${(pos - pad).toFixed(2)}" y="${(pos - pad).toFixed(2)}" width="${(logoSize + pad * 2).toFixed(2)}" height="${(logoSize + pad * 2).toFixed(2)}" rx="${(logoSize * 0.18).toFixed(2)}" fill="${bg}"/><image href="${config.logoDataUrl}" x="${pos.toFixed(2)}" y="${pos.toFixed(2)}" width="${logoSize.toFixed(2)}" height="${logoSize.toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`;
  return svgString.replace('</svg>', `${overlay}</svg>`);
}

export function triggerDownload(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

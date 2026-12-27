import { describe, expect, it } from 'vitest';
import { buildWhatsAppUrl, DECKCODE_WHATSAPP_PHONE } from '@/services/whatsapp';
import { escapeCsvCell, serializeCsv } from '@/services/csvExporter';
import { MAX_QR_LOGO_BYTES, validateQrLogoFile } from '@/services/qrExporter';
import { formatSeconds } from '@/services/timeFormatter';

describe('WhatsApp URL Builder', () => {
  it('builds base link when message is omitted', () => {
    expect(buildWhatsAppUrl()).toBe(
      `https://api.whatsapp.com/send?phone=${DECKCODE_WHATSAPP_PHONE}`,
    );
  });

  it('URL-encodes contextual Portuguese messages', () => {
    const url = buildWhatsAppUrl('Olá Caio! Orçamento para site.');
    expect(url).toContain(`phone=${DECKCODE_WHATSAPP_PHONE}`);
    expect(url).toContain('text=Ol%C3%A1');
  });
});

describe('CSV Exporter', () => {
  it('escapes commas, quotes, and newlines properly', () => {
    expect(escapeCsvCell('Normal')).toBe('Normal');
    expect(escapeCsvCell('A, B')).toBe('"A, B"');
    expect(escapeCsvCell('Disse "oi"')).toBe('"Disse ""oi"""');
  });

  it('prepends UTF-8 BOM for PT-BR Excel compatibility', () => {
    const csv = serializeCsv(['Data/Hora', 'Comentário'], [['24/12', 'Reunião, cliente']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Reunião, cliente"');
  });
});

describe('QR Logo Validator & Time Formatter', () => {
  it('rejects unsupported file types and oversized logos (>200KB)', () => {
    const badType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateQrLogoFile(badType)).toContain('Formato inválido');

    const bigFile = new File([new Uint8Array(MAX_QR_LOGO_BYTES + 1)], 'logo.png', {
      type: 'image/png',
    });
    expect(validateQrLogoFile(bigFile)).toContain('200KB');

    const goodFile = new File([new Uint8Array(1024)], 'logo.png', { type: 'image/png' });
    expect(validateQrLogoFile(goodFile)).toBeNull();
  });

  it('formats elapsed seconds as HH:MM:SS', () => {
    expect(formatSeconds(0)).toBe('00:00:00');
    expect(formatSeconds(3661)).toBe('01:01:01');
  });
});

export const DECKCODE_WHATSAPP_PHONE = '5521968519893';

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://api.whatsapp.com/send?phone=${DECKCODE_WHATSAPP_PHONE}`;
  if (!message || !message.trim()) {
    return base;
  }
  return `${base}&text=${encodeURIComponent(message.trim())}`;
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  History,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SeoHead } from '@/components/ui/SeoHead';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import {
  renderQrToDataUrl,
  renderQrToSvg,
  triggerDownload,
  validateQrLogoFile,
} from '@/services/qrExporter';

interface QrHistoryItem {
  id: string;
  text: string;
  fgColor: string;
  bgColor: string;
  createdAt: string;
}

export function QrGeneratorPage() {
  const [text, setText] = useState('https://deckcode.com.br');
  const [size, setSize] = useState(320);
  const [fgColor, setFgColor] = useState('#0086BA');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [transparentBg, setTransparentBg] = useState(false);
  const [margin, setMargin] = useState(4);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoName, setLogoName] = useState('');
  const [logoError, setLogoError] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useLocalStorage<QrHistoryItem[]>(
    'deckcode_qr_history_v1',
    [],
  );

  // Live preview generation
  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setPreviewUrl(null);
      return;
    }
    let cancelled = false;
    renderQrToDataUrl({
      text: trimmed,
      size,
      fgColor,
      bgColor,
      transparentBg,
      margin,
      logoDataUrl,
    })
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [text, size, fgColor, bgColor, transparentBg, margin, logoDataUrl]);

  const recordHistory = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setHistory((prev) => {
      const next: QrHistoryItem = {
        id: crypto.randomUUID(),
        text: trimmed,
        fgColor,
        bgColor,
        createdAt: new Date().toLocaleString('pt-BR'),
      };
      return [next, ...prev.filter((h) => h.text !== trimmed)].slice(0, 15);
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateQrLogoFile(file);
    if (err) {
      setLogoError(err);
      return;
    }
    setLogoError(null);
    setLogoName(file.name);
    const reader = new FileReader();
    reader.onload = () => setLogoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleDownloadPng = async () => {
    if (!previewUrl) return;
    recordHistory();
    triggerDownload(previewUrl, 'deckcode-qrcode.png');
  };

  const handleDownloadSvg = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    recordHistory();
    const svg = await renderQrToSvg({
      text: trimmed,
      size,
      fgColor,
      bgColor,
      transparentBg,
      margin,
      logoDataUrl,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, 'deckcode-qrcode.svg');
    URL.revokeObjectURL(url);
  };

  const handleCopyText = async () => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleShare = async () => {
    if (!text.trim() || !navigator.share) return;
    try {
      await navigator.share({
        title: 'QR Code — DeckCode',
        text: text.trim(),
        url: text.startsWith('http') ? text.trim() : undefined,
      });
    } catch {
      // User cancelled share
    }
  };

  return (
    <>
      <SeoHead
        title="Gerador de QR Code Grátis com Logo (PNG e SVG)"
        description="Crie QR Codes personalizados com cores, fundo transparente, margem ajustável e logo central em alta resolução PNG ou SVG gratuitamente na DeckCode."
        path="/ferramentas/gerador-qr-code"
      />

      <section className="min-h-screen bg-transparent pt-32 pb-20">
        <div className="mx-auto max-w-[1160px] px-5 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/ferramentas"
              className="inline-flex items-center gap-2 text-sm text-[#9DA3BB] transition-colors hover:text-[#38BDF8]"
            >
              <ArrowLeft className="h-4 w-4" />
              Todas as ferramentas
            </Link>

            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="dc-glass-pill inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#E6EAF6]"
            >
              <History className="h-4 w-4 text-[#38BDF8]" />
              Histórico ({history.length})
            </button>
          </div>

          <h1 className="mt-6 text-3xl font-bold text-white sm:text-4xl">
            Gerador de QR Code
          </h1>
          <p className="mt-2 text-sm text-[#9DA3BB]">
            Personalize cor, fundo transparente, margem e logotipo central — baixe em
            PNG ou SVG em tempo real.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Controls Column */}
            <div className="space-y-5 rounded-[24px] border border-[#BAC0DD]/16 bg-[#121821]/82 p-6 backdrop-blur-md sm:p-8 lg:col-span-7">
              <div>
                <label htmlFor="qr-url" className="block text-xs font-semibold text-[#BAC0DD] uppercase">
                  URL ou Texto *
                </label>
                <input
                  id="qr-url"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="https://exemplo.com.br"
                  className="mt-1.5 w-full rounded-xl border border-[#BAC0DD]/20 bg-[#0C1016] px-4 py-3 text-sm text-white placeholder:text-[#9DA3BB]/60 focus:border-[#38BDF8]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="qr-size" className="block text-xs font-semibold text-[#BAC0DD] uppercase">
                    Tamanho (px)
                  </label>
                  <input
                    id="qr-size"
                    type="number"
                    min={128}
                    max={1024}
                    step={16}
                    value={size}
                    onChange={(e) => setSize(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-[#BAC0DD]/20 bg-[#0C1016] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div>
                  <label htmlFor="qr-fg" className="block text-xs font-semibold text-[#BAC0DD] uppercase">
                    Cor do QR Code
                  </label>
                  <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#BAC0DD]/20 bg-[#0C1016] px-2.5 py-1.5">
                    <input
                      id="qr-fg"
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="h-7 w-10 cursor-pointer border-0 bg-transparent"
                    />
                    <span className="tabular-nums text-xs text-[#BAC0DD]">{fgColor}</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="qr-bg" className="block text-xs font-semibold text-[#BAC0DD] uppercase">
                    Cor de Fundo
                  </label>
                  <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#BAC0DD]/20 bg-[#0C1016] px-2.5 py-1.5">
                    <input
                      id="qr-bg"
                      type="color"
                      disabled={transparentBg}
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-7 w-10 cursor-pointer border-0 bg-transparent disabled:opacity-40"
                    />
                    <span className="tabular-nums text-xs text-[#BAC0DD]">{bgColor}</span>
                  </div>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#E6EAF6]">
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg(e.target.checked)}
                  className="h-4 w-4 accent-[#0086BA]"
                />
                Fundo Transparente
              </label>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#BAC0DD] uppercase">
                  <label htmlFor="qr-margin">Margem (quiet zone)</label>
                  <span className="tabular-nums text-[#38BDF8]">{margin}</span>
                </div>
                <input
                  id="qr-margin"
                  type="range"
                  min={0}
                  max={10}
                  value={margin}
                  onChange={(e) => setMargin(Number(e.target.value))}
                  className="mt-2 w-full accent-[#0086BA]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#BAC0DD] uppercase">
                  Logo Central (opcional)
                </span>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#BAC0DD]/22 bg-[#0C1016] px-4 py-2.5 text-xs font-semibold text-[#E6EAF6] hover:border-[#38BDF8]">
                    <Upload className="h-4 w-4 text-[#38BDF8]" />
                    <span>{logoName || 'Selecionar imagem...'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                  {logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoDataUrl(null);
                        setLogoName('');
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs text-red-400 hover:underline"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remover logo
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[#9DA3BB]">
                  Máx: 200KB | PNG, JPG ou WebP
                </p>
                {logoError && (
                  <p className="mt-1 text-xs font-medium text-red-400">{logoError}</p>
                )}
              </div>
            </div>

            {/* Live Preview & Export Column */}
            <div className="flex flex-col justify-between rounded-[24px] border border-[#38BDF8]/30 bg-[#121821]/82 p-6 backdrop-blur-md sm:p-8 lg:col-span-5">
              <div>
                <h2 className="text-base font-bold text-white">Pré-visualização</h2>
                <div className="mt-5 flex min-h-[290px] items-center justify-center rounded-2xl border border-[#BAC0DD]/14 bg-[radial-gradient(#243040_1px,transparent_1px)] [background-size:16px_16px] p-6">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Pré-visualização do QR Code gerado"
                      className="max-h-[250px] max-w-[250px] rounded-xl shadow-[0_14px_38px_rgba(0,0,0,0.45)]"
                    />
                  ) : (
                    <p className="text-center text-sm text-[#9DA3BB]">
                      Digite uma URL ou texto para gerar o QR Code.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!previewUrl}
                    onClick={handleDownloadPng}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0086BA] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#009CD9] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download className="h-4 w-4" />
                    Baixar PNG
                  </button>
                  <button
                    type="button"
                    disabled={!previewUrl}
                    onClick={handleDownloadSvg}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#38BDF8]/50 bg-[#0086BA]/20 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0086BA]/40 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download className="h-4 w-4" />
                    Baixar SVG
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!text.trim()}
                    onClick={handleCopyText}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#BAC0DD]/20 bg-[#0C1016] px-4 py-2.5 text-xs font-semibold text-[#E6EAF6] hover:border-[#38BDF8] disabled:opacity-40"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar Link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!text.trim() || typeof navigator === 'undefined' || !navigator.share}
                    onClick={handleShare}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#BAC0DD]/20 bg-[#0C1016] px-4 py-2.5 text-xs font-semibold text-[#E6EAF6] hover:border-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Compartilhar
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* History Drawer Panel */}
          {historyOpen && (
            <div className="mt-8 rounded-2xl border border-[#BAC0DD]/16 bg-[#121821]/82 p-6 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Histórico recente</h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-red-400 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Limpar histórico
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="mt-3 text-sm text-[#9DA3BB]">
                  Nenhum QR Code baixado recentemente.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#BAC0DD]/10">
                  {history.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setText(item.text);
                          setFgColor(item.fgColor);
                          setBgColor(item.bgColor);
                        }}
                        className="cursor-pointer truncate text-left font-medium text-[#38BDF8] hover:underline"
                      >
                        {item.text}
                      </button>
                      <span className="text-xs text-[#9DA3BB]">{item.createdAt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

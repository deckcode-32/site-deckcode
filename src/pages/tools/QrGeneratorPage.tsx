import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  History,
  Link2,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SeoHead } from '@/components/ui/SeoHead';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';
import { QrCardsWireframeArt } from '@/components/overlays/BentoToolArt';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { usePageEntrance } from '@/hooks/usePageEntrance';
import {
  renderQrToDataUrl,
  renderQrToSvg,
  triggerDownload,
  validateQrLogoFile,
} from '@/services/qrExporter';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

interface QrHistoryItem {
  id: string;
  text: string;
  fgColor: string;
  bgColor: string;
  createdAt: string;
}

export function QrGeneratorPage() {
  const pageRef = useRef<HTMLElement | null>(null);
  usePageEntrance(pageRef, 'qr');

  const [text, setText] = useState('https://deckcode.com.br');
  const [size, setSize] = useState(320);
  const [fgColor, setFgColor] = useState('#FFFFFF');
  const [bgColor, setBgColor] = useState('#0A0A0A');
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

  const handleSwapColors = () => {
    audioEngine.trigger('hover', 0.4);
    setFgColor(bgColor);
    setBgColor(fgColor);
  };

  const handleDownloadPng = async () => {
    if (!previewUrl) return;
    audioEngine.trigger('confirm', 0.65);
    recordHistory();
    triggerDownload(previewUrl, 'deckcode-qrcode.png');
  };

  const handleDownloadSvg = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    audioEngine.trigger('confirm', 0.65);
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
    audioEngine.trigger('confirm', 0.5);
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
    audioEngine.trigger('hover', 0.45);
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
        jsonLd={[
          {
            '@type': 'SoftwareApplication',
            name: 'Gerador de QR Code Grátis com Logo — DeckCode',
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Web',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
            url: 'https://deckcode.com.br/ferramentas/gerador-qr-code',
            description:
              'Crie QR Codes personalizados com cores, fundo transparente, margem ajustável e logo central em PNG ou SVG.',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://deckcode.com.br/' },
              { '@type': 'ListItem', position: 2, name: 'Ferramentas', item: 'https://deckcode.com.br/ferramentas' },
              {
                '@type': 'ListItem',
                position: 3,
                name: 'Gerador de QR Code',
                item: 'https://deckcode.com.br/ferramentas/gerador-qr-code',
              },
            ],
          },
        ]}
      />

      <section
        ref={pageRef}
        className="mx-auto min-h-[calc(100vh-88px)] w-full max-w-[1160px] px-5 pt-28 pb-16 md:px-8 md:pt-32 md:pb-20"
      >
        <ToolPageHeader
          align="center"
          eyebrow="UTILITÁRIO DE EXPORTAÇÃO"
          title="Gerador de QR Code"
          description="Gere códigos QR vetoriais com estética editorial, logo central e exportação instantânea em PNG ou SVG."
          topRightSlot={
            <button
              type="button"
              onClick={() => {
                audioEngine.trigger('hover', 0.4);
                setHistoryOpen((v) => !v);
              }}
              onPointerEnter={() => setCursorMode('ring')}
              onPointerLeave={() => setCursorMode('default')}
              className={`orc-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[12px] font-medium ${
                historyOpen ? 'border-white/35 text-white' : 'text-white/80 hover:text-white'
              }`}
            >
              <History className="h-3.5 w-3.5 text-[#FFE3D6]" />
              <span>Histórico ({history.length})</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Controls Card */}
          <div
            data-reveal-left
            className="dc-obsidian-panel space-y-6 rounded-[22px] p-6 sm:p-7 lg:col-span-7"
          >
            <div>
              <label
                htmlFor="qr-url"
                className="ui-micro block text-[10.5px] tracking-[0.15em] text-white/45"
              >
                URL ou Texto *
              </label>
              <div className="relative mt-2">
                <input
                  id="qr-url"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="https://deckcode.com.br"
                  className="dc-obsidian-input w-full rounded-[12px] py-3 pr-10 pl-4 text-[14px]"
                />
                <Link2
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-white/35"
                />
              </div>
            </div>

            {/* Size + Color Pickers */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label
                  htmlFor="qr-size"
                  className="ui-micro block text-[10.5px] tracking-[0.15em] text-white/45"
                >
                  Tamanho
                </label>
                <div className="mt-2 flex overflow-hidden rounded-[12px] border border-white/14 bg-[#05070A]/85 focus-within:border-white/45">
                  <input
                    id="qr-size"
                    type="number"
                    min={128}
                    max={1024}
                    step={16}
                    value={size}
                    onChange={(e) => setSize(Number(e.target.value))}
                    className="tabular-nums w-full bg-transparent px-3.5 py-2.5 text-[13.5px] text-white focus:outline-none"
                  />
                  <span className="flex items-center border-l border-white/10 px-3 text-[12px] text-white/45">
                    px
                  </span>
                </div>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="qr-fg"
                  className="ui-micro block text-[10.5px] tracking-[0.15em] text-white/45"
                >
                  Cor do QR
                </label>
                <div className="mt-2 flex items-center gap-2.5 rounded-[12px] border border-white/14 bg-[#05070A]/85 px-3 py-2">
                  <input
                    id="qr-fg"
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    className="h-6 w-6 shrink-0 cursor-pointer rounded border border-white/20 bg-transparent"
                  />
                  <span className="tabular-nums font-mono text-[12px] text-white/80 uppercase">
                    {fgColor}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-4">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="qr-bg"
                    className="ui-micro block text-[10.5px] tracking-[0.15em] text-white/45"
                  >
                    Cor de Fundo
                  </label>
                  <button
                    type="button"
                    onClick={handleSwapColors}
                    title="Inverter cores (claro / escuro)"
                    className="inline-flex cursor-pointer items-center gap-1 text-[10px] tracking-[0.06em] text-white/45 uppercase transition-colors hover:text-[#FFE3D6]"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    <span>Inverter</span>
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2.5 rounded-[12px] border border-white/14 bg-[#05070A]/85 px-3 py-2">
                  <input
                    id="qr-bg"
                    type="color"
                    disabled={transparentBg}
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="h-6 w-6 shrink-0 cursor-pointer rounded border border-white/20 bg-transparent disabled:opacity-35"
                  />
                  <span className="tabular-nums font-mono text-[12px] text-white/80 uppercase">
                    {bgColor}
                  </span>
                </div>
              </div>
            </div>

            {/* Minimal Toggle Switch for Transparent Background */}
            <div className="flex items-center justify-between border-y border-white/[0.08] py-4">
              <button
                type="button"
                role="switch"
                aria-checked={transparentBg}
                onClick={() => {
                  audioEngine.trigger('hover', 0.35);
                  setTransparentBg((v) => !v);
                }}
                onPointerEnter={() => setCursorMode('ring')}
                onPointerLeave={() => setCursorMode('default')}
                className="inline-flex cursor-pointer items-center gap-3 text-[13.5px] text-white/85"
              >
                <span
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                    transparentBg
                      ? 'border-white/50 bg-white/90'
                      : 'border-white/18 bg-[#05070A]'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full transition-transform duration-200 ${
                      transparentBg
                        ? 'translate-x-5.5 bg-[#0A0A0A]'
                        : 'translate-x-1 bg-white/85'
                    }`}
                  />
                </span>
                <span>Fundo transparente</span>
              </button>

              <span className="text-[11.5px] text-white/40">
                {transparentBg ? 'Canal alpha ativo' : 'Fundo sólido'}
              </span>
            </div>

            {/* Hairline Quiet-Zone Slider */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="qr-margin"
                  className="ui-micro text-[10.5px] tracking-[0.15em] text-white/45"
                >
                  Margem (Quiet Zone)
                </label>
                <span className="tabular-nums font-mono text-[12.5px] text-white/85">
                  {margin}
                </span>
              </div>
              <input
                id="qr-margin"
                type="range"
                min={0}
                max={10}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="dc-range-hairline mt-3.5 w-full"
              />
            </div>

            {/* Dashed Obsidian Logo Uploader */}
            <div>
              <div className="flex items-center justify-between">
                <span className="ui-micro text-[10.5px] tracking-[0.15em] text-white/45">
                  Logo Central (Opcional)
                </span>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoDataUrl(null);
                      setLogoName('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] text-red-300/90 hover:text-red-200"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Remover logo</span>
                  </button>
                )}
              </div>

              <label
                onPointerEnter={() => setCursorMode('ring')}
                onPointerLeave={() => setCursorMode('default')}
                className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-[12px] border border-dashed border-white/18 bg-[#05070A]/65 px-4 py-3 text-[13px] font-medium text-white/80 transition-colors hover:border-white/38 hover:text-white"
              >
                <Upload className="h-4 w-4 text-white/60" />
                <span className="truncate">
                  {logoName || 'Selecionar logo central (PNG, JPG ou WebP)'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="sr-only"
                />
              </label>
              <p className="mt-1.5 text-[11.5px] text-white/40">
                Máx: 200KB · PNG, JPG ou WebP
              </p>
              {logoError && (
                <p className="mt-1 text-[12px] font-medium text-red-300">{logoError}</p>
              )}
            </div>
          </div>

          {/* Right Live Preview & Export Stage */}
          <div
            data-reveal-right
            className="dc-obsidian-panel relative flex flex-col justify-between overflow-hidden rounded-[22px] p-6 sm:p-7 lg:col-span-5"
          >
            {/* Subtle Isometric Card Fan Watermark */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-6 h-[165px] w-[260px] opacity-[0.16]"
            >
              <QrCardsWireframeArt />
            </div>

            <div className="relative z-10">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-white/80" aria-hidden="true" />
                <h2 className="ui-micro text-[11px] tracking-[0.16em] text-white/65">
                  Pré-visualização
                </h2>
              </div>

              {/* Framed Architectural Preview Stage with Corner Ticks */}
              <div className="relative mt-4 flex min-h-[292px] items-center justify-center rounded-[16px] border border-white/10 bg-[#05070A]/85 p-6">
                {/* Subtle inner dot texture */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[16px] bg-[radial-gradient(rgba(255,255,255,0.1)_1px,transparent_1px)] [background-size:18px_18px] opacity-40"
                />

                {/* 4 Architectural White Corner Ticks */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 border-t border-l border-white/30"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 right-3 h-3.5 w-3.5 border-t border-r border-white/30"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 border-b border-l border-white/30"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 bottom-3 h-3.5 w-3.5 border-r border-b border-white/30"
                />

                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Pré-visualização do QR Code gerado"
                    className="relative z-10 max-h-[224px] max-w-[224px] rounded-[12px] border border-white/10 shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
                  />
                ) : (
                  <p className="relative z-10 text-center text-[13px] text-white/45">
                    Digite uma URL ou texto para gerar o QR Code.
                  </p>
                )}
              </div>
            </div>

            {/* Export Action Pills */}
            <div className="relative z-10 mt-6 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!previewUrl}
                  onClick={handleDownloadPng}
                  onPointerEnter={() => {
                    setCursorMode('ring');
                    audioEngine.trigger('hover', 0.45);
                  }}
                  onPointerLeave={() => setCursorMode('default')}
                  className="dc-pill-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Baixar PNG</span>
                </button>

                <button
                  type="button"
                  disabled={!previewUrl}
                  onClick={handleDownloadSvg}
                  onPointerEnter={() => {
                    setCursorMode('ring');
                    audioEngine.trigger('hover', 0.45);
                  }}
                  onPointerLeave={() => setCursorMode('default')}
                  className="orc-glass inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-medium text-white/90 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Baixar SVG</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={!text.trim()}
                  onClick={handleCopyText}
                  onPointerEnter={() => setCursorMode('ring')}
                  onPointerLeave={() => setCursorMode('default')}
                  className="orc-glass inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-medium text-white/75 hover:text-white disabled:opacity-35"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#FFE3D6]" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!text.trim() || typeof navigator === 'undefined' || !navigator.share}
                  onClick={handleShare}
                  onPointerEnter={() => setCursorMode('ring')}
                  onPointerLeave={() => setCursorMode('default')}
                  className="orc-glass inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-medium text-white/75 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Compartilhar</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Hairline History Drawer */}
        {historyOpen && (
          <div className="dc-obsidian-panel mt-6 rounded-[20px] p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFE3D6]" aria-hidden="true" />
                <h2 className="ui-micro text-[11px] tracking-[0.16em] text-white/70">
                  Histórico recente
                </h2>
              </div>

              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-red-300/85 hover:text-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Limpar histórico</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="mt-4 text-[13.5px] text-white/45">
                Nenhum QR Code baixado recentemente.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-white/[0.08]">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-[13.5px]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setText(item.text);
                        setFgColor(item.fgColor);
                        setBgColor(item.bgColor);
                      }}
                      className="cursor-pointer truncate text-left font-medium text-white/90 transition-colors hover:text-[#FFE3D6]"
                    >
                      {item.text}
                    </button>
                    <span className="tabular-nums text-[12px] text-white/45">
                      {item.createdAt}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play, Plus, Square, Trash2 } from 'lucide-react';
import { SeoHead } from '@/components/ui/SeoHead';
import { ToolPageHeader } from '@/components/tools/ToolPageHeader';
import { ClockWireframeArt } from '@/components/overlays/BentoToolArt';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { usePageEntrance } from '@/hooks/usePageEntrance';
import { downloadCsv } from '@/services/csvExporter';
import { formatSeconds } from '@/services/timeFormatter';
import { audioEngine } from '@/audio/DeckCodeAudioEngine';
import { setCursorMode } from '@/motion/worldState';

interface TimeRecord {
  id: string;
  dateTime: string;
  durationSeconds: number;
  comment: string;
}

const RING_RADIUS = 112;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function TimeTrackerPage() {
  const pageRef = useRef<HTMLElement | null>(null);
  usePageEntrance(pageRef, 'clock');

  const [records, setRecords] = useLocalStorage<TimeRecord[]>(
    'deckcode_marcador_ponto_v1',
    [],
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [comment, setComment] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('30');
  const [customComment, setCustomComment] = useState('');

  useEffect(() => {
    if (status !== 'running') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status]);

  const handleStart = () => {
    audioEngine.unlock();
    audioEngine.trigger('confirm', 0.55);
    setStatus('running');
  };

  const handlePause = () => {
    audioEngine.trigger('hover', 0.45);
    setStatus('paused');
  };

  const handleFinish = () => {
    if (elapsedSeconds <= 0) return;
    audioEngine.trigger('confirm', 0.72);
    const entry: TimeRecord = {
      id: crypto.randomUUID(),
      dateTime: new Date().toLocaleString('pt-BR'),
      durationSeconds: elapsedSeconds,
      comment: comment.trim() || 'Registro de trabalho',
    };
    setRecords((prev) => [entry, ...prev]);
    setElapsedSeconds(0);
    setComment('');
    setStatus('idle');
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(customMinutes);
    if (!Number.isFinite(mins) || mins <= 0) return;
    audioEngine.trigger('confirm', 0.6);
    const entry: TimeRecord = {
      id: crypto.randomUUID(),
      dateTime: new Date().toLocaleString('pt-BR'),
      durationSeconds: Math.round(mins * 60),
      comment: customComment.trim() || 'Ponto customizado',
    };
    setRecords((prev) => [entry, ...prev]);
    setCustomMinutes('30');
    setCustomComment('');
    setShowCustomForm(false);
  };

  const handleRemove = (id: string) => {
    audioEngine.trigger('hoverOut', 0.4);
    setRecords((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportCsv = () => {
    if (records.length === 0) return;
    audioEngine.trigger('confirm', 0.65);
    downloadCsv({
      filename: `marcador-de-ponto-${new Date().toISOString().slice(0, 10)}.csv`,
      headers: ['Data/Hora', 'Tempo', 'Comentário'],
      rows: records.map((r) => [
        r.dateTime,
        formatSeconds(r.durationSeconds),
        r.comment,
      ]),
    });
  };

  const totalTrackedSeconds = records.reduce((acc, r) => acc + r.durationSeconds, 0);

  // Smooth circular second-hand sweep (shows a subtle sculptural 32% arc while idle)
  const ringProgress =
    status === 'idle' && elapsedSeconds === 0
      ? 0.34
      : Math.max(0.04, (elapsedSeconds % 60) / 60 || 1);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - ringProgress);

  const statusLabel =
    status === 'running' ? 'EM ANDAMENTO' : status === 'paused' ? 'PAUSADO' : 'PRONTO';

  return (
    <>
      <SeoHead
        title="Marcador de Ponto Online com Exportação CSV"
        description="Ferramenta gratuita da DeckCode para marcar ponto, controlar horas trabalhadas, adicionar anotações e baixar planilha CSV."
        path="/ferramentas/marcador-de-ponto"
        jsonLd={[
          {
            '@type': 'SoftwareApplication',
            name: 'Marcador de Ponto Online — DeckCode',
            applicationCategory: 'ProductivityApplication',
            operatingSystem: 'Web',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
            url: 'https://deckcode.com.br/ferramentas/marcador-de-ponto',
            description:
              'Controle horas trabalhadas, adicione anotações e exporte planilha CSV gratuitamente direto no navegador.',
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://deckcode.com.br/' },
              { '@type': 'ListItem', position: 2, name: 'Ferramentas', item: 'https://deckcode.com.br/ferramentas' },
              {
                '@type': 'ListItem',
                position: 3,
                name: 'Marcador de Ponto',
                item: 'https://deckcode.com.br/ferramentas/marcador-de-ponto',
              },
            ],
          },
        ]}
      />

      <section
        ref={pageRef}
        className="mx-auto min-h-[calc(100vh-88px)] w-full max-w-[1040px] px-5 pt-28 pb-16 md:px-8 md:pt-32 md:pb-20"
      >
        <ToolPageHeader
          eyebrow="UTILITÁRIO DE PRODUTIVIDADE"
          title="Marcador de Ponto"
          description="Controle suas sessões de foco com precisão, salvamento local automático e exportação rápida em planilha CSV."
          headerRightSlot={
            <div className="dc-obsidian-panel rounded-[18px] px-5 py-3.5 text-left sm:text-right">
              <span className="ui-micro block text-[10px] tracking-[0.18em] text-white/45">
                TOTAL ACUMULADO
              </span>
              <span className="tabular-nums mt-1.5 block text-[24px] leading-none font-medium tracking-[0.02em] text-white sm:text-[26px]">
                {formatSeconds(totalTrackedSeconds)}
              </span>
            </div>
          }
        />

        {/* Stopwatch Glass Stage */}
        <div
          data-reveal-stage
          className="dc-obsidian-panel relative overflow-hidden rounded-[24px] p-6 text-center sm:p-10"
        >
          {/* Subtle Monochrome Isometric Clock Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-4 -right-6 h-[190px] w-[250px] opacity-[0.22]"
          >
            <ClockWireframeArt />
          </div>

          {/* Sculpted Circular Progress Ring + Tabular Stopwatch Readout */}
          <div className="relative mx-auto flex h-[232px] w-[232px] items-center justify-center sm:h-[268px] sm:w-[268px]">
            <svg
              viewBox="0 0 248 248"
              className="absolute inset-0 h-full w-full -rotate-90"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="dc-stopwatch-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="55%" stopColor="#FFE3D6" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.22)" />
                </linearGradient>
              </defs>
              <circle
                cx="124"
                cy="124"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.11)"
                strokeWidth="1.5"
              />
              <circle
                cx="124"
                cy="124"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#dc-stopwatch-arc)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                style={{
                  transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </svg>

            <div className="relative z-10 flex flex-col items-center">
              <div
                aria-live="polite"
                className="tabular-nums text-[36px] leading-none font-medium tracking-[0.04em] text-white sm:text-[44px]"
              >
                {formatSeconds(elapsedSeconds)}
              </div>
              <div className="mt-3 inline-flex items-center gap-2">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    status === 'running'
                      ? 'emerald-dot-pulse'
                      : status === 'paused'
                        ? 'bg-[#FFE3D6]'
                        : 'bg-white/35'
                  }`}
                  aria-hidden="true"
                />
                <span className="ui-micro text-[10px] tracking-[0.18em] text-white/45">
                  {statusLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Activity Comment Input */}
          <div className="relative z-10 mx-auto mt-7 max-w-[540px]">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Atividade ou comentário atual (opcional)..."
              className="dc-obsidian-input w-full rounded-[12px] px-4 py-3 text-[13.5px]"
            />
          </div>

          {/* Monochrome Pill Controls */}
          <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {status === 'idle' && (
              <button
                type="button"
                onClick={handleStart}
                onPointerEnter={() => {
                  setCursorMode('ring');
                  audioEngine.trigger('hover', 0.45);
                }}
                onPointerLeave={() => setCursorMode('default')}
                className="dc-pill-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-[13px] font-semibold"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Iniciar</span>
              </button>
            )}

            {status === 'running' && (
              <button
                type="button"
                onClick={handlePause}
                onPointerEnter={() => {
                  setCursorMode('ring');
                  audioEngine.trigger('hover', 0.45);
                }}
                onPointerLeave={() => setCursorMode('default')}
                className="dc-pill-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-[13px] font-semibold"
              >
                <Pause className="h-3.5 w-3.5 fill-current" />
                <span>Pausar</span>
              </button>
            )}

            {status === 'paused' && (
              <button
                type="button"
                onClick={handleStart}
                onPointerEnter={() => {
                  setCursorMode('ring');
                  audioEngine.trigger('hover', 0.45);
                }}
                onPointerLeave={() => setCursorMode('default')}
                className="dc-pill-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-[13px] font-semibold"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Retomar</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleFinish}
              disabled={elapsedSeconds === 0}
              onPointerEnter={() => setCursorMode('ring')}
              onPointerLeave={() => setCursorMode('default')}
              className="orc-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-medium text-white/90 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Square className="h-3.5 w-3.5" />
              <span>Finalizar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.trigger('hover', 0.35);
                setShowCustomForm((v) => !v);
              }}
              onPointerEnter={() => setCursorMode('ring')}
              onPointerLeave={() => setCursorMode('default')}
              className={`orc-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-medium ${
                showCustomForm ? 'border-white/35 text-white' : 'text-white/80 hover:text-white'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ponto manual</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={records.length === 0}
              onPointerEnter={() => setCursorMode('ring')}
              onPointerLeave={() => setCursorMode('default')}
              className="orc-glass inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-medium text-white/85 hover:text-[#FFE3D6] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar CSV</span>
            </button>
          </div>

          {/* Collapsible Manual Entry Form */}
          {showCustomForm && (
            <form
              onSubmit={handleAddCustom}
              className="relative z-10 mx-auto mt-6 grid max-w-[580px] grid-cols-1 gap-3 rounded-[16px] border border-white/14 bg-[#05070A]/85 p-4 text-left sm:grid-cols-12"
            >
              <div className="sm:col-span-3">
                <label
                  htmlFor="manual-minutes"
                  className="ui-micro block text-[10px] tracking-[0.14em] text-white/50"
                >
                  Minutos
                </label>
                <input
                  id="manual-minutes"
                  type="number"
                  min={1}
                  max={1440}
                  required
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className="dc-obsidian-input tabular-nums mt-1.5 w-full rounded-[10px] px-3 py-2 text-[13px]"
                />
              </div>
              <div className="sm:col-span-6">
                <label
                  htmlFor="manual-comment"
                  className="ui-micro block text-[10px] tracking-[0.14em] text-white/50"
                >
                  Atividade
                </label>
                <input
                  id="manual-comment"
                  type="text"
                  value={customComment}
                  onChange={(e) => setCustomComment(e.target.value)}
                  placeholder="Ex.: Reunião de alinhamento"
                  className="dc-obsidian-input mt-1.5 w-full rounded-[10px] px-3 py-2 text-[13px]"
                />
              </div>
              <div className="flex items-end sm:col-span-3">
                <button
                  type="submit"
                  className="dc-pill-primary w-full cursor-pointer rounded-full px-4 py-2 text-[13px] font-semibold"
                >
                  Salvar
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Hairline Session Log Table */}
        <div
          data-reveal-table
          className="dc-obsidian-panel mt-6 overflow-hidden rounded-[20px]"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-white/10 bg-white/[0.025] text-[10.5px] font-medium tracking-[0.14em] text-white/45 uppercase">
                <tr>
                  <th className="px-6 py-4">Data / Hora</th>
                  <th className="px-6 py-4">Tempo</th>
                  <th className="px-6 py-4">Atividade</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {records.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-12 text-center text-[13.5px] text-white/45"
                    >
                      Nenhum registro salvo ainda. Clique em Iniciar ou adicione um ponto
                      manual.
                    </td>
                  </tr>
                ) : (
                  records.map((rec) => (
                    <tr
                      key={rec.id}
                      className="transition-colors duration-200 hover:bg-white/[0.03]"
                    >
                      <td className="tabular-nums whitespace-nowrap px-6 py-4 text-white/60">
                        {rec.dateTime}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-6 py-4 font-medium text-white">
                        {formatSeconds(rec.durationSeconds)}
                      </td>
                      <td className="px-6 py-4 text-white/85">{rec.comment}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(rec.id)}
                          onPointerEnter={() => setCursorMode('ring')}
                          onPointerLeave={() => setCursorMode('default')}
                          aria-label="Excluir registro"
                          className="inline-flex cursor-pointer items-center justify-center rounded-full p-2 text-white/40 transition-colors hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}

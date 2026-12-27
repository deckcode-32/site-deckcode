import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { SeoHead } from '@/components/ui/SeoHead';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { downloadCsv } from '@/services/csvExporter';
import { formatSeconds } from '@/services/timeFormatter';

interface TimeRecord {
  id: string;
  dateTime: string;
  durationSeconds: number;
  comment: string;
}

export function TimeTrackerPage() {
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
    setStatus('running');
  };

  const handlePause = () => {
    setStatus('paused');
  };

  const handleFinish = () => {
    if (elapsedSeconds <= 0) return;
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
    setRecords((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportCsv = () => {
    if (records.length === 0) return;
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

  return (
    <>
      <SeoHead
        title="Marcador de Ponto Online com Exportação CSV"
        description="Ferramenta gratuita da DeckCode para marcar ponto, controlar horas trabalhadas, adicionar anotações e baixar planilha CSV."
        path="/ferramentas/marcador-de-ponto"
      />

      <section className="min-h-screen bg-transparent pt-32 pb-20">
        <div className="mx-auto max-w-[1040px] px-5 md:px-8">
          <Link
            to="/ferramentas"
            className="inline-flex items-center gap-2 text-sm text-[#9DA3BB] transition-colors hover:text-[#38BDF8]"
          >
            <ArrowLeft className="h-4 w-4" />
            Todas as ferramentas
          </Link>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">
                Marcador de Ponto
              </h1>
              <p className="mt-2 text-sm text-[#9DA3BB]">
                Controle sua jornada com salvamento automático local e exportação
                rápida em planilha CSV.
              </p>
            </div>
            <div className="rounded-2xl border border-[#38BDF8]/30 bg-[#121821]/82 px-5 py-3 text-right backdrop-blur-md">
              <span className="block text-xs text-[#9DA3BB]">Total acumulado</span>
              <span className="tabular-nums text-xl font-bold text-[#38BDF8]">
                {formatSeconds(totalTrackedSeconds)}
              </span>
            </div>
          </div>

          {/* Stopwatch Panel */}
          <div className="mt-8 rounded-[26px] border border-[#BAC0DD]/16 bg-[#121821]/82 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-md sm:p-10">
            <div
              aria-live="polite"
              className="tabular-nums bg-gradient-to-b from-white to-[#BAC0DD] bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-7xl"
            >
              {formatSeconds(elapsedSeconds)}
            </div>

            <div className="mx-auto mt-6 max-w-md">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Comentário ou atividade atual (opcional)..."
                className="w-full rounded-xl border border-[#BAC0DD]/20 bg-[#0C1016] px-4 py-2.5 text-sm text-white placeholder:text-[#9DA3BB]/60 focus:border-[#38BDF8]"
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {status === 'idle' && (
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0086BA] px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,134,186,0.45)] transition-colors hover:bg-[#009CD9]"
                >
                  <Play className="h-4 w-4" />
                  Iniciar
                </button>
              )}

              {status === 'running' && (
                <button
                  type="button"
                  onClick={handlePause}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#38BDF8]/50 bg-[#0086BA]/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0086BA]/40"
                >
                  <Pause className="h-4 w-4" />
                  Pausar
                </button>
              )}

              {status === 'paused' && (
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0086BA] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#009CD9]"
                >
                  <Play className="h-4 w-4" />
                  Retomar
                </button>
              )}

              <button
                type="button"
                onClick={handleFinish}
                disabled={elapsedSeconds === 0}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#BAC0DD]/25 bg-[#0C1016] px-6 py-3 text-sm font-semibold text-[#E6EAF6] transition-colors hover:border-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Square className="h-4 w-4" />
                Finalizar
              </button>

              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#BAC0DD]/25 bg-[#0C1016] px-5 py-3 text-sm font-medium text-[#BAC0DD] transition-colors hover:border-[#38BDF8] hover:text-white"
              >
                <Plus className="h-4 w-4" />
                Adicionar Ponto Customizado
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={records.length === 0}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#38BDF8]/40 bg-[#0086BA]/15 px-5 py-3 text-sm font-semibold text-[#38BDF8] transition-colors hover:bg-[#0086BA]/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download className="h-4 w-4" />
                Baixar Planilha CSV
              </button>
            </div>

            {/* Custom Entry Form */}
            {showCustomForm && (
              <form
                onSubmit={handleAddCustom}
                className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-3 rounded-2xl border border-[#38BDF8]/30 bg-[#0C1016] p-4 text-left sm:grid-cols-12"
              >
                <div className="sm:col-span-3">
                  <label className="block text-xs text-[#9DA3BB]">Minutos</label>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    required
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#BAC0DD]/20 bg-[#121821] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="sm:col-span-6">
                  <label className="block text-xs text-[#9DA3BB]">Comentário</label>
                  <input
                    type="text"
                    value={customComment}
                    onChange={(e) => setCustomComment(e.target.value)}
                    placeholder="Ex.: Reunião de alinhamento"
                    className="mt-1 w-full rounded-lg border border-[#BAC0DD]/20 bg-[#121821] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="flex items-end sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full cursor-pointer rounded-lg bg-[#0086BA] px-4 py-2 text-sm font-semibold text-white hover:bg-[#009CD9]"
                  >
                    Salvar
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Records Table */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-[#BAC0DD]/14 bg-[#121821]/82 backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#BAC0DD]/12 bg-[#0E131B] text-xs font-semibold text-[#9DA3BB] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Data/Hora</th>
                    <th className="px-5 py-3.5">Tempo</th>
                    <th className="px-5 py-3.5">Comentário</th>
                    <th className="px-5 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#BAC0DD]/10">
                  {records.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-10 text-center text-sm text-[#9DA3BB]"
                      >
                        Nenhum registro ainda. Clique em Iniciar ou adicione um ponto
                        customizado.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[#18202C]/60">
                        <td className="whitespace-nowrap px-5 py-3.5 text-[#BAC0DD]">
                          {rec.dateTime}
                        </td>
                        <td className="tabular-nums whitespace-nowrap px-5 py-3.5 font-semibold text-[#38BDF8]">
                          {formatSeconds(rec.durationSeconds)}
                        </td>
                        <td className="px-5 py-3.5 text-[#E6EAF6]">{rec.comment}</td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemove(rec.id)}
                            aria-label="Excluir registro"
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-[#9DA3BB] transition-colors hover:bg-red-500/15 hover:text-red-400"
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
        </div>
      </section>
    </>
  );
}

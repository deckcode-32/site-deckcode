import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { HomePage } from '@/pages/HomePage';

const ToolsHubPage = lazy(() =>
  import('@/pages/ToolsHubPage').then((m) => ({ default: m.ToolsHubPage })),
);
const TimeTrackerPage = lazy(() =>
  import('@/pages/tools/TimeTrackerPage').then((m) => ({ default: m.TimeTrackerPage })),
);
const SeoPromptsPage = lazy(() =>
  import('@/pages/tools/SeoPromptsPage').then((m) => ({ default: m.SeoPromptsPage })),
);
const QrGeneratorPage = lazy(() =>
  import('@/pages/tools/QrGeneratorPage').then((m) => ({ default: m.QrGeneratorPage })),
);
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

function DeepLinkCaseRoute() {
  const { slug } = useParams<{ slug: string }>();
  return <HomePage initialCaseSlug={slug} />;
}

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#0A0A0A]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/80 border-t-transparent" />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/portfolio" element={<HomePage />} />
            <Route path="/portfolio/:slug" element={<DeepLinkCaseRoute />} />
            <Route path="/ferramentas" element={<ToolsHubPage />} />
            <Route path="/ferramentas/marcador-de-ponto" element={<TimeTrackerPage />} />
            <Route path="/ferramentas/chat-gpt" element={<SeoPromptsPage />} />
            <Route path="/ferramentas/gerador-qr-code" element={<QrGeneratorPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </Layout>
    </BrowserRouter>
  );
}

export default App;

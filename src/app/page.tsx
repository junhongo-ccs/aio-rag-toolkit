import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col">
      {/* ヘッダー: 8pxグリッド基本(高さ64px, 上下パディング16px) */}
      <header className="flex h-16 items-center justify-between border-b border-slate-200">
        <h1 className="text-lg font-semibold tracking-tight">
          AIO / RAG Toolkit
        </h1>
        <nav className="flex gap-6 text-sm text-slate-600">
          <Link href="/aio" className="font-medium text-brand-600 hover:underline">
            AIOエディタ・JSON-LD生成
          </Link>
          <Link href="/rag" className="font-medium text-brand-600 hover:underline">
            RAG構築ツール
          </Link>
        </nav>
      </header>

      {/* コンテンツ本体: 1920x1080基準で間延びしない密度を意識 */}
      <section className="grid flex-1 grid-cols-1 gap-6 py-8 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between shadow-sm">
          <div>
            <h2 className="mb-2 text-base font-semibold text-slate-800">
              ① AIOエディタ・JSON-LD生成 (フェーズ5)
            </h2>
            <p className="mb-4 text-sm text-slate-600 leading-relaxed">
              キーワードやコピペテキストから、GoogleのAI OverviewsやAI回答エンジン（SGE）等に引用されやすい「FAQPage」や「Article」の構造化データ（JSON-LD）をGemini AIが自動生成・最適化します。
            </p>
          </div>
          <Link
            href="/aio"
            className="inline-block rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 self-start"
          >
            AIOジェネレーターを開く
          </Link>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between shadow-sm">
          <div>
            <h2 className="mb-2 text-base font-semibold text-slate-800">
              ② RAG構築ツール (フェーズ1〜3)
            </h2>
            <p className="mb-4 text-sm text-slate-600 leading-relaxed">
              Excelからの高速チャンク化、URLからのクロール、そしてPowerPointやPDF、WordからのGemini高精度RAG用構造化Markdownへの一括変換が可能です。
            </p>
          </div>
          <Link
            href="/rag"
            className="inline-block rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 self-start"
          >
            RAG構築ツールを開く
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        RAGドキュメント変換（Excel/PPTX/PDF/URL） ＆ AIO JSON-LD生成（FAQPage/Article）機能 実装完了
      </footer>
    </main>
  );
}

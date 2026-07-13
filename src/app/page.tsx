export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col">
      {/* ヘッダー: 8pxグリッド基本(高さ64px, 上下パディング16px) */}
      <header className="flex h-16 items-center justify-between border-b border-slate-200">
        <h1 className="text-lg font-semibold tracking-tight">
          AIO / RAG Toolkit
        </h1>
        <nav className="flex gap-6 text-sm text-slate-600">
          <span className="cursor-not-allowed opacity-50">AIOエディタ</span>
          <span className="cursor-not-allowed opacity-50">RAG構築ツール</span>
        </nav>
      </header>

      {/* コンテンツ本体: 1920x1080基準で間延びしない密度を意識 */}
      <section className="grid flex-1 grid-cols-1 gap-6 py-8 md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-2 text-base font-semibold">
            ① AIOエディタ(準備中)
          </h2>
          <p className="text-sm text-slate-600">
            キーワード入力からサブクエリ予測・構成案作成・執筆アシスト・JSON-LD生成までを行う機能を、フェーズ5で実装予定です。
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-2 text-base font-semibold">
            ② RAG構築ツール(準備中)
          </h2>
          <p className="text-sm text-slate-600">
            Excel/URLクロールからチャンク化・Dify連携までを行う機能を、フェーズ1〜4で実装予定です。
          </p>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        フェーズ0: 雛形構築完了(Next.js + TypeScript + Tailwind CSS)
      </footer>
    </main>
  );
}

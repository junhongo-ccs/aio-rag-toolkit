'use client';

import { useState } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { SiteLogoLink } from '@/components/site-logo-link';

type Status = 'idle' | 'loading' | 'success' | 'error';
type Tab = 'file' | 'url';

export default function RagBuilderPage() {
  const [activeTab, setActiveTab] = useState<Tab>('file');

  // ファイル変換用ステート（Excel, PPTX, PDF, DOCX）
  const [file, setFile] = useState<globalThis.File | null>(null);
  const [fileCategory, setFileCategory] = useState<string>('');
  const [fileStatus, setFileStatus] = useState<Status>('idle');
  const [fileMessage, setFileMessage] = useState<string>('');
  const [fileChunkCount, setFileChunkCount] = useState<number | null>(null);

  // URLクロール用ステート
  const [crawlUrl, setCrawlUrl] = useState<string>('');
  const [crawlCategory, setCrawlCategory] = useState<string>('');
  const [crawlStatus, setCrawlStatus] = useState<Status>('idle');
  const [crawlMessage, setCrawlMessage] = useState<string>('');

  const handleFileSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) {
      setFileStatus('error');
      setFileMessage('ファイルを選択してください。');
      return;
    }

    setFileStatus('loading');
    setFileMessage(`ファイルを受け付けました。変換中...`);
    setFileChunkCount(null);

    const ext = file.name.split('.').pop()?.toLowerCase();
    const isExcel = ext === 'xlsx' || ext === 'xls';
    const isDocOrPptOrPdf = ext === 'pdf' || ext === 'pptx' || ext === 'ppt' || ext === 'docx' || ext === 'doc';

    if (!isExcel && !isDocOrPptOrPdf) {
      setFileStatus('error');
      setFileMessage('サポートされていないファイル形式です。Excel, PPTX, PDF, Word ファイルを選択してください。');
      return;
    }

    try {
      if (isExcel) {
        const [{ parseExcelToQARowsInBrowser }, { generateSingleMarkdown }] = await Promise.all([
          import('@/lib/excel-browser'),
          import('@/lib/chunk'),
        ]);
        const rows = parseExcelToQARowsInBrowser(await file.arrayBuffer());

        if (rows.length === 0) {
          throw new Error('有効なQ&A行が見つかりませんでした。列名(質問・回答)や中身をご確認ください。');
        }

        const markdownContent = generateSingleMarkdown(rows);
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'chunks';
        const blob = new Blob([markdownContent], { type: 'text/markdown; charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${baseName}.md`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);

        setFileChunkCount(rows.length);
        setFileStatus('success');
        setFileMessage('変換が完了しました。Markdownファイルをダウンロードしました。');
        return;
      }

      const formData = new FormData();
      formData.append('file', file);
      if (fileCategory) {
        formData.append('category', fileCategory);
      }

      const response = await fetch('/api/document-to-chunks', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(errorBody?.error ?? '変換に失敗しました。');
      }

      const countHeader = response.headers.get('X-Chunk-Count');
      setFileChunkCount(countHeader ? Number(countHeader) : null);

      const contentDisposition = response.headers.get('Content-Disposition');
      let downloadFileName = 'knowledge.md';
      if (contentDisposition) {
        const matchStar = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
        if (matchStar && matchStar[1]) {
          downloadFileName = decodeURIComponent(matchStar[1]);
        } else {
          const matchNormal = contentDisposition.match(/filename="?([^";]+)"?/i);
          if (matchNormal && matchNormal[1]) {
            downloadFileName = matchNormal[1];
          }
        }
      } else if (file) {
        const dotIndex = file.name.lastIndexOf('.');
        const baseName = dotIndex !== -1 ? file.name.substring(0, dotIndex) : 'chunks';
        downloadFileName = `${baseName}.md`;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setFileStatus('success');
      setFileMessage(isExcel 
        ? '変換が完了しました。Markdownファイルをダウンロードしました。' 
        : 'Geminiによる高精度構造化＆Markdown変換が完了しました。ファイルをダウンロードしました。'
      );
    } catch (error) {
      setFileStatus('error');
      setFileMessage(
        error instanceof Error ? error.message : '予期しないエラーが発生しました。',
      );
    }
  };

  const handleCrawlSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!crawlUrl) {
      setCrawlStatus('error');
      setCrawlMessage('URLを入力してください。');
      return;
    }

    setCrawlStatus('loading');
    setCrawlMessage('');

    try {
      const response = await fetch('/api/url-to-chunks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: crawlUrl,
          category: crawlCategory || undefined,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(errorBody?.error ?? 'クロールおよび変換に失敗しました。');
      }

      const contentDisposition = response.headers.get('Content-Disposition');
      let downloadFileName = 'web-knowledge.md';
      if (contentDisposition) {
        const matchStar = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
        if (matchStar && matchStar[1]) {
          downloadFileName = decodeURIComponent(matchStar[1]);
        } else {
          const matchNormal = contentDisposition.match(/filename="?([^";]+)"?/i);
          if (matchNormal && matchNormal[1]) {
            downloadFileName = matchNormal[1];
          }
        }
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setCrawlStatus('success');
      setCrawlMessage('クロールとAI変換が完了しました。Markdownファイルをダウンロードしました。');
    } catch (error) {
      setCrawlStatus('error');
      setCrawlMessage(
        error instanceof Error ? error.message : '予期しないエラーが発生しました。',
      );
    }
  };

  return (
    <main className="flex min-h-screen flex-col pb-12">
      <header className="flex items-center border-b border-slate-200 py-3">
        <SiteLogoLink />
      </header>

      <div className="py-4">
        <Breadcrumb
          items={[
            { label: 'ホーム', href: '/' },
            { label: 'RAG構築ツール' },
          ]}
        />
      </div>

      {/* タブ切り替え */}
      <div className="mt-6 flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('file')}
          className={`px-6 py-3 text-sm font-semibold transition ${
            activeTab === 'file'
              ? 'border-b-2 border-brand-600 text-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          📄 ファイルから一括変換 (Excel, PPTX, PDF, Word)
        </button>
        <button
          onClick={() => setActiveTab('url')}
          className={`px-6 py-3 text-sm font-semibold transition ${
            activeTab === 'url'
              ? 'border-b-2 border-brand-600 text-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          🌐 URLからクロール&AI変換 (フェーズ2)
        </button>
      </div>

      <section className="grid flex-1 grid-cols-1 gap-6 py-8 lg:grid-cols-[minmax(0,480px)_1fr]">
        {activeTab === 'file' ? (
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-base font-semibold text-slate-800">
              ① ナレッジファイルをアップロード
            </h2>

            <form onSubmit={handleFileSubmit} className="flex flex-col gap-4">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500 hover:border-brand-500 hover:text-brand-600">
                <span>
                  {file ? file.name : 'クリックしてファイルを選択'}
                </span>
                <span className="text-xs text-slate-400">
                  対応形式: .xlsx, .xls, .pptx, .ppt, .pdf, .docx, .doc
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.pptx,.ppt,.pdf,.docx,.doc"
                  className="hidden"
                  onChange={(e) => {
                    const nextFile = e.target.files?.[0] ?? null;
                    setFile(nextFile);
                    setFileChunkCount(null);

                    if (!nextFile) {
                      setFileStatus('idle');
                      setFileMessage('');
                      return;
                    }

                    setFileStatus('success');
                    setFileMessage(`ファイルを受け付けました: ${nextFile.name}`);
                  }}
                />
              </label>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">カテゴリ (任意)</label>
                <input
                  type="text"
                  placeholder="例: 社内マニュアル、営業資料、製品Q&A"
                  value={fileCategory}
                  onChange={(e) => setFileCategory(e.target.value)}
                  className="rounded-md border border-slate-300 bg-slate-50 p-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>

              <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-500">
                <p className="mb-1 font-medium text-slate-600">
                  ファイルの自動判定と最適化
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Excel (.xlsx / .xls)</strong>: ブラウザ内でQ&Aリストを抽出します（ファイルはサーバーへ送信されません）。</li>
                  <li><strong>パワポ (.pptx / .ppt)</strong>: スライドのタイトルと詳細情報をGemini AIが美しく見出し分割します。</li>
                  <li><strong>PDF / Word (.pdf / .docx)</strong>: 複雑なレイアウトから不要なノイズを除去し、トピック毎に最適構造化します。</li>
                </ul>
              </div>

              <button
                type="submit"
                disabled={fileStatus === 'loading'}
                className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {fileStatus === 'loading'
                  ? 'ファイルを受け取りました。変換中...'
                  : '変換してMarkdownをダウンロード'}
              </button>

              {fileMessage && (
                <div
                  className={`inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${
                    fileStatus === 'error'
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : fileStatus === 'loading'
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      fileStatus === 'error'
                        ? 'bg-red-100 text-red-700'
                        : fileStatus === 'loading'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {fileStatus === 'error' ? '!' : '✓'}
                  </span>
                  <span>{fileMessage}</span>
                  {fileChunkCount !== null && fileStatus !== 'error' && (
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold">
                      {fileChunkCount}件
                    </span>
                  )}
                </div>
              )}
            </form>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-base font-semibold text-slate-800">
              ① クロール対象のURLとカテゴリを入力
            </h2>

            <form onSubmit={handleCrawlSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">クロール対象URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://example.com/faq"
                  value={crawlUrl}
                  onChange={(e) => setCrawlUrl(e.target.value)}
                  className="rounded-md border border-slate-300 bg-slate-50 p-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">カテゴリ (任意)</label>
                <input
                  type="text"
                  placeholder="製品マニュアル、よくある質問等"
                  value={crawlCategory}
                  onChange={(e) => setCrawlCategory(e.target.value)}
                  className="rounded-md border border-slate-300 bg-slate-50 p-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                />
              </div>

              <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-500">
                <p className="mb-1 font-medium text-slate-600">
                  動作の仕組み
                </p>
                <p className="leading-relaxed">
                  入力されたWebページの内容を取得し、Gemini 3.5-Flash が不要なナビゲーションやフッターを排除して主要なトピックを抽出します。
                  抽出した情報はDifyの「見出し（Heading）で分割」でそのまま使えるMarkdown形式に自動で構造化されます。
                </p>
              </div>

              <button
                type="submit"
                disabled={crawlStatus === 'loading'}
                className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {crawlStatus === 'loading' ? 'AIクロール変換中...' : 'クロールしてMarkdownをダウンロード'}
              </button>

              {crawlMessage && (
                <p
                  className={`text-sm ${
                    crawlStatus === 'error' ? 'text-red-600' : 'text-emerald-600'
                  }`}
                >
                  {crawlStatus === 'success' ? '✅ ' : '⚠️ '}
                  {crawlMessage}
                </p>
              )}
            </form>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold">生成されるmdファイルの構造例</h2>
          <pre className="whitespace-pre-wrap rounded-md bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
{activeTab === 'file' ? `# Q&Aナレッジベース / ドキュメントタイトル

---
作成日: 2026-07-13
---

## 〇〇に関するトピック / 質問
- **カテゴリ**: ${fileCategory || 'ドキュメント抽出'}
- **更新日**: 2026-07-13

スライドや文書から抽出された主要コンテンツや、回答・説明がここに詳しく記述されます。

---

## 次のセクション / スライドタイトル
- **カテゴリ**: ${fileCategory || 'ドキュメント抽出'}
- **更新日**: 2026-07-13

RAGが検索しやすく分割しやすいように、自動的に見出し（##）を単位にして美しく構造化されます。
` : `# [Webサイトの主要タイトルまたはテーマ]

---
作成日: 2026-07-13
---

## サービスAの料金プランについて
- **カテゴリ**: ${crawlCategory || 'Webクロール'}
- **更新日**: 2026-07-13

月額〇〇円からご利用いただけます。詳細プランは以下の通りです...

---

## 推奨動作環境を教えてください
- **カテゴリ**: ${crawlCategory || 'Webクロール'}
- **更新日**: 2026-07-13

最新バージョンのGoogle Chrome, Safari, Microsoft Edgeに対応しています。
`}
          </pre>
          <p className="mt-4 text-sm text-slate-600">
            {activeTab === 'file'
              ? 'Excel/PPTX/PDF/Wordの内容を、見出し（##）付きの美しい1つのMarkdownファイルに自動統合して出力します。'
              : 'Webページ内の不要なパーツを除去し、主要コンテンツを見出し付きのMarkdownとして1つに統合して出力します。'}
            このファイルをそのままDifyの「ナレッジ」にアップロードし、インポート設定で<strong>「見出し（Heading）で分割」</strong>を選択して取り込んでください。
          </p>
        </div>
      </section>
    </main>
  );
}

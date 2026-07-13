'use client';

import { useState } from 'react';

type Status = 'idle' | 'loading' | 'success' | 'error';

export default function RagBuilderPage() {
  const [file, setFile] = useState<globalThis.File | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState<string>('');
  const [chunkCount, setChunkCount] = useState<number | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) {
      setStatus('error');
      setMessage('Excelファイルを選択してください。');
      return;
    }

    setStatus('loading');
    setMessage('');
    setChunkCount(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/excel-to-chunks', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(errorBody?.error ?? '変換に失敗しました。');
      }

      const countHeader = response.headers.get('X-Chunk-Count');
      setChunkCount(countHeader ? Number(countHeader) : null);

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'chunks.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setStatus('success');
      setMessage('変換が完了しました。ZIPファイルをダウンロードしました。');
    } catch (error) {
      setStatus('error');
      setMessage(
        error instanceof Error ? error.message : '予期しないエラーが発生しました。',
      );
    }
  };

  return (
    <main className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center border-b border-slate-200">
        <h1 className="text-lg font-semibold tracking-tight">
          RAG構築ツール – Excel → チャンク変換(フェーズ1)
        </h1>
      </header>

      <section className="grid flex-1 grid-cols-1 gap-6 py-8 lg:grid-cols-[minmax(0,480px)_1fr]">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold">
            ① Q&A Excelファイルをアップロード
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500 hover:border-brand-500 hover:text-brand-600">
              <span>
                {file ? file.name : 'クリックしてExcelファイル(.xlsx / .xls)を選択'}
              </span>
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-500">
              <p className="mb-1 font-medium text-slate-600">
                想定する列名(いずれかを含む列名でOK)
              </p>
              <ul className="list-disc pl-5">
                <li>質問 / question</li>
                <li>回答 / 答え / answer</li>
                <li>カテゴリ / category(任意)</li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={status === 'loading'}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === 'loading' ? '変換中...' : '変換してZIPをダウンロード'}
            </button>

            {message && (
              <p
                className={`text-sm ${
                  status === 'error' ? 'text-red-600' : 'text-emerald-600'
                }`}
              >
                {status === 'success' ? '✅ ' : '⚠️ '}
                {message}
                {chunkCount !== null && `(${chunkCount}件のmdファイルを生成)`}
              </p>
            )}
          </form>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold">生成されるmdファイルの例</h2>
          <pre className="whitespace-pre-wrap rounded-md bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
{`---
category: 総務
updated: 2026-07-13
---

# オフィス移転の費用相場は？

坪単価◯万円が目安です。内訳は敷金・礼金・原状回復費用などが含まれます。
`}
          </pre>
          <p className="mt-4 text-sm text-slate-600">
            1行(1Q&A)ごとに1つのmdファイルとして出力されます。ZIPファイルを展開し、
            Difyの「ナレッジ」にそのままアップロードしてください。
          </p>
        </div>
      </section>
    </main>
  );
}

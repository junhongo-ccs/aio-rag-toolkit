'use client';

import { useState } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { SiteLogoLink } from '@/components/site-logo-link';

type Tab = 'faq' | 'article';
type Mode = 'ai' | 'manual';

interface QA {
  question: string;
  answer: string;
}

export default function AioGeneratorPage() {
  const [activeTab, setActiveTab] = useState<Tab>('faq');
  const [faqMode, setFaqMode] = useState<Mode>('ai');

  // FAQ自動生成用のテキスト入力
  const [textInput, setTextInput] = useState<string>('');
  
  // FAQ手動入力
  const [qaList, setQaList] = useState<QA[]>([
    { question: 'AIO対策（回答エンジン最適化）とは何ですか？', answer: 'AIO（Answer Engine Optimization）とは、Google AI Overviews (SGE) やPerplexity、ChatGPTなどのAI回答エンジンに、自社のコンテンツが参照・引用されやすくするための最適化手法です。' },
    { question: '構造化データ（JSON-LD）はなぜ重要ですか？', answer: 'JSON-LD形式の構造化データ（特にFAQPageやArticle）を設定することで、検索エンジンのクローラーだけでなく、AIモデルがページのQ&A構造や要点を正確かつ迅速に理解できるようになり、引用率向上につながります。' }
  ]);

  // Article情報入力
  const [articleTitle, setArticleTitle] = useState<string>('');
  const [articleDesc, setArticleDesc] = useState<string>('');
  const [articleUrl, setArticleUrl] = useState<string>('');
  const [articleAuthor, setArticleAuthor] = useState<string>('');
  const [articlePublisher, setArticlePublisher] = useState<string>('');
  const [articleImage, setArticleImage] = useState<string>('');

  // 共通生成ステート
  const [loading, setLoading] = useState<boolean>(false);
  const [generatedJsonLd, setGeneratedJsonLd] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [includeScriptTag, setIncludeScriptTag] = useState<boolean>(true);

  // FAQのQ&A項目を追加・削除・変更
  const handleAddQA = () => {
    setQaList([...qaList, { question: '', answer: '' }]);
  };

  const handleRemoveQA = (index: number) => {
    setQaList(qaList.filter((_, i) => i !== index));
  };

  const handleQAChange = (index: number, field: keyof QA, value: string) => {
    const updated = [...qaList];
    updated[index][field] = value;
    setQaList(updated);
  };

  // 生成処理
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setGeneratedJsonLd('');
    setCopied(false);

    try {
      let payload = {};
      if (activeTab === 'faq') {
        if (faqMode === 'ai') {
          if (!textInput.trim()) {
            throw new Error('AI生成用のテキストまたはキーワードを入力してください。');
          }
          payload = { textInput };
        } else {
          const validList = qaList.filter(qa => qa.question.trim() && qa.answer.trim());
          if (validList.length === 0) {
            throw new Error('少なくとも1つ以上のQ&Aを入力してください。');
          }
          payload = { qaList: validList };
        }
      } else {
        if (!articleTitle.trim()) {
          throw new Error('記事タイトルを入力してください。');
        }
        payload = {
          title: articleTitle,
          description: articleDesc,
          url: articleUrl,
          author: articleAuthor,
          publisher: articlePublisher,
          imageUrl: articleImage,
        };
      }

      const response = await fetch('/api/generate-jsonld', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: activeTab,
          payload,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(errorBody?.error ?? 'JSON-LDの生成に失敗しました。');
      }

      const data = await response.json();
      setGeneratedJsonLd(data.jsonLd);
    } catch (err) {
      setError(err instanceof Error ? err.message : '予期しないエラーが発生しました。');
    } finally {
      setLoading(false);
    }
  };

  // コピー処理
  const handleCopy = () => {
    if (!generatedJsonLd) return;
    
    let textToCopy = generatedJsonLd;
    if (includeScriptTag) {
      textToCopy = `<script type="application/ld+json">\n${generatedJsonLd}\n</script>`;
    }

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ダウンロード処理
  const handleDownload = () => {
    if (!generatedJsonLd) return;

    let textToSave = generatedJsonLd;
    if (includeScriptTag) {
      textToSave = `<script type="application/ld+json">\n${generatedJsonLd}\n</script>`;
    }

    const blob = new Blob([textToSave], { type: includeScriptTag ? 'text/html' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = includeScriptTag ? 'faq-markup.html' : 'faq-markup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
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
            { label: 'AIOエディタ・JSON-LD生成' },
          ]}
        />
      </div>

      {/* タブ */}
      <div className="mt-6 flex border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab('faq');
            setGeneratedJsonLd('');
          }}
          className={`px-6 py-3 text-sm font-semibold transition ${
            activeTab === 'faq'
              ? 'border-b-2 border-brand-600 text-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          ❓ FAQPage（よくある質問スキーマ）
        </button>
        <button
          onClick={() => {
            setActiveTab('article');
            setGeneratedJsonLd('');
          }}
          className={`px-6 py-3 text-sm font-semibold transition ${
            activeTab === 'article'
              ? 'border-b-2 border-brand-600 text-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          📰 Article（ブログ・ニュース記事スキーマ）
        </button>
      </div>

      <section className="grid flex-1 grid-cols-1 gap-6 py-8 lg:grid-cols-[1fr_minmax(0,500px)]">
        {/* 左側: 入力フォーム */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          {activeTab === 'faq' ? (
            <div>
              <div className="mb-6 flex gap-2 border-b border-slate-100 pb-4">
                <button
                  type="button"
                  onClick={() => setFaqMode('ai')}
                  className={`rounded px-3 py-1.5 text-xs font-semibold transition ${
                    faqMode === 'ai'
                      ? 'bg-slate-100 text-slate-800'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  🪄 AIでテキストから自動抽出
                </button>
                <button
                  type="button"
                  onClick={() => setFaqMode('manual')}
                  className={`rounded px-3 py-1.5 text-xs font-semibold transition ${
                    faqMode === 'manual'
                      ? 'bg-slate-100 text-slate-800'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  ✍️ 手動で直接Q&Aを入力
                </button>
              </div>

              <form onSubmit={handleGenerate} className="flex flex-col gap-6">
                {faqMode === 'ai' ? (
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold text-slate-700">
                      コピペ記事、キーワード、または原稿テキストを入力
                    </label>
                    <textarea
                      rows={8}
                      required
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="例：自社製品の機能紹介テキストや、作成したいQ&Aに関するメモ、キーワードをここに貼り付けてください。GeminiがAIO対策に最適なQ&Aを自動抽出・構造化します。"
                      className="rounded-md border border-slate-300 p-3 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-semibold text-slate-700">FAQ項目一覧</label>
                      <button
                        type="button"
                        onClick={handleAddQA}
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                      >
                        ＋ 項目を追加
                      </button>
                    </div>

                    <div className="space-y-4">
                      {qaList.map((qa, index) => (
                        <div key={index} className="relative rounded-md border border-slate-200 bg-slate-50 p-4">
                          <button
                            type="button"
                            onClick={() => handleRemoveQA(index)}
                            className="absolute top-2 right-2 text-slate-400 hover:text-red-500 text-xs"
                          >
                            削除
                          </button>
                          <div className="flex flex-col gap-3">
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-bold text-slate-500">質問 {index + 1}</span>
                              <input
                                type="text"
                                required
                                value={qa.question}
                                onChange={(e) => handleQAChange(index, 'question', e.target.value)}
                                className="rounded border border-slate-300 bg-white p-2 text-sm outline-none focus:border-brand-500"
                                placeholder="例：キャンセルポリシーについて教えてください"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-bold text-slate-500">回答 {index + 1}</span>
                              <textarea
                                rows={2}
                                required
                                value={qa.answer}
                                onChange={(e) => handleQAChange(index, 'answer', e.target.value)}
                                className="rounded border border-slate-300 bg-white p-2 text-sm outline-none focus:border-brand-500"
                                placeholder="例：ご利用の24時間前までのキャンセルは無料です。それ以降は100%の手数料を頂戴いたします。"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-md bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
                >
                  {loading ? 'AIがJSON-LDを生成・最適化中...' : '最適化されたJSON-LDを生成'}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleGenerate} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">記事タイトル (必須)</label>
                <input
                  type="text"
                  required
                  placeholder="例：RAGナレッジ最適化の技術的完全ガイド"
                  value={articleTitle}
                  onChange={(e) => setArticleTitle(e.target.value)}
                  className="rounded-md border border-slate-300 p-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-600">記事の簡単な概要（ディスクリプション）</label>
                <textarea
                  rows={2}
                  placeholder="例：RAG(検索拡張生成)の応答精度を極限まで高めるためのチャンク分割、メタデータ付与、FAQ化のベストプラクティスを網羅的に解説します。"
                  value={articleDesc}
                  onChange={(e) => setArticleDesc(e.target.value)}
                  className="rounded-md border border-slate-300 p-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-600">記事URL (任意)</label>
                  <input
                    type="url"
                    placeholder="https://example.com/blog/rag-optimization"
                    value={articleUrl}
                    onChange={(e) => setArticleUrl(e.target.value)}
                    className="rounded-md border border-slate-300 p-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-600">著者名 (任意)</label>
                  <input
                    type="text"
                    placeholder="例：山田 太郎"
                    value={articleAuthor}
                    onChange={(e) => setArticleAuthor(e.target.value)}
                    className="rounded-md border border-slate-300 p-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-600">サイト・パブリッシャー名 (任意)</label>
                  <input
                    type="text"
                    placeholder="例：株式会社デジタルトランスフォーメーション"
                    value={articlePublisher}
                    onChange={(e) => setArticlePublisher(e.target.value)}
                    className="rounded-md border border-slate-300 p-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-600">アイキャッチ画像URL (任意)</label>
                  <input
                    type="url"
                    placeholder="https://example.com/images/ogp.jpg"
                    value={articleImage}
                    onChange={(e) => setArticleImage(e.target.value)}
                    className="rounded-md border border-slate-300 p-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 rounded-md bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
              >
                {loading ? 'AIがJSON-LDを生成中...' : '最適化されたArticle JSON-LDを生成'}
              </button>
            </form>
          )}

          {error && (
            <div className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-xs text-red-600">
              ⚠️ {error}
            </div>
          )}
        </div>

        {/* 右側: 生成結果プレビュー ＆ ガイド */}
        <div className="flex flex-col gap-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">生成されたJSON-LD構造化データ</h2>
              {generatedJsonLd && (
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeScriptTag}
                      onChange={(e) => setIncludeScriptTag(e.target.checked)}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>scriptタグを含める</span>
                  </label>
                </div>
              )}
            </div>

            {generatedJsonLd ? (
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <pre className="max-h-[350px] overflow-auto whitespace-pre-wrap rounded-md bg-slate-900 p-4 text-xs font-mono leading-relaxed text-slate-200">
                    {includeScriptTag ? (
                      <code>
                        {`<script type="application/ld+json">\n${generatedJsonLd}\n</script>`}
                      </code>
                    ) : (
                      <code>{generatedJsonLd}</code>
                    )}
                  </pre>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleCopy}
                    className="flex-1 rounded bg-slate-100 py-2 text-center text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
                  >
                    {copied ? '✅ コピーしました！' : '📋 クリップボードにコピー'}
                  </button>
                  <button
                    onClick={handleDownload}
                    className="rounded bg-brand-50 px-4 py-2 text-center text-xs font-semibold text-brand-600 transition hover:bg-brand-100"
                  >
                    📥 保存
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center text-xs text-slate-400">
                <p className="mb-1">左側のフォームに入力し、</p>
                <p>「最適化されたJSON-LDを生成」ボタンを押してください。</p>
              </div>
            )}
          </div>

          {/* AIO・SEO対策のヒント */}
          <div className="rounded-lg border border-slate-200 bg-brand-50/50 p-6">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-brand-700">💡 AIO / SEO最適化アドバイス</h3>
            <ul className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <li>
                <strong className="text-slate-800">1. AI検索エンジンに認識されやすい回答形式：</strong>
                <p className="mt-0.5">質問に対する回答の最初の1文は、主語と結論を一致させた明確な短文（40〜80文字以内）にし、その後に詳細な説明や箇条書きを補足すると、AIの要約・抜粋ロジック（スニペット・AI Overviews等）に極めて抽出されやすくなります。</p>
              </li>
              <li>
                <strong className="text-slate-800">2. JSON-LDの設定方法：</strong>
                <p className="mt-0.5">生成されたコードをHTMLの <code className="rounded bg-white px-1 border border-slate-200">&lt;head&gt;</code> または <code className="rounded bg-white px-1 border border-slate-200">&lt;body&gt;</code> の任意の場所に貼り付けるだけで設定完了です。WordPressの場合は「ヘッダーとフッター」プラグイン等を使うと簡単です。</p>
              </li>
              <li>
                <strong className="text-slate-800">3. マークアップの有効性確認：</strong>
                <p className="mt-0.5">Google公式の「スキーママークアップ検証ツール」や「リッチリザルトテスト」に生成コードをコピー＆ペーストすると、正しく認識されるかをテストできます。</p>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}

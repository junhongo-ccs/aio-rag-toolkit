# AIO / RAG Toolkit

AIO対策(Google AI Overviews / Perplexity等)向けの執筆支援エディタと、
社内RAG(Dify等)向けのナレッジ構築ツールを、共通の「チャンク最適化エンジン」で
一体化して提供するツールです。

## 技術スタック

- Next.js (App Router) + TypeScript
- Tailwind CSS(デフォルトスペーシングを基本使用。8pxグリッドを基本方針としつつ、
  1920x1080のノートPC画面で情報が間延びしないことを優先し、4px系の余白も柔軟に使用)
- Playwright(URLクロール用、フェーズ2で導入)

## デザイン方針

- メイン基準解像度: 1920x1080(ノートPC)
- 大画面(4K等): `max-w-content`(1920px)でコンテンツ幅を頭打ちにし、間延びを防止
- スマホ: 崩れない程度の最低限のレスポンシブ対応

## 開発フェーズ

- [x] フェーズ0: Next.js + TypeScript + Tailwind CSS 雛形構築
- [ ] フェーズ1: Excel → mdチャンク化機能
- [ ] フェーズ2: Playwrightによる URLクロール機能
- [ ] フェーズ3: AIによる見出し生成・サブクエリ予測
- [ ] フェーズ4: Dify自動連携(APIキー/ナレッジベースID入力)
- [ ] フェーズ5: AIOエディタ機能(構成案提案・執筆アシスト・JSON-LD生成)

## セットアップ

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:3000` を開いて確認してください。

## 必要なAPI一覧

本ドキュメントは今後のフェーズ進行に合わせて更新します。(別途詳細版を作成予定)

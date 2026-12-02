# AIO & RAG Toolkit 🚀

AIO（Answer Engine Optimization: 生成AI検索・回答エンジン最適化）対策に不可欠な構造化データ生成と、社内RAG（Dify等）の検索精度を極限まで引き上げるための「ナレッジ・チャンク最適化ツール」を一体化した最先端の統合Webアプリケーションです。

---

## 🌟 主な機能

### 1. RAG構築ツール (フェーズ 1〜3)
DifyなどのRAGツールにインポートする際、**「見出し（Heading）で分割」**機能で最も美しく高精度にチャンク化されるMarkdown（.md）を自動構築します。

*   **📄 ファイルからの一括高速変換**
    *   **Excel (.xlsx / .xls)**: ブラウザ内で解析し、サーバーへアップロードせずに統合Markdownへ変換します。
    *   **PowerPoint (.pptx / .ppt)**: スライド構造、ビジュアルレイアウトを Gemini 3.5-Flash が解析。スライド単位の美しい階層見出し（`##`）に整理します。
    *   **PDF / Word (.pdf / .docx / .doc)**: 表、箇条書き、複雑な段組から不要なヘッダー・フッターやページ番号を排除し、RAGに最適なナレッジ表現としてリライト・最適化します。
*   **🌐 URLからクロール＆AIクレンジング**
    *   指定したWebページをクローリングし、サイドバーやナビゲーション、フッターなどのノイズ情報を Gemini AI が完璧にカット。主要コンテンツだけを抽出し、Difyに最適化されたMarkdownへ一瞬で構造化します。

---

### 2. AIO & SEO 構造化データジェネレーター (フェーズ 5)
Google AI Overviews (旧SGE)、Perplexity、ChatGPT、Claudeなどの回答エンジンにコンテンツが引用・表示されやすくするための、JSON-LD形式の構造化マークアップを自動生成・最適化します。

*   **❓ FAQPage (よくある質問スキーマ)**
    *   **AI自動抽出モード**: 任意のコピペテキスト、原稿、キーワードから、AIO対策に最適な検索意図を満たす高品質なQ&AペアをGeminiが自動抽出し、完璧なJSON-LDを作成します。
    *   **手動編集モード**: 直感的で使いやすいUIを通じて、手動で記述したQ&Aをブラッシュアップし構造化マークアップへ変換します。
*   **📰 Article (ブログ・ニュース記事スキーマ)**
    *   見出し、ディスクリプション、著者、出版社、アイキャッチ画像などのプロパティを格納し、Googleが推奨する仕様に準拠したArticle構造化データを瞬時に生成します。
*   **便利な補助機能**: `<script>`タグの自動付与切替、1クリックコピー、ファイルダウンロード保存機能、実装ガイドラインのアドバイス表示。

---

## 🛠️ 技術スタック

*   **フロントエンド**: React 18 (TypeScript) / Next.js 14 (App Router)
*   **スタイリング**: Tailwind CSS (デザイン最適化、8pxグリッド、高コントラスト・モダンデザイン)
*   **AIエンジン**: Google GenAI SDK (`@google/genai` - Gemini 3.5-Flash搭載)
*   **アニメーション**: `motion/react` (Framer Motion)
*   **アイコン**: `lucide-react`

---

## 📂 ディレクトリ構成

```text
├── src/
│   ├── app/
│   │   ├── layout.tsx        # ルートレイアウト（Inter, JetBrains Monoフォント適用）
│   │   ├── page.tsx          # ポータルホームページ（各ツールのダッシュボード）
│   │   ├── rag/
│   │   │   └── page.tsx      # RAG構築ツール UI画面
│   │   ├── aio/
│   │   │   └── page.tsx      # AIO JSON-LDジェネレーター UI画面
│   │   └── api/
│   │       ├── excel-to-chunks/route.ts  # Excelパース＆Markdown変換 API
│   │       ├── document-to-chunks/route.ts# PPTX/PDF/WordマルチモーダルAI解析 API
│   │       ├── url-to-chunks/route.ts     # Webクロール＆AIノイズ除去 API
│   │       └── generate-jsonld/route.ts   # AIO/SEO 構造化データ (JSON-LD) 生成 API
│   └── lib/
│       └── utils.ts          # Tailwindヘルパー・ユーティリティ
├── README.md                 # プロジェクト概要（本ファイル）
├── package.json              # 依存パッケージ管理
└── .env.example              # 環境変数設定サンプル
```

---

## 🌐 公開URL

本番環境は Render で公開しています。インストール不要で、以下のURLから利用できます。

https://aio-rag-toolkit.onrender.com/

RAG用のファイル変換画面は [こちら](https://aio-rag-toolkit.onrender.com/rag) です。

ローカルで開発・動作確認する場合は、以降のセットアップ手順を使用してください。

---

## 🚀 セットアップと起動方法

### 1. リポジトリの準備・依存関係のインストール
```bash
npm install
```

### 2. 環境変数の設定
プロジェクトのルートに `.env` ファイルを作成し、Gemini APIキーを設定してください。

```env
GEMINI_API_KEY=あなたのGemini_API_KEY
```

### 3. 開発サーバーの起動
```bash
npm run dev
```

ローカル環境（`http://localhost:3000`）でサーバーが起動します。

---

## 📈 開発ロードマップ

- [x] **フェーズ 0**: Next.js + TypeScript + Tailwind CSS の美しいベース構築
- [x] **フェーズ 1**: Excel → md 高速チャンク化機能の実装
- [x] **フェーズ 2**: URLクロール ＆ Gemini AI ノイズクレンジング変換機能の実装
- [x] **フェーズ 3**: パワーポイント（PPTX）やPDF、WordからのマルチモーダルAI解析・RAG最適化Markdown抽出の実装
- [ ] **フェーズ 4**: Dify API自動連携機能（APIキーとナレッジID入力によるダイレクト登録）
- [x] **フェーズ 5**: AIOエディタ・FAQPage/Article用最適化JSON-LD自動生成機能の実装

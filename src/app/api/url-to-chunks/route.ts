import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import dns from "node:dns";
import net from "node:net";

export const runtime = 'nodejs';

class UnsafeUrlError extends Error {}

const BLOCKED_HOSTNAMES = new Set(['localhost', 'metadata.google.internal']);

// プライベート/ループバック/リンクローカル（169.254.169.254 等のクラウドメタデータを含む）を判定
function isPrivateOrReservedIp(ip: string): boolean {
  const type = net.isIP(ip);
  if (type === 4) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 127) return true; // ループバック
    if (a === 10) return true; // プライベート
    if (a === 172 && b >= 16 && b <= 31) return true; // プライベート
    if (a === 192 && b === 168) return true; // プライベート
    if (a === 169 && b === 254) return true; // リンクローカル（クラウドメタデータ含む）
    if (a === 0) return true;
    if (a >= 224) return true; // マルチキャスト/予約済み
    return false;
  }
  if (type === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::1') return true; // ループバック
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) return true; // リンクローカル fe80::/10
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ユニークローカル fc00::/7
    if (lower.startsWith('::ffff:')) {
      const v4 = lower.substring('::ffff:'.length);
      if (net.isIP(v4) === 4) return isPrivateOrReservedIp(v4);
    }
    return false;
  }
  return true; // 解釈不能なアドレスは拒否
}

// SSRF対策: プロトコル・ホスト名・DNS解決先IPを検証してから安全なURLを返す
async function assertPublicUrl(urlString: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    throw new UnsafeUrlError('URLの形式が不正です。');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UnsafeUrlError('有効なURL（http:// または https:// で始まるもの）を指定してください。');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new UnsafeUrlError('指定されたホストへのアクセスは許可されていません。');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new UnsafeUrlError('内部/予約済みIPアドレスへのアクセスは許可されていません。');
    }
    return parsed;
  }

  const addresses = await dns.promises.lookup(hostname, { all: true });
  if (addresses.length === 0) {
    throw new UnsafeUrlError('ホスト名を解決できませんでした。');
  }
  for (const { address } of addresses) {
    if (isPrivateOrReservedIp(address)) {
      throw new UnsafeUrlError('内部/予約済みIPアドレスへのアクセスは許可されていません。');
    }
  }

  return parsed;
}

// リダイレクト先も毎回検証しながら安全にフェッチする
async function safeFetchText(initialUrl: string, maxRedirects = 5): Promise<string> {
  let currentUrl = initialUrl;

  for (let i = 0; i <= maxRedirects; i++) {
    const validated = await assertPublicUrl(currentUrl);
    const response = await fetch(validated, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      redirect: 'manual',
      next: { revalidate: 0 }
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error(`リダイレクト応答（${response.status}）にLocationヘッダーがありませんでした。`);
      }
      currentUrl = new URL(location, validated).toString();
      continue;
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.text();
  }

  throw new Error('リダイレクトの回数が上限を超えました。');
}

// 簡易的なHTMLタグ・不要部分の除去関数
function cleanHtml(html: string): string {
  // スクリプトとスタイルを除去
  let clean = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  clean = clean.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  // コメントを除去
  clean = clean.replace(/<!--[\s\S]*?-->/g, '');
  // ヘッダー、フッター、ナビゲーションを簡易除去
  clean = clean.replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '');
  clean = clean.replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '');
  clean = clean.replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '');
  
  // 残ったタグを除去してテキストだけを抽出
  clean = clean.replace(/<[^>]+>/g, ' ');
  // 連続する空白・改行を整理
  clean = clean.replace(/\s+/g, ' ').trim();
  
  return clean.substring(0, 15000); // プロンプトのサイズ制限を考慮
}

export async function POST(req: NextRequest) {
  try {
    const { url, category } = await req.json();

    if (!url) {
      return NextResponse.json(
        { error: 'URLを指定してください。' },
        { status: 400 }
      );
    }

    // Webページの取得（SSRF対策: プロトコル・ホスト名・DNS解決先IPを検証してからフェッチ）
    let htmlText = '';
    try {
      htmlText = await safeFetchText(url);
    } catch (fetchError) {
      const status = fetchError instanceof UnsafeUrlError ? 400 : 500;
      return NextResponse.json(
        { error: `URLの取得に失敗しました: ${fetchError instanceof Error ? fetchError.message : 'ネットワークエラー'}` },
        { status }
      );
    }

    const cleanText = cleanHtml(htmlText);

    if (!cleanText) {
      return NextResponse.json(
        { error: 'ウェブページからテキストコンテンツを抽出できませんでした。' },
        { status: 500 }
      );
    }

    // Gemini APIによる構造化・Markdown変換
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini APIキーが設定されていません。環境変数 GEMINI_API_KEY を設定してください。' },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const currentDate = new Date().toISOString().slice(0, 10);

    const systemInstruction = `
あなたは優秀なRAG（Retrieval-Augmented Generation）用のナレッジ最適化エンジンです。
提供されたWebサイトの抽出テキストを元に、Dify等のRAGに最適化された綺麗な1つのMarkdown（.md）ファイルを生成してください。

以下の形式に従って、最上位のタイトル、メタデータ（作成日）、そして各トピックやセクションごとに「## 見出し（Heading）」を付けた構造で構成してください。
これにより、RAGインポート時の「見出し（Heading）で分割」機能で美しくチャンク化されます。

【出力形式】
# [Webサイトの主要タイトルまたはテーマ]

---
作成日: ${currentDate}
---

## [トピック・質問見出し1]
- **カテゴリ**: ${category || 'Webクロール'}
- **更新日**: ${currentDate}

[トピック1に関する要約・回答などの詳しい本文]

---

## [トピック・質問見出し2]
- **カテゴリ**: ${category || 'Webクロール'}
- **更新日**: ${currentDate}

[トピック2に関する要約・回答などの詳しい本文]

【重要な指示】
1. HTMLのゴミ、ナビゲーションメニュー、プライバシーポリシーなどの雑音を排除し、コンテンツとしての主要な情報のみを抽出してください。
2. 日本語で記述してください。
3. RAGの検索でヒットしやすいよう、網羅的かつ明確な解説を心がけてください。
4. 返答にはMarkdownのコードブロック記法（\`\`\`markdown ... \`\`\`）は含めず、プレーンなMarkdownテキストとして直接出力してください。
`;

    const prompt = `WebサイトURL: ${url}\n\n抽出されたWebテキスト:\n${cleanText}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.2,
      }
    });

    const generatedMarkdown = response.text || '';

    // ファイル名（ドメイン等から生成）
    let domainName = 'web-content';
    try {
      const parsedUrl = new URL(url);
      domainName = parsedUrl.hostname.replace('www.', '') + parsedUrl.pathname.replace(/\//g, '-');
      if (domainName.endsWith('-')) {
        domainName = domainName.substring(0, domainName.length - 1);
      }
    } catch (e) {
      // ignore
    }
    const outputFileName = `${domainName || 'web-content'}.md`;
    const encodedFileName = encodeURIComponent(outputFileName);

    return new NextResponse(generatedMarkdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodedFileName}`,
        'X-Source-Url': url,
      },
    });

  } catch (error) {
    return NextResponse.json(
      { error: `変換中にエラーが発生しました: ${error instanceof Error ? error.message : '予期せぬエラー'}` },
      { status: 500 }
    );
  }
}

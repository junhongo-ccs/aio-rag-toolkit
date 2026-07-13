import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { type, payload } = await req.json();

    if (!type) {
      return NextResponse.json(
        { error: '生成するJSON-LDのタイプ（faq または article）を指定してください。' },
        { status: 400 }
      );
    }

    if (type !== 'faq' && type !== 'article') {
      return NextResponse.json(
        { error: `対応していないタイプです（type: ${type}）。'faq' または 'article' を指定してください。` },
        { status: 400 }
      );
    }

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

    let systemInstruction = "";
    let prompt = "";

    if (type === 'faq') {
      // FAQPageの生成
      const { textInput, qaList } = payload;

      systemInstruction = `
あなたは優秀なAIO (Answer Engine Optimization) & SEO（検索エンジン最適化）スペシャリストです。
提供された情報から、Googleの構造化データガイドラインに完全準拠し、かつAI Overviews (SGE) などの回答エンジンに引用されやすいFAQPageのJSON-LDを生成してください。

【重要な指示】
1. 出力は純粋なJSON-LD（<script type="application/ld+json">...</script>）オブジェクトの文字列のみにしてください。
2. Markdownのコードブロック（\`\`\`json ... \`\`\` や \`\`\`html ... \`\`\`）は含めず、純粋なJSONテキストだけを直接返却してください。
3. 日本語で自然かつ網羅的な、検索意図を満たす回答（Q&A）に仕上げてください。
4. 提供された情報が「テキスト（コピペ文章、キーワード）」の場合は、そこから重要なQ&Aのペアを自動で5個抽出し、FAQPageを生成してください。
5. 提供された情報が「既存のQ&Aリスト」の場合は、それらをブラッシュアップ（RAGやAI検索エンジンに最適な明快な回答表現に整形）してFAQPageを生成してください。

【出力するJSON-LDの基本スキーマ構造】
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "質問内容（簡潔かつ明確）",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "回答内容（簡潔かつ事実に基いた信頼できる情報。リンクや箇条書きも含めて良い）"
      }
    }
  ]
}
`;

      if (qaList && qaList.length > 0) {
        prompt = `以下のQ&Aリストを元に、最適化されたFAQPage JSON-LDを生成してください：\n${JSON.stringify(qaList, null, 2)}`;
      } else {
        prompt = `以下のテキスト・キーワードから適切なQ&Aを抽出し、最適化されたFAQPage JSON-LDを生成してください：\n${textInput}`;
      }

    } else if (type === 'article') {
      // Articleの生成
      const { title, description, url, author, publisher, datePublished, dateModified, imageUrl } = payload;

      systemInstruction = `
あなたは優秀なSEOスペシャリストです。
提供された記事情報を元に、Google構造化データに完全準拠した「Article」または「BlogPosting」のJSON-LDを生成してください。

【重要な指示】
1. 出力は純粋なJSON-LD（<script type="application/ld+json">...</script>は不要、中のJSON部分のみ）オブジェクトの文字列のみにしてください。
2. Markdownのコードブロック（\`\`\`json ... \`\`\`）は含めず、純粋なJSONテキストだけを直接返却してください。
3. 可能な限り網羅的に、かつ推奨プロパティ（dateModified、author、publisherなど）を含めてください。
`;

      prompt = `
以下のプロパティ情報からArticleのJSON-LDを生成してください：
- タイトル (headline): ${title}
- 説明 (description): ${description}
- URL (mainEntityOfPage): ${url || 'https://example.com/article'}
- 著者名 (author.name): ${author || '編集部'}
- 組織名 (publisher.name): ${publisher || '自社サイト'}
- 公開日 (datePublished): ${datePublished || new Date().toISOString()}
- 更新日 (dateModified): ${dateModified || datePublished || new Date().toISOString()}
- 画像URL (image): ${imageUrl || 'https://example.com/images/default.jpg'}
`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.1,
      }
    });

    let jsonLdText = response.text || '';
    
    // もしマークダウンのコードブロックが含まれていたら除去する安全策
    jsonLdText = jsonLdText.replace(/```json/g, '').replace(/```html/g, '').replace(/```/g, '').trim();

    return NextResponse.json({ jsonLd: jsonLdText });

  } catch (error) {
    return NextResponse.json(
      { error: `JSON-LD生成中にエラーが発生しました: ${error instanceof Error ? error.message : '予期せぬエラー'}` },
      { status: 500 }
    );
  }
}

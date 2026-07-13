import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const category = formData.get('category') as string | null;

    if (!file) {
      return NextResponse.json(
        { error: 'ファイルが見つかりません。' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Data = buffer.toString('base64');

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
    let mimeType = file.type;
    
    // mimeTypeの調整（拡張子ベースの補完）
    if (!mimeType) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'pdf') {
        mimeType = 'application/pdf';
      } else if (ext === 'pptx') {
        mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      } else if (ext === 'ppt') {
        mimeType = 'application/vnd.ms-powerpoint';
      } else if (ext === 'docx') {
        mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      } else if (ext === 'doc') {
        mimeType = 'application/msword';
      }
    }

    const systemInstruction = `
あなたは優秀なRAG（Retrieval-Augmented Generation）用のナレッジ最適化エンジンです。
提供されたドキュメント（PDF、PowerPoint等）の内容を読み取り、Dify等のRAGに最適化された綺麗な1つのMarkdown（.md）ファイルを生成してください。

ドキュメント全体の構造、章立て、スライドのタイトル、あるいはQ&Aセクションを分析し、
各トピックやセクションごとに「## 見出し（Heading）」を付けた構造で構成してください。
これにより、RAGインポート時の「見出し（Heading）で分割」機能で美しくチャンク化されます。

【出力形式】
# [ドキュメントの主要タイトルまたはテーマ]

---
作成日: ${currentDate}
---

## [セクション・スライド・トピック見出し1]
- **カテゴリ**: ${category || 'ドキュメント抽出'}
- **更新日**: ${currentDate}

[トピック1に関する詳しい説明、箇条書き、またはQ&Aの回答]

---

## [セクション・スライド・トピック見出し2]
- **カテゴリ**: ${category || 'ドキュメント抽出'}
- **更新日**: ${currentDate}

[トピック2に関する詳しい説明、箇条書き、またはQ&Aの回答]

【重要な指示】
1. ヘッダー、フッター、ページ番号、目次、著作権表記などの雑音を排除し、主要な情報のみを抽出してください。
2. スライド資料の場合は、1スライドまたは1つのテーマごとに見出しを立てて整理してください。
3. 日本語で記述してください。
4. RAGの検索でヒットしやすいよう、網羅的かつ明確な解説を心がけてください。
5. 返答にはMarkdownのコードブロック記法（\`\`\`markdown ... \`\`\`）は含めず、プレーンなMarkdownテキストとして直接出力してください。
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: mimeType || 'application/pdf',
            data: base64Data
          }
        },
        "このドキュメントをRAG用に最適化したMarkdownに構造化してください。"
      ],
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.2,
      }
    });

    const generatedMarkdown = response.text || '';

    const originalName = file.name;
    const dotIndex = originalName.lastIndexOf('.');
    const baseName = dotIndex !== -1 ? originalName.substring(0, dotIndex) : 'document';
    const outputFileName = `${baseName}.md`;
    const encodedFileName = encodeURIComponent(outputFileName);

    return new NextResponse(generatedMarkdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodedFileName}`,
      },
    });

  } catch (error) {
    return NextResponse.json(
      { error: `変換中にエラーが発生しました: ${error instanceof Error ? error.message : '予期せぬエラー'}` },
      { status: 500 }
    );
  }
}

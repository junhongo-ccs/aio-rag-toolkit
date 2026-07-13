import { NextRequest, NextResponse } from 'next/server';
import { generateSingleMarkdown } from '@/lib/chunk';
import { parseExcelToQARows } from '@/lib/excel';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'ファイルが選択されていません。' },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const rows = parseExcelToQARows(buffer);
    if (rows.length === 0) {
      return NextResponse.json(
        {
          error:
            '有効なQ&A行が見つかりませんでした。列名(質問・回答)や中身をご確認ください。',
        },
        { status: 400 },
      );
    }

    const markdownContent = generateSingleMarkdown(rows);

    const originalName = file.name;
    const dotIndex = originalName.lastIndexOf('.');
    const baseName = dotIndex !== -1 ? originalName.substring(0, dotIndex) : 'chunks';
    const outputFileName = `${baseName}.md`;
    const encodedFileName = encodeURIComponent(outputFileName);

    return new NextResponse(markdownContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodedFileName}`,
        'X-Chunk-Count': String(rows.length),
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '変換中にエラーが発生しました。';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

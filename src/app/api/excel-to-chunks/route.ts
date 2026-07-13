import JSZip from 'jszip';
import { NextRequest, NextResponse } from 'next/server';
import { generateChunkFiles } from '@/lib/chunk';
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

    const chunkFiles = generateChunkFiles(rows);

    const zip = new JSZip();
    chunkFiles.forEach((chunkFile) => {
      zip.file(chunkFile.fileName, chunkFile.content);
    });

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });

    return new NextResponse(zipBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="chunks.zip"',
        'X-Chunk-Count': String(chunkFiles.length),
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '変換中にエラーが発生しました。';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import type { QARow } from './excel';

export interface ChunkFile {
  fileName: string;
  content: string;
}

function toSafeSlug(text: string, index: number): string {
  const base = text
    .replace(/[\n\r]/g, ' ')
    .replace(/[\\/:*?"<>|]/g, '')
    .trim()
    .slice(0, 24);
  const padded = String(index + 1).padStart(3, '0');
  return base ? `chunk_${padded}_${base}` : `chunk_${padded}`;
}

/**
 * Q&A行を、DifyなどのRAGが抾いやすい形式の
 * 1Q&A=1チャンク(mdファイル)に変換する。
 *
 * 方針:
 * - 見出し(#)に質問を配置し、直後に回答を配置(チャンク最適化)
 * - フロントマタ(---)にカテゴリ・更新日をメタデータとして付与
 */
export function generateChunkFiles(
  rows: QARow[],
  options?: { updatedDate?: string },
): ChunkFile[] {
  const updatedDate =
    options?.updatedDate ?? new Date().toISOString().slice(0, 10);

  return rows.map((row, index) => {
    const frontmatterLines = ['---'];
    if (row.category) {
      frontmatterLines.push(`category: ${row.category}`);
    }
    frontmatterLines.push(`updated: ${updatedDate}`);
    frontmatterLines.push('---', '');

    const content = [
      ...frontmatterLines,
      `# ${row.question}`,
      '',
      row.answer,
      '',
    ].join('\n');

    return {
      fileName: `${toSafeSlug(row.question, index)}.md`,
      content,
    };
  });
}

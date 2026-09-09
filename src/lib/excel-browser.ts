import * as XLSX from 'xlsx';

export interface BrowserQARow {
  question: string;
  answer: string;
  category?: string;
}

const QUESTION_ALIASES = ['質問', 'question', 'q'];
const ANSWER_ALIASES = ['回答', '答え', 'answer', 'a'];
const CATEGORY_ALIASES = ['カテゴリ', 'category', '分類'];

function findColumnKey(keys: string[], aliases: string[]): string | undefined {
  return keys.find((key) => {
    const normalized = key.trim().toLowerCase();
    return aliases.some((alias) => normalized.includes(alias));
  });
}

/**
 * ブラウザ上でExcelの先頭シートをQ&A行へ変換する。
 * ファイルの内容はサーバーへ送信しない。
 */
export function parseExcelToQARowsInBrowser(arrayBuffer: ArrayBuffer): BrowserQARow[] {
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('シートが見つかりませんでした。');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (json.length === 0) {
    return [];
  }

  const keys = Object.keys(json[0]);
  const questionKey = findColumnKey(keys, QUESTION_ALIASES);
  const answerKey = findColumnKey(keys, ANSWER_ALIASES);
  const categoryKey = findColumnKey(keys, CATEGORY_ALIASES);

  if (!questionKey || !answerKey) {
    throw new Error('「質問」と「回答」の列が見つかりませんでした。列名をご確認ください。');
  }

  return json
    .map((row) => ({
      question: String(row[questionKey] ?? '').trim(),
      answer: String(row[answerKey] ?? '').trim(),
      category: categoryKey
        ? String(row[categoryKey] ?? '').trim() || undefined
        : undefined,
    }))
    .filter((row) => row.question && row.answer);
}

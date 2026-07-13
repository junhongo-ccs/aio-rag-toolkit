import type { Config } from 'tailwindcss';

// 設計方針:
// - Tailwindのデフォルトスペーシングスケール(4px刻み)はそのまま使用する。
// - 8pxグリッドは「基本方針」とし、大枠レイアウト(セクション間・カード外側)は
//   8の倍数(p-4=16px, p-6=24px, p-8=32pxなど)を優先的に使う。
// - 細かい要素間隔(アイコンとテキストの間隔など)は4px系(p-1, p-3, p-5)も許容し、
//   1920x1080のノートPC画面で情報が間延びしないことを最優先する。
const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9eaff',
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
        },
      },
      maxWidth: {
        content: '1920px',
      },
      screens: {
        // 基準: 1920x1080のノートPC。大画面は max-w-content で頭打ちにする。
        laptop: '1280px',
        desktop: '1920px',
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Hiragino Kaku Gothic ProN',
          'Noto Sans JP',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;

import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AIO / RAG Toolkit',
  description:
    'AIO対策エディタと社内RAG構築ツールを一体化した、チャンク最適化ツール',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <div className="mx-auto max-w-content px-4 md:px-6 lg:px-8">
          {children}
        </div>
      </body>
    </html>
  );
}

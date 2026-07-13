import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: 'AIO / RAG Toolkit',
    template: '%s | AIO / RAG Toolkit',
  },
  description:
    'AIO対策エディタと社内RAG構築ツールを一体化した、チャンク最適化ツール',
  openGraph: {
    title: 'AIO / RAG Toolkit',
    description:
      'AIO対策エディタと社内RAG構築ツールを一体化した、チャンク最適化ツール',
    url: '/',
    siteName: 'AIO / RAG Toolkit',
    locale: 'ja_JP',
    type: 'website',
    images: [
      {
        url: '/ogp-aio-rag-toolkit.png',
        width: 1200,
        height: 630,
        alt: 'AIO / RAG Toolkit',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AIO / RAG Toolkit',
    description:
      'AIO対策エディタと社内RAG構築ツールを一体化した、チャンク最適化ツール',
    images: ['/ogp-aio-rag-toolkit.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png' },
      { url: '/logo-aio-rag-toolkit.png', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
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

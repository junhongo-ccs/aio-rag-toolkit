import Image from 'next/image';
import Link from 'next/link';

type SiteLogoLinkProps = {
  className?: string;
};

export function SiteLogoLink({ className }: SiteLogoLinkProps) {
  return (
    <Link
      href="/"
      aria-label="ホームに戻る"
      className={className ?? 'inline-flex shrink-0'}
    >
      <Image
        src="/logo-aio-rag-toolkit.png"
        alt="AIO / RAG Toolkit"
        width={840}
        height={220}
        priority
        className="h-12 w-auto sm:h-14"
      />
    </Link>
  );
}

import { useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';

interface InsightsShareBarProps {
  url: string;
  title: string;
}

export function InsightsShareBar({ url, title }: InsightsShareBarProps) {
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const links = [
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      label: 'X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-2.5"
      role="group"
      aria-label="Share this article"
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mr-1">
        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
        Share
      </span>

      {links.map((item) => (
        <a
          key={item.label}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center h-9 px-3.5 border border-[var(--border)] bg-[var(--card)] text-xs font-semibold text-[var(--foreground)] hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
        >
          {item.label}
        </a>
      ))}

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 h-9 px-3.5 border border-[var(--border)] bg-[var(--card)] text-xs font-semibold text-[var(--foreground)] hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            Copied
          </>
        ) : (
          <>
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            Copy link
          </>
        )}
      </button>
    </div>
  );
}

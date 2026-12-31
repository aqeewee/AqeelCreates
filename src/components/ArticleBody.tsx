import React from 'react';
import { isSafeHttpUrl, type ArticleBlock } from '../lib/blog';

interface ArticleBodyProps {
  blocks: ArticleBlock[];
  onNavigate?: (path: string) => void;
}

/**
 * Renders inline markdown (**bold**, *italic*, `code`, [label](url)) strictly as
 * React elements — never uses dangerouslySetInnerHTML.
 */
function renderInline(
  text: string,
  onNavigate?: (path: string) => void,
): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const href = match[3].trim();
      if (href.startsWith('/') && !href.startsWith('//')) {
        tokens.push(
          <a
            key={key++}
            href={href}
            onClick={
              onNavigate
                ? (e) => {
                    e.preventDefault();
                    onNavigate(href);
                  }
                : undefined
            }
            className="text-primary underline underline-offset-4 decoration-primary/50 hover:decoration-primary font-medium"
          >
            {label}
          </a>,
        );
      } else if (isSafeHttpUrl(href)) {
        tokens.push(
          <a
            key={key++}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4 decoration-primary/50 hover:decoration-primary font-medium"
          >
            {label}
          </a>,
        );
      } else {
        tokens.push(label);
      }
    } else if (match[4] !== undefined) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[var(--foreground)]">
          {match[4]}
        </strong>,
      );
    } else if (match[5] !== undefined) {
      tokens.push(<em key={key++}>{match[5]}</em>);
    } else if (match[6] !== undefined) {
      tokens.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 text-[0.88em] bg-[var(--secondary)] border border-[var(--border)] font-mono"
        >
          {match[6]}
        </code>,
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function ArticleBody({ blocks, onNavigate }: ArticleBodyProps) {
  return (
    <div className="space-y-6 text-[16px] sm:text-[17px] leading-[1.82] text-[var(--foreground)]/90">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'h2':
            return (
              <h2
                key={`${block.id}-${idx}`}
                id={block.id}
                className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[var(--foreground)] pt-6 scroll-mt-24"
              >
                {block.text}
              </h2>
            );
          case 'h3':
            return (
              <h3
                key={`${block.id}-${idx}`}
                id={block.id}
                className="font-display font-bold text-xl sm:text-2xl tracking-tight text-[var(--foreground)] pt-3 scroll-mt-24"
              >
                {block.text}
              </h3>
            );
          case 'paragraph':
            return <p key={idx}>{renderInline(block.text, onNavigate)}</p>;
          case 'quote':
            return (
              <blockquote
                key={idx}
                className="border-l-2 border-primary bg-[var(--surface-band)] px-5 py-4 text-[15px] sm:text-[16px] leading-relaxed text-[var(--foreground)]/90"
              >
                {renderInline(block.text, onNavigate)}
              </blockquote>
            );
          case 'ul':
            return (
              <ul key={idx} className="space-y-2.5 pl-5 list-disc marker:text-primary">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInline(item, onNavigate)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={idx} className="space-y-2.5 pl-5 list-decimal marker:text-primary marker:font-semibold">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInline(item, onNavigate)}</li>
                ))}
              </ol>
            );
          case 'image':
            return (
              <figure key={idx} className="my-8 space-y-2.5">
                <div className="border border-[var(--border)] bg-[var(--surface-band)] overflow-hidden">
                  <img
                    src={block.src}
                    alt={block.alt || 'Article illustration'}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto block object-cover"
                  />
                </div>
                {block.alt && (
                  <figcaption className="text-xs text-muted-foreground">
                    {block.alt}
                  </figcaption>
                )}
              </figure>
            );
          case 'code':
            return (
              <pre
                key={idx}
                className="p-4 overflow-x-auto border border-[var(--border)] bg-[var(--surface-band)] text-sm font-mono leading-relaxed"
              >
                <code>{block.code}</code>
              </pre>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

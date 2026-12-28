import React from 'react';

export type BrandWordmarkVariant = 'hero' | 'header' | 'footer';

interface BrandWordmarkProps {
  variant?: BrandWordmarkVariant;
  asHeading?: boolean;
}

/**
 * Single source of truth for the "AQEEL creates." brand lockup.
 * Hero, header, and footer all share the exact same DOM structure and CSS tokens
 * so style updates automatically propagate everywhere.
 */
export function BrandWordmark({
  variant = 'header',
  asHeading = false,
}: BrandWordmarkProps) {
  const content = (
    <>
      <span aria-hidden="true" className="brand-aqeel">
        AQEEL
      </span>
      <span aria-hidden="true" className="brand-creates">
        creates<span className="brand-period">.</span>
      </span>
    </>
  );

  const className = `brand-lockup brand-lockup--${variant}`;

  if (asHeading) {
    return (
      <h1 className={className} aria-label="Aqeel creates">
        {content}
      </h1>
    );
  }

  return (
    <span className={className} aria-label="Aqeel creates">
      {content}
    </span>
  );
}

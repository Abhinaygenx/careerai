'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { buildAuthUrl, persistReturnPath } from '@/lib/safeRedirect.mjs';

interface AuthLinkProps {
  mode: 'login' | 'signup';
  className?: string;
  children: React.ReactNode;
  extraParams?: Record<string, string | number | boolean | null | undefined>;
  onClick?: () => void;
}

/**
 * Link to /login or /signup that attaches the current page (including active
 * filters, tab, and query params) as a validated ?next= return path.
 */
export default function AuthLink({
  mode,
  className,
  children,
  extraParams,
  onClick,
}: AuthLinkProps) {
  const router = useRouter();
  const baseHref = buildAuthUrl(mode, '', extraParams);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick();
    // Respect modifier clicks / new tab
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (typeof window !== 'undefined') {
      e.preventDefault();
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      persistReturnPath(current);
      router.push(buildAuthUrl(mode, current, extraParams));
    }
  };

  return (
    <Link href={baseHref} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}

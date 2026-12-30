import React from 'react';
import Link from 'next/link';

interface BreadcrumbsProps {
  pageName?: string;
  /** トップと今のページの間の段。JSON-LD（breadcrumbLd）と同じ並びを渡す。 */
  parents?: { name: string; href: string }[];
}

function Separator() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#9ca3af] mx-2 shrink-0">
      <polyline points="9,18 15,12 9,6"/>
    </svg>
  );
}

export default function Breadcrumbs({ pageName = "メディアトップページ", parents = [] }: BreadcrumbsProps) {
  return (
    <nav aria-label="パンくずリスト" className="bg-white w-full">
      <div className="px-4 sm:px-10 py-2">
        <div className="flex items-center min-w-0">
          <Link href="/" aria-label="メディアトップ" className="flex items-center shrink-0 text-[#4b5563] hover:text-[#155dfc] transition-colors">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
              <polyline points="9,22 9,12 15,12 15,22"/>
            </svg>
          </Link>

          {parents.map((parent) => (
            <React.Fragment key={parent.href}>
              <Separator />
              <Link href={parent.href} className="min-w-0 truncate text-[#4b5563] text-sm font-normal leading-5 hover:text-[#155dfc] transition-colors">
                {parent.name}
              </Link>
            </React.Fragment>
          ))}

          <Separator />

          <span aria-current="page" className="text-[#4b5563] text-sm font-normal leading-5 min-w-[6em] flex-1 truncate">
            {pageName}
          </span>
        </div>
      </div>
    </nav>
  );
}

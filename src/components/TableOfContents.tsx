'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import type { HeadingItem } from '@/lib/headings';

interface TableOfContentsProps {
  items: HeadingItem[];
}

/**
 * 記事の目次。項目はサーバーで作って渡す（src/lib/headings.ts）ので、最初の HTML に入る。
 * ブラウザ側で行うのは、読んでいる章の強調と、クリックで章へ動かすことだけ。
 */
export default function TableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;
      for (let i = headings.length - 1; i >= 0; i--) {
        const top = headings[i].getBoundingClientRect().top + window.scrollY;
        if (top <= scrollPosition) {
          setActiveId(headings[i].id);
          return;
        }
      }
      setActiveId('');
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [items]);

  if (items.length === 0) {
    return null;
  }

  // 素の # 移動に任せると履歴に Next の状態が無い項目ができ、別の記事へ進んだあとの「戻る」で
  // 本文が入れ替わらない。履歴は触らずに動かす。別のタブで開く操作はリンクのまま通す。
  const handleClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  let h2Count = 0;
  const rows = items.map((item) => ({ ...item, mark: item.level === 2 ? `${++h2Count}.` : '•' }));

  return (
    <nav
      aria-labelledby="toc-heading"
      className="bg-white relative rounded-[10px] border-[1.5px] border-[#333333] w-full mb-8"
    >
      <div className="p-6">
        {/* 見出しタグにしない（本文の h2 より前に h3 が来て、見出しの順序が崩れるため） */}
        <p id="toc-heading" className="text-lg font-bold text-gray-800 mb-4">
          目次
        </p>

        <ol className="space-y-2">
          {rows.map((row) => (
            <li key={row.id} className={row.level === 3 ? 'ml-4' : undefined}>
              <a
                href={`#${row.id}`}
                onClick={(event) => handleClick(event, row.id)}
                className="flex items-start no-underline"
              >
                <span
                  className={
                    row.level === 2
                      ? 'text-base font-semibold text-[#333333] mr-2 min-w-[20px]'
                      : 'text-sm text-[#666666] mr-2'
                  }
                >
                  {row.mark}
                </span>
                <span
                  className={`${
                    row.level === 2 ? 'text-base font-medium' : 'text-sm'
                  } hover:text-[#130278] hover:underline ${
                    activeId === row.id ? 'font-semibold text-[#130278]' : 'text-[#2204db]'
                  }`}
                >
                  {row.text}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}

import type { JobListLink } from '@/lib/jobListBox';

interface JobListBoxProps {
  link: JobListLink;
  /** 置き場所。GA4 等で見分けたいときのためのデータ属性（URL には何も付けない）。 */
  placement: 'after-first-section' | 'after-body';
}

/**
 * 記事から求人一覧へ送る枠。枠全体をリンクにする（スマホで押しやすく）。
 *
 * - 同じタブで開く・rel に noreferrer を付けない。記事→求人の遷移を GA4 の参照元で数えるため。
 * - 見出しタグを使わない。目次（TableOfContents）は本文の h2/h3 を数えて ID を振るので、
 *   枠に見出しがあると目次とずれる。
 */
export default function JobListBox({ link, placement }: JobListBoxProps) {
  return (
    // 幅は本文の行長の上限（.article-content の 42rem）に揃える。PC で本文より右へ出ないように。
    // 最初の章の直後に置くと、続く h2 が後半の容器の先頭になり h2:first-child で上の余白が 0 になる。
    // ふだんの h2 の上の余白（mt-14＝56px）を枠の下で持つ
    <aside
      aria-label="この記事に関係する求人"
      className={`mt-10 ${placement === 'after-first-section' ? 'mb-14' : 'mb-10'} max-w-[42rem]`}
      data-job-list-box={placement}
    >
      <a
        href={link.href}
        className="group block no-underline rounded-[10px] border-[1.5px] border-[#2204db] bg-[#F4F3FF] px-4 py-4 sm:px-6 sm:py-5 transition-shadow duration-200 hover:shadow-md"
      >
        <span className="block text-xs sm:text-sm font-bold text-[#2204db] mb-1">この記事に関係する求人</span>
        <span className="flex items-center justify-between gap-3">
          <span className="text-lg sm:text-xl font-bold text-[#333333] leading-snug">
            {link.name}の求人を見る
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 inline-flex items-center justify-center size-10 rounded-full bg-[#2204db] text-white group-hover:bg-[#1b03b8] transition-colors duration-200"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
            </svg>
          </span>
        </span>
        <span className="block text-xs sm:text-sm text-[#666666] mt-2">
          掲載中の求人を一覧で見られます。
        </span>
      </a>
    </aside>
  );
}

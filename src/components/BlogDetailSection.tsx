import Image from 'next/image';
import { Blog } from '@/types/microcms';
import TableOfContents from './TableOfContents';
import { upgradeYouTubeLinks } from '@/lib/youtubeEmbed';
import { lazyLoadBodyImages, optimizeBodyImages } from '@/lib/mediaImages';
import { withHeadingIds } from '@/lib/headings';
import { jobListLinkForBlog, splitAfterFirstSection } from '@/lib/jobListBox';
import JobListBox from './JobListBox';

interface BlogDetailSectionProps {
  blog: Blog;
}

export default function BlogDetailSection({ blog }: BlogDetailSectionProps) {
  const rawBlogStyle: unknown = blog['blog-style'];
  const normalizedBlogStyle = (() => {
    if (typeof rawBlogStyle === 'string') {
      return rawBlogStyle.toLowerCase();
    }

    if (typeof rawBlogStyle === 'number') {
      return String(rawBlogStyle).toLowerCase();
    }

    if (Array.isArray(rawBlogStyle)) {
      const first = rawBlogStyle[0];
      if (typeof first === 'string') {
        return first.toLowerCase();
      }
      if (typeof first === 'number') {
        return String(first).toLowerCase();
      }
      if (first && typeof first === 'object') {
        const value = (first as { value?: unknown; id?: unknown }).value ?? (first as { id?: unknown }).id;
        if (typeof value === 'string') {
          return value.toLowerCase();
        }
      }
    }

    if (rawBlogStyle && typeof rawBlogStyle === 'object') {
      const value = (rawBlogStyle as { value?: unknown; id?: unknown }).value ?? (rawBlogStyle as { id?: unknown }).id;
      if (typeof value === 'string') {
        return value.toLowerCase();
      }
    }

    return 'chat';
  })();
  const blogStyle = normalizedBlogStyle === 'editorial' ? 'editorial' : 'chat';
  const htmlVariantClass =
    blogStyle === 'editorial'
      ? 'article-content-html--editorial'
      : 'article-content-html--chat';

  // 本文。動画の昇格は本文全体で重複を見るので、分ける前に変換する
  const rawBody = blog.html || blog.content || '';
  // 見出しの id と目次は、求人の枠で本文を分ける前に作る（分けたあとも番号が文書順のまま続く）
  const { html: bodyHtml, items: headings } = withHeadingIds(
    rawBody ? lazyLoadBodyImages(optimizeBodyImages(upgradeYouTubeLinks(rawBody))) : ''
  );
  const bodyClassName = blog.html
    ? `article-content-html ${htmlVariantClass} text-gray-900`
    : 'article-content text-gray-900';
  // 求人の枠（行き先が決まらない記事には出さない）
  const jobListLink = jobListLinkForBlog(blog);
  const bodyParts = jobListLink && bodyHtml ? splitAfterFirstSection(bodyHtml) : null;

  // 公開日をフォーマット
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    // サーバーで描画するので、日付は日本時間に固定する（Vercel は UTC）
    return date.toLocaleDateString('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  return (
    <article className="w-full">
      {/* 記事ヘッダー */}
      <header className="mb-8">
        {/* カテゴリタグ */}
        {blog.category && (
          <div className="mb-4">
            <span className="inline-block bg-purple-600 text-white px-3 py-1 rounded-full text-sm font-medium">
              {blog.category.name}
            </span>
          </div>
        )}

        {/* 記事タイトル */}
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 leading-heading">
          {blog.title}
        </h1>

        {/* 公開日 */}
        <div className="text-sm text-gray-500 mb-6 flex flex-wrap gap-x-4 gap-y-1">
          <span>
            公開日:{' '}
            <time dateTime={blog.publishedAt}>
              {formatDate(blog.publishedAt)}
            </time>
          </span>
          {blog.updatedAt && blog.updatedAt !== blog.publishedAt && (
            <span>
              更新日:{' '}
              <time dateTime={blog.updatedAt}>
                {formatDate(blog.updatedAt)}
              </time>
            </span>
          )}
        </div>

        {/* アイキャッチ画像 */}
        {blog.eyecatch && (
          <div className="mb-8">
            <Image
              src={blog.eyecatch.url}
              alt={blog.title}
              width={blog.eyecatch.width || 800}
              height={blog.eyecatch.height || 400}
              className="w-full h-auto shadow-sm"
              priority
            />
          </div>
        )}
      </header>

      {/* 目次 */}
      <TableOfContents items={headings} />

      {/* 記事本文 */}
      <div className="max-w-none">
        {bodyHtml ? (
          bodyParts && jobListLink ? (
            <>
              {/* 最初の章（結論・◯◯とは）の直後に求人の枠を挟む */}
              <div className={bodyClassName} dangerouslySetInnerHTML={{ __html: bodyParts[0] }} />
              <JobListBox link={jobListLink} placement="after-first-section" />
              <div className={bodyClassName} dangerouslySetInnerHTML={{ __html: bodyParts[1] }} />
            </>
          ) : (
            <div className={bodyClassName} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
          )
        ) : (
          <p className="text-gray-500">記事の内容が見つかりません。</p>
        )}
        {bodyHtml && jobListLink && <JobListBox link={jobListLink} placement="after-body" />}
      </div>
    </article>
  );
}

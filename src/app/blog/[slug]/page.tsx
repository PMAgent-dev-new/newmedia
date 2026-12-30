import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import Breadcrumbs from '@/components/Breadcrumbs';
import Footer from '@/components/Footer';
import BlogDetailSection from '@/components/BlogDetailSection';
import BlogDetailSidebar from '@/components/BlogDetailSidebar';
import BlogCTASection from '@/components/BlogCTASection';
import RelatedArticlesSection from '@/components/RelatedArticlesSection';
import { Blog } from '@/types/microcms';
import { getBlogBySlug, getBlogById, getLatestBlogs } from '@/lib/microcms';
import { publicImageUrl } from '@/lib/basePath';
import { getRelatedBlogs } from '@/lib/blogHelpers';
import { entryUrlForBlog, jobsUrlForBlog } from '@/lib/entryForm';
import {
  BLOG_BASE_HREF,
  categoryHref,
  getBlogList,
  summarizeCategories,
  type CategorySummary,
} from '@/lib/blogList';
import {
  blogPostingLd,
  breadcrumbLd,
  faqPageLd,
  extractFaqFromHtml,
  blogPath,
  htmlToDescription,
  ldJson,
} from '@/lib/structuredData';

/**
 * 記事の取得は generateMetadata と本体の2箇所から呼ばれる。両方 no-store のため
 * Next の fetch メモ化が効かず、**1ページの描画で本文（最長52KB）を2回**取っていた
 * （2026-09-23 ローカル実測。開発サーバのログに同じ slug のクエリが2本並ぶ）。
 * microCMS のデータ転送量は 20GB/月 を超えるとAPIが停止するので、
 * React の cache() で同一リクエスト内は1回に畳む。
 */
const getBlogForRequest = cache(
  async (slug: string) => (await getBlogBySlug(slug)) ?? (await getBlogById(slug))
);

interface BlogDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

// メタデータ生成
export async function generateMetadata({ params }: BlogDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogForRequest(slug);

  if (!blog) {
    return {
      title: '記事が見つかりません',
      description: '指定された記事は存在しないか、削除された可能性があります。',
      robots: { index: false, follow: false },
    };
  }

  // 本文は blog.html 優先描画のため、description も content→html の順でフォールバック
  const description = htmlToDescription(blog.content || blog.html, blog.title, 140);
  const canonical = blogPath(blog); // metadataBase(=本番ドメイン) 起点。basePath /media は明示付与
  const images = blog.eyecatch?.url ? [blog.eyecatch.url] : ['/media/OGP.png'];

  return {
    title: blog.title,
    description,
    alternates: { canonical: `/media${canonical}` },
    openGraph: {
      title: blog.title,
      description,
      type: 'article',
      url: `/media${canonical}`,
      images,
      publishedTime: blog.publishedAt,
      modifiedTime: blog.updatedAt || blog.revisedAt || blog.publishedAt,
    },
    twitter: {
      card: 'summary_large_image',
      title: blog.title,
      description,
      images,
    },
  };
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  
  // 並行してデータを取得
  let blog: Blog | null = null;
  let categories: CategorySummary[] = [];
  let pickupArticles: Blog[] = [];
  let relatedArticles: Blog[] = [];
  let error: string | null = null;

  // 記事の取得は try の外で行う。notFound() は例外を投げて Next に 404 を出させる仕組みなので、
  // try の中で呼ぶと下の catch が制御例外を飲み込み、HTTP 200 で「エラーが発生しました」を返す
  // ソフト404になる（実測: 存在しない記事URLも /media/blog/page も本番で200だった）。
  // 取得の失敗（microCMS の障害・制限など）は null ではなく throw で上がってくるので、
  // ここでは捕まえずに 500（blog/error.tsx）にする。404 にすると実在の記事が検索結果から外れていく。
  // 404・500 を状態コードで返せるのは、このページを包む Suspense の境界（loading.tsx など）が無いから。
  // 置くと先に 200 で送り始め、どちらも 200 になる（`npm run test:unit` の blog/status.test.ts で検知する。
  // ビルドでは走らない）。
  blog = await getBlogForRequest(slug);
  if (!blog) {
    notFound();
  }

  try {

    // サイドバー用のデータを並行取得
    // カテゴリは記事側の実データから集計する。microCMSのカテゴリAPIには記事0件の
    // カテゴリも残っており、そのままリンクすると空の一覧へ送ってしまうため。
    const [categoriesResponse, pickupLatestResponse, relatedArticlesResponse] = await Promise.allSettled([
      getBlogList().then(summarizeCategories),
      getLatestBlogs(3),
      getRelatedBlogs(blog, 3),
    ]);

    if (categoriesResponse.status === 'fulfilled') {
      categories = categoriesResponse.value;
    } else {
      console.error('カテゴリの取得に失敗しました:', categoriesResponse.reason);
    }

    // 最新記事3件をピックアップとして表示
    if (pickupLatestResponse.status === 'fulfilled') {
      pickupArticles = pickupLatestResponse.value.contents || [];
    } else {
      console.error('ピックアップ記事（最新3件）の取得に失敗しました:', pickupLatestResponse.reason);
    }

    if (relatedArticlesResponse.status === 'fulfilled') {
      relatedArticles = relatedArticlesResponse.value;
    } else {
      console.error('関連記事の取得に失敗しました:', relatedArticlesResponse.reason);
    }

  } catch (err) {
    console.error('データの取得に失敗しました:', err);
    error = 'データの取得に失敗しました。';
  }

  if (error) {
    return (
      <div className="font-sans min-h-screen bg-gray-50">
        <Header />
        <Breadcrumbs />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">エラーが発生しました</h1>
            <p className="text-gray-600">{error}</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!blog) {
    notFound();
  }

  // 応募フォームは職種ごとにLPが分かれ、フォーム側が formOrigin で投入先のLark Baseを決める。
  // 既定の /entry はタクシー専用なので、記事の職種が読めるならその職種のフォームへ送る。
  // ヘッダーと本文CTAで utm_medium を撃ち分け、Lark側でどちらが効いたか見られるようにする
  const entryUrl = entryUrlForBlog(blog);
  const headerEntryUrl = entryUrlForBlog(blog, 'header_cta');
  // 「求人を探す」も記事の職種に対応するハブへ。旧実装はトップ固定・UTM無しだった。
  const jobsUrl = jobsUrlForBlog(blog);

  const faqLd = faqPageLd(extractFaqFromHtml(blog.html || blog.content));
  // 画面のパンくずと JSON-LD で同じ段を使う
  const breadcrumbParents = [
    { name: '記事一覧', href: BLOG_BASE_HREF },
    ...(blog.category?.name
      ? [{ name: blog.category.name, href: categoryHref(blog.category) }]
      : []),
  ];
  const structuredData = [
    blogPostingLd(blog),
    breadcrumbLd([
      { name: 'メディアトップ', url: '/' },
      ...breadcrumbParents.map(({ name, href }) => ({ name, url: href })),
      { name: blog.title },
    ]),
    ...(faqLd ? [faqLd] : []),
  ];

  return (
    <div className="font-sans min-h-screen">
      {structuredData.map((data, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: ldJson(data) }}
        />
      ))}
      <Header entryUrl={headerEntryUrl} />
      <Breadcrumbs pageName={blog.title} parents={breadcrumbParents} />
      
      {/* メインコンテンツ - 背景画像付きセクション */}
      <main
        className="min-h-screen"
        style={{
          backgroundImage: `url('${publicImageUrl('/figma/blue-bg.png')}')`,
          backgroundSize: 'auto',
          backgroundRepeat: 'repeat',
          backgroundPosition: 'top left',
        }}
      >
        {/* 白い背景のコンテナ。1536px 以上でも 1280px に抑え、本文列を832px に保つ
            （広げると本文の行長の上限 42rem の右に416px空き、左寄せに見える） */}
        <div className="container mx-auto md:px-4 py-8 2xl:max-w-7xl">
          <div className="bg-white rounded-2xl shadow-lg px-4 py-5 sm:p-8">
            <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
              {/* メインコンテンツエリア */}
              <div className="flex-1 lg:order-first min-w-0">
                <BlogDetailSection blog={blog} />
                <RelatedArticlesSection articles={relatedArticles} />
              </div>
              
              {/* サイドバー（デスクトップのみ表示） */}
              <aside className="hidden lg:block lg:order-last">
                <BlogDetailSidebar
                  categories={categories}
                  activeCategoryId={blog.category?.id ?? null}
                  pickupArticles={pickupArticles}
                />
              </aside>
            </div>
          </div>
        </div>
      </main>
      
      {/* CTAセクション */}
      <BlogCTASection entryUrl={entryUrl} jobsUrl={jobsUrl} />
      
      <Footer />
    </div>
  );
}

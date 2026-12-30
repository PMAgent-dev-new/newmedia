import type { NextConfig } from "next";
import { MERGED_BLOGS } from "./src/lib/mergedBlogs";

// セキュリティヘッダー（jobmadley に準じる。ただしフレームは jobmadley の DENY と違い、同一オリジンからの埋め込みだけ許可する）
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

const nextConfig: NextConfig = {
  basePath: '/media',
  // Production では https://newmedia-eight.vercel.app/media を指定する。
  // 未設定の開発・Preview は既存の basePath から配信する。
  assetPrefix: process.env.ASSET_PREFIX || undefined,
  env: { NEXT_PUBLIC_IMAGE_ASSET_PREFIX: process.env.ASSET_PREFIX || '' },
  poweredByHeader: false,
  async headers() {
    // basePath が付くので実際は /media/:path*（/media 自体も含む）
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  images: {
    ...(process.env.ASSET_PREFIX && { path: `${process.env.ASSET_PREFIX}/_next/image` }),
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.microcms-assets.io',
      },
      // 「動画で見る」一覧のサムネイル（YouTubeの静的サムネイル）
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
      },
    ],
    // 画像最適化の設定
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1年キャッシュ
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/media',
        permanent: false,
        basePath: false,
      },
      {
        source: '/contact',
        destination: '/media/contact',
        permanent: false,
        basePath: false,
      },
      // 記事の統合: 対応表は src/lib/mergedBlogs.ts。basePath が付くので実際は /media/blog/...
      ...Object.entries(MERGED_BLOGS).map(([from, to]) => ({
        source: `/blog/${from}`,
        destination: `/blog/${to}`,
        statusCode: 301 as const,
      })),
    ];
  },
};

export default nextConfig;

import type { Blog } from '@/types/microcms';
import { resolveEntryJob } from './entryForm';

/**
 * 記事の下に出す「関連記事」を、題名と職種の近さで選ぶ。
 *
 * 以前は同じカテゴリの最新3本を出していた。カテゴリは「お役立ち情報」に約8割の記事が入るので、
 * バスの記事にも整備士の記事にも、同じ最新の3本が並んでいた。読者の次の一歩にならず、
 * 記事どうしのリンクも最新の数本だけに集まっていた。
 *
 * 本文は使わない（一覧の取得は本文を含まない。含めると microCMS の転送量が増える）。
 */

/** 題名の決まり文句。中身の近さに関係なく一致してしまうので、比べる前に落とす。 */
const BOILERPLATE = /ドライバー用語$|とは|意味|読み方|現場での使い方|使い方|わかりやすく|徹底|解説|様インタビュー/g;

/** 題名を2文字ずつに分ける。記号と空白は区切りとして落とす。 */
function bigrams(title: string): Set<string> {
  const out = new Set<string>();
  const text = title.normalize('NFKC').toLowerCase().trim().replace(BOILERPLATE, ' ');
  for (const run of text.split(/[^\p{L}\p{N}ー]+/u)) {
    const chars = Array.from(run);
    for (let i = 0; i + 1 < chars.length; i++) out.add(chars[i] + chars[i + 1]);
  }
  return out;
}

/** 同じ職種の記事を先に出すための加点。題名の近さは 0〜1。 */
const SAME_JOB = 0.15;
/** 同じカテゴリ（企業取材どうしなど）の加点。題名がまったく似ていないときの順番を決める程度。 */
const SAME_CATEGORY = 0.05;

/**
 * @param all 一覧に出している全記事（公開日の新しい順）。同じ点数なら新しい記事を先にする
 */
export function pickRelatedBlogs(current: Blog, all: Blog[], limit = 3): Blog[] {
  const candidates = all.filter(
    (b) => b.id !== current.id && !(current.slug && b.slug === current.slug),
  );
  if (candidates.length === 0) return [];

  // どの題名にも出てくる言葉（「ドライバー」「とは」など）ほど軽くする
  const docs = candidates.map((blog) => ({ blog, grams: bigrams(blog.title ?? '') }));
  const seenIn = new Map<string, number>();
  for (const { grams } of docs) for (const g of grams) seenIn.set(g, (seenIn.get(g) ?? 0) + 1);
  const weight = (g: string) => Math.log((docs.length + 1) / ((seenIn.get(g) ?? 0) + 1)) ** 2;
  const norm = (grams: Set<string>) => Math.sqrt([...grams].reduce((sum, g) => sum + weight(g), 0));

  const own = bigrams(current.title ?? '');
  const ownNorm = norm(own);
  const ownJob = resolveEntryJob(current);

  return docs
    .map(({ blog, grams }, order) => {
      let shared = 0;
      for (const g of own) if (grams.has(g)) shared += weight(g);
      const denominator = ownNorm * norm(grams);
      let score = denominator > 0 ? shared / denominator : 0;
      if (ownJob && resolveEntryJob(blog) === ownJob) score += SAME_JOB;
      if (current.category?.id && blog.category?.id === current.category.id) score += SAME_CATEGORY;
      return { blog, score, order };
    })
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map(({ blog }) => blog);
}

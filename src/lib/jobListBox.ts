/**
 * 記事から求人一覧（ハブ）へ送る「求人の枠」の行き先を決める。
 *
 * 2026-11 の自然検索では、記事に着地した 5,958 訪問のうち記事の外へ進んだのは 26（0.4%）。
 * 10/7 に本文の文字リンクを 13 記事に足しても遷移は増えなかった（28日で 19→12）ため、
 * 文字リンクではなく目に入る枠を本文の中に置く。
 *
 * 決まり（変えるときは理由を書き足す）
 * - 行き先は求人一覧（ハブ）だけ。個別の求人ページは掲載終了で切れるので使わない。
 * - UTM を付けない。記事に自然検索で来た人の応募の判定（流入元）を上書きしてしまう。
 *   （下部の「求人を探す」CTA＝jobsUrlForBlog は UTM 付きのまま。別の判断）
 * - 対応表に無い記事は、応募フォームの振り分けと同じ職種の判定（resolveEntryJob）で
 *   4職種の一覧へ送る。判定できない記事には枠を出さない（別職種の一覧へ誤って送らない）。
 */

import type { Blog } from '@/types/microcms';
import { resolveEntryJob, type EntryJob } from '@/lib/entryForm';

/** 枠のリンク先に使ってよい求人一覧。本番で 200・求人が並ぶことを確かめたものだけ（2026-12-03）。 */
export const JOB_LIST_HUBS = {
  'taxi-driver': { href: 'https://ridejob.jp/jobs/category/taxi-driver', name: 'タクシードライバー' },
  'hire-driver': { href: 'https://ridejob.jp/jobs/category/hire-driver', name: 'ハイヤードライバー' },
  'bus-driver': { href: 'https://ridejob.jp/jobs/category/bus-driver', name: 'バスドライバー' },
  'truck-driver': { href: 'https://ridejob.jp/jobs/category/truck-driver', name: 'トラックドライバー' },
  'delivery-driver': { href: 'https://ridejob.jp/jobs/category/delivery-driver', name: '配送ドライバー' },
  'car-mechanic': { href: 'https://ridejob.jp/jobs/category/car-mechanic', name: '自動車整備士' },
  'bike-mechanic': { href: 'https://ridejob.jp/jobs/category/bike-mechanic', name: 'バイク整備士' },
  'group-driver': { href: 'https://ridejob.jp/jobs/group/driver', name: 'ドライバー職' },
} as const satisfies Record<string, { href: string; name: string }>;

export type JobListHubKey = keyof typeof JOB_LIST_HUBS;

/**
 * 記事ごとの行き先。2026-11 の GSC クリック上位 40 本（メディアのクリックの 63.5%）。
 * 職種の判定と同じ行き先になる記事も、上位は確かめた結果としてここに並べる。
 */
export const JOB_LIST_BY_SLUG: Record<string, JobListHubKey> = {
  // 冷凍・冷蔵の一覧は無い。チルド・冷凍・冷蔵に触れる自社の求人は配送 29・トラック 15（12/3 のフィード）
  'word-chilled': 'delivery-driver',
  // 二種免許の取得支援に触れる自社の求人はタクシー 354・ハイヤー 20・バス 14
  'type-2-license-written-test': 'taxi-driver',
  'bus-driver-how-to-become': 'bus-driver',
  // パワーゲートに触れる自社の求人は配送 26・トラック 4（12/3 のフィード。12/3 三木さん判断で配送へ）
  'power-gate-training': 'delivery-driver',
  // 職種の判定では自動車整備士になるが、二輪の一覧がある
  'bike-mechanic-license': 'bike-mechanic',
  'taxi-autonomous-driving': 'taxi-driver',
  'autonomous-bus-japan': 'bus-driver',
  'uber-eats-delivery-income': 'delivery-driver',
  // 大型・二種の両方の読者（トラック・バス・タクシー）
  'deep-vision': 'group-driver',
  'white-taxi': 'taxi-driver',
  'auto-parts-store-jobs': 'car-mechanic',
  'car-carrier-jobs': 'truck-driver',
  'long-haul-truck-driver': 'truck-driver',
  'car-mechanic-grade2-exam': 'car-mechanic',
  'word-uketori': 'truck-driver',
  'taxi-andon': 'taxi-driver',
  'tanker-driver': 'truck-driver',
  'tokyo-robotaxi-2026': 'taxi-driver',
  'bus-driver-interview': 'bus-driver',
  'mixer-truck-driver': 'truck-driver',
  'trailer-types': 'truck-driver',
  'regular-license-truck-limits': 'truck-driver',
  'rideshare-liberalization-2026': 'taxi-driver',
  mobility_5: 'taxi-driver',
  voice_3: 'taxi-driver',
  'word-nisabaki': 'truck-driver',
  'convenience-store-delivery': 'delivery-driver',
  'vehicle-inspector': 'car-mechanic',
  // クレーン運転士の一覧は無い。本文の既存リンクと同じドライバー職の一覧
  'crane-operator': 'group-driver',
  'english-taxi-driver': 'taxi-driver',
  'light-cargo-driver': 'delivery-driver',
  'word-kaikon': 'truck-driver',
  // 本文はタクシーの自動運転の話（タクシー16回・バス0回）
  'word-tokutei-jido-unko-hoanin': 'taxi-driver',
  mobility_6: 'taxi-driver',
  'taxi-driver-learning-routes': 'taxi-driver',
  'car-dealer-quit': 'car-mechanic',
  'car-mechanic-grades': 'car-mechanic',
  'executive-driver': 'hire-driver',
  'taxi-driver-earning-strategy': 'taxi-driver',
  'word-igeta': 'truck-driver',
};

/** 対応表に無い記事の行き先（応募フォームの振り分けと同じ判定）。 */
const HUB_BY_ENTRY_JOB: Record<EntryJob, JobListHubKey> = {
  taxi: 'taxi-driver',
  bus: 'bus-driver',
  truck: 'truck-driver',
  mechanic: 'car-mechanic',
};

export interface JobListLink {
  href: string;
  /** 一覧の名前（例: 配送ドライバー）。枠の文言は「◯◯の求人を見る」。 */
  name: string;
  /** どちらで決まったか（確かめるとき用）。 */
  source: 'table' | 'resolved';
}

export function jobListLinkForBlog(blog: Pick<Blog, 'id' | 'title'> & { slug?: string }): JobListLink | null {
  const key = blog.slug || blog.id;
  const fromTable = key ? JOB_LIST_BY_SLUG[key] : undefined;
  if (fromTable) return { ...JOB_LIST_HUBS[fromTable], source: 'table' };
  const job = resolveEntryJob(blog);
  if (!job) return null;
  return { ...JOB_LIST_HUBS[HUB_BY_ENTRY_JOB[job]], source: 'resolved' };
}

/**
 * 本文の HTML を「最初の章」と「残り」に分ける。枠は最初の章（多くは「この記事の結論」
 * や「◯◯とは」）の直後に置く。答えを読んだ直後に次の一歩を見せるため。
 *
 * 本文を先頭から「コメント」「タグ（引用符の中の < > も含めて1つ）」の単位で読み、
 * 開いている要素が1つも無い位置にある2つ目の h2 の直前で分ける。
 * - 開いたままの要素（div・span・strong など何でも）の中で切ると、ブラウザが前半を
 *   勝手に閉じ、後半の装飾が落ちる → 分けない
 * - コメントや属性値の中の「<h2」は見出しではない → 数えない
 * - 閉じていないコメント・タグ、閉じタグの食い違い、閉じタグを省いた p・li → 分けない側に倒す
 * 分けないとき（h2 が2つ未満も）は null を返し、枠は本文の後だけに出す。
 * 2026-12-03 の全261記事では、枠を出す196本のうち195本で分けられた（voice_1 は画像タグに
 * `"=""` という崩れた属性があり、分けない側に倒れて本文の後だけに出る）。
 */
export function splitAfterFirstSection(html: string): [string, string] | null {
  const stack: string[] = [];
  let h2Count = 0;
  let last = 0;
  for (const m of html.matchAll(TOKEN_RE)) {
    // トークンの間の文字に「<」が残る＝閉じていないコメントやタグ、または壊れた書き方
    if (html.slice(last, m.index).includes('<')) return null;
    last = m.index + m[0].length;
    const [token, closing, rawName] = m;
    if (rawName === undefined) {
      // ブラウザは「<!-->」「<!--->」「--!>」でコメントを終える。読み違えるので分けない
      if (/^<!---?>/.test(token) || token.includes('--!>')) return null;
      continue;
    }
    const name = rawName.toLowerCase();
    if (!closing && name === 'h2') {
      h2Count += 1;
      if (h2Count === 2) {
        return stack.length === 0 ? [html.slice(0, m.index), html.slice(m.index)] : null;
      }
    }
    if (VOID_TAGS.has(name)) continue;
    // 閉じタグを持つ要素の「/>」はブラウザが無視して開いたままにする（<div/> など）。数え方がずれるので分けない
    if (token.endsWith('/>')) return null;
    if (!closing) {
      stack.push(name);
    } else if (stack.pop() !== name) {
      return null;
    }
  }
  return null;
}

/**
 * コメント、または開き・閉じタグ1つ。属性は「名前」か「名前=値」で、値は引用符の中の > や < ごと
 * 読み飛ばす。属性の名前に引用符があるなど、この形に合わないタグは読めず「<」が残る＝分けない。
 * 1: 閉じタグなら「/」、2: 要素名（コメントのときは undefined）
 */
const TOKEN_RE =
  /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)(?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g;

/** 閉じタグを持たない要素。 */
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/**
 * 統合した記事 → まとめ先の記事。キーは URL の末尾（slug。slug の無い記事は microCMS の id）。
 *
 * next.config.ts の 301 と、一覧・関連記事・サイトマップからの除外（blogList.ts）の両方がここを読む。
 * CMS の記事は消さずに残す。1行を消せば、その記事は元の URL に戻る。
 * next.config.ts から読むので、このファイルは何も import しない。
 */
export const MERGED_BLOGS: Readonly<Record<string, string>> = {
  // 2026-10
  "robotaxi-taxi-driver-future": "taxi-autonomous-driving",
  // 2026-12: 日本版ライドシェアの説明
  mobility_1: "mobility_8",
  mobility_2: "mobility_8",
  mobility_4: "mobility_8",
  mobility_7: "mobility_8",
  mobility_9: "mobility_8",
  mobility_10: "mobility_8",
  mobility_11: "mobility_8",
  mobility_13: "mobility_8",
  mobility_14: "mobility_8",
  // 2026-12: ライドシェアの規制緩和・全面解禁の動き
  mobility_3: "rideshare-liberalization-2026",
  mobility_6: "rideshare-liberalization-2026",
  // 2026-12: ライドシェアドライバー
  "rideshare-driver": "rideshare-driver-guide",
  // 2026-12: 特定技能でタクシー運転手
  oyakudachi_6: "oyakudachi_8",
  oyakudachi_7: "oyakudachi_8",
  oyakudachi_9: "oyakudachi_8",
  // 2026-12: 整備士の将来性
  "mechanic-career-outlook": "car-mechanic-aptitude",
  // 2026-12: 歩合給と保障給（slug の無い記事）
  b8g17d0bl7o: "taxi-commission-rate",
  // 2026-12: 地域別の求人データを全国版へ
  "job-market-hokkaido-mechanic": "job-market-car-mechanic",
  "job-market-osaka-shuttle": "job-market-shuttle-driver",
  "job-market-tokyo-delivery": "job-market-delivery-driver",
  "job-market-aichi-truck": "job-market-truck-driver",
};

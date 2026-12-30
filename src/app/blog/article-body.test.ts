import { describe, expect, it } from "vitest";
import type { Blog } from "@/types/microcms";
import { withHeadingIds } from "@/lib/headings";
import { lazyLoadBodyImages } from "@/lib/mediaImages";
import { pickRelatedBlogs } from "@/lib/relatedBlogs";
import { extractFaqFromHtml } from "@/lib/structuredData";

/** 記事ページの本文まわり（目次・画像・関連記事・FAQ の構造化データ）の回帰テスト。 */

describe("withHeadingIds", () => {
  it("h2・h3 に文書順の id を付け、目次の項目を返す", () => {
    const { html, items } = withHeadingIds(
      '<h2 id="h1a2b">結論</h2><p>…</p><h3 class="x" id=\'h9\'><strong>M&amp;A</strong> の動き</h3><h4>対象外</h4>',
    );
    expect(html).toBe(
      '<h2 id="heading-0">結論</h2><p>…</p><h3 id="heading-1" class="x"><strong>M&amp;A</strong> の動き</h3><h4>対象外</h4>',
    );
    expect(items).toEqual([
      { id: "heading-0", text: "結論", level: 2 },
      { id: "heading-1", text: "M&A の動き", level: 3 },
    ]);
  });

  it("文字の無い見出しは目次に出さないが、番号は進める", () => {
    const { items } = withHeadingIds('<h2><img src="a.png"></h2><h2>次</h2>');
    expect(items).toEqual([{ id: "heading-1", text: "次", level: 2 }]);
  });

  it("data-id などの属性は消さない", () => {
    expect(withHeadingIds('<h2 data-id="7">a</h2>').html).toBe('<h2 id="heading-0" data-id="7">a</h2>');
  });
});

describe("lazyLoadBodyImages", () => {
  it("loading の無い画像だけに付ける", () => {
    expect(lazyLoadBodyImages('<p><img src="a.png" alt=""><img src="b.png" loading="eager"></p>')).toBe(
      '<p><img loading="lazy" decoding="async" src="a.png" alt=""><img src="b.png" loading="eager"></p>',
    );
  });
});

describe("extractFaqFromHtml", () => {
  const faq = "<h3>Q. 免許は要る？</h3><p>A. 要ります。</p>";

  it("FAQ の章の外にある h3 は拾わない", () => {
    const html =
      `<p>最後によくある質問をまとめました。</p><h2>仕事</h2><h3>朝</h3><p>点呼。</p>` +
      `<h2 id="x">よくある質問（FAQ）</h2>${faq}<h2>まとめ</h2><h3>次の一歩</h3><p>求人を見る。</p>`;
    expect(extractFaqFromHtml(html)).toEqual([{ q: "免許は要る？", a: "要ります。" }]);
  });

  it("「よくある質問」が h3 の記事でも拾う", () => {
    expect(extractFaqFromHtml(`<h2>まとめ</h2><h3>よくある質問</h3>${faq}<h2>更新履歴</h2>`)).toHaveLength(1);
  });

  it("見出しに無ければ空", () => {
    expect(extractFaqFromHtml(`<p>よくある質問</p>${faq}`)).toEqual([]);
  });
});

describe("pickRelatedBlogs", () => {
  const blog = (slug: string, title: string, category = "tips") =>
    ({ id: `id-${slug}`, slug, title, category: { id: category, name: category } }) as Blog;
  const all = [
    blog("newest", "OBD検査とは？整備士の仕事への影響"),
    blog("bus-driver-salary", "バス運転手の年収は？給料の内訳"),
    blog("bus-driver-aptitude", "バス運転手はやめとけ？きつい理由"),
    blog("bus-driver-day", "路線バス運転手の1日の流れ"),
    blog("truck-driver-day", "トラック運転手の1日の流れ"),
  ];

  it("最新の記事ではなく、同じ職種・近い題名の記事を選び、自分は含めない", () => {
    const picked = pickRelatedBlogs(all[2], all, 2).map((b) => b.slug);
    expect(picked).toEqual(expect.arrayContaining(["bus-driver-salary", "bus-driver-day"]));
    expect(picked).toHaveLength(2);
  });

  it("候補が足りなければ、ある分だけ返す", () => {
    expect(pickRelatedBlogs(all[0], [all[0]], 3)).toEqual([]);
    expect(pickRelatedBlogs(all[0], all.slice(0, 2), 3)).toHaveLength(1);
  });
});

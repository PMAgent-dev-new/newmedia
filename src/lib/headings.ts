/**
 * 本文の見出し（h2・h3）に目次用の id を付け、目次の項目を取り出す。
 *
 * 以前は目次をブラウザの中だけで作っていた（useEffect＋DOMParser）。サーバーの HTML に
 * 目次が無いので、①表示のあとに目次が差し込まれて本文が下へずれる、②目次がリンクではなく
 * クリックできる div で、検索エンジンにもキーボードの利用者にも見えない、という2つの問題があった。
 *
 * id は `heading-0` からの連番。これまでブラウザ側で付けていた番号と同じ。
 * microCMS が付ける id（`h…`）は保存のたびに変わるので使わず、置き換える。
 */
export interface HeadingItem {
  id: string;
  text: string;
  level: 2 | 3;
}

const HEADING_RE = /<h([23])\b((?:"[^"]*"|'[^']*'|[^"'>])*)>([\s\S]*?)<\/h\1\s*>/gi;
const ID_ATTR_RE = /\s+id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+)/gi;

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** 見出しの中身から文字だけを取り出す（タグを落とし、文字参照を戻す）。 */
function headingText(inner: string): string {
  return inner
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
      const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : null;
      if (code !== null) return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
      return ENTITIES[String(name).toLowerCase()] ?? all;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export function withHeadingIds(html: string): { html: string; items: HeadingItem[] } {
  const items: HeadingItem[] = [];
  let index = 0;
  const out = html.replace(HEADING_RE, (_all, level: string, attrs: string, inner: string) => {
    const id = `heading-${index}`;
    index += 1;
    const text = headingText(inner);
    // 文字の無い見出し（画像だけなど）は目次に出さない。番号は進めて文書順と揃える
    if (text) items.push({ id, text, level: level === '2' ? 2 : 3 });
    return `<h${level} id="${id}"${attrs.replace(ID_ATTR_RE, '')}>${inner}</h${level}>`;
  });
  return { html: out, items };
}

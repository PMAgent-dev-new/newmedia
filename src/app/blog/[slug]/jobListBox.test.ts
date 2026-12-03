import { describe, expect, it } from 'vitest';
import {
  JOB_LIST_BY_SLUG,
  JOB_LIST_HUBS,
  jobListLinkForBlog,
  splitAfterFirstSection,
} from '@/lib/jobListBox';

describe('求人の枠の行き先', () => {
  it('行き先は求人一覧だけで、URL に何も付けない（UTM を付けると自然検索の応募の判定を上書きする）', () => {
    for (const hub of Object.values(JOB_LIST_HUBS)) {
      expect(hub.href).toMatch(/^https:\/\/ridejob\.jp\/jobs\/(category|group)\/[a-z-]+$/);
    }
  });

  it('対応表の行き先はすべて定義済みの一覧', () => {
    expect(Object.keys(JOB_LIST_BY_SLUG)).toHaveLength(40);
    for (const key of Object.values(JOB_LIST_BY_SLUG)) {
      expect(JOB_LIST_HUBS[key]).toBeDefined();
    }
  });

  it('対応表が職種の判定より優先される（二輪整備士の記事は自動車整備士ではなくバイク整備士の一覧）', () => {
    const link = jobListLinkForBlog({
      id: 'x',
      slug: 'bike-mechanic-license',
      title: '二輪自動車整備士の資格の取り方',
    });
    expect(link).toEqual({ ...JOB_LIST_HUBS['bike-mechanic'], source: 'table' });
  });

  it('対応表に無い記事は職種の判定で4つの一覧へ', () => {
    expect(jobListLinkForBlog({ id: 'x', slug: 'some-taxi-article', title: 'タクシー運転手の休日' })).toEqual({
      ...JOB_LIST_HUBS['taxi-driver'],
      source: 'resolved',
    });
    expect(jobListLinkForBlog({ id: 'x', slug: 'some-article', title: '整備工場の一日' })?.href).toBe(
      JOB_LIST_HUBS['car-mechanic'].href,
    );
  });

  it('職種を判定できない記事には枠を出さない', () => {
    expect(jobListLinkForBlog({ id: 'x', slug: 'interview-tips', title: '面接で聞かれること' })).toBeNull();
    // 応募フォームと同じく、複数職種向けの記事は判定しない
    expect(jobListLinkForBlog({ id: 'x', slug: 'mixed', title: 'ドライバー・整備士の面接' })).toBeNull();
  });

  it('slug が空の記事は id で対応表を引く', () => {
    expect(jobListLinkForBlog({ id: 'voice_3', title: '家族目線で実態に迫る' })?.source).toBe('table');
  });
});

describe('最初の章のあとで本文を分ける', () => {
  it('2つ目の h2 の直前で分け、つなぐと元に戻る', () => {
    const html = '<h2>この記事の結論</h2><p>答え</p><h2 id="a">次の章</h2><p>本文</p><h2>まとめ</h2>';
    const parts = splitAfterFirstSection(html);
    expect(parts).toEqual(['<h2>この記事の結論</h2><p>答え</p>', '<h2 id="a">次の章</h2><p>本文</p><h2>まとめ</h2>']);
    expect(parts!.join('')).toBe(html);
  });

  it('h2 が2つ未満なら分けない（枠は本文の後だけ）', () => {
    expect(splitAfterFirstSection('<p>導入</p><h2>だけ</h2><p>本文</p>')).toBeNull();
    expect(splitAfterFirstSection('<p>見出しなし</p>')).toBeNull();
  });

  it('2つ目の h2 が div などの中にあると、そこで切ると HTML が壊れるので分けない', () => {
    expect(splitAfterFirstSection('<h2>一</h2><div class="chat"><p>a</p><h2>二</h2></div>')).toBeNull();
    expect(splitAfterFirstSection('<h2>一</h2><section><h2>二</h2></section>')).toBeNull();
  });

  it('インライン要素が2つ目の h2 をまたいでいても分けない（後半の装飾が落ちる）', () => {
    expect(splitAfterFirstSection('<h2>一</h2><span class="m"><p>a</p><h2>二</h2></span>')).toBeNull();
    expect(splitAfterFirstSection('<h2>一</h2><strong>a<h2>二</h2></strong>')).toBeNull();
  });

  it('閉じタグを省いた p があるときは分けない側に倒す', () => {
    expect(splitAfterFirstSection('<h2>一</h2><p>a<h2>二</h2>')).toBeNull();
  });

  it('br・img などの閉じない要素とコメントは数えない', () => {
    expect(splitAfterFirstSection('<h2>一</h2><p>a<br>b<img src="x"><br/></p><!-- <div> --><h2>二</h2>')).toEqual([
      '<h2>一</h2><p>a<br>b<img src="x"><br/></p><!-- <div> -->',
      '<h2>二</h2>',
    ]);
  });

  it('コメントや属性値の中の「<h2」は見出しと数えない', () => {
    expect(splitAfterFirstSection('<h2>一</h2><p>a</p><!-- <h2>旧</h2> --><h2>二</h2>')).toEqual([
      '<h2>一</h2><p>a</p><!-- <h2>旧</h2> -->',
      '<h2>二</h2>',
    ]);
    expect(splitAfterFirstSection('<h2>一</h2><p title="<h2>x">a</p><h2>二</h2>')).toEqual([
      '<h2>一</h2><p title="<h2>x">a</p>',
      '<h2>二</h2>',
    ]);
    expect(splitAfterFirstSection('<h2>一</h2><img alt="x><h2 y"><h2>二</h2>')).toEqual([
      '<h2>一</h2><img alt="x><h2 y">',
      '<h2>二</h2>',
    ]);
  });

  it('閉じていないコメントやタグがあると分けない', () => {
    expect(splitAfterFirstSection('<h2>一</h2><p>a</p><!-- <h2>二</h2>')).toBeNull();
    expect(splitAfterFirstSection('<h2>一</h2><p>a < b</p><h2>二</h2>')).toBeNull();
  });

  it('崩れた書き方の HTML では分けない（ブラウザと数え方がずれる）', () => {
    // 閉じタグを持つ要素の「/>」はブラウザでは開いたまま
    expect(splitAfterFirstSection('<h2>一</h2><div class="box"/><p>x</p><h2>二</h2><p>y</p></div>')).toBeNull();
    // ブラウザは「<!-->」「--!>」でコメントを終える
    expect(splitAfterFirstSection('<h2>一</h2><!--><div><!-- --><h2>二</h2></div>')).toBeNull();
    expect(splitAfterFirstSection('<h2>一</h2><!-- a --!><div><!-- --><h2>二</h2></div>')).toBeNull();
    // 属性の名前の中の引用符
    expect(splitAfterFirstSection('<h2>一</h2><p x"y><div>"</p><h2>二</h2></div>')).toBeNull();
  });

  it('h2 で始まらない header は見出しと数えない', () => {
    expect(splitAfterFirstSection('<h2>一</h2><header>x</header><h2>二</h2>')).toEqual(['<h2>一</h2><header>x</header>', '<h2>二</h2>']);
  });

  it('div が開いて閉じたあとなら分ける', () => {
    expect(splitAfterFirstSection('<h2>一</h2><div class="box"><p>a</p></div><h2>二</h2>')).toEqual([
      '<h2>一</h2><div class="box"><p>a</p></div>',
      '<h2>二</h2>',
    ]);
  });
});

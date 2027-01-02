import { useMemo, useState } from 'react';
import type { Row } from '../lib/data';
import s from '../styles/BrandList.module.css';
import BrandCard from './BrandCard';
import BrandTable from './BrandTable';

type SortKey = 'default' | 'ini' | 'fee' | 'roy';
const SORTS: { key: SortKey; label: string }[] = [
  { key: 'default', label: '標準' },
  { key: 'ini', label: '開業資金が低い順' },
  { key: 'fee', label: '加盟金が低い順' },
  { key: 'roy', label: 'ロイヤリティ率が低い順' },
];

// 開業資金の上限で絞り込む（filters を渡したページだけに出す）
const BANDS: { key: string; label: string; max: number | null }[] = [
  { key: 'all', label: 'すべて', max: null },
  { key: '50', label: '50万円以下', max: 500000 },
  { key: '100', label: '100万円以下', max: 1000000 },
  { key: '300', label: '300万円以下', max: 3000000 },
];
// 開業資金が低い順のとき、一覧を金額帯で区切る
const GROUPS: { label: string; max: number }[] = [
  { label: '開業資金 50万円以下', max: 500000 },
  { label: '開業資金 50万円超〜100万円', max: 1000000 },
  { label: '開業資金 100万円超〜300万円', max: 3000000 },
  { label: '開業資金 300万円超', max: Infinity },
];
const groupOf = (ini: number | null) => (ini === null ? '開業資金を確認できない本部' : GROUPS.find((g) => ini <= g.max)!.label);

// 条件の絞り込み（複数選ぶと、すべてに当てはまる本部だけ）
const FACETS: { key: string; label: string; test: (r: Row) => boolean }[] = [
  { key: 'mutenpo', label: '無店舗・自宅で開業', test: (r) => r.tags.includes('mutenpo') },
  { key: 'fukugyo', label: '副業から始められる', test: (r) => r.tags.includes('fukugyo') },
  { key: 'mikeiken', label: '未経験から始められる', test: (r) => r.tags.includes('mikeiken') },
  { key: 'roy0', label: 'ロイヤリティなし', test: (r) => r.royRate === 0 },
];

function cmp(a: number | null, b: number | null) {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

// 一覧ページ用。写真付きカードで見せ、表に切り替えて数字だけを並べることもできる
export default function BrandList({ rows, initialSort = 'default', filters = false }: { rows: Row[]; initialSort?: SortKey; filters?: boolean }) {
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [view, setView] = useState<'card' | 'table'>('card');
  const [band, setBand] = useState('all');
  const [facets, setFacets] = useState<string[]>([]);
  const inBand = (r: Row, key: string) => {
    const max = BANDS.find((b) => b.key === key)!.max;
    return max === null || (r.ini !== null && r.ini <= max);
  };
  const byFacets = (r: Row, keys: string[]) => keys.every((k) => FACETS.find((f) => f.key === k)!.test(r));
  const shown = useMemo(
    () => (filters ? rows.filter((r) => inBand(r, band) && byFacets(r, facets)) : rows),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, filters, band, facets],
  );
  const sorted = useMemo(() => {
    const r = [...shown];
    if (sort === 'ini') r.sort((a, b) => cmp(a.ini, b.ini));
    if (sort === 'fee') r.sort((a, b) => cmp(a.fee, b.fee));
    if (sort === 'roy') r.sort((a, b) => cmp(a.royRate, b.royRate));
    return r;
  }, [shown, sort]);
  const grouped = filters && sort === 'ini';
  const toggleFacet = (k: string) => setFacets((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]));

  return (
    <div className={s.wrap}>
      {filters && (
        <div className={s.filters}>
          <div className={s.fRow} role="group" aria-label="開業資金で絞り込む">
            <p className={s.fLabel}>開業資金</p>
            <ul className={s.fChips}>
              {BANDS.map((b) => (
                <li key={b.key}>
                  <button type="button" aria-pressed={band === b.key} onClick={() => setBand(b.key)}>
                    {b.label}<span className="num">{rows.filter((r) => inBand(r, b.key) && byFacets(r, facets)).length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className={s.fRow} role="group" aria-label="条件で絞り込む">
            <p className={s.fLabel}>条件</p>
            <ul className={s.fChips}>
              {FACETS.map((f) => (
                <li key={f.key}>
                  <button type="button" aria-pressed={facets.includes(f.key)} onClick={() => toggleFacet(f.key)}>
                    {f.label}<span className="num">{rows.filter((r) => inBand(r, band) && byFacets(r, facets) && f.test(r)).length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div className={s.bar}>
        <p className={s.total}>
          {shown.length !== rows.length && <><span className="num">{rows.length}</span>件中 </>}
          <strong className="num">{shown.length}</strong>件の本部
        </p>
        <label className={s.sort}>
          <span>並び替え</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {SORTS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </label>
        <div className={s.view} role="group" aria-label="表示の切り替え">
          <button type="button" aria-pressed={view === 'card'} onClick={() => setView('card')}>写真で見る</button>
          <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>表で比べる</button>
        </div>
      </div>
      {shown.length === 0 ? (
        <p className={s.empty}>この条件に当てはまる本部はありません。条件を減らしてください。</p>
      ) : view === 'card' ? (
        <div className={s.list}>
          {sorted.map((r, i) => {
            const g = grouped ? groupOf(r.ini) : null;
            const head = g !== null && (i === 0 || groupOf(sorted[i - 1].ini) !== g);
            return head ? (
              <div key={r.slug} className={s.item}>
                <p className={s.group}>{g}<span className="num">{sorted.filter((x) => groupOf(x.ini) === g).length}件</span></p>
                <BrandCard r={r} />
              </div>
            ) : (
              <BrandCard key={r.slug} r={r} />
            );
          })}
        </div>
      ) : (
        <BrandTable rows={sorted} hideSort />
      )}
      <p className={s.note}>「—」「未確認」は、公式ページや掲載媒体で金額を確認できなかった項目です。写真は業種のイメージで、各本部の店舗ではありません。</p>
    </div>
  );
}

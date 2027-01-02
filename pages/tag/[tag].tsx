import Link from 'next/link';
import BrandList from '../../components/BrandList';
import Layout, { PageHead } from '../../components/Layout';
import { BRANDS, META, toRow } from '../../lib/data';
import type { Row } from '../../lib/data';
import { listDescription } from '../../lib/format';
import GuideBlocks from '../../components/GuideBlocks';
import { loadSection } from '../../lib/guide';
import type { Block } from '../../lib/guide';
import s from '../../styles/List.module.css';
import g from '../../styles/Guide.module.css';

type T = { slug: string; name: string; count: number };

// 条件名に「フランチャイズ」を付けると不自然になるものは見出しを個別に決める
const HEADINGS: Record<string, string> = {
  josei: '女性が活躍しているフランチャイズ',
  mutenpo: '無店舗・自宅で開業できるフランチャイズ',
  zaikonashi: '在庫を持たずに始められるフランチャイズ',
  senior: '40代・定年後から始められるフランチャイズ',
  fuufu: '夫婦で開業できるフランチャイズ',
  teishikin: '低資金で開業できるフランチャイズ',
  'menu-add': '既存店舗にメニューを追加できるフランチャイズ',
};
const heading = (slug: string, name: string) => HEADINGS[slug] ?? `${name}フランチャイズ`;

// content/tag/<slug>.intro.md の frontmatter に seo_title / description があればそれを使う（{count} は掲載件数に置き換える）
const fill = (t: string, n: number) => t.replace(/\{count\}/g, String(n));

// 開業資金の金額帯と条件で絞り込めるようにする条件ページ（一覧は開業資金の安い順）
const FILTER_TAGS = ['teishikin'];

export default function TagPage({ tag, name, rows, others, intro, article, seoTitle, seoDesc }: { tag: string; name: string; rows: Row[]; others: T[]; intro: Block[] | null; article: Block[] | null; seoTitle: string | null; seoDesc: string | null }) {
  // 金額帯・条件の絞り込みを一覧の上に出し、ほかの条件へのリンクは一覧の後ろに回すページ
  const filterPage = FILTER_TAGS.includes(tag);
  const otherNav = (
    <nav className={s.subNav} aria-label="ほかの条件">
      <p className={s.subNavLabel}>ほかの条件</p>
      <ul className={s.chips}>
        {others.map((t) => (
          <li key={t.slug}>
            <Link href={`/tag/${t.slug}/`} className={s.chip} aria-current={t.slug === tag ? 'page' : undefined}>
              {t.name}<span className="num">{t.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
  return (
    <Layout
      title={seoTitle ? fill(seoTitle, rows.length) : `${heading(tag, name)}一覧（${rows.length}件）`}
      description={seoDesc ? fill(seoDesc, rows.length) : listDescription(`「${name}」に当てはまるフランチャイズ本部${rows.length}件の一覧です。`, rows)}
      crumbs={[{ href: '/tag/', label: '条件から探す' }, { href: `/tag/${tag}/`, label: name }]}
      image="/img/hero.jpg"
    >
      <PageHead photo="/img/hero.jpg" title={heading(tag, name)} lead={`「${name}」に当てはまる本部${rows.length}件を、開業資金・加盟金・ロイヤリティで比べられます。`} />
      {!filterPage && otherNav}
      {intro && <div className={g.introBox}><GuideBlocks blocks={intro} /></div>}
      <BrandList rows={rows} initialSort={filterPage ? 'ini' : 'default'} filters={filterPage} />
      {filterPage && otherNav}
      {article && <article className={`${g.article} ${g.afterList}`}><GuideBlocks blocks={article} /></article>}
    </Layout>
  );
}

// 掲載0件の条件ページは作らない
export async function getStaticPaths() {
  const paths = Object.keys(META.tags)
    .filter((t) => BRANDS.some((b) => b.tags.includes(t)))
    .map((tag) => ({ params: { tag } }));
  return { paths, fallback: false };
}

export async function getStaticProps({ params }: { params: { tag: string } }) {
  const others = Object.entries(META.tags)
    .map(([slug, name]) => ({ slug, name, count: BRANDS.filter((b) => b.tags.includes(slug)).length }))
    .filter((t) => t.count > 0);
  const introSec = loadSection('tag', `${params.tag}.intro`);
  return {
    props: {
      tag: params.tag,
      name: META.tags[params.tag],
      rows: BRANDS.filter((b) => b.tags.includes(params.tag)).map(toRow),
      others,
      intro: introSec?.blocks ?? null,
      seoTitle: introSec?.meta.seoTitle ?? null,
      seoDesc: introSec?.meta.description ?? null,
      article: loadSection('tag', params.tag)?.blocks ?? null,
    },
  };
}

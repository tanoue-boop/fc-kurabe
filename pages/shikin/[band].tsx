import BrandList from '../../components/BrandList';
import FundRuler from '../../components/FundRuler';
import GuideBlocks from '../../components/GuideBlocks';
import Layout, { PageHead } from '../../components/Layout';
import { BRANDS, META, toRow } from '../../lib/data';
import type { Row } from '../../lib/data';
import { listDescription } from '../../lib/format';
import { loadSection } from '../../lib/guide';
import type { Block } from '../../lib/guide';
import s from '../../styles/List.module.css';
import g from '../../styles/Guide.module.css';

type Props = {
  band: string;
  name: string;
  rows: Row[];
  counts: Record<string, number>;
  intro: Block[] | null;
  article: Block[] | null;
  heading: string | null;
  seoTitle: string | null;
  seoDesc: string | null;
};

// content/shikin/<band>.intro.md の frontmatter に title / seo_title / description があればそれを使う（{count} は掲載件数に置き換える）
const fill = (t: string, n: number) => t.replace(/\{count\}/g, String(n));

export default function FundPage({ band, name, rows, counts, intro, article, heading, seoTitle, seoDesc }: Props) {
  return (
    <Layout
      title={seoTitle ? fill(seoTitle, rows.length) : `開業資金${name}のフランチャイズ一覧（${rows.length}件）`}
      description={seoDesc ? fill(seoDesc, rows.length) : listDescription(`開業資金${name}のフランチャイズ本部${rows.length}件を低い順に一覧で比較。`, rows)}
      crumbs={[{ href: '/shikin/', label: '開業資金から探す' }, { href: `/shikin/${band}/`, label: name }]}
      image="/img/hero.jpg"
    >
      <PageHead photo="/img/hero.jpg" title={heading ? fill(heading, rows.length) : `開業資金${name}のフランチャイズ`} lead={`公表されている開業資金が${name}の本部${rows.length}件です。開業資金が低い順に並べています。`} />
      <div className={s.fundIntro}>
        <FundRuler counts={counts} current={band} />
      </div>
      {intro && <div className={g.introBox}><GuideBlocks blocks={intro} /></div>}
      <BrandList rows={rows} initialSort="ini" />
      {article && <article className={`${g.article} ${g.afterList}`}><GuideBlocks blocks={article} /></article>}
    </Layout>
  );
}

export async function getStaticPaths() {
  return { paths: META.funds.map((f) => ({ params: { band: f.slug } })), fallback: false };
}

export async function getStaticProps({ params }: { params: { band: string } }) {
  const f = META.funds.find((x) => x.slug === params.band)!;
  const counts = Object.fromEntries(META.funds.map((x) => [x.slug, BRANDS.filter((b) => b.fund_band === x.slug).length]));
  const introSec = loadSection('shikin', `${f.slug}.intro`);
  return {
    props: {
      band: f.slug,
      name: f.name,
      rows: BRANDS.filter((b) => b.fund_band === f.slug).map(toRow),
      counts,
      intro: introSec?.blocks ?? null,
      heading: introSec?.meta.title ?? null,
      seoTitle: introSec?.meta.seoTitle ?? null,
      seoDesc: introSec?.meta.description ?? null,
      article: loadSection('shikin', f.slug)?.blocks ?? null,
    },
  };
}

import GuideBlocks from '../../../components/GuideBlocks';
import GuideLinks from '../../../components/GuideLinks';
import { allGuides, loadSection } from '../../../lib/guide';
import type { Block, GuideMeta } from '../../../lib/guide';
import Link from 'next/link';
import BrandList from '../../../components/BrandList';
import Layout, { PageHead } from '../../../components/Layout';
import { BRANDS, META, MINOR_MIN, minorsOf, toRow } from '../../../lib/data';
import type { Row } from '../../../lib/data';
import { listDescription, majorPhoto } from '../../../lib/format';
import s from '../../../styles/List.module.css';
import g from '../../../styles/Guide.module.css';

type Props = {
  major: string;
  name: string;
  rows: Row[];
  minors: { slug: string; name: string; count: number }[];
  guides: GuideMeta[];
  intro: Block[] | null;
  article: Block[] | null;
  heading: string | null;
  seoTitle: string | null;
  seoDesc: string | null;
  lead: string | null;
};

// content/gyoshu/_major/<major>.intro.md の frontmatter に title（h1）/ seo_title / description / lead があればそれを使う（{count} は掲載件数に置き換える）。
// content/gyoshu/_major/<major>.md があれば一覧の下に解説として載せる。どちらも無い業種は従来どおりの表示。
// （小分類の content/gyoshu/<minor>.md と名前がぶつからないよう、_major/ に分けている）
const fill = (t: string, n: number) => t.replace(/\{count\}/g, String(n));

export default function MajorPage({ major, name, rows, minors, guides, intro, article, heading, seoTitle, seoDesc, lead }: Props) {
  const n = rows.length;
  return (
    <Layout
      title={seoTitle ? fill(seoTitle, n) : `${name}のフランチャイズ一覧・比較`}
      description={seoDesc ? fill(seoDesc, n) : listDescription(`${name}のフランチャイズ本部${n}件を一覧で比較。`, rows)}
      crumbs={[{ href: '/gyoshu/', label: '業種から探す' }, { href: `/gyoshu/${major}/`, label: name }]}
      image={majorPhoto(major)}
    >
      <PageHead
        photo={majorPhoto(major)}
        title={heading ? fill(heading, n) : `${name}のフランチャイズ一覧・比較`}
        lead={lead ? fill(lead, n) : `${name}のフランチャイズ本部${n}件を、開業資金・加盟金・ロイヤリティで比べられます。`}
      />
      {minors.length > 1 && (
        <nav className={s.subNav} aria-label="詳しい業種">
          <p className={s.subNavLabel}>詳しい業種で絞る</p>
          <ul className={s.chips}>
            {minors.map((m) =>
              m.count >= MINOR_MIN ? (
                <li key={m.slug}><Link href={`/gyoshu/${major}/${m.slug}/`} className={s.chip}>{m.name}<span className="num">{m.count}</span></Link></li>
              ) : (
                <li key={m.slug}><span className={s.chipOff}>{m.name}<span className="num">{m.count}</span></span></li>
              ),
            )}
          </ul>
        </nav>
      )}
      {intro && <div className={g.introBox}><GuideBlocks blocks={intro} /></div>}
      <GuideLinks guides={guides} />
      <BrandList rows={rows} />
      {article && <article className={`${g.article} ${g.afterList}`}><GuideBlocks blocks={article} /></article>}
    </Layout>
  );
}

export async function getStaticPaths() {
  const majors = [...new Set(BRANDS.map((b) => b.major))];
  return { paths: majors.map((major) => ({ params: { major } })), fallback: false };
}

export async function getStaticProps({ params }: { params: { major: string } }) {
  const rows = BRANDS.filter((b) => b.major === params.major).map(toRow);
  const minors = minorsOf(params.major);
  const guides = allGuides().filter((g) => g.major === params.major || minors.some((m) => g.minor?.split(',').includes(m.slug)));
  const introSec = loadSection('gyoshu/_major', `${params.major}.intro`);
  return {
    props: {
      major: params.major,
      name: META.majors[params.major],
      rows,
      minors,
      guides,
      intro: introSec?.blocks ?? null,
      heading: introSec?.meta.title ?? null,
      seoTitle: introSec?.meta.seoTitle ?? null,
      seoDesc: introSec?.meta.description ?? null,
      lead: introSec?.meta.lead ?? null,
      article: loadSection('gyoshu/_major', params.major)?.blocks ?? null,
    },
  };
}

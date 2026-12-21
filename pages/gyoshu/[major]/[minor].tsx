import GuideBlocks from '../../../components/GuideBlocks';
import GuideLinks from '../../../components/GuideLinks';
import { guidesFor, loadSection } from '../../../lib/guide';
import type { Block, GuideMeta } from '../../../lib/guide';
import Link from 'next/link';
import BrandList from '../../../components/BrandList';
import Layout, { PageHead } from '../../../components/Layout';
import { BRANDS, META, MINOR_MIN, minorsOf, toRow } from '../../../lib/data';
import type { Row } from '../../../lib/data';
import { minorPhoto } from '../../../lib/format';
import s from '../../../styles/List.module.css';
import g from '../../../styles/Guide.module.css';

type Sib = { slug: string; name: string; count: number };
type Props = {
  major: string;
  majorName: string;
  minor: string;
  name: string;
  rows: Row[];
  siblings: Sib[];
  guides: GuideMeta[];
  intro: Block[] | null;
  article: Block[] | null;
  heading: string | null;
  seoTitle: string | null;
  seoDesc: string | null;
  lead: string | null;
};

// content/gyoshu/<minor>.intro.md の frontmatter に title（h1）/ seo_title / description / lead があればそれを使う（{count} は掲載件数に置き換える）。
// content/gyoshu/<minor>.md があれば一覧の下に解説として載せる。どちらも無い業種は従来どおりの表示。
const fill = (t: string, n: number) => t.replace(/\{count\}/g, String(n));

export default function MinorPage({ major, majorName, minor, name, rows, siblings, guides, intro, article, heading, seoTitle, seoDesc, lead }: Props) {
  const n = rows.length;
  return (
    <Layout
      title={seoTitle ? fill(seoTitle, n) : `${name}のフランチャイズ一覧・比較（${n}件）`}
      description={seoDesc ? fill(seoDesc, n) : `${name}のフランチャイズ本部${n}件を、開業資金・加盟金・ロイヤリティ・契約期間で比べられます。金額は公式ページなどの表示を出典付きで掲載しています。`}
      crumbs={[
        { href: '/gyoshu/', label: '業種から探す' },
        { href: `/gyoshu/${major}/`, label: majorName },
        { href: `/gyoshu/${major}/${minor}/`, label: name },
      ]}
      image={minorPhoto(minor)}
    >
      <PageHead
        photo={minorPhoto(minor)}
        title={heading ? fill(heading, n) : `${name}のフランチャイズ一覧・比較`}
        lead={lead ? fill(lead, n) : `${name}のフランチャイズ本部${n}件を、開業資金・加盟金・ロイヤリティで比べられます。`}
      />
      {siblings.length > 1 && (
        <nav className={s.subNav} aria-label={`${majorName}の詳しい業種`}>
          <p className={s.subNavLabel}>{majorName}のほかの業種</p>
          <ul className={s.chips}>
            {siblings.map((m) => (
              <li key={m.slug}>
                <Link href={`/gyoshu/${major}/${m.slug}/`} className={s.chip} aria-current={m.slug === minor ? 'page' : undefined}>
                  {m.name}<span className="num">{m.count}</span>
                </Link>
              </li>
            ))}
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
  const paths = majors.flatMap((major) =>
    minorsOf(major).filter((m) => m.count >= MINOR_MIN).map((m) => ({ params: { major, minor: m.slug } })),
  );
  return { paths, fallback: false };
}

export async function getStaticProps({ params }: { params: { major: string; minor: string } }) {
  const list = BRANDS.filter((b) => b.major === params.major && b.minor === params.minor);
  const introSec = loadSection('gyoshu', `${params.minor}.intro`);
  return {
    props: {
      major: params.major,
      majorName: META.majors[params.major],
      minor: params.minor,
      name: list[0].minor_name,
      rows: list.map(toRow),
      siblings: minorsOf(params.major).filter((m) => m.count >= MINOR_MIN),
      guides: guidesFor(params.minor, params.major),
      intro: introSec?.blocks ?? null,
      heading: introSec?.meta.title ?? null,
      seoTitle: introSec?.meta.seoTitle ?? null,
      seoDesc: introSec?.meta.description ?? null,
      lead: introSec?.meta.lead ?? null,
      article: loadSection('gyoshu', params.minor)?.blocks ?? null,
    },
  };
}

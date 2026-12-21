import Link from 'next/link';
import GuideBlocks from '../../components/GuideBlocks';
import Layout, { ORGANIZATION, PageHead } from '../../components/Layout';
import { allGuides, guideSlugs, loadGuide } from '../../lib/guide';
import type { Block, Faq, GuideMeta, Toc } from '../../lib/guide';
import s from '../../styles/Guide.module.css';

type Props = { meta: GuideMeta; blocks: Block[]; toc: Toc; faq: Faq; others: GuideMeta[] };

const SITE_URL = 'https://fc-kurabe.com';

export default function GuidePage({ meta, blocks, toc, faq, others }: Props) {
  const url = `${SITE_URL}/guide/${meta.slug}/`;
  const jsonLd: Record<string, unknown>[] = [
    {
      '@type': 'Article',
      headline: meta.title,
      description: meta.description,
      image: [SITE_URL + meta.photo],
      datePublished: meta.updated,
      dateModified: meta.updated,
      author: ORGANIZATION,
      publisher: ORGANIZATION,
      mainEntityOfPage: url,
      inLanguage: 'ja',
    },
  ];
  // 本文に「よくある質問」がある記事だけ。質問と答えは本文のまま
  if (faq.length) {
    jsonLd.push({
      '@type': 'FAQPage',
      mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    });
  }
  return (
    <Layout
      title={meta.title}
      description={meta.description}
      image={meta.photo}
      jsonLd={jsonLd}
      crumbs={[{ href: '/guide/', label: '開業ガイド' }, { href: `/guide/${meta.slug}/`, label: meta.title }]}
    >
      <PageHead photo={meta.photo} title={meta.title} lead={meta.lead} />
      <div className={others.length ? s.wrap : s.single}>
        <article className={s.article}>
          <p className={s.updated}>最終更新 {meta.updated.replace(/-/g, '.')}</p>
          {toc.length > 2 && (
            <nav className={s.toc} aria-label="目次">
              <p className={s.tocTitle}>目次</p>
              <ol>
                {toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.text}</a></li>)}
              </ol>
            </nav>
          )}
          <GuideBlocks blocks={blocks} />
        </article>
        {others.length > 0 && (
          <aside className={s.others}>
            <h2 className={s.othersTitle}>ほかの開業ガイド</h2>
            <ul>
              {others.map((g) => (
                <li key={g.slug}>
                  <Link href={`/guide/${g.slug}/`}>
                    <img src={g.photo} alt="" loading="lazy" width={480} height={320} />
                    <span>{g.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </Layout>
  );
}

export async function getStaticPaths() {
  return { paths: guideSlugs().map((slug) => ({ params: { slug } })), fallback: false };
}

export async function getStaticProps({ params }: { params: { slug: string } }) {
  const { meta, blocks, toc, faq } = loadGuide(params.slug);
  const others = allGuides().filter((g) => g.slug !== params.slug).slice(0, 6);
  return { props: { meta, blocks, toc, faq, others } };
}

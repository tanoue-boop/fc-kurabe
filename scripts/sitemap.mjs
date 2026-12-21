// ビルド前に public/sitemap.xml と public/robots.txt を生成する。
// ページの出し分けは pages/ 側の getStaticPaths と同じ条件にそろえること。
// lastmod はビルド日ではなく、そのページの中身の更新日：
//   /guide/<slug>/ … frontmatter の updated
//   /brand/<slug>/ … data/brands.json の checked_date（確認日）
//   一覧ページ … 載せている本部の確認日・記事の updated のうち最新の日
// /compare/ は閲覧者が選んだ本部を表示するだけのページなので載せない（ページ側も noindex,follow）
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';

const SITE_URL = 'https://fc-kurabe.com';
const MINOR_MIN = 5;

const { meta, brands } = JSON.parse(readFileSync(new URL('../data/brands.json', import.meta.url), 'utf8'));
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const latest = (dates) => dates.filter((d) => d && DATE.test(d)).sort().at(-1) ?? null;
const brandDate = (b) => b.checked_date ?? null;
const ofBrands = (list) => latest(list.map(brandDate));

// content/<dir>/<name>.md・.intro.md の frontmatter に updated があれば一覧ページの日付にも含める
function contentDates(dir, name) {
  const out = [];
  for (const f of [`${name}.intro.md`, `${name}.md`]) {
    const p = new URL(`../content/${dir}/${f}`, import.meta.url);
    if (!existsSync(p)) continue;
    const m = readFileSync(p, 'utf8').match(/^---\r?\n[\s\S]*?^updated:\s*"?(\d{4}-\d{2}-\d{2})"?\s*$/m);
    if (m) out.push(m[1]);
  }
  return out;
}

const guides = [];
const guideDir = new URL('../content/guide/', import.meta.url);
if (existsSync(guideDir)) {
  for (const f of readdirSync(guideDir)) {
    if (!f.endsWith('.md') || f.startsWith('_')) continue;
    const m = readFileSync(new URL(f, guideDir), 'utf8').match(/^updated:\s*"?(\d{4}-\d{2}-\d{2})"?\s*$/m);
    guides.push({ slug: f.replace(/\.md$/, ''), updated: m ? m[1] : null });
  }
}
const guideLatest = latest(guides.map((g) => g.updated));

const entries = []; // [path, lastmod]
const add = (p, d) => entries.push([p, d]);

add('/', latest([ofBrands(brands), guideLatest]));
add('/gyoshu/', ofBrands(brands));
add('/shikin/', ofBrands(brands));
add('/tag/', ofBrands(brands));
add('/ranking/', latest([ofBrands(brands), ...contentDates('ranking', 'index')]));

const majors = [...new Set(brands.map((b) => b.major))];
for (const major of majors) {
  const inMajor = brands.filter((x) => x.major === major);
  add(`/gyoshu/${major}/`, latest([ofBrands(inMajor), ...contentDates('gyoshu/_major', major)]));
  const byMinor = new Map();
  for (const b of inMajor) byMinor.set(b.minor, [...(byMinor.get(b.minor) || []), b]);
  for (const [minor, list] of byMinor)
    if (list.length >= MINOR_MIN) add(`/gyoshu/${major}/${minor}/`, latest([ofBrands(list), ...contentDates('gyoshu', minor)]));
}
for (const f of meta.funds) add(`/shikin/${f.slug}/`, latest([ofBrands(brands.filter((b) => b.fund_band === f.slug)), ...contentDates('shikin', f.slug)]));
for (const t of Object.keys(meta.tags)) {
  const list = brands.filter((b) => b.tags.includes(t));
  if (list.length) add(`/tag/${t}/`, latest([ofBrands(list), ...contentDates('tag', t)]));
}
for (const b of brands) add(`/brand/${b.slug}/`, brandDate(b));
if (guides.length) {
  add('/guide/', guideLatest);
  for (const g of guides) add(`/guide/${g.slug}/`, g.updated);
}

const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  entries.map(([p, d]) => `  <url><loc>${SITE_URL}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n') +
  '\n</urlset>\n';

mkdirSync(new URL('../public/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), xml);
writeFileSync(
  new URL('../public/robots.txt', import.meta.url),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
);
console.log(`sitemap.xml: ${entries.length} URLs（lastmod なし ${entries.filter(([, d]) => !d).length}）`);

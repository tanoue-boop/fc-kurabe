// 掲載から外した本部（コミット 61699ea で外した36本部）の /brand/<slug>/ を、同じ業種のページへ 301 で送る。
// data/brands.json に戻した本部は、ここから外すこと（本部ページが表示されなくなるため）
const REMOVED_BRANDS = {
  '/guide/pilates/': [
    'la-pilates', 'beat-pilates', 'pilates-kasane', 'habit-pilates', 'cocolance', 'element-pilates', 'club-pilates',
    'pilates-ism', 'zen-place', 'luluto', 'pilates-axe', 'studio-ivy', 'tsutaya-conditioning-pilates', 'pilates-dep',
    'repilates', 'wecle', '5pilates', 'fis-pilates', 'yuzu-pilates', 'twothree-pilates',
  ],
  '/gyoshu/life-service/house-cleaning/': ['duskin-servicemaster', 'duskin-merrymaids', 'coverall', 'tsunagu', 'mamaclean'],
  '/guide/benriya/': [
    'otasuke-master', 'otasukehonpo', 'benriya-family', 'benriya-shichifukujin', 'iekobo', 'benry', 'kurashi-partner',
    'katazukedou', 'relief', 'ai-ihinseiri', 'eco-world',
  ],
};

module.exports = {
  trailingSlash: true,
  reactStrictMode: true,
  async redirects() {
    const live = new Set(require('./data/brands.json').brands.map((b) => b.slug));
    return Object.entries(REMOVED_BRANDS).flatMap(([destination, slugs]) =>
      slugs
        .filter((slug) => !live.has(slug))
        // permanent: true だと 308 になるため、恒久移転の 301 を明示する
        .map((slug) => ({ source: `/brand/${slug}/`, destination, statusCode: 301 })),
    );
  },
};

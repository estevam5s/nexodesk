import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
import { LEGAL, enderecoLegal } from '@/lib/legal';

const ROUTES = ['', '/download', '/precos', '/servidor-proprio', '/seguranca', '/changelog', '/sobre', '/privacidade', '/termos', '/licenca', '/legal', ...LEGAL.filter((d) => !d.endereco).map(enderecoLegal)];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((r) => ({
    url: `${SITE.url}${r}`,
    lastModified: new Date('2026-12-25'),
    changeFrequency: r === '' || r === '/download' ? 'weekly' : 'monthly',
    priority: r === '' ? 1 : r === '/download' ? 0.9 : 0.6,
  }));
}

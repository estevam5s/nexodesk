import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

const ROUTES = ['', '/download', '/precos', '/servidor-proprio', '/seguranca', '/changelog', '/sobre', '/privacidade', '/termos', '/licenca'];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((r) => ({
    url: `${SITE.url}${r}`,
    lastModified: new Date('2026-12-05'),
    changeFrequency: r === '' || r === '/download' ? 'weekly' : 'monthly',
    priority: r === '' ? 1 : r === '/download' ? 0.9 : 0.6,
  }));
}

import { SITE } from './site';

export type Asset = { name: string; size: number; url: string; downloads: number };
export type Release = { tag: string; version: string; date: string; url: string; assets: Asset[] };

const FALLBACK: Release = {
  tag: 'v1.0.2',
  version: '1.0.2',
  date: '2026-12-05T19:13:00Z',
  url: `${SITE.repoUrl}/releases/tag/v1.0.2`,
  assets: [
    { name: 'NexoDesk-Setup-1.0.2-x64.exe', size: 106900000, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.0.2/NexoDesk-Setup-1.0.2-x64.exe` },
    { name: 'NexoDesk-1.0.2-portable-x64.exe', size: 97400000, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.0.2/NexoDesk-1.0.2-portable-x64.exe` },
    { name: 'NexoDesk-1.0.2-mac-arm64.zip', size: 119000000, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.0.2/NexoDesk-1.0.2-mac-arm64.zip` },
    { name: 'NexoDesk-1.0.2-mac-x64.zip', size: 124000000, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.0.2/NexoDesk-1.0.2-mac-x64.zip` },
    { name: 'SHA256SUMS.txt', size: 352, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.0.2/SHA256SUMS.txt` },
  ],
};

/** Última versão publicada no GitHub. Revalida a cada hora; usa a v1.0.0 se a API falhar. */
export async function getRelease(): Promise<Release> {
  try {
    const res = await fetch(`https://api.github.com/repos/${SITE.repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'nexodesk-site' },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return FALLBACK;
    const r = await res.json();
    return {
      tag: r.tag_name,
      version: String(r.tag_name).replace(/^v/, ''),
      date: r.published_at,
      url: r.html_url,
      assets: (r.assets || []).map((a: { name: string; size: number; browser_download_url: string; download_count: number }) => ({
        name: a.name, size: a.size, url: a.browser_download_url, downloads: a.download_count,
      })),
    };
  } catch {
    return FALLBACK;
  }
}

export type Platform = 'windows' | 'mac';

export function pick(release: Release) {
  const find = (re: RegExp) => release.assets.find((a) => re.test(a.name));
  return {
    winSetup: find(/setup.*\.exe$/i),
    winPortable: find(/portable.*\.exe$/i),
    macArm: find(/mac-arm64\.(zip|dmg)$/i),
    macIntel: find(/mac-x64\.(zip|dmg)$/i),
    sums: find(/sha256/i),
  };
}

export function mb(bytes?: number) {
  if (!bytes) return '';
  return `${(bytes / 1024 / 1024).toFixed(0)} MB`;
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
}

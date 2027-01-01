import { SITE } from './site';

export type Asset = { name: string; size: number; url: string; downloads: number };
export type Release = { tag: string; version: string; date: string; url: string; assets: Asset[] };

const FALLBACK: Release = {
  tag: 'v1.2.0',
  version: '1.2.0',
  date: '2027-01-01T14:28:31Z',
  url: `${SITE.repoUrl}/releases/tag/v1.2.0`,
  assets: [
    { name: 'NexoDesk-1.2.0-mac-arm64.dmg', size: 128869881, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.2.0/NexoDesk-1.2.0-mac-arm64.dmg` },
    { name: 'NexoDesk-1.2.0-mac-arm64.zip', size: 124387378, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.2.0/NexoDesk-1.2.0-mac-arm64.zip` },
    { name: 'NexoDesk-1.2.0-mac-x64.dmg', size: 132957361, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.2.0/NexoDesk-1.2.0-mac-x64.dmg` },
    { name: 'NexoDesk-1.2.0-mac-x64.zip', size: 128456578, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.2.0/NexoDesk-1.2.0-mac-x64.zip` },
    { name: 'NexoDesk-1.2.0-portable-x64.exe', size: 104869530, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.2.0/NexoDesk-1.2.0-portable-x64.exe` },
    { name: 'NexoDesk-Setup-1.2.0-x64.exe', size: 116095274, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.2.0/NexoDesk-Setup-1.2.0-x64.exe` },
    { name: 'SHA256SUMS.txt', size: 569, downloads: 0, url: `${SITE.repoUrl}/releases/download/v1.2.0/SHA256SUMS.txt` },
  ],
};

/** Última versão publicada no GitHub. Revalida a cada 5 minutos; usa a última conhecida se a API falhar. */
export async function getRelease(): Promise<Release> {
  try {
    const res = await fetch(`https://api.github.com/repos/${SITE.repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'nexodesk-site' },
      next: { revalidate: 300 },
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

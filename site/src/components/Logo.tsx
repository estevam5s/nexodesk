import Link from 'next/link';

const STEMS = 'M52 40H76A8 8 0 0 1 84 48V208A8 8 0 0 1 76 216H52A8 8 0 0 1 44 208V48A8 8 0 0 1 52 40Z M180 40H204A8 8 0 0 1 212 48V208A8 8 0 0 1 204 216H180A8 8 0 0 1 172 208V48A8 8 0 0 1 180 40Z';
const DIAG = 'M52 40 L92 40 L128.83 94.01 A34.0 34.0 0 0 0 96.06 116.35 Z M204 216 L164 216 L127.17 161.99 A34.0 34.0 0 0 0 159.94 139.65 Z';

/**
 * Símbolo do NexoDesk: dois pilares (os dois computadores) ligados por uma diagonal com o nó da conexão.
 * tone="light" para fundos escuros (cabeçalho e rodapé), "dark" para fundos claros, "tile" para o ícone do app.
 */
export function LogoMark({ size = 36, tone = 'light' }: { size?: number; tone?: 'light' | 'dark' | 'tile' }) {
  if (tone === 'tile') {
    return (
      <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden>
        <path fill="#0987ff" d="M70 16H186C215.8 16 240 40.2 240 70V186C240 215.8 215.8 240 186 240H70C40.2 240 16 215.8 16 186V70C16 40.2 40.2 16 70 16Z" />
        <g transform="translate(43.52 43.52) scale(0.66)">
          <path fill="#fff" d={STEMS} /><path fill="#fff" d={DIAG} /><circle cx="128" cy="128" r="21" fill="#5ee0a0" />
        </g>
      </svg>
    );
  }
  const ink = tone === 'light' ? '#ffffff' : '#10243f';
  const node = tone === 'light' ? '#4da3ff' : '#0987ff';
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden>
      <path fill={ink} d={STEMS} /><path fill={ink} d={DIAG} /><circle cx="128" cy="128" r="21" fill={node} />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="brand" aria-label="NexoDesk, página inicial">
      <LogoMark />
      <span>NexoDesk</span>
    </Link>
  );
}

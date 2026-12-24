import { ImageResponse } from 'next/og';

const MARK = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'><path fill='#0987ff' d='M70 16H186C215.8 16 240 40.2 240 70V186C240 215.8 215.8 240 186 240H70C40.2 240 16 215.8 16 186V70C16 40.2 40.2 16 70 16Z'/><g transform='translate(43.52 43.52) scale(0.66)'><path fill='#fff' d='M52 40H76A8 8 0 0 1 84 48V208A8 8 0 0 1 76 216H52A8 8 0 0 1 44 208V48A8 8 0 0 1 52 40Z M180 40H204A8 8 0 0 1 212 48V208A8 8 0 0 1 204 216H180A8 8 0 0 1 172 208V48A8 8 0 0 1 180 40Z'/><path fill='#fff' d='M52 40 L92 40 L128.83 94.01 A34.0 34.0 0 0 0 96.06 116.35 Z M204 216 L164 216 L127.17 161.99 A34.0 34.0 0 0 0 159.94 139.65 Z'/><circle cx='128' cy='128' r='21' fill='#5ee0a0'/></g></svg>`;

export const alt = 'NexoDesk - Acesso remoto gratuito para Windows e macOS';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#10243f', padding: 72, color: '#fff', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <img width={72} height={72} alt="" src={`data:image/svg+xml;utf8,${encodeURIComponent(MARK)}`} />
          <div style={{ fontSize: 44, fontWeight: 800 }}>NexoDesk</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>Acesso remoto entre Windows e Mac</div>
          <div style={{ fontSize: 32, color: '#b9cbe2' }}>Gratuito, cifrado de ponta a ponta e com código aberto.</div>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ background: '#0987ff', borderRadius: 12, padding: '16px 28px', fontSize: 28, fontWeight: 700 }}>Baixar grátis</div>
          <div style={{ border: '2px solid rgba(255,255,255,.3)', borderRadius: 12, padding: '14px 26px', fontSize: 28 }}>Licença MIT</div>
        </div>
      </div>
    ),
    size,
  );
}

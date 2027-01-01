import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '@fontsource-variable/inter';
import './globals.css';
import './mockup.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import ChatSistema from '@/components/chat-sistema';
import { Reveal } from '@/components/Reveal';
import { SITE } from '@/lib/site';
import Abertura from '@/components/Abertura';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'NexoDesk - Acesso remoto gratuito para Windows e macOS',
    template: '%s | NexoDesk',
  },
  description: SITE.description,
  applicationName: 'NexoDesk',
  keywords: ['acesso remoto', 'área de trabalho remota', 'suporte remoto', 'controle remoto', 'Windows', 'macOS', 'gratuito', 'código aberto', 'alternativa ao AnyDesk', 'alternativa ao TeamViewer'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'NexoDesk',
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: '#10243f', width: 'device-width', initialScale: 1 };

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'NexoDesk',
  operatingSystem: 'Windows 10, Windows 11, macOS 12+',
  applicationCategory: 'UtilitiesApplication',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
  license: 'https://opensource.org/licenses/MIT',
  downloadUrl: `${SITE.url}/download`,
  softwareVersion: '1.2.0',
  url: SITE.url,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <Abertura />
        <script src="/topo.js" defer />
        <a href="#main" className="skip">Pular para o conteúdo</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Reveal />
        <ChatSistema />
        {/* audiência do portal de sistemas: sem cookie */}
        <Script src="https://sistemas.estevamsouza.com.br/m.js" data-s="desk.sysresearch.com.br" strategy="afterInteractive" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import './mockup.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Reveal } from '@/components/Reveal';
import { SITE } from '@/lib/site';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter', display: 'swap' });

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
    title: 'NexoDesk - Acesso remoto gratuito para Windows e macOS',
    description: SITE.description,
    url: SITE.url,
  },
  twitter: { card: 'summary_large_image', title: 'NexoDesk', description: SITE.description },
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
  softwareVersion: '1.0.0',
  url: SITE.url,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body>
        <a href="#main" className="skip">Pular para o conteúdo</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Reveal />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}

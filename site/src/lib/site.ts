export const SITE = {
  name: 'NexoDesk',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://desk.sysresearch.com.br',
  repo: 'estevam5s/nexodesk',
  repoUrl: 'https://github.com/estevam5s/nexodesk',
  description:
    'Acesso remoto gratuito entre Windows e macOS. Veja e controle outro computador pelo ID, escolha o que liberar e use o seu próprio servidor.',
} as const;

export const NAV = [
  { href: '/#faq', label: 'FAQ' },
  { href: '/servidor-proprio', label: 'Servidor próprio' },
  { href: '/seguranca', label: 'Segurança' },
  { href: '/precos', label: 'Preços' },
  { href: '/changelog', label: 'Novidades' },
] as const;

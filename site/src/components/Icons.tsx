import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...p });

export const IconCheck = (p: P) => <svg {...base(p)} strokeWidth={2.4}><path d="M20 6 9 17l-5-5" /></svg>;
export const IconShield = (p: P) => <svg {...base(p)}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>;
export const IconTag = (p: P) => <svg {...base(p)}><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><circle cx="7" cy="7" r="1.5" /></svg>;
export const IconCode = (p: P) => <svg {...base(p)}><path d="m16 18 6-6-6-6M8 6l-6 6 6 6" /></svg>;
export const IconMonitor = (p: P) => <svg {...base(p)}><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></svg>;
export const IconLock = (p: P) => <svg {...base(p)}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>;
export const IconServer = (p: P) => <svg {...base(p)}><rect x="2" y="3" width="20" height="8" rx="2" /><rect x="2" y="13" width="20" height="8" rx="2" /><path d="M6 7h.01M6 17h.01" /></svg>;
export const IconChevron = (p: P) => <svg {...base(p)} strokeWidth={2.4}><path d="m9 18 6-6-6-6" /></svg>;
export const IconDownload = (p: P) => <svg {...base(p)}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></svg>;
export const IconMenu = (p: P) => <svg {...base(p)} strokeWidth={2}><path d="M4 6h16M4 12h16M4 18h16" /></svg>;
export const IconClose = (p: P) => <svg {...base(p)} strokeWidth={2}><path d="M18 6 6 18M6 6l12 12" /></svg>;
export const IconInfo = (p: P) => <svg {...base(p)}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>;
export const IconAlert = (p: P) => <svg {...base(p)}><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></svg>;
export const IconPointer = (p: P) => <svg {...base(p)}><path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z" /></svg>;
export const IconFolder = (p: P) => <svg {...base(p)}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>;
export const IconKey = (p: P) => <svg {...base(p)}><circle cx="7.5" cy="15.5" r="5.5" /><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3" /></svg>;
export const IconZap = (p: P) => <svg {...base(p)}><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" /></svg>;
export const IconUsers = (p: P) => <svg {...base(p)}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>;

/** Marca do Windows simplificada (quatro painéis), usada só para indicar compatibilidade. */
export const IconWindows = (p: P) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path fill="#2b7de9" d="M3 4.6 10.4 3.6v7.1H3zM11.4 3.4 21 2v8.7h-9.6zM3 11.7h7.4v7.1L3 17.8zM11.4 11.7H21V22l-9.6-1.4z" />
  </svg>
);

/** macOS: notebook genérico, para não usar a marca registrada da Apple. */
export const IconMac = (p: P) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <rect x="4" y="4.5" width="16" height="11" rx="1.6" fill="#2a2f36" />
    <rect x="5.4" y="5.9" width="13.2" height="8.2" rx=".6" fill="#7fb2ff" />
    <path d="M2 17h20l-1.2 2.2a1.5 1.5 0 0 1-1.3.8h-15a1.5 1.5 0 0 1-1.3-.8z" fill="#4a525d" />
  </svg>
);

export const IconDocker = (p: P) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path fill="#1d91e6" d="M2 12.5h17.6c.9 0 1.7-.5 2.1-1.3.1.7 0 1.4-.4 2-1.4 4.1-5.2 6.8-10.1 6.8C6.4 20 3 17.2 2 12.5z" />
    <g fill="#1d91e6">
      <rect x="4" y="9.5" width="2.4" height="2.2" rx=".3" /><rect x="6.8" y="9.5" width="2.4" height="2.2" rx=".3" />
      <rect x="9.6" y="9.5" width="2.4" height="2.2" rx=".3" /><rect x="12.4" y="9.5" width="2.4" height="2.2" rx=".3" />
      <rect x="6.8" y="6.9" width="2.4" height="2.2" rx=".3" /><rect x="9.6" y="6.9" width="2.4" height="2.2" rx=".3" />
      <rect x="9.6" y="4.3" width="2.4" height="2.2" rx=".3" />
    </g>
  </svg>
);

export const IconGithub = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
  </svg>
);

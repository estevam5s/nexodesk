'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { IconMac, IconWindows } from './Icons';

type Target = { href: string; label: string; size: string };

export function DownloadButton({ win, mac }: { win: Target; mac: Target }) {
  const [os, setOs] = useState<'windows' | 'mac' | 'other'>('windows');

  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const p = (nav.userAgentData?.platform || navigator.platform || navigator.userAgent).toLowerCase();
    if (p.includes('mac')) setOs('mac');
    else if (p.includes('win')) setOs('windows');
    else setOs('other');
  }, []);

  if (os === 'other') {
    return (
      <Link href="/download" className="btn-primary btn-dl">
        <IconWindows className="ic" style={{ filter: 'brightness(0) invert(1)' }} />
        <span>Baixe Agora<small>Windows e macOS</small></span>
      </Link>
    );
  }
  const t = os === 'mac' ? mac : win;
  const Icon = os === 'mac' ? IconMac : IconWindows;
  return (
    <a href={t.href} className="btn-primary btn-dl" data-os={os}>
      <Icon className="ic" style={{ filter: 'brightness(0) invert(1)' }} />
      <span>Baixe Agora<small>{t.label} ({t.size})</small></span>
    </a>
  );
}

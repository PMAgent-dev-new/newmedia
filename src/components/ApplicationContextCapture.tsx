'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { captureApplicationContext } from '@/lib/application-context';

export default function ApplicationContextCapture() {
  const pathname = usePathname();
  const initial = useRef(true);
  useEffect(() => {
    const token = /^#pma-interview=([a-f0-9]{64})$/.exec(window.location.hash)?.[1];
    if (token && location.origin === 'https://ridejob.jp' &&
        /^\/media(?:\/blog\/category\/company-interview)?\/?$/.test(location.pathname)) {
      history.replaceState(history.state, '', location.pathname + location.search);
      void fetch('https://apps.pmagent.jp/api/interview-event/' + token + '/arrival', {
        credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', keepalive: true,
      }).catch(() => {});
    }
    try { captureApplicationContext({ search: window.location.search, url: window.location.href, referrer: document.referrer, title: document.title, allowReferrer: initial.current }); }
    catch { console.warn('[application-context] capture failed; navigation continues'); }
    initial.current = false;
  }, [pathname]);
  return null;
}

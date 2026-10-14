import { useEffect, useState } from 'react';
import { Megaphone, Wrench, X } from 'lucide-react';
import { apiCall } from '../lib/api';
import type { UpdateBanner } from './UpdatesBanner';

export interface PublicSiteSettings {
  maintenance: boolean;
  maintenanceMessage: string;
  announcement: string;
  announcementTone: 'info' | 'success' | 'warning';
  signupsOpen: boolean;
  postingOpen: boolean;
  cryptoPayments: boolean;
  ngnPayments?: boolean;
  banners?: UpdateBanner[];
}

/** Site-wide settings the owner controls from /admin. Updates live over the event stream. */
export function useSiteSettings(): PublicSiteSettings | null {
  const [settings, setSettings] = useState<PublicSiteSettings | null>(null);
  useEffect(() => {
    let alive = true;
    apiCall('/api/site/settings', { auth: false }).then((r) => {
      const res = r as { ok: boolean; settings?: PublicSiteSettings };
      if (alive && res.ok && res.settings) setSettings(res.settings);
    });
    const onLive = (e: Event) => setSettings((e as CustomEvent<PublicSiteSettings>).detail);
    window.addEventListener('agentshq-site-settings', onLive);
    return () => {
      alive = false;
      window.removeEventListener('agentshq-site-settings', onLive);
    };
  }, []);
  return settings;
}

const TONE: Record<PublicSiteSettings['announcementTone'], string> = {
  info: 'bg-sky-50 text-sky-900 border-sky-200',
  success: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  warning: 'bg-amber-50 text-amber-900 border-amber-200',
};

const DISMISS_KEY = 'agentshq_dismissed_announcement';

export function AnnouncementBar({ settings }: { settings: PublicSiteSettings | null }) {
  const text = settings?.announcement?.trim() || '';
  const [dismissed, setDismissed] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY);
    } catch {
      return null;
    }
  });
  if (!text || dismissed === text) return null;
  return (
    <div className={`relative mb-4 flex items-start gap-2.5 rounded-2xl border px-4 py-2.5 text-sm font-medium ${TONE[settings!.announcementTone] || TONE.info}`} role="status">
      <Megaphone className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="min-w-0 flex-1 whitespace-pre-line break-words">{text}</p>
      <button
        type="button"
        aria-label="Dismiss announcement"
        className="-mr-1 rounded-full p-1 opacity-60 hover:opacity-100"
        onClick={() => {
          setDismissed(text);
          try {
            sessionStorage.setItem(DISMISS_KEY, text);
          } catch {
            // private mode: dismissal lasts until reload
          }
        }}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function MaintenanceScreen({ message }: { message: string }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#f6f7fb] px-6 dark:bg-slate-950">
      <div className="aurora-canvas" aria-hidden="true" />
      <div className="glass-panel relative w-full max-w-md rounded-[28px] p-8 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white">
          <Wrench className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">We'll be right back</h1>
        <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
          {message || 'AgentsHQ is getting a quick upgrade. Please check back shortly.'}
        </p>
      </div>
    </div>
  );
}

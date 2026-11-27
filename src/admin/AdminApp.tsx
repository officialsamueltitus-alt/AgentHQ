import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  ListChecks,
  ShieldCheck,
  Settings2,
  ScrollText,
  KeyRound,
  LogOut,
  Search,
  Loader2,
  X,
  Ban,
  PauseCircle,
  Snowflake,
  ShieldOff,
  BadgeCheck,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Megaphone,
  RefreshCw,
  Lock,
  Mail,
  AlertTriangle,
  CheckCircle2,
  Menu,
  Coins,
} from 'lucide-react';
import {
  AdminUser,
  AdminListing,
  SiteSettings,
  getAdminToken,
  setAdminToken,
  adminStatus,
  adminLogin,
  adminChangePassword,
  adminForgot,
  adminReset,
  adminMe,
  adminStats,
  adminUsers,
  adminUserDetail,
  adminModerate,
  adminSetVerified,
  adminDeleteUser,
  adminListings,
  adminModerateListing,
  adminGetSettings,
  adminSaveSettings,
  adminBroadcast,
  adminBroadcasts,
  adminResolveRecipients,
  BroadcastItem,
  BroadcastRecipient,
  adminAudit,
  adminSystemHealth,
  adminGetPlatformFee,
  adminPlatformFeeCode,
  adminSetPlatformFee,
} from '../lib/adminApi';
import { AdminEscrowConsole } from '../components/hive/AdminEscrowConsole';

const when = (ms?: number | null) => (ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const STATUS_STYLE: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  banned: 'bg-red-600 text-white border-red-600',
  suspended: 'bg-orange-50 text-orange-800 border-orange-200',
  frozen: 'bg-sky-50 text-sky-800 border-sky-200',
  blocked: 'bg-amber-50 text-amber-800 border-amber-200',
};

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 10) s++;
  if (pw.length >= 14) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}

const Field: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, ...props }) => (
  <label className="block">
    <span className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">{label}</span>
    <input {...props} className={`w-full glass-input field rounded-2xl px-4 py-3 text-sm text-slate-900 ${props.className || ''}`} />
  </label>
);

const PasswordMeter: React.FC<{ value: string }> = ({ value }) => {
  const s = strength(value);
  return (
    <div className="flex items-center gap-1.5">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`h-1.5 flex-1 rounded-full ${i < s ? (s >= 3 ? 'bg-emerald-500' : s === 2 ? 'bg-amber-500' : 'bg-red-500') : 'bg-slate-200'}`} />
      ))}
      <span className="text-[10px] font-bold text-slate-500 w-14 text-right">{['Too weak', 'Weak', 'Okay', 'Strong', 'Excellent'][s]}</span>
    </div>
  );
};

// ------------------------------------------------------------ sign-in screens

const AuthShell: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <div className="min-h-dvh flex items-center justify-center px-4 py-10">
    <div className="aurora-canvas" aria-hidden="true" />
    <div className="w-full max-w-sm">
      <div className="flex items-center justify-center gap-2 mb-6">
        <img src="/logo.png" alt="AgentsHQ" className="h-10 w-auto" />
        <span className="h-7 px-3 inline-flex items-center rounded-full bg-white ring-1 ring-[var(--hairline)] text-[12px] font-semibold text-slate-600">Admin</span>
      </div>
      <div className="detail-sheet rise-in rounded-[30px] p-6 space-y-4">
        <div>
          <h1 className="font-display text-[28px] text-slate-950">{title}</h1>
          <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
        </div>
        {children}
      </div>
      <p className="text-center text-[11px] text-slate-400 mt-5">Restricted area · every action is logged</p>
    </div>
  </div>
);

const Err: React.FC<{ msg: string }> = ({ msg }) =>
  msg ? (
    <p className="flex items-start gap-2 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
      <AlertTriangle className="w-4 h-4 shrink-0" />
      {msg}
    </p>
  ) : null;

const LoginScreen: React.FC<{ onSignedIn: (token: string, mustChange: boolean) => void }> = ({ onSignedIn }) => {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [sentTo, setSentTo] = useState('');
  const [code, setCode] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [firstRun, setFirstRun] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    adminStatus().then((r) => r.ok && setFirstRun(Boolean(r.firstRun)));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await adminLogin(password);
    setBusy(false);
    if (r.ok && r.token) onSignedIn(r.token, Boolean(r.mustChange));
    else setError(r.error || 'Could not sign in.');
  };

  if (mode === 'login') {
    return (
      <AuthShell title="Admin sign in" subtitle="Enter the AgentsHQ admin password.">
        <form onSubmit={submit} className="space-y-4">
          <div className="relative">
            <Field id="admin-password" label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 bottom-3 text-slate-400 hover:text-slate-700 cursor-pointer">
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {firstRun && <p className="text-[11px] text-slate-500">First sign-in uses the starter password. You'll be asked to set a strong one straight away.</p>}
          <Err msg={error} />
          <button id="admin-login" type="submit" disabled={busy || !password} className="w-full h-12 rounded-full btn-ink text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />} Sign in
          </button>
          <button type="button" onClick={() => { setMode('forgot'); setError(''); }} className="w-full text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer">
            Forgot password?
          </button>
        </form>
      </AuthShell>
    );
  }

  if (mode === 'forgot') {
    return (
      <AuthShell title="Reset admin password" subtitle="We'll email a 6-digit code to the admin recovery address.">
        <Err msg={error} />
        <button
          id="admin-send-reset"
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError('');
            const r = await adminForgot();
            setBusy(false);
            if (r.ok) {
              setSentTo(r.sentTo || '');
              setMode('reset');
            } else setError(r.error || 'Could not send the code.');
          }}
          className="w-full h-12 rounded-full btn-ink text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />} Email me a reset code
        </button>
        <button type="button" onClick={() => setMode('login')} className="w-full text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer">
          Back to sign in
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set a new password" subtitle={`Enter the code we sent to ${sentTo}.`}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (next !== confirm) return setError("The passwords don't match.");
          setBusy(true);
          setError('');
          const r = await adminReset(code, next);
          setBusy(false);
          if (r.ok && r.token) onSignedIn(r.token, false);
          else setError(r.error || 'Could not reset the password.');
        }}
        className="space-y-3"
      >
        <Field id="admin-reset-code" label="6-digit code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="tracking-[0.4em] text-center font-black" />
        <Field id="admin-reset-new" label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        <PasswordMeter value={next} />
        <Field id="admin-reset-confirm" label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <Err msg={error} />
        <button id="admin-reset-submit" type="submit" disabled={busy || code.length !== 6 || !next} className="w-full h-12 rounded-full btn-ink text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Save new password
        </button>
      </form>
    </AuthShell>
  );
};

const ChangePasswordForm: React.FC<{ onDone: (token: string) => void; forced?: boolean }> = ({ onDone, forced }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (next !== confirm) return setError("The new passwords don't match.");
        setBusy(true);
        setError('');
        const r = await adminChangePassword(current, next);
        setBusy(false);
        if (r.ok && r.token) {
          setDone(true);
          setCurrent('');
          setNext('');
          setConfirm('');
          onDone(r.token);
        } else setError(r.error || 'Could not change the password.');
      }}
      className="space-y-3"
    >
      <Field id="admin-current-password" label={forced ? 'Starter password' : 'Current password'} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <Field id="admin-new-password" label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
      <PasswordMeter value={next} />
      <Field id="admin-confirm-password" label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      <p className="text-[11px] text-slate-500">At least 10 characters with letters and numbers. Changing it signs out every other admin session.</p>
      <Err msg={error} />
      {done && !forced && (
        <p className="flex items-center gap-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4" /> Password changed.
        </p>
      )}
      <button id="admin-save-password" type="submit" disabled={busy || !current || !next} className="w-full h-12 rounded-full btn-ink text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
        {busy && <Loader2 className="w-4 h-4 animate-spin" />} {forced ? 'Set password & continue' : 'Change password'}
      </button>
    </form>
  );
};

// ------------------------------------------------------------ shared bits

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; id?: string }> = ({ checked, onChange, label, hint, id }) => (
  <label className="flex items-start justify-between gap-4 py-3 cursor-pointer">
    <span>
      <span className="block text-[14px] font-semibold text-slate-900">{label}</span>
      {hint && <span className="block text-xs text-slate-500 mt-0.5">{hint}</span>}
    </span>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative shrink-0 w-12 h-7 rounded-full transition-colors duration-300 cursor-pointer ${checked ? 'bg-[#e11d2e]' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] ${checked ? 'translate-x-5' : ''}`} />
    </button>
  </label>
);

const Card: React.FC<{ title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }> = ({ title, action, children, className = '' }) => (
  <section className={`admin-card rise-in rounded-[26px] p-4 sm:p-5 ${className}`}>
    {(title || action) && (
      <div className="flex items-center justify-between gap-3 mb-3">
        {title && <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-950">{title}</h3>}
        {action}
      </div>
    )}
    {children}
  </section>
);

const Avatar: React.FC<{ src?: string; name?: string; className: string }> = ({ src, name, className }) => {
  const [broken, setBroken] = useState(false);
  if (src && !broken) return <img src={src} alt="" onError={() => setBroken(true)} className={`object-cover ${className}`} />;
  return <span className={`inline-flex items-center justify-center bg-slate-900 text-white font-black ${className}`}>{(name || '?').trim().charAt(0).toUpperCase()}</span>;
};

const Stat: React.FC<{ label: string; value: React.ReactNode; tone?: string; Icon?: typeof Users; onClick?: () => void; delay?: number }> = ({ label, value, tone = 'text-slate-950', Icon, onClick, delay = 0 }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={!onClick}
    style={{ animationDelay: `${delay}ms` }}
    className="admin-card rise-in group rounded-[24px] p-4 text-left enabled:cursor-pointer enabled:hover:-translate-y-0.5 transition-transform duration-300 disabled:cursor-default"
  >
    <span className="flex items-center justify-between gap-2">
      <span className="text-[12.5px] font-medium text-slate-500">{label}</span>
      {Icon && (
        <span className="w-8 h-8 rounded-full bg-brand-500/10 text-brand-600 flex items-center justify-center transition-transform duration-500 group-hover:-rotate-6">
          <Icon className="w-4 h-4" />
        </span>
      )}
    </span>
    <span className={`block font-display text-[28px] sm:text-[34px] leading-none mt-3 ${tone}`}>{value}</span>
  </button>
);

// ------------------------------------------------------------ sections

const Dashboard: React.FC<{ go: (s: Section) => void }> = ({ go }) => {
  const [s, setS] = useState<Awaited<ReturnType<typeof adminStats>> | null>(null);
  useEffect(() => {
    adminStats().then(setS);
  }, []);
  if (!s) return <div className="h-40 rounded-3xl bg-slate-200/60 animate-pulse" />;
  if (!s.ok) return <Err msg={s.error || 'Could not load stats.'} />;
  const u = s.users || {};
  const l = s.listings || {};
  const e = s.escrow!;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <Stat label="Held in escrow" value={`$${e.heldUsd.toLocaleString()}`} tone="text-brand-600" Icon={ShieldCheck} onClick={() => go('escrow')} />
        <Stat label="Awaiting release" value={(e.byStatus.held || 0) + (e.byStatus.payout_failed || 0)} Icon={Coins} onClick={() => go('escrow')} delay={50} />
        <Stat label="Open disputes" value={e.disputes} tone={e.disputes ? 'text-amber-600' : 'text-slate-950'} Icon={AlertTriangle} onClick={() => go('escrow')} delay={100} />
        <Stat label="New users this week" value={`+${u.new7d}`} tone="text-emerald-600" Icon={Users} onClick={() => go('users')} delay={150} />
        <Stat label="All users" value={u.total} Icon={Users} onClick={() => go('users')} delay={200} />
        <Stat label="Live listings" value={l.visible} Icon={ListChecks} onClick={() => go('listings')} delay={250} />
      </div>
      <div className="grid lg:grid-cols-3 gap-3">
        <Card title="Accounts" action={<button type="button" onClick={() => go('users')} className="text-[12.5px] font-semibold text-brand-600 hover:text-brand-700 cursor-pointer">Manage →</button>}>
          <ul className="divide-y divide-[var(--hairline)] text-sm">
            {[
              ['Businesses', u.businesses],
              ['Verified tick', u.verifiedTick],
              ['Suspended', u.suspended],
              ['Frozen', u.frozen],
              ['Blocked', u.blocked],
              ['Banned', u.banned],
            ].map(([k, v]) => (
              <li key={k as string} className="flex justify-between py-2">
                <span className="text-slate-600">{k}</span>
                <span className="font-semibold text-slate-950 tabular-nums">{v as number}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Listings" action={<button type="button" onClick={() => go('listings')} className="text-[12.5px] font-semibold text-brand-600 hover:text-brand-700 cursor-pointer">Manage →</button>}>
          <ul className="divide-y divide-[var(--hairline)] text-sm">
            {[
              ['Total', l.total],
              ['Visible', l.visible],
              ['Hidden by admin', l.hidden],
              ['Featured', l.featured],
            ].map(([k, v]) => (
              <li key={k as string} className="flex justify-between py-2">
                <span className="text-slate-600">{k}</span>
                <span className="font-semibold text-slate-950 tabular-nums">{v as number}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Escrow" action={<button type="button" onClick={() => go('escrow')} className="text-[12.5px] font-semibold text-brand-600 hover:text-brand-700 cursor-pointer">Open →</button>}>
          <ul className="divide-y divide-[var(--hairline)] text-sm">
            {[
              ['Held / awaiting release', (e.byStatus.held || 0) + (e.byStatus.payout_failed || 0)],
              ['Open disputes', e.disputes],
              ['Completed', e.byStatus.released || 0],
              ['Refunded', e.byStatus.refunded || 0],
              ['Released total', `$${e.releasedUsd.toLocaleString()}`],
            ].map(([k, v]) => (
              <li key={k as string} className="flex justify-between py-2">
                <span className="text-slate-600">{k}</span>
                <span className="font-semibold text-slate-950 tabular-nums">{v as React.ReactNode}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};

type ModAction = 'ban' | 'unban' | 'suspend' | 'unsuspend' | 'freeze' | 'unfreeze' | 'block' | 'unblock';
const MOD_INFO: Record<ModAction, { label: string; desc: string; danger?: boolean; needsReason?: boolean }> = {
  ban: { label: 'Ban account', desc: "Can't sign in, listings hidden, email can't sign up again.", danger: true, needsReason: true },
  unban: { label: 'Lift ban', desc: 'Restores sign-in and listings.' },
  suspend: { label: 'Suspend', desc: 'Like a ban, but only for a set number of days.', danger: true, needsReason: true },
  unsuspend: { label: 'End suspension', desc: 'Restores access now.' },
  freeze: { label: 'Freeze', desc: "Can browse, but can't post, buy, change payout details or receive escrow payouts.", needsReason: true },
  unfreeze: { label: 'Unfreeze', desc: 'Restores posting, buying and payouts.' },
  block: { label: 'Block (restrict)', desc: "Can browse, but can't post, contact sellers, review or book.", needsReason: true },
  unblock: { label: 'Unblock', desc: 'Lifts the restriction.' },
};

const UserDrawer: React.FC<{ uid: string; onClose: () => void; onChanged: (u: AdminUser) => void }> = ({ uid, onClose, onChanged }) => {
  const [d, setD] = useState<Awaited<ReturnType<typeof adminUserDetail>> | null>(null);
  const [act, setAct] = useState<ModAction | 'delete' | null>(null);
  const [reason, setReason] = useState('');
  const [days, setDays] = useState(7);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => adminUserDetail(uid).then(setD), [uid]);
  useEffect(() => {
    load();
  }, [load]);

  const u = d?.user;
  const m = u?.moderation;
  const available: ModAction[] = !m
    ? []
    : [m.banned ? 'unban' : 'ban', m.suspendedUntil ? 'unsuspend' : 'suspend', m.frozen ? 'unfreeze' : 'freeze', m.blocked ? 'unblock' : 'block'];

  const run = async () => {
    if (!act || !u) return;
    setBusy(true);
    setError('');
    if (act === 'delete') {
      const r = await adminDeleteUser(u.id, reason, confirm);
      setBusy(false);
      if (r.ok) onClose();
      else setError(r.error || 'Failed.');
      return;
    }
    const r = await adminModerate(u.id, act, reason, days);
    setBusy(false);
    if (r.ok && r.user) {
      onChanged(r.user);
      setAct(null);
      setReason('');
      load();
    } else setError(r.error || 'Failed.');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40" onClick={onClose}>
      <div id="admin-user-drawer" className="w-full max-w-lg h-full bg-[var(--canvas)] shadow-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 liquid-glass px-5 py-4 flex items-center justify-between rounded-none">
          <p className="text-sm font-black text-slate-950">Account</p>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full hover:bg-white/80 flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        {!u ? (
          <div className="p-5">
            <div className="h-40 rounded-3xl bg-slate-200/60 animate-pulse" />
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <Avatar src={u.avatar} name={u.businessName || u.name} className="w-14 h-14 rounded-2xl text-xl" />
              <div className="min-w-0">
                <p className="text-lg font-black text-slate-950 truncate">{u.name || 'Unnamed'}</p>
                <p className="text-xs text-slate-500 truncate">{u.email}</p>
                <span className={`inline-flex mt-1 px-2 py-0.5 rounded-full border text-[10px] font-black uppercase ${STATUS_STYLE[m!.status]}`}>{m!.status}</span>
              </div>
            </div>
            {(m!.banned || m!.suspendedUntil || m!.frozen || m!.blocked) && (
              <Card>
                <ul className="text-xs space-y-1 text-slate-700">
                  {m!.banned && <li>Banned {when(m!.banned.at)}: {m!.banned.reason}</li>}
                  {m!.suspendedUntil && <li>Suspended until {when(m!.suspendedUntil)}: {m!.suspendReason}</li>}
                  {m!.frozen && <li>Frozen {when(m!.frozen.at)}: {m!.frozen.reason}</li>}
                  {m!.blocked && <li>Blocked {when(m!.blocked.at)}: {m!.blocked.reason}</li>}
                </ul>
              </Card>
            )}
            <Card title="Details">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
                {[
                  ['Business', u.businessName || '—'],
                  ['Phone', u.phone || '—'],
                  ['Sign-in', u.authProvider],
                  ['Email verified', u.emailVerified ? 'Yes' : 'No'],
                  ['Joined', when(u.createdAt)],
                  ['Rating', `${u.rating.toFixed(1)} (${u.reviewCount})`],
                  ['Hive payout', u.hivePayout ? `@${u.hivePayout}` : '—'],
                  ['Bank payout', u.bankPayout || '—'],
                  ['Account ID', u.id],
                ].map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt className="text-slate-400 font-bold">{k}</dt>
                    <dd className="text-slate-800 break-all">{v}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </Card>

            <Card title="Moderation">
              <div className="grid grid-cols-2 gap-2">
                {available.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setAct(a);
                      setError('');
                    }}
                    className={`mod-${a} h-10 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      MOD_INFO[a].danger ? 'bg-red-600 text-white hover:bg-red-700' : a.startsWith('un') ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'btn-ink'
                    }`}
                  >
                    {a.includes('ban') ? <Ban className="w-3.5 h-3.5" /> : a.includes('suspend') ? <PauseCircle className="w-3.5 h-3.5" /> : a.includes('freeze') ? <Snowflake className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
                    {MOD_INFO[a].label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={async () => {
                    const r = await adminSetVerified(u.id, !u.verifiedTick, 365);
                    if (r.ok && r.user) {
                      onChanged(r.user);
                      load();
                    }
                  }}
                  className="h-10 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <BadgeCheck className="w-3.5 h-3.5 text-[var(--brand)]" /> {u.verifiedTick ? 'Remove Verified' : 'Give Verified (1 yr)'}
                </button>
                <button
                  id="admin-message-user"
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('agentshq-admin-message', { detail: u.id }))}
                  className="h-10 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <Megaphone className="w-3.5 h-3.5" /> Message this user
                </button>
                <button type="button" onClick={() => setAct('delete')} className="h-10 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 bg-white border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete account
                </button>
              </div>

              {act && (
                <div className="mt-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <p className="text-xs font-black text-slate-900">{act === 'delete' ? 'Delete account permanently' : MOD_INFO[act].label}</p>
                  <p className="text-[11px] text-slate-500">{act === 'delete' ? 'Removes their listings, photos, reviews and profile. This cannot be undone.' : MOD_INFO[act].desc}</p>
                  {act === 'suspend' && (
                    <div className="flex flex-wrap gap-1.5">
                      {[1, 3, 7, 14, 30, 90].map((n) => (
                        <button key={n} type="button" onClick={() => setDays(n)} className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${days === n ? 'btn-ink' : 'bg-white border border-slate-200'}`}>
                          {n} day{n > 1 ? 's' : ''}
                        </button>
                      ))}
                    </div>
                  )}
                  {(act === 'delete' || MOD_INFO[act as ModAction]?.needsReason) && (
                    <textarea id="admin-mod-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Reason (the user sees this)" className="w-full glass-input field rounded-2xl p-2.5 text-xs" />
                  )}
                  {act === 'delete' && <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type DELETE to confirm" className="w-full glass-input field rounded-2xl p-2.5 text-xs" />}
                  <Err msg={error} />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setAct(null)} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer">
                      Cancel
                    </button>
                    <button id="admin-mod-confirm" type="button" onClick={run} disabled={busy} className="flex-1 py-2 rounded-xl btn-ink text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60">
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Confirm
                    </button>
                  </div>
                </div>
              )}
            </Card>

            <Card title={`Listings (${d!.listings!.length})`}>
              <ul className="space-y-1.5 text-xs">
                {d!.listings!.map((l) => (
                  <li key={l.id} className="flex justify-between gap-2">
                    <span className="truncate text-slate-800">{l.title}</span>
                    <span className={l.visible ? 'text-emerald-600 font-bold' : 'text-slate-400 font-bold'}>{l.visible ? 'Live' : 'Hidden'}</span>
                  </li>
                ))}
                {!d!.listings!.length && <li className="text-slate-400">None</li>}
              </ul>
            </Card>
            <Card title={`Escrow orders (${d!.orders!.length})`}>
              <ul className="space-y-1.5 text-xs">
                {d!.orders!.map((o) => (
                  <li key={o.id} className="flex justify-between gap-2">
                    <span className="truncate text-slate-800">
                      {o.role === 'buyer' ? 'Bought' : 'Sold'} · {o.title}
                    </span>
                    <span className="font-bold text-slate-600 shrink-0">
                      {o.amount} · {o.status}
                    </span>
                  </li>
                ))}
                {!d!.orders!.length && <li className="text-slate-400">None</li>}
              </ul>
            </Card>
            {!!u.history.length && (
              <Card title="Moderation history">
                <ul className="space-y-1 text-[11px] text-slate-600">
                  {[...u.history].reverse().map((h, i) => (
                    <li key={i}>
                      <span className="font-black text-slate-800">{h.action}</span> · {when(h.at)}
                      {h.days ? ` · ${h.days}d` : ''}
                      {h.reason ? ` · ${h.reason}` : ''}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const UsersSection: React.FC<{ type: 'all' | 'business' }> = ({ type }) => {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [list, setList] = useState<AdminUser[] | null>(null);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await adminUsers(q, status, type);
    if (r.ok) {
      setList(r.users || []);
      setTotal(r.total || 0);
    }
  }, [q, status, type]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input id="admin-user-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={type === 'business' ? 'Search businesses by name, email, phone…' : 'Search by name, email, phone, business…'} className="w-full glass-input rounded-full pl-10 pr-4 py-2.5 text-sm" />
        </div>
        <div className="segmented flex overflow-x-auto no-scrollbar">
          {['all', 'active', 'suspended', 'frozen', 'blocked', 'banned'].map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className="capitalize whitespace-nowrap cursor-pointer">
              {s}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-slate-500">{total} {type === 'business' ? 'businesses' : 'accounts'}</p>
      {!list ? (
        <div className="h-40 rounded-3xl bg-slate-200/60 animate-pulse" />
      ) : (
        <div className="grid gap-2">
          {list.map((u) => (
            <button key={u.id} type="button" onClick={() => setOpen(u.id)} className="admin-user-row glass-card rounded-2xl p-3 flex items-center gap-3 text-left hover:shadow-md transition-shadow cursor-pointer">
              <Avatar src={u.avatar} name={u.businessName || u.name} className="w-10 h-10 rounded-xl text-sm shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-slate-950 truncate">{u.businessName || u.name || 'Unnamed'}</span>
                  {u.verifiedTick && <BadgeCheck className="w-4 h-4 text-[var(--brand)] shrink-0" />}
                </span>
                <span className="block text-xs text-slate-500 truncate">
                  {u.businessName ? `${u.name} · ` : ''}
                  {u.email}
                </span>
              </span>
              <span className="hidden sm:block text-[11px] text-slate-500 shrink-0">{u.listingsCount} listings</span>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase shrink-0 ${STATUS_STYLE[u.moderation.status]}`}>{u.moderation.status}</span>
            </button>
          ))}
          {!list.length && <p className="text-sm text-slate-500 text-center py-10">No accounts match.</p>}
        </div>
      )}
      {open && <UserDrawer uid={open} onClose={() => { setOpen(null); load(); }} onChanged={(nu) => setList((prev) => prev && prev.map((x) => (x.id === nu.id ? nu : x)))} />}
    </div>
  );
};

const ListingsSection: React.FC = () => {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [list, setList] = useState<AdminListing[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const r = await adminListings(q, status);
    if (r.ok) setList(r.listings || []);
  }, [q, status]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const act = async (l: AdminListing, action: string) => {
    let reason = '';
    if (['hide', 'delete'].includes(action)) {
      reason = window.prompt(action === 'delete' ? 'Reason for deleting (the owner sees this):' : 'Reason for hiding (the owner sees this):') || '';
      if (!reason) return;
    }
    if (action === 'delete' && !window.confirm(`Delete "${l.title}" permanently?`)) return;
    setBusy(l.id);
    setError('');
    const r = await adminModerateListing(l.id, action, reason, 14);
    setBusy(null);
    if (!r.ok) setError(r.error || 'Failed.');
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search listings, owners, locations…" className="w-full glass-input rounded-full pl-10 pr-4 py-2.5 text-sm" />
        </div>
        <div className="segmented flex">
          {['all', 'hidden', 'featured'].map((s) => (
            <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className="capitalize cursor-pointer">
              {s}
            </button>
          ))}
        </div>
      </div>
      <Err msg={error} />
      {!list ? (
        <div className="h-40 rounded-3xl bg-slate-200/60 animate-pulse" />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {list.map((l) => (
            <div key={l.id} className="admin-listing glass-card rounded-[22px] p-2 flex flex-col">
              <div className="relative aspect-[16/10] rounded-[16px] overflow-hidden bg-slate-200">
                {l.image && <img src={l.image} alt="" className="w-full h-full object-cover" loading="lazy" />}
                <div className="absolute top-2 left-2 flex gap-1">
                  {!l.visible && <span className="photo-chip-dark text-[10px] font-black px-2 py-0.5 rounded-full">{l.hidden ? 'Hidden' : 'Owner restricted'}</span>}
                  {l.featured && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-white">Featured</span>}
                </div>
              </div>
              <div className="px-2 pt-2.5 pb-1 flex-1">
                <p className="text-sm font-black text-slate-950 line-clamp-1">{l.title}</p>
                <p className="text-xs text-slate-500 truncate">
                  {l.price} · {l.location}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  by {l.ownerName} · {when(l.createdAt)}
                </p>
                {l.hidden && l.hiddenReason && <p className="text-[11px] text-brand-600 mt-1">Hidden: {l.hiddenReason}</p>}
              </div>
              <div className="flex gap-1.5 p-1.5">
                <button type="button" disabled={busy === l.id} onClick={() => act(l, l.hidden ? 'unhide' : 'hide')} className="flex-1 h-9 rounded-xl text-[11px] font-black bg-white border border-slate-200 hover:bg-slate-50 inline-flex items-center justify-center gap-1 cursor-pointer">
                  {l.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />} {l.hidden ? 'Unhide' : 'Hide'}
                </button>
                <button type="button" disabled={busy === l.id} onClick={() => act(l, l.featured ? 'unfeature' : 'feature')} className="flex-1 h-9 rounded-xl text-[11px] font-black bg-white border border-slate-200 hover:bg-slate-50 inline-flex items-center justify-center gap-1 cursor-pointer">
                  <Star className="w-3.5 h-3.5 text-amber-500" /> {l.featured ? 'Unfeature' : 'Feature'}
                </button>
                <button type="button" disabled={busy === l.id} onClick={() => act(l, 'delete')} aria-label="Delete listing" className="w-9 h-9 rounded-xl bg-white border border-red-200 text-red-600 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {!list.length && <p className="text-sm text-slate-500 text-center py-10 sm:col-span-2 xl:col-span-3">No listings match.</p>}
        </div>
      )}
    </div>
  );
};

// The three rotating update banners at the top of the homepage.
const BANNER_TONES = ['hive', 'emerald', 'ink', 'amber', 'sky'] as const;
type Banner = NonNullable<SiteSettings['banners']>[number];
const BannersEditor: React.FC<{ value: Banner[]; onSave: (b: Banner[]) => Promise<void> }> = ({ value, onSave }) => {
  const blank: Banner = { title: '', text: '', tone: 'ink' };
  const [list, setList] = useState<Banner[]>(() => [0, 1, 2].map((i) => ({ ...blank, ...(value[i] || {}) })));
  const [busy, setBusy] = useState(false);
  const set = (i: number, patch: Partial<Banner>) => setList((prev) => prev.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  return (
    <Card title="Homepage update banners" className="lg:col-span-2">
      <p className="text-xs text-slate-500 mb-3">Three banners rotate at the top of the homepage, moving on their own. Leave a banner empty to hide it.</p>
      <div className="grid md:grid-cols-3 gap-3">
        {list.map((b, i) => (
          <div key={i} className="space-y-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="text-[12px] font-semibold text-slate-500">Banner {i + 1}</p>
            <input id={`admin-banner-title-${i}`} value={b.title} maxLength={70} onChange={(e) => set(i, { title: e.target.value })} placeholder="Title" className="w-full glass-input field rounded-2xl px-3 py-2 text-sm font-bold" />
            <textarea id={`admin-banner-text-${i}`} value={b.text} maxLength={180} rows={3} onChange={(e) => set(i, { text: e.target.value })} placeholder="Short message" className="w-full glass-input field rounded-2xl p-2.5 text-xs" />
            <div className="flex flex-wrap gap-1">
              {BANNER_TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={b.tone === t}
                  onClick={() => set(i, { tone: t })}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black capitalize cursor-pointer ${b.tone === t ? 'btn-ink' : 'bg-white border border-slate-200 text-slate-600'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button
        id="admin-save-banners"
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await onSave(list);
          setBusy(false);
        }}
        className="mt-3 h-10 px-5 rounded-xl btn-ink text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
      >
        {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save banners
      </button>
    </Card>
  );
};

// Where the $1 per-sale platform fee is sent. Changing it needs a code emailed to the admin.
const PlatformFeeCard: React.FC = () => {
  const [fee, setFee] = useState<Awaited<ReturnType<typeof adminGetPlatformFee>> | null>(null);
  const [account, setAccount] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const load = () => adminGetPlatformFee().then(setFee);
  useEffect(() => {
    load();
  }, []);
  const name = account.trim().replace(/^@/, '').toLowerCase();
  const totals = (o?: Record<string, string>) => (o && Object.keys(o).length ? Object.entries(o).map(([k, v]) => `${v} ${k}`).join(' · ') : '0');
  return (
    <Card title="Platform fee wallet (Hive)" className="lg:col-span-2">
      {!fee ? (
        <div className="h-16 rounded-2xl bg-slate-200/60 animate-pulse" />
      ) : !fee.ok ? (
        <Err msg={fee.error || 'Could not load the fee settings.'} />
      ) : (
        <div id="admin-platform-fee" className="space-y-3">
          <p className="text-xs text-slate-600">
            Every sale on AgentsHQ is charged a <strong>${fee.feeUsd}</strong> platform fee in Hive (HBD or HIVE, whichever the buyer paid with). It's taken from the seller's proceeds and sent to
            this account in the same transaction that pays the seller. Until an account is set, fees stay in the escrow account.
          </p>
          <div className="grid sm:grid-cols-3 gap-2">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[12px] font-semibold text-slate-500">Receiving account</p>
              <p id="admin-fee-account" className="text-sm font-black text-slate-900 truncate">
                {fee.account ? (
                  <a href={fee.explorer || '#'} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    @{fee.account}
                  </a>
                ) : (
                  'Not set'
                )}
              </p>
              {fee.setAt && <p className="text-[10px] text-slate-500">Set {when(fee.setAt)}</p>}
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[12px] font-semibold text-slate-500">Fees sent ({fee.sales || 0} sales)</p>
              <p className="text-sm font-black text-emerald-700">{totals(fee.collected)}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-[12px] font-semibold text-slate-500">Kept in escrow (no account set)</p>
              <p className="text-sm font-black text-slate-900">{totals(fee.keptInEscrow)}</p>
            </div>
          </div>
          {!sentTo ? (
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex items-center glass-input field rounded-2xl px-3 flex-1">
                <span className="text-sm font-black text-slate-400">@</span>
                <input id="admin-fee-input" value={account} onChange={(e) => setAccount(e.target.value)} placeholder="hive username for fees" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="w-full bg-transparent px-1.5 py-2.5 text-sm font-bold outline-none" />
              </div>
              <button
                id="admin-fee-send-code"
                type="button"
                disabled={busy || !/^[a-z][a-z0-9.-]{2,15}$/.test(name)}
                onClick={async () => {
                  setBusy(true);
                  setError('');
                  setDone('');
                  const r = await adminPlatformFeeCode(name);
                  setBusy(false);
                  if (r.ok) setSentTo(r.sentTo || '');
                  else setError(r.error || 'Could not send the code.');
                }}
                className="h-11 px-4 rounded-xl btn-ink text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {fee.account ? 'Change account' : 'Set account'}
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="admin-fee-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                placeholder={`6-digit code sent to ${sentTo}`}
                className="flex-1 glass-input field rounded-2xl px-3 py-2.5 text-sm font-black tracking-[0.3em]"
              />
              <button
                id="admin-fee-confirm"
                type="button"
                disabled={busy || code.length !== 6}
                onClick={async () => {
                  setBusy(true);
                  setError('');
                  const r = await adminSetPlatformFee(name, code);
                  setBusy(false);
                  if (r.ok) {
                    setSentTo('');
                    setCode('');
                    setAccount('');
                    setDone(`Fees will now be sent to @${r.account}.`);
                    load();
                  } else setError(r.error || 'Could not save the account.');
                }}
                className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Confirm @{name}
              </button>
              <button type="button" onClick={() => { setSentTo(''); setCode(''); }} className="h-11 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer">
                Cancel
              </button>
            </div>
          )}
          <p className="text-[11px] text-slate-500">For safety, a code is emailed to the admin recovery address before the receiving account can change. Orders already placed keep the account that was set when they were bought.</p>
          {done && <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700"><CheckCircle2 className="w-4 h-4" /> {done}</p>}
          <Err msg={error} />
        </div>
      )}
    </Card>
  );
};

const SiteSection: React.FC = () => {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    adminGetSettings().then((r) => r.ok && r.settings && setS(r.settings));
  }, []);
  const save = async (patch: Partial<SiteSettings>) => {
    if (!s) return;
    setS({ ...s, ...patch });
    setError('');
    const r = await adminSaveSettings(patch);
    if (r.ok && r.settings) {
      setS(r.settings);
      setSaved('Saved');
      setTimeout(() => setSaved(''), 1500);
    } else setError(r.error || 'Could not save.');
  };
  if (!s) return <div className="h-40 rounded-3xl bg-slate-200/60 animate-pulse" />;
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card title="Site controls" action={saved && <span className="text-xs font-bold text-emerald-600">{saved}</span>}>
        <div className="divide-y divide-slate-100">
          <Toggle id="toggle-maintenance" checked={s.maintenance} onChange={(v) => save({ maintenance: v })} label="Maintenance mode" hint="Shows a maintenance page to everyone and pauses posting and payments." />
          <Toggle id="toggle-signups" checked={s.signupsOpen} onChange={(v) => save({ signupsOpen: v })} label="New sign-ups" hint="Allow new accounts to be created." />
          <Toggle id="toggle-posting" checked={s.postingOpen} onChange={(v) => save({ postingOpen: v })} label="Posting & editing listings" hint="Allow users to publish and edit listings." />
          <Toggle id="toggle-crypto" checked={s.cryptoPayments} onChange={(v) => save({ cryptoPayments: v })} label="Hive payments (escrow)" hint="Allow Hive (HBD / HIVE) checkouts." />
          <Toggle id="toggle-ngn" checked={s.ngnPayments !== false} onChange={(v) => save({ ngnPayments: v })} label="Naira payments (escrow)" hint="Allow NGN checkouts by card, transfer or USSD through Paystack." />
        </div>
        {s.maintenance && (
          <div className="mt-3">
            <span className="block text-[12px] font-semibold text-slate-500 mb-1">Maintenance message</span>
            <textarea rows={2} defaultValue={s.maintenanceMessage} onBlur={(e) => save({ maintenanceMessage: e.target.value })} className="w-full glass-input field rounded-2xl p-3 text-sm" />
          </div>
        )}
        <Err msg={error} />
      </Card>
      <Card title="Announcement banner">
        <p className="text-xs text-slate-500 mb-2">Shown at the top of the site for everyone. Leave empty to hide.</p>
        <textarea id="admin-announcement" rows={3} defaultValue={s.announcement} maxLength={280} onBlur={(e) => save({ announcement: e.target.value })} placeholder="e.g. Escrow-protected crypto payments are live!" className="w-full glass-input field rounded-2xl p-3 text-sm" />
        <div className="segmented flex mt-2 w-max">
          {(['info', 'success', 'warning'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={s.announcementTone === t} onClick={() => save({ announcementTone: t })} className="capitalize cursor-pointer">
              {t}
            </button>
          ))}
        </div>
      </Card>
      <BannersEditor
        value={s.banners || []}
        onSave={async (banners) => {
          await save({ banners });
        }}
      />
    </div>
  );
};

// Send updates or information to everyone, or to specific users by email or account ID.
// Every message lands in the user's in-app notifications and (optionally) their email inbox.
const BroadcastSection: React.FC<{ prefill?: string }> = ({ prefill }) => {
  const [audience, setAudience] = useState<'all' | 'selected'>(prefill ? 'selected' : 'all');
  const [recipients, setRecipients] = useState(prefill || '');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(true);
  const [check, setCheck] = useState<{ count: number; recipients?: BroadcastRecipient[]; notFound?: string[] } | null>(null);
  const [busy, setBusy] = useState<'' | 'check' | 'send'>('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [history, setHistory] = useState<BroadcastItem[] | null>(null);

  const loadHistory = () => adminBroadcasts().then((r) => r.ok && setHistory(r.broadcasts || []));
  useEffect(() => {
    loadHistory();
  }, []);
  useEffect(() => {
    if (prefill) {
      setAudience('selected');
      setRecipients(prefill);
      setCheck(null);
    }
  }, [prefill]);
  // Refresh progress while something is still sending.
  const sendingNow = (history || []).some((b) => b.status === 'sending');
  useEffect(() => {
    if (!sendingNow) return;
    const t = setInterval(loadHistory, 4000);
    return () => clearInterval(t);
  }, [sendingNow]);

  const runCheck = async () => {
    setBusy('check');
    setError('');
    const r = await adminResolveRecipients(audience, recipients);
    setBusy('');
    if (r.ok) setCheck({ count: r.count || 0, recipients: r.recipients, notFound: r.notFound });
    else setError(r.error || 'Could not check the recipients.');
  };

  const send = async () => {
    setError('');
    setSent('');
    const who = audience === 'all' ? 'every user' : 'the selected users';
    if (!window.confirm(`Send "${title}" to ${who}${email ? ' (in-app and email)' : ' (in-app only)'}?`)) return;
    setBusy('send');
    const r = await adminBroadcast({ audience, recipients, title, message, email });
    setBusy('');
    if (r.ok) {
      setSent(`Sending to ${r.total} ${r.total === 1 ? 'person' : 'people'}…${r.notFound && r.notFound.length ? ` (${r.notFound.length} not found: ${r.notFound.join(', ')})` : ''}`);
      setTitle('');
      setMessage('');
      setCheck(null);
      loadHistory();
    } else setError(r.error || 'Could not send.');
  };

  const canSend = title.trim() && message.trim() && (audience === 'all' || recipients.trim());

  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-4">
      <Card title="New broadcast">
        <div id="admin-broadcast" className="space-y-3">
          <div className="segmented flex w-max">
            {(
              [
                ['all', 'All users'],
                ['selected', 'Specific users'],
              ] as const
            ).map(([k, label]) => (
              <button key={k} id={`admin-bc-${k}`} type="button" aria-pressed={audience === k} onClick={() => { setAudience(k); setCheck(null); }} className="cursor-pointer">
                {label}
              </button>
            ))}
          </div>

          {audience === 'selected' && (
            <div>
              <label htmlFor="admin-bc-recipients" className="block text-[11px] font-black text-slate-700 mb-1">
                Emails or user IDs
              </label>
              <textarea
                id="admin-bc-recipients"
                rows={3}
                value={recipients}
                onChange={(e) => { setRecipients(e.target.value); setCheck(null); }}
                placeholder={'amaka@example.com, user_1790…\none per line, or separated by commas'}
                className="w-full glass-input field rounded-2xl p-3 text-sm font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">Up to 500 at a time. Find a user's ID in Users → open the account.</p>
            </div>
          )}

          <button id="admin-bc-check" type="button" onClick={runCheck} disabled={busy !== '' || (audience === 'selected' && !recipients.trim())} className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
            {busy === 'check' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />} {audience === 'all' ? 'Count recipients' : 'Check recipients'}
          </button>
          {check && (
            <div id="admin-bc-preview" className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="text-xs font-black text-slate-900">
                {check.count} {check.count === 1 ? 'recipient' : 'recipients'}
                {audience === 'all' && <span className="font-semibold text-slate-500"> (active accounts; banned and suspended accounts are skipped)</span>}
              </p>
              {check.recipients && check.recipients.length > 0 && (
                <ul className="max-h-40 overflow-y-auto divide-y divide-slate-200/70">
                  {check.recipients.map((r) => (
                    <li key={r.id} className="py-1 text-[11px] flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate">
                        <strong className="text-slate-900">{r.name}</strong> <span className="text-slate-500">{r.email || 'no email'}</span>
                      </span>
                      {r.status === 'restricted' && <span className="text-[10px] font-black text-amber-700 shrink-0">restricted</span>}
                    </li>
                  ))}
                </ul>
              )}
              {check.notFound && check.notFound.length > 0 && <p className="text-[11px] font-bold text-brand-600">Not found: {check.notFound.join(', ')}</p>}
            </div>
          )}

          <input id="admin-bc-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Title (also the email subject)" className="w-full glass-input field rounded-2xl px-3 py-2.5 text-sm font-bold" />
          <textarea id="admin-bc-message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={3000} rows={6} placeholder="Write your update or information…" className="w-full glass-input field rounded-2xl p-3 text-sm" />
          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input id="admin-bc-email" type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} className="w-4 h-4 accent-slate-900" />
              Also send by email
            </label>
            <span className="text-[11px] text-slate-400">{message.length}/3000</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Always delivered to each user's in-app notifications. Emails go out in the background, about one per second. For "All users", people who turned off email notifications only get the in-app
            message.
          </p>
          <Err msg={error} />
          {sent && <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700"><CheckCircle2 className="w-4 h-4" /> {sent}</p>}
          <button id="admin-bc-send" type="button" onClick={send} disabled={busy !== '' || !canSend} className="w-full h-12 rounded-full btn-ink text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
            {busy === 'send' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />} Send {audience === 'all' ? 'to all users' : 'to selected users'}
          </button>
        </div>
      </Card>

      <Card title="Sent broadcasts" action={<button type="button" onClick={loadHistory} aria-label="Refresh broadcasts" className="text-slate-400 hover:text-slate-700 cursor-pointer"><RefreshCw className="w-4 h-4" /></button>}>
        {!history ? (
          <div className="h-24 rounded-2xl bg-slate-200/60 animate-pulse" />
        ) : !history.length ? (
          <p className="text-sm text-slate-500 text-center py-6">Nothing sent yet.</p>
        ) : (
          <ul id="admin-bc-history" className="space-y-2.5">
            {history.map((b) => {
              const done = b.inApp + (b.email ? b.emailed + b.emailSkipped + b.emailFailed : b.total);
              const pct = Math.round((done / Math.max(1, b.total * 2)) * 100);
              return (
                <li key={b.id} className="admin-bc-item p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-black text-slate-900 min-w-0 truncate">{b.title}</p>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${b.status === 'done' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-sky-50 text-sky-700 border border-sky-200'}`}>
                      {b.status === 'done' ? 'Delivered' : `Sending ${pct}%`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {b.audience === 'all' ? 'All users' : 'Selected users'} · {b.total} recipient{b.total === 1 ? '' : 's'} · {when(b.createdAt)}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    In-app {b.inApp}/{b.total}
                    {b.email ? ` · Emailed ${b.emailed}${b.emailSkipped ? ` · ${b.emailSkipped} skipped` : ''}${b.emailFailed ? ` · ${b.emailFailed} failed` : ''}` : ' · no email'}
                  </p>
                  {b.status === 'sending' && (
                    <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full bg-slate-900 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
};

const AuditSection: React.FC = () => {
  const [entries, setEntries] = useState<{ id: string; source: string; action: string; at: number; [k: string]: unknown }[] | null>(null);
  useEffect(() => {
    adminAudit().then((r) => setEntries(r.entries || []));
  }, []);
  if (!entries) return <div className="h-40 rounded-3xl bg-slate-200/60 animate-pulse" />;
  return (
    <div className="glass-card rounded-[24px] divide-y divide-slate-100">
      {entries.map((e) => (
        <div key={e.id} className="p-3 flex items-start gap-3 text-xs">
          <span className={`mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 ${e.source === 'escrow' ? 'bg-violet-100 text-violet-800' : 'bg-slate-100 text-slate-700'}`}>{e.source}</span>
          <div className="min-w-0 flex-1">
            <p className="font-black text-slate-900">{e.action}</p>
            <p className="text-slate-500 break-words">
              {[e.email, e.title, e.reason, e.detail, e.ip, e.adminEmail].filter(Boolean).map(String).join(' · ')}
            </p>
          </div>
          <span className="text-slate-400 shrink-0">{when(e.at)}</span>
        </div>
      ))}
      {!entries.length && <p className="p-6 text-center text-sm text-slate-500">No activity yet.</p>}
    </div>
  );
};

// Server setup report (which settings are configured). Admin-only: the public /health
// endpoint only says whether the server is up.
const SetupChecks: React.FC = () => {
  const [h, setH] = useState<Awaited<ReturnType<typeof adminSystemHealth>> | null>(null);
  useEffect(() => {
    adminSystemHealth().then(setH);
  }, []);
  return (
    <Card title="Server setup checks" className="lg:col-span-2">
      {!h ? (
        <div className="h-16 rounded-2xl bg-slate-200/60 animate-pulse" />
      ) : !h.ok ? (
        <Err msg={h.error || 'Could not load the setup report.'} />
      ) : (
        <div id="admin-setup-checks" className="space-y-2">
          <p className={`text-sm font-black ${h.ready ? 'text-emerald-700' : 'text-amber-700'}`}>
            {h.ready ? 'All required settings are in place.' : 'Some required settings are missing.'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(h.config || {}).map(([k, v]) => (
              <span key={k} className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${v ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                {v ? '✓' : '•'} {k}
              </span>
            ))}
          </div>
          {!!h.missing?.length && (
            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-5">
              {h.missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
};

const SecuritySection: React.FC<{ onToken: (t: string) => void }> = ({ onToken }) => {
  const [me, setMe] = useState<Awaited<ReturnType<typeof adminMe>> | null>(null);
  useEffect(() => {
    adminMe().then(setMe);
  }, []);
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card title="Change admin password">
        <ChangePasswordForm onDone={onToken} />
      </Card>
      <Card title="Account recovery & sessions">
        <ul className="divide-y divide-[var(--hairline)] text-sm">
          <li className="flex justify-between gap-3">
            <span className="text-slate-600">Recovery email</span>
            <span className="font-bold text-slate-900">{me?.recoveryEmail || 'Not set (ADMIN_RECOVERY_EMAIL)'}</span>
          </li>
          <li className="flex justify-between gap-3">
            <span className="text-slate-600">Password last changed</span>
            <span className="font-bold text-slate-900">{when(me?.passwordChangedAt)}</span>
          </li>
          <li className="flex justify-between gap-3">
            <span className="text-slate-600">Session length</span>
            <span className="font-bold text-slate-900">{me?.sessionHours || 8} hours</span>
          </li>
        </ul>
        <p className="text-xs text-slate-500 mt-3">
          Forgotten passwords are reset with a code sent to the recovery email. Every sign-in and password change is emailed there too, and too many wrong passwords lock the panel for 15 minutes.
        </p>
      </Card>
      <SetupChecks />
    </div>
  );
};

// ------------------------------------------------------------ shell

type Section = 'dashboard' | 'users' | 'businesses' | 'listings' | 'escrow' | 'fees' | 'broadcast' | 'site' | 'audit' | 'security';
const NAV: { id: Section; label: string; Icon: typeof Users }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'users', label: 'Users', Icon: Users },
  { id: 'businesses', label: 'Businesses', Icon: Building2 },
  { id: 'listings', label: 'Listings', Icon: ListChecks },
  { id: 'escrow', label: 'Escrow', Icon: ShieldCheck },
  { id: 'fees', label: 'Platform fee wallet', Icon: Coins },
  { id: 'broadcast', label: 'Broadcast', Icon: Megaphone },
  { id: 'site', label: 'Site controls', Icon: Settings2 },
  { id: 'audit', label: 'Audit log', Icon: ScrollText },
  { id: 'security', label: 'Password & security', Icon: KeyRound },
];

export const AdminApp: React.FC = () => {
  const [token, setToken] = useState<string | null>(() => getAdminToken());
  const [mustChange, setMustChange] = useState(false);
  const [checking, setChecking] = useState(Boolean(getAdminToken()));
  const [section, setSection] = useState<Section>('dashboard');
  // "Message this user" (user drawer) opens Broadcast with that user filled in.
  const [messageTo, setMessageTo] = useState<string | undefined>();
  useEffect(() => {
    const on = (e: Event) => {
      setMessageTo((e as CustomEvent<string>).detail);
      setSection('broadcast');
    };
    window.addEventListener('agentshq-admin-message', on);
    return () => window.removeEventListener('agentshq-admin-message', on);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [escrowOpen, setEscrowOpen] = useState(false);

  useEffect(() => {
    document.title = 'AgentsHQ Admin';
    const t = getAdminToken();
    if (!t) return;
    setAdminToken(t);
    adminMe().then((r) => {
      if (!r.ok) {
        setAdminToken(null);
        setToken(null);
      }
      setChecking(false);
    });
  }, []);

  const signIn = (t: string, change: boolean) => {
    setAdminToken(t);
    setToken(t);
    setMustChange(change);
  };
  const signOut = () => {
    setAdminToken(null);
    setToken(null);
    setMustChange(false);
  };

  const title = useMemo(() => NAV.find((n) => n.id === section)?.label || '', [section]);

  if (checking) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="aurora-canvas" aria-hidden="true" />
        <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
      </div>
    );
  }
  if (!token) return <LoginScreen onSignedIn={signIn} />;
  if (mustChange) {
    return (
      <AuthShell title="Choose a new admin password" subtitle="The starter password only works once. Set a strong password to open the admin panel.">
        <ChangePasswordForm forced onDone={(t) => signIn(t, false)} />
      </AuthShell>
    );
  }

  // Rendered twice (desktop sidebar and mobile drawer), so ids get a per-copy prefix.
  const renderNav = (prefix: string) => (
    <nav className="space-y-1">
      {NAV.map(({ id, label, Icon }) => (
        <button
          key={id}
          id={`${prefix}-${id}`}
          type="button"
          onClick={() => {
            setSection(id);
            setMenuOpen(false);
            if (id === 'escrow') setEscrowOpen(true);
          }}
          aria-current={section === id ? 'page' : undefined}
          className={`admin-nav-item w-full flex items-center gap-3 px-3.5 h-11 rounded-full text-left text-[13.5px] font-medium transition-all duration-300 cursor-pointer ${
            section === id ? 'bg-brand-500/10 text-brand-700 font-semibold' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-900/[0.04]'
          }`}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span className="flex-1 truncate">{label}</span>
          {section === id && <span className="w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />}
        </button>
      ))}
      <button type="button" onClick={signOut} className="w-full flex items-center gap-3 px-3.5 h-11 mt-2 rounded-full text-[13.5px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer transition-colors">
        <LogOut className="w-4 h-4" /> Sign out
      </button>
    </nav>
  );

  return (
    <div className="min-h-dvh">
      <div className="aurora-canvas" aria-hidden="true" />
      <div className="max-w-[1400px] mx-auto flex gap-5 p-3 sm:p-5">
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="admin-card rounded-[30px] p-3 sticky top-5">
            <div className="flex items-center gap-2 px-2.5 pt-1.5 pb-4">
              <img src="/logo.png" alt="AgentsHQ" className="h-8 w-auto" />
              <span className="font-display text-[18px] !font-bold text-slate-950">AgentsHQ</span>
              <span className="ml-auto h-6 px-2.5 inline-flex items-center rounded-full bg-brand-500/10 text-brand-700 text-[11px] font-semibold">Admin</span>
            </div>
            {renderNav('admin-nav')}
          </div>
        </aside>

        <main className="flex-1 min-w-0 space-y-4">
          <header className="px-1 pt-1 pb-2 flex items-end justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open admin menu" className="hdr-icon lg:hidden w-10 h-10 shrink-0 rounded-full bg-white ring-1 ring-slate-900/[0.07] flex items-center justify-center cursor-pointer">
                <Menu className="w-[18px] h-[18px]" />
              </button>
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                  Admin
                </p>
                <h1 key={section} className="page-in font-display text-[28px] sm:text-[36px] text-slate-950 truncate">{title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a href="/" className="hidden sm:inline-flex h-10 px-4 rounded-full items-center text-[13px] font-semibold text-slate-700 bg-white ring-1 ring-[var(--hairline)] hover:-translate-y-px transition-transform">
                View site
              </a>
              <button type="button" onClick={() => window.location.reload()} aria-label="Refresh" className="hdr-icon w-10 h-10 rounded-full bg-white ring-1 ring-slate-900/[0.07] flex items-center justify-center cursor-pointer hover:rotate-90 transition-transform duration-500">
                <RefreshCw className="w-4 h-4 text-slate-500" />
              </button>
            </div>
          </header>

          {section === 'dashboard' && <Dashboard go={(s) => { setSection(s); if (s === 'escrow') setEscrowOpen(true); }} />}
          {section === 'users' && <UsersSection type="all" />}
          {section === 'businesses' && <UsersSection type="business" />}
          {section === 'listings' && <ListingsSection />}
          {section === 'escrow' && (
            <Card title="Escrow console">
              <p className="text-sm text-slate-600">Release or refund held payments, resolve disputes and see escrow balances. Every money action needs a code emailed to the recovery address.</p>
              <button type="button" onClick={() => setEscrowOpen(true)} className="mt-3 h-11 px-5 rounded-full btn-ink text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer hover:-translate-y-px transition-transform">
                <ShieldCheck className="w-4 h-4" /> Open escrow console
              </button>
            </Card>
          )}
          {section === 'fees' && (
            <div className="grid lg:grid-cols-2 gap-4">
              <PlatformFeeCard />
            </div>
          )}
          {section === 'broadcast' && <BroadcastSection prefill={messageTo} />}
          {section === 'site' && <SiteSection />}
          {section === 'audit' && <AuditSection />}
          {section === 'security' && <SecuritySection onToken={(t) => signIn(t, false)} />}
        </main>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm lg:hidden animate-in fade-in duration-150" onClick={() => setMenuOpen(false)}>
          <div className="detail-sheet absolute left-2 top-2 bottom-2 w-72 rounded-[30px] p-3 overflow-y-auto animate-in slide-in-from-left duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-2 pb-4">
              <img src="/logo.png" alt="AgentsHQ" className="h-9 w-auto" />
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="hdr-icon w-9 h-9 rounded-full bg-white ring-1 ring-slate-900/[0.07] hover:rotate-90 flex items-center justify-center cursor-pointer transition-transform duration-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNav('admin-mnav')}
          </div>
        </div>
      )}
      {escrowOpen && <AdminEscrowConsole onClose={() => setEscrowOpen(false)} />}
    </div>
  );
};

export default AdminApp;

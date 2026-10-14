import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BACKEND_URL } from '../lib/api';

// Currencies a price can be listed in, and that visitors can view prices in. Every amount
// keeps the currency it was posted in; visitors see it converted at live exchange rates
// (fetched by the backend: fiat from Coinbase, every few minutes; HIVE from the live market,
// every minute). HIVE is view-only: listings are always priced in a fiat currency.

export type CurrencyCode = 'NGN' | 'USD' | 'GBP' | 'EUR' | 'GHS' | 'KES' | 'ZAR' | 'CAD' | 'HIVE';

export interface CurrencyConfig {
  code: CurrencyCode;
  name: string;
  symbol: string;
  flag: string;
  region: string;
  rate: number; // units per 1 USD (live once loaded; these are only the fallback values)
  locale: string;
}

const BASE: Record<CurrencyCode, Omit<CurrencyConfig, 'rate'> & { fallbackRate: number }> = {
  NGN: { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', flag: '🇳🇬', region: 'Nigeria', locale: 'en-NG', fallbackRate: 1530 },
  USD: { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸', region: 'United States', locale: 'en-US', fallbackRate: 1 },
  GBP: { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧', region: 'United Kingdom', locale: 'en-GB', fallbackRate: 0.75 },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺', region: 'Eurozone', locale: 'en-IE', fallbackRate: 0.86 },
  GHS: { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵', flag: '🇬🇭', region: 'Ghana', locale: 'en-GH', fallbackRate: 12.2 },
  KES: { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh ', flag: '🇰🇪', region: 'Kenya', locale: 'en-KE', fallbackRate: 129 },
  ZAR: { code: 'ZAR', name: 'South African Rand', symbol: 'R ', flag: '🇿🇦', region: 'South Africa', locale: 'en-ZA', fallbackRate: 17.6 },
  CAD: { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', flag: '🇨🇦', region: 'Canada', locale: 'en-CA', fallbackRate: 1.38 },
  // Live market price only: there's no made-up fallback, so HIVE stays unavailable until it loads.
  HIVE: { code: 'HIVE', name: 'Hive', symbol: '', flag: '⬢', region: 'Hive blockchain · live market price', locale: 'en-US', fallbackRate: 0 },
};

export const CURRENCY_CODES = Object.keys(BASE) as CurrencyCode[];
/** Currencies a listing can be priced in (HIVE is for viewing prices only). */
export const LISTING_CURRENCIES: CurrencyCode[] = CURRENCY_CODES.filter((c) => c !== 'HIVE');

const fallbackRates = Object.fromEntries(CURRENCY_CODES.map((c) => [c, BASE[c].fallbackRate])) as Record<CurrencyCode, number>;

export function isCurrencyCode(v: unknown): v is CurrencyCode {
  return typeof v === 'string' && v in BASE;
}

// Formats an amount in a currency: "₦250,000", "$1,200", "£9.50" (decimals only when needed).
export function formatMoney(amount: number, code: CurrencyCode): string {
  const cfg = BASE[code];
  if (code === 'HIVE') {
    if (!Number.isFinite(amount)) return '— HIVE';
    const d = Math.abs(amount) >= 100 ? 2 : 3;
    return `${amount.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })} HIVE`;
  }
  const abs = Math.abs(amount);
  const digits = abs > 0 && abs < 100 && Math.round(abs) !== abs ? 2 : 0;
  const n = amount.toLocaleString(cfg.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${cfg.symbol}${n}`;
}

// Works out which currency a stored price string is in and its amount. Understands
// "NGN 250000", "₦250,000", "$1,200", "£900", "GH₵ 500", "KSh 1000", "R 200", "CA$ 50".
// Older listings saved as "$…" are US dollars.
export function parsePrice(raw: string | undefined | null): { amount: number; currency: CurrencyCode } | null {
  if (!raw) return null;
  const s = raw.trim();
  const codeMatch = /^([A-Z]{3})\s*([\d.,]+)/.exec(s);
  let currency: CurrencyCode = 'USD';
  let numberPart = s;
  if (codeMatch && isCurrencyCode(codeMatch[1]) && codeMatch[1] !== 'HIVE') {
    currency = codeMatch[1];
    numberPart = codeMatch[2];
  } else if (s.startsWith('CA$')) currency = 'CAD';
  else if (s.startsWith('GH₵')) currency = 'GHS';
  else if (s.startsWith('KSh')) currency = 'KES';
  else if (s.startsWith('₦')) currency = 'NGN';
  else if (s.startsWith('£')) currency = 'GBP';
  else if (s.startsWith('€')) currency = 'EUR';
  else if (/^R\s?\d/.test(s)) currency = 'ZAR';
  const amount = parseFloat(numberPart.replace(/[^0-9.]/g, ''));
  return amount > 0 ? { amount, currency } : null;
}

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  activeConfig: CurrencyConfig;
  currencies: CurrencyConfig[];
  rates: Record<CurrencyCode, number>;
  ratesUpdatedAt: number | null;
  ratesLive: boolean;
  /** Live HIVE price loaded (HIVE can be chosen only then). */
  hiveLive: boolean;
  hiveUsd: number | null;
  hiveUpdatedAt: number | null;
  convert: (amount: number, from: CurrencyCode, to?: CurrencyCode) => number;
  // A price string converted into the visitor's chosen currency.
  formatPrice: (rawPrice: string | undefined | null) => string;
  // Same, plus the original ("₦250,000") when it was converted.
  describePrice: (rawPrice: string | undefined | null) => { text: string; original: string | null };
  formatIn: (amount: number, from: CurrencyCode, to?: CurrencyCode) => string;
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

const STORAGE_KEY = 'agenthq_currency';
const RATES_CACHE_KEY = 'agentshq_rates_v1';
const REFRESH_MS = 10 * 60 * 1000;
const HIVE_REFRESH_MS = 60 * 1000;

function loadCachedRates(): { rates: Record<CurrencyCode, number>; updatedAt: number | null } | null {
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (LISTING_CURRENCIES.every((c) => Number(parsed.rates?.[c]) > 0)) return { rates: { ...parsed.rates, HIVE: 0 }, updatedAt: parsed.updatedAt };
  } catch {
    // ignore
  }
  return null;
}

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isCurrencyCode(saved)) return saved;
    } catch {
      // ignore
    }
    return 'NGN';
  });
  const cached = useMemo(loadCachedRates, []);
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(cached?.rates || fallbackRates);
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<number | null>(cached?.updatedAt ?? null);
  const [ratesLive, setRatesLive] = useState(Boolean(cached));
  const [hive, setHive] = useState<{ usd: number; updatedAt: number } | null>(null);

  // Live rates from the backend (cached on the device so prices are right instantly on the
  // next visit). Refreshed every 10 minutes, or every minute while prices are shown in HIVE.
  useEffect(() => {
    if (!BACKEND_URL) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/rates`);
        const data = await res.json();
        if (cancelled || !data?.ok || !LISTING_CURRENCIES.every((c) => Number(data.rates?.[c]) > 0)) return;
        const hiveRate = Number(data.rates.HIVE) > 0 ? Number(data.rates.HIVE) : 0;
        const next = Object.fromEntries(CURRENCY_CODES.map((c) => [c, c === 'HIVE' ? hiveRate : Number(data.rates[c])])) as Record<CurrencyCode, number>;
        setRates(next);
        setRatesUpdatedAt(data.updatedAt || null);
        setRatesLive(data.source !== 'fallback');
        setHive(hiveRate && data.hive ? { usd: Number(data.hive.usd), updatedAt: Number(data.hive.updatedAt) } : null);
        try {
          if (data.source !== 'fallback') localStorage.setItem(RATES_CACHE_KEY, JSON.stringify({ rates: next, updatedAt: data.updatedAt || null }));
        } catch {
          // ignore
        }
      } catch {
        // keep the rates we have
      }
    };
    load();
    const timer = setInterval(load, currency === 'HIVE' ? HIVE_REFRESH_MS : REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [currency]);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<CurrencyContextType>(() => {
    const hiveLive = rates.HIVE > 0;
    // Until the live HIVE price arrives, prices show in their original currency.
    const shown: CurrencyCode = currency === 'HIVE' && !hiveLive ? 'NGN' : currency;
    const convert = (amount: number, from: CurrencyCode, to: CurrencyCode = shown) =>
      from === to ? amount : (amount / rates[from]) * rates[to];
    const formatIn = (amount: number, from: CurrencyCode, to: CurrencyCode = shown) => formatMoney(convert(amount, from, to), to);
    const describePrice = (raw: string | undefined | null) => {
      const parsed = parsePrice(raw);
      if (!parsed) return { text: raw || '', original: null };
      if (parsed.currency === shown || (currency === 'HIVE' && !hiveLive)) return { text: formatMoney(parsed.amount, parsed.currency), original: null };
      return { text: formatIn(parsed.amount, parsed.currency), original: formatMoney(parsed.amount, parsed.currency) };
    };
    const currencies = CURRENCY_CODES.map((c) => ({ ...BASE[c], rate: rates[c] }));
    return {
      currency,
      setCurrency,
      activeConfig: { ...BASE[currency], rate: rates[currency] },
      currencies,
      rates,
      ratesUpdatedAt,
      ratesLive,
      hiveLive,
      hiveUsd: hive ? hive.usd : null,
      hiveUpdatedAt: hive ? hive.updatedAt : null,
      convert,
      formatIn,
      describePrice,
      formatPrice: (raw) => describePrice(raw).text,
    };
  }, [currency, rates, ratesUpdatedAt, ratesLive, hive, setCurrency]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = () => {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used inside CurrencyProvider');
  return ctx;
};

import React, { createContext, useContext, useState, useEffect } from 'react';

export type CurrencyCode = 'USD' | 'NGN' | 'GBP' | 'EUR' | 'KES' | 'GHS' | 'ZAR';

export interface CurrencyConfig {
  code: CurrencyCode;
  name: string;
  symbol: string;
  flag: string;
  region: string;
  rate: number; // Conversion rate relative to 1 USD
  format: (amount: number) => string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    flag: '🇺🇸',
    region: 'Global',
    rate: 1,
    format: (amt) => `$${Math.round(amt).toLocaleString('en-US')}`,
  },
  NGN: {
    code: 'NGN',
    name: 'Nigerian Naira',
    symbol: '₦',
    flag: '🇳🇬',
    region: 'Nigeria (West Africa)',
    rate: 1550,
    format: (amt) => `₦${Math.round(amt).toLocaleString('en-NG')}`,
  },
  GBP: {
    code: 'GBP',
    name: 'British Pound',
    symbol: '£',
    flag: '🇬🇧',
    region: 'United Kingdom',
    rate: 0.79,
    format: (amt) => `£${(Math.round(amt * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
  },
  EUR: {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    flag: '🇪🇺',
    region: 'European Union',
    rate: 0.92,
    format: (amt) => `€${Math.round(amt).toLocaleString('de-DE')}`,
  },
  KES: {
    code: 'KES',
    name: 'Kenyan Shilling',
    symbol: 'KSh ',
    flag: '🇰🇪',
    region: 'Kenya (East Africa)',
    rate: 129,
    format: (amt) => `KSh ${Math.round(amt).toLocaleString('en-KE')}`,
  },
  GHS: {
    code: 'GHS',
    name: 'Ghanaian Cedi',
    symbol: 'GH₵ ',
    flag: '🇬🇭',
    region: 'Ghana (West Africa)',
    rate: 15.6,
    format: (amt) => `GH₵ ${Math.round(amt).toLocaleString('en-GH')}`,
  },
  ZAR: {
    code: 'ZAR',
    name: 'South African Rand',
    symbol: 'R ',
    flag: '🇿🇦',
    region: 'South Africa',
    rate: 18.2,
    format: (amt) => `R ${Math.round(amt).toLocaleString('en-ZA')}`,
  },
};

/**
 * Extracts numeric value from a price string (e.g., "$1,850" -> 1850)
 * and formats it according to the target currency.
 */
export function convertPrice(rawPrice: string | undefined | null, targetCurrency: CurrencyCode): string {
  if (!rawPrice) return '';
  
  // Extract number
  const cleanNumberStr = rawPrice.replace(/[^0-9.]/g, '');
  const numericVal = parseFloat(cleanNumberStr);

  if (isNaN(numericVal) || numericVal <= 0) {
    return rawPrice;
  }

  const targetConfig = CURRENCIES[targetCurrency] || CURRENCIES.USD;
  const converted = numericVal * targetConfig.rate;

  return targetConfig.format(converted);
}

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (rawPrice: string | undefined | null) => string;
  activeConfig: CurrencyConfig;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: 'USD',
  setCurrency: () => {},
  formatPrice: (raw) => raw || '',
  activeConfig: CURRENCIES.USD,
});

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('agenthq_currency') as CurrencyCode;
      if (saved && CURRENCIES[saved]) {
        setCurrencyState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      localStorage.setItem('agenthq_currency', code);
    } catch {
      // ignore
    }
  };

  const formatPrice = (rawPrice: string | undefined | null) => {
    return convertPrice(rawPrice, currency);
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        formatPrice,
        activeConfig: CURRENCIES[currency] || CURRENCIES.USD,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);

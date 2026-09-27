export interface CountryCode {
  code: string;   // dial code, e.g. "+234"
  label: string;  // display name
  flag: string;   // emoji flag
}

// Curated, not exhaustive — ordered with West/African markets first to match AgentsHQ's
// primary audience, then other common regions.
export const COUNTRY_CODES: CountryCode[] = [
  { code: '+234', label: 'Nigeria', flag: '🇳🇬' },
  { code: '+233', label: 'Ghana', flag: '🇬🇭' },
  { code: '+254', label: 'Kenya', flag: '🇰🇪' },
  { code: '+27', label: 'South Africa', flag: '🇿🇦' },
  { code: '+256', label: 'Uganda', flag: '🇺🇬' },
  { code: '+255', label: 'Tanzania', flag: '🇹🇿' },
  { code: '+220', label: 'Gambia', flag: '🇬🇲' },
  { code: '+221', label: 'Senegal', flag: '🇸🇳' },
  { code: '+225', label: "Côte d'Ivoire", flag: '🇨🇮' },
  { code: '+237', label: 'Cameroon', flag: '🇨🇲' },
  { code: '+1', label: 'US / Canada', flag: '🇺🇸' },
  { code: '+44', label: 'United Kingdom', flag: '🇬🇧' },
  { code: '+91', label: 'India', flag: '🇮🇳' },
  { code: '+971', label: 'UAE', flag: '🇦🇪' },
  { code: '+61', label: 'Australia', flag: '🇦🇺' },
];

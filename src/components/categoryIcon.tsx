import React from 'react';
import { Sparkles, Scissors, Store, Home, Wrench, Cpu, Tag, UtensilsCrossed, Building2 } from 'lucide-react';

// One icon per listing category (custom categories get a tag).
export function categoryIcon(catId: string, className = 'w-3.5 h-3.5'): React.ReactNode {
  switch (catId) {
    case 'all':
      return <Sparkles className={className} />;
    case 'foodies':
      return <UtensilsCrossed className={className} />;
    case 'shops':
      return <Store className={className} />;
    case 'property':
      return <Home className={className} />;
    case 'realestate':
      return <Building2 className={className} />;
    case 'barbers':
      return <Scissors className={className} />;
    case 'services':
      return <Wrench className={className} />;
    case 'solutions':
      return <Cpu className={className} />;
    default:
      return <Tag className={className} />;
  }
}

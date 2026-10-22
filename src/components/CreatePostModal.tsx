import React, { useState, useRef, useEffect } from 'react';
import { 
  X as CloseIcon, 
  Plus, 
  Image as ImageIcon, 
  Sparkles, 
  Tag, 
  Check, 
  Upload, 
  CheckCircle,
  HelpCircle,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Category, CategoryItem, ListingPost, PosterProfile } from '../types';
import { resolveCategory } from '../data/categories';
import { categoryIcon } from './categoryIcon';
import { uploadImage, NewListingInput } from '../lib/api';
import { useCurrency, formatMoney, CurrencyCode, parsePrice, isCurrencyCode, LISTING_CURRENCIES } from '../utils/currency';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: PosterProfile;
  // Publishes to the server; resolves once the listing is live (or with an error).
  onPublish: (input: NewListingInput) => Promise<{ ok: boolean; error?: string }>;
  categories: CategoryItem[];
  onAddCategory: (newCategory: CategoryItem) => void;
  // When set, the form opens filled in with this listing and saves changes to it.
  editingPost?: ListingPost | null;
}


// "250000" / "250,000" / "1,250.50" → number (0 if not a valid amount).
function parseAmount(text: string): number {
  const n = parseFloat(text.replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Adds thousands separators as you type, keeping up to 2 decimal places.
function formatTyping(text: string): string {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  const decimals = rest.join('').slice(0, 2);
  const withCommas = whole.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return cleaned.includes('.') ? `${withCommas}.${decimals}` : withCommas;
}

// One numbered card of the listing form. Defined outside the form so typing never remounts it.
const Step: React.FC<{ n: number; title: string; hint?: string; children: React.ReactNode; aside?: React.ReactNode }> = ({ n, title, hint, children, aside }) => (
  <section className="post-step rise-in rounded-[24px] bg-white ring-1 ring-[var(--hairline)] p-4 sm:p-5" style={{ animationDelay: `${n * 60}ms` }}>
    <div className="flex items-start justify-between gap-3 mb-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="w-7 h-7 rounded-full bg-[#e11d2e] text-white text-[12px] font-bold flex items-center justify-center shrink-0">{n}</span>
        <div className="min-w-0">
          <h4 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-900 leading-7">{title}</h4>
          {hint && <p className="text-[12px] text-slate-500 -mt-0.5">{hint}</p>}
        </div>
      </div>
      {aside}
    </div>
    {children}
  </section>
);

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onPublish,
  categories,
  onAddCategory,
  editingPost,
}) => {
  const editing = editingPost || null;
  // The price the listing was saved with (amount + currency), for pre-filling the form.
  const savedPrice = editing
    ? editing.priceAmount && isCurrencyCode(editing.priceCurrency)
      ? { amount: editing.priceAmount, currency: editing.priceCurrency }
      : parsePrice(editing.price)
    : null;
  const [title, setTitle] = useState(editing?.title || '');
  const [selectedCatId, setSelectedCatId] = useState<string>(editing?.category || 'shops');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [isCustomCategoryMode, setIsCustomCategoryMode] = useState(false);
  const [type, setType] = useState<'Rent' | 'Let' | 'Hire' | 'Buy' | 'Solution'>(editing?.type || 'Let');
  const { currency: viewerCurrency, currencies, convert, ratesLive } = useCurrency();
  const [price, setPrice] = useState(savedPrice ? formatTyping(String(savedPrice.amount)) : '');
  const [priceCurrency, setPriceCurrency] = useState<CurrencyCode>(savedPrice?.currency || (viewerCurrency === 'HIVE' ? 'NGN' : viewerCurrency));
  const [pricePeriod, setPricePeriod] = useState(editing ? editing.pricePeriod || '' : '/month');
  const [location, setLocation] = useState(editing?.location || currentUser.location || '');
  const [neighborhood, setNeighborhood] = useState(editing?.neighborhood || '');
  // Photos on the listing: already-uploaded ones (their https URLs, when editing) and local
  // previews (data: URLs) of new picks, which are uploaded when you save.
  const [selectedImages, setSelectedImages] = useState<string[]>(editing?.images || []);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState('');
  const [publishError, setPublishError] = useState('');
  const MAX_IMAGES = 8;
  const [description, setDescription] = useState(editing?.description || '');
  const [featuresInput, setFeaturesInput] = useState((editing?.features || []).join(', '));
  const [affiliateCommission, setAffiliateCommission] = useState(editing?.affiliateCommission || ''); // optional note
  const [commissionAmount, setCommissionAmount] = useState(
    editing?.affiliateCommissionAmount ? formatTyping(String(editing.affiliateCommissionAmount)) : ''
  );
  const [commissionCurrency, setCommissionCurrency] = useState<'NGN' | 'USD'>(editing?.affiliateCommissionCurrency || 'NGN');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (formRef.current) {
        formRef.current.scrollTop = 0;
      }
      const backdrop = document.getElementById('create-post-modal-backdrop');
      if (backdrop) backdrop.scrollTop = 0;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Real-time evaluation of custom category input
  const resolvedCategoryResult = customCategoryInput.trim() 
    ? resolveCategory(customCategoryInput, categories)
    : null;

  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = MAX_IMAGES - selectedImages.length;
    const filesToAdd = files.slice(0, Math.max(0, remainingSlots));

    filesToAdd.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setSelectedImages((prev) => (prev.length >= MAX_IMAGES ? prev : [...prev, reader.result as string]));
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price.trim() || isPublishing) return;
    const priceAmount = parseAmount(price);
    if (!(priceAmount > 0)) {
      setPublishError('Enter a valid price.');
      return;
    }
    const commission = parseAmount(commissionAmount);
    if (commissionAmount.trim() && !(commission > 0)) {
      setPublishError('Enter a valid commission amount, or leave it empty.');
      return;
    }
    setPublishError('');
    if (selectedImages.length === 0) {
      setPublishError('Add at least one real photo of your listing.');
      return;
    }
    if (!location.trim()) {
      setPublishError('Enter the location of your listing.');
      return;
    }

    let finalCategory: Category = selectedCatId;
    let categoryLabel: string | undefined = categories.find((c) => c.id === selectedCatId)?.label;
    if (isCustomCategoryMode && customCategoryInput.trim()) {
      const resolution = resolveCategory(customCategoryInput, categories);
      if (resolution.isNew) onAddCategory(resolution.category);
      finalCategory = resolution.category.id;
      categoryLabel = resolution.category.label;
    }

    const featuresList = featuresInput
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);


    setIsPublishing(true);
    try {
      // Upload the new photos first (each is resized in the browser before upload); photos
      // already on the listing are kept as they are.
      const imageUrls: string[] = [];
      const toUpload = selectedImages.filter((img) => img.startsWith('data:')).length;
      let uploaded = 0;
      for (let i = 0; i < selectedImages.length; i++) {
        if (!selectedImages[i].startsWith('data:')) {
          imageUrls.push(selectedImages[i]);
          continue;
        }
        uploaded += 1;
        setPublishStatus(`Uploading photo ${uploaded} of ${toUpload}...`);
        const upload = await uploadImage(selectedImages[i]);
        if (!upload.ok || !upload.url) {
          setPublishError(upload.error || `Photo ${i + 1} could not be uploaded.`);
          return;
        }
        imageUrls.push(upload.url);
      }

      setPublishStatus(editing ? 'Saving changes...' : 'Publishing...');
      const result = await onPublish({
        title: title.trim(),
        category: finalCategory,
        categoryLabel,
        type,
        price: `${priceCurrency} ${priceAmount}`,
        priceAmount,
        priceCurrency,
        pricePeriod: pricePeriod || undefined,
        location: location.trim(),
        neighborhood: neighborhood.trim(),
        images: imageUrls,
        description: description.trim(),
        features: featuresList,
        availability: editing?.availability || 'Available Now',
        affiliateCommission: affiliateCommission.trim() || undefined,
        affiliateCommissionAmount: commission > 0 ? commission : undefined,
        affiliateCommissionCurrency: commission > 0 ? commissionCurrency : undefined,
      });
      if (!result.ok) {
        setPublishError(result.error || (editing ? 'Could not save your changes.' : 'Could not publish your listing.'));
        return;
      }

      setTitle('');
      setPrice('');
      setDescription('');
      setFeaturesInput('');
      setSelectedImages([]);
      setAffiliateCommission('');
      setCommissionAmount('');
      onClose();
    } finally {
      setIsPublishing(false);
      setPublishStatus('');
    }
  };

  const selectableCategories = categories.filter((c) => c.id !== 'all');

  // Choosing a category also picks the usual listing type and price period for it.
  const pickCategory = (cat: string) => {
    setSelectedCatId(cat);
    if (cat === 'shops') {
      setType('Let');
      setPricePeriod('/month');
    } else if (cat === 'property') {
      setType('Rent');
      setPricePeriod('/month');
    } else if (cat === 'barbers') {
      setType('Hire');
      setPricePeriod('/session');
    } else if (cat === 'services') {
      setType('Hire');
      setPricePeriod('/hour');
    } else if (cat === 'realestate') {
      setType('Buy');
      setPricePeriod('');
    } else if (cat === 'solutions') {
      setType('Solution');
      setPricePeriod('/day');
    }
  };


  return (
    <div 
      id="create-post-modal-backdrop"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="create-post-dialog"
        className="detail-sheet relative w-full sm:max-w-2xl md:max-w-3xl rounded-t-[30px] sm:rounded-[32px] overflow-hidden mt-auto sm:my-auto max-h-[94dvh] flex flex-col animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <span aria-hidden="true" className="sm:hidden absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-slate-300" />
        <div className="px-4 sm:px-6 pt-5 pb-4 border-b border-[var(--hairline)] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
              {editing ? 'Edit listing' : 'New listing'}
            </span>
            <h3 className="font-display text-[26px] sm:text-[32px] text-[var(--ink)] mt-0.5">{editing ? 'Update your listing.' : 'List something.'}</h3>
            <p className="text-[12.5px] text-slate-500 mt-1">
              {editing ? 'Changes show on AgentsHQ straight away.' : 'Shops, homes, land, barbers, services or equipment. It takes about a minute.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="hdr-icon w-10 h-10 shrink-0 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form id="create-post-form" ref={formRef} onSubmit={handleSubmit} className="p-3 sm:p-5 overflow-y-auto overscroll-contain space-y-3 flex-1">
          <Step n={1} title="What are you listing?" hint="Pick a category. The usual type and price period are filled in for you.">
            <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Quick category">
              {selectableCategories.filter((c) => !c.isCustom).map((c) => {
                const on = !isCustomCategoryMode && selectedCatId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setIsCustomCategoryMode(false);
                      pickCategory(c.id);
                    }}
                    className={`inline-flex items-center gap-1.5 h-9 pl-2 pr-3 rounded-full text-[12.5px] font-semibold transition-all duration-300 cursor-pointer ${
                      on ? 'bg-[#e11d2e] text-white shadow-[0_8px_18px_-10px_rgba(225,29,46,0.9)]' : 'bg-slate-900/[0.045] text-slate-700 hover:bg-slate-900/[0.08]'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center ${on ? 'bg-white/20' : 'bg-white text-brand-600'}`}>{categoryIcon(c.id, 'w-3 h-3')}</span>
                    {c.label}
                  </button>
                );
              })}
            </div>
          {/* Category Selection & Dynamic Creation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[12.5px] font-semibold text-slate-700">
                Category
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsCustomCategoryMode(!isCustomCategoryMode);
                  setCustomCategoryInput('');
                }}
                className="text-[12px] font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 cursor-pointer h-8 px-3 rounded-full bg-brand-500/10"
              >
                {isCustomCategoryMode ? (
                  <span>Choose from existing list</span>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Category</span>
                  </>
                )}
              </button>
            </div>

            {!isCustomCategoryMode ? (
              <div>
                <select
                  id="select-category"
                  value={selectedCatId}
                  onChange={(e) => pickCategory(e.target.value)}
                  className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                >
                  {selectableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} {c.isCustom ? '(Custom)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <input
                    id="input-new-category"
                    type="text"
                    required={isCustomCategoryMode}
                    value={customCategoryInput}
                    onChange={(e) => setCustomCategoryInput(e.target.value)}
                    placeholder="Enter category name (e.g. Photography, Gym & Fitness, Car Rentals)..."
                    className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>

                {/* Auto Channeling Feedback Message */}
                {resolvedCategoryResult && (
                  <div className={`p-2.5 rounded-xl text-xs font-medium flex items-center space-x-2 border glass-panel-subtle ${
                    resolvedCategoryResult.isNew 
                      ? 'text-amber-800 border-amber-300/80 bg-amber-50/70' 
                      : 'text-emerald-800 border-emerald-300/80 bg-emerald-50/70'
                  }`}>
                    {resolvedCategoryResult.isNew ? (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          <strong>New Category:</strong> &ldquo;{resolvedCategoryResult.category.label}&rdquo; will be created and added to the top filter pills!
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          <strong>Existing Category matched:</strong> Post will be channeled to <strong>{resolvedCategoryResult.category.label}</strong>!
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

            <div className="mt-3">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
                Post Type
              </label>
              <select
                id="select-post-type"
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="Let">Let (Commercial)</option>
                <option value="Rent">Rent (Apartment/Home)</option>
                <option value="Hire">Hire (Barber / Services)</option>
                <option value="Solution">Solution (Rental & Equipment)</option>
                <option value="Buy">Buy (Property Sale)</option>
              </select>
            </div>

            </div>
          </Step>

          <Step n={2} title="Price">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
                Price & Rate
              </label>
              <div className="flex space-x-2">
                <select
                  id="select-post-currency"
                  aria-label="Currency"
                  value={priceCurrency}
                  onChange={(e) => setPriceCurrency(e.target.value as CurrencyCode)}
                  className="w-[6.75rem] shrink-0 text-xs font-bold glass-input field rounded-2xl px-2 py-2 text-slate-900"
                >
                  {currencies.filter((c) => LISTING_CURRENCIES.includes(c.code)).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  id="input-post-price"
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="e.g. 250,000"
                  value={price}
                  onChange={(e) => setPrice(formatTyping(e.target.value))}
                  className="flex-1 min-w-0 text-xs font-bold glass-input field rounded-2xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <select
                  value={pricePeriod}
                  onChange={(e) => setPricePeriod(e.target.value)}
                  className="w-24 text-xs font-semibold glass-input field rounded-2xl px-2 py-2 text-slate-700"
                >
                  <option value="/month">/mo</option>
                  <option value="/year">/yr</option>
                  <option value="/session">/session</option>
                  <option value="/hour">/hr</option>
                  <option value="/day">/day</option>
                  <option value="">One-off</option>
                </select>
              </div>
              {parseAmount(price) > 0 && (
                <p id="price-conversion-preview" className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  <span className="font-bold text-slate-800">{formatMoney(parseAmount(price), priceCurrency)}</span>
                  {' ≈ '}
                  {(['NGN', 'USD', 'GBP', 'EUR'] as CurrencyCode[])
                    .filter((c) => c !== priceCurrency)
                    .slice(0, 3)
                    .map((c) => formatMoney(convert(parseAmount(price), priceCurrency, c), c))
                    .join(' · ')}
                  <span className="text-slate-400"> {ratesLive ? '(live rates)' : '(estimated rates)'}</span>
                </p>
              )}
            </div>
          </Step>

          <Step n={3} title="Title and place">
            <div className="space-y-3">
          {/* Title */}
          <div>
            <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
              Listing Title
            </label>
            <input
              id="input-post-title"
              type="text"
              required
              placeholder="e.g. Prime Corner Retail Shop on 5th Ave, 2-Bed Luxury Penthouse, Barber fade haircut..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          {/* Location & Neighborhood */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
                City / Region
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Lagos, Abuja"
                className="w-full text-xs glass-input field rounded-2xl px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
                Neighborhood / Address
              </label>
              <input
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g. Ikeja GRA, Allen Avenue"
                className="w-full text-xs glass-input field rounded-2xl px-3 py-2 text-slate-900"
              />
            </div>
          </div>

            </div>
          </Step>

          <Step n={4} title="Photos" hint="The first photo is the cover on your listing card.">
          {/* Image Selection / Gallery Upload */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[12.5px] font-semibold text-slate-700">
                Photos ({selectedImages.length}/{MAX_IMAGES})
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={selectedImages.length >= MAX_IMAGES}
                className="text-[12px] font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 cursor-pointer h-8 px-3 rounded-full bg-brand-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload From Gallery</span>
              </button>
            </div>
            

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleCustomImageUpload}
            />

            {/* Selected photos grid */}
            {selectedImages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {selectedImages.map((img, i) => (
                  <div
                    key={`${img.slice(0, 40)}-${i}`}
                    className="rise-in relative rounded-2xl overflow-hidden aspect-square bg-slate-900 shadow-sm group"
                  >
                    <img src={img} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                    {i === 0 && (
                      <span className="absolute top-1.5 left-1.5 bg-white text-slate-900 text-[10px] font-semibold px-2 py-0.5 rounded-full shadow">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      aria-label="Remove photo"
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                    >
                      <CloseIcon className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {selectedImages.length < MAX_IMAGES && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Add more photos"
                    className="aspect-square rounded-2xl border-2 border-dashed border-slate-300 hover:border-brand-400 text-slate-400 hover:text-brand-600 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="text-[11px] font-semibold">Add</span>
                  </button>
                )}
              </div>
            )}

            {selectedImages.length === 0 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group w-full rounded-[22px] border-2 border-dashed border-slate-300 hover:border-brand-400 py-9 flex flex-col items-center justify-center text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center mb-2 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105"><ImageIcon className="w-6 h-6" /></span>
                <span className="text-[13.5px] font-semibold">Add real photos of your listing</span>
                <span className="text-[10px] text-slate-400">JPG, PNG or WebP — at least one is required</span>
              </button>
            )}
          </div>

          </Step>

          <Step n={5} title="Details">
            <div className="space-y-3">
          {/* Key Features (comma separated) */}
          <div>
            <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
              Key Features / Highlights (comma separated)
            </label>
            <input
              type="text"
              value={featuresInput}
              onChange={(e) => setFeaturesInput(e.target.value)}
              placeholder="e.g. Glass storefront, High footfall, Air conditioning, Modern fittings"
              className="w-full text-xs glass-input field rounded-2xl px-3 py-2 text-slate-900"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">
              Description & Details
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write specifications, lease terms, haircut styles, equipment details, and viewing availability..."
              className="w-full text-xs glass-input field rounded-2xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

            </div>
          </Step>

          <Step n={6} title="Referral reward" hint="Optional. Pay anyone who brings you a buyer, tenant or client.">
          {/* Optional Affiliate Commission / Deal Bounty */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[12.5px] font-semibold text-slate-700">
                Commission
              </label>
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                Optional
              </span>
            </div>
            <p className="text-[12px] text-slate-500 mb-2 leading-relaxed">
              If you wish to pay an affiliate commission to anyone who brings you a buyer, tenant, or client for this product, add it here. When added, it will be clearly highlighted on your listing card in the feed!
            </p>
            <div className="flex gap-2">
              <div role="radiogroup" aria-label="Commission currency" className="flex p-1 rounded-full bg-slate-900/[0.05] shrink-0">
                {(['NGN', 'USD'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={commissionCurrency === c}
                    onClick={() => setCommissionCurrency(c)}
                    className={`px-3 rounded-full text-[12px] font-semibold cursor-pointer transition-all duration-300 ${
                      commissionCurrency === c ? 'bg-[#e11d2e] text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c === 'NGN' ? '₦ NGN' : '$ USD'}
                  </button>
                ))}
              </div>
              <input
                id="input-affiliate-commission-amount"
                type="text"
                inputMode="decimal"
                value={commissionAmount}
                onChange={(e) => setCommissionAmount(formatTyping(e.target.value))}
                placeholder={commissionCurrency === 'NGN' ? 'Amount, e.g. 50,000' : 'Amount, e.g. 50'}
                className="flex-1 min-w-0 text-xs font-bold glass-input field rounded-2xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
            <input
              id="input-affiliate-commission"
              type="text"
              value={affiliateCommission}
              onChange={(e) => setAffiliateCommission(e.target.value)}
              maxLength={80}
              placeholder="Note (optional), e.g. paid when the lease is signed"
              className="w-full mt-2 text-xs font-semibold glass-input field rounded-2xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
            {parseAmount(commissionAmount) > 0 && (
              <p id="commission-preview" className="mt-2 text-[12.5px] text-slate-700 font-medium">
                Promoters earn{' '}
                <span className="font-black text-emerald-700">{formatMoney(parseAmount(commissionAmount), commissionCurrency)}</span>{' '}
                (≈ {formatMoney(convert(parseAmount(commissionAmount), commissionCurrency, commissionCurrency === 'NGN' ? 'USD' : 'NGN'), commissionCurrency === 'NGN' ? 'USD' : 'NGN')})
                {' '}for bringing you a buyer, tenant or client.
              </p>
            )}
          </div>

          </Step>

          {publishError && (
            <div className="flex items-start space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{publishError}</span>
            </div>
          )}
        </form>
          <div className="detail-actions px-3 sm:px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-[var(--hairline)] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-full bg-white ring-1 ring-[var(--hairline)] text-[13px] font-semibold text-slate-700 hover:text-slate-950 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-submit-create-post"
              type="submit"
              form="create-post-form"
              disabled={isPublishing}
              className="glass-button-primary inline-flex items-center gap-1.5 h-11 px-6 rounded-full text-white text-[13.5px] font-semibold transition-all cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isPublishing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : editing ? (
                <Check className="w-4 h-4 stroke-[3]" />
              ) : (
                <Plus className="w-4 h-4 stroke-[3]" />
              )}
              <span>{isPublishing ? publishStatus || 'Saving...' : editing ? 'Save Changes' : 'Publish Post'}</span>
            </button>
          </div>
      </div>
    </div>
  );
};

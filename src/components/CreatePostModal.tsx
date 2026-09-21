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
  HelpCircle
} from 'lucide-react';
import { Category, CategoryItem, ListingPost, PosterProfile } from '../types';
import { resolveCategory } from '../data/categories';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: PosterProfile;
  onAddPost: (newPost: ListingPost) => void;
  categories: CategoryItem[];
  onAddCategory: (newCategory: CategoryItem) => void;
}

const PRESET_IMAGES = [
  { label: 'Shop / Retail', url: 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?w=800&auto=format&fit=crop&q=80' },
  { label: 'Apartment / Loft', url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&auto=format&fit=crop&q=80' },
  { label: 'Barber Studio', url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80' },
  { label: 'Skilled Service', url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&auto=format&fit=crop&q=80' },
  { label: 'Equipment & Rig', url: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800&auto=format&fit=crop&q=80' },
  { label: 'Modern House', url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80' },
];

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAddPost,
  categories,
  onAddCategory,
}) => {
  const [title, setTitle] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string>('shops');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [isCustomCategoryMode, setIsCustomCategoryMode] = useState(false);
  const [type, setType] = useState<'Rent' | 'Let' | 'Hire' | 'Buy' | 'Solution'>('Let');
  const [price, setPrice] = useState('');
  const [pricePeriod, setPricePeriod] = useState('/month');
  const [location, setLocation] = useState(currentUser.location || 'Metro Center');
  const [neighborhood, setNeighborhood] = useState('Central District');
  const [selectedImages, setSelectedImages] = useState<string[]>([PRESET_IMAGES[0].url]);
  const MAX_IMAGES = 8;
  const [description, setDescription] = useState('');
  const [featuresInput, setFeaturesInput] = useState('Prime Location, Verified, Immediate Availability');
  const [affiliateCommission, setAffiliateCommission] = useState('');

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

  const togglePresetImage = (url: string) => {
    setSelectedImages((prev) => {
      if (prev.includes(url)) {
        return prev.filter((img) => img !== url);
      }
      if (prev.length >= MAX_IMAGES) return prev;
      return [...prev, url];
    });
  };

  const removeImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price.trim()) return;

    let finalCategory: Category = selectedCatId;

    if (isCustomCategoryMode && customCategoryInput.trim()) {
      const resolution = resolveCategory(customCategoryInput, categories);
      if (resolution.isNew) {
        onAddCategory(resolution.category);
      }
      finalCategory = resolution.category.id;
    }

    const featuresList = featuresInput
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);

    const formattedPrice = price.startsWith('$') ? price : `$${price}`;

    const newPost: ListingPost = {
      id: `post-${Date.now()}`,
      title: title.trim(),
      category: finalCategory,
      type,
      price: formattedPrice,
      pricePeriod: pricePeriod || undefined,
      location: location.trim(),
      neighborhood: neighborhood.trim() || 'Central',
      images: selectedImages.length > 0 ? selectedImages : [PRESET_IMAGES[0].url],
      description: description.trim() || 'Contact poster directly for full inspection and specifications.',
      features: featuresList.length > 0 ? featuresList : ['Verified Listing', 'Contact for Details'],
      poster: currentUser,
      likesCount: 1,
      sharesCount: 0,
      createdAt: 'Just now',
      badge: 'New Listing',
      availability: 'Available Now',
      affiliateCommission: affiliateCommission.trim() || undefined,
    };

    onAddPost(newPost);
    setAffiliateCommission('');
    onClose();
  };

  const selectableCategories = categories.filter((c) => c.id !== 'all');

  return (
    <div 
      id="create-post-modal-backdrop"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="create-post-dialog"
        className="w-full sm:max-w-2xl md:max-w-3xl glass-panel rounded-t-3xl sm:rounded-3xl shadow-2xl border border-white/70 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-250"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/50 flex items-center justify-between bg-gradient-to-r from-red-500/10 via-white/40 to-transparent">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-600 glass-pill border border-red-200/60 px-2 py-0.5 rounded-md">
              AgentHQ Publisher
            </span>
            <h3 className="font-black text-base sm:text-lg text-slate-900 mt-0.5">Post a New Listing or Service</h3>
            <p className="text-[11px] sm:text-xs text-slate-600">
              Let shops, rent homes, offer barber services or solutions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-full glass-button transition-colors cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form ref={formRef} onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* Category Selection & Dynamic Creation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-red-600 uppercase tracking-wider">
                Category
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsCustomCategoryMode(!isCustomCategoryMode);
                  setCustomCategoryInput('');
                }}
                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center space-x-1 cursor-pointer glass-pill px-2.5 py-1"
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
                  onChange={(e) => {
                    const cat = e.target.value;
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
                    } else if (cat === 'solutions') {
                      setType('Solution');
                      setPricePeriod('/day');
                    }
                  }}
                  className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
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
                    className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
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

          {/* Action Type & Pricing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
                Post Type
              </label>
              <select
                id="select-post-type"
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              >
                <option value="Let">Let (Commercial)</option>
                <option value="Rent">Rent (Apartment/Home)</option>
                <option value="Hire">Hire (Barber / Services)</option>
                <option value="Solution">Solution (Rental & Equipment)</option>
                <option value="Buy">Buy (Property Sale)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
                Price & Rate
              </label>
              <div className="flex space-x-2">
                <input
                  id="input-post-price"
                  type="text"
                  required
                  placeholder="$1,200"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="flex-1 text-xs font-bold glass-input rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
                <select
                  value={pricePeriod}
                  onChange={(e) => setPricePeriod(e.target.value)}
                  className="w-24 text-xs font-semibold glass-input rounded-xl px-2 py-2 text-slate-700"
                >
                  <option value="/month">/mo</option>
                  <option value="/year">/yr</option>
                  <option value="/session">/session</option>
                  <option value="/hour">/hr</option>
                  <option value="/day">/day</option>
                  <option value="">One-off</option>
                </select>
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
              Listing Title
            </label>
            <input
              id="input-post-title"
              type="text"
              required
              placeholder="e.g. Prime Corner Retail Shop on 5th Ave, 2-Bed Luxury Penthouse, Barber fade haircut..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          {/* Location & Neighborhood */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
                City / Region
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full text-xs glass-input rounded-xl px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
                Neighborhood / Address
              </label>
              <input
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full text-xs glass-input rounded-xl px-3 py-2 text-slate-900"
              />
            </div>
          </div>

          {/* Image Selection / Gallery Upload */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-red-600 uppercase tracking-wider">
                Photos ({selectedImages.length}/{MAX_IMAGES})
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={selectedImages.length >= MAX_IMAGES}
                className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center space-x-1 cursor-pointer glass-pill px-2.5 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload From Gallery</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mb-2">
              Add up to {MAX_IMAGES} photos. The first photo is used as the cover image on your listing card.
            </p>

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
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-2.5">
                {selectedImages.map((img, i) => (
                  <div
                    key={`${img.slice(0, 40)}-${i}`}
                    className="relative rounded-xl overflow-hidden aspect-square bg-slate-900 border border-white/40 shadow-sm group"
                  >
                    <img src={img} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                    {i === 0 && (
                      <span className="absolute top-1 left-1 bg-red-600 text-white text-[9px] font-black px-1.5 py-0.3 rounded-md shadow-xs">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                    >
                      <CloseIcon className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Presets — tap to add/remove from your selection */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {PRESET_IMAGES.map((img, i) => {
                const isSelected = selectedImages.includes(img.url);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => togglePresetImage(img.url)}
                    disabled={!isSelected && selectedImages.length >= MAX_IMAGES}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all aspect-video cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                      isSelected ? 'border-red-600 scale-98 shadow-sm ring-2 ring-red-400/40' : 'border-white/40 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                    {isSelected && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Key Features (comma separated) */}
          <div>
            <label className="block text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
              Key Features / Highlights (comma separated)
            </label>
            <input
              type="text"
              value={featuresInput}
              onChange={(e) => setFeaturesInput(e.target.value)}
              placeholder="e.g. Glass storefront, High footfall, Air conditioning, Modern fittings"
              className="w-full text-xs glass-input rounded-xl px-3 py-2 text-slate-900"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-red-600 uppercase tracking-wider mb-1">
              Description & Details
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write specifications, lease terms, haircut styles, equipment details, and viewing availability..."
              className="w-full text-xs glass-input rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          {/* Optional Affiliate Commission / Deal Bounty */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-black text-amber-700 uppercase tracking-wider">
                Affiliate Commission / Bounty (Optional)
              </label>
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                Optional
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mb-2 leading-relaxed">
              If you wish to pay an affiliate commission to anyone who brings you a buyer, tenant, or client for this product, add it here. When added, it will be clearly highlighted on your listing card in the feed!
            </p>
            <input
              id="input-affiliate-commission"
              type="text"
              value={affiliateCommission}
              onChange={(e) => setAffiliateCommission(e.target.value)}
              placeholder="e.g. ₦50,000, 5% of lease, ₦10,000 finder's fee..."
              className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-white/50 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="glass-button px-4 py-2 rounded-xl text-xs font-bold text-slate-700 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-submit-create-post"
              type="submit"
              className="glass-button-primary inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-md transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Publish Post</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

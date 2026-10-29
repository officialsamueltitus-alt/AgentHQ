import React, { useState } from 'react';
import { 
  X as CloseIcon, 
  ShoppingBag, 
  Calendar, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  ShieldCheck, 
  MessageCircle, 
  Phone, 
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';
import { ListingPost, PosterProfile } from '../types';
import { useCurrency } from '../utils/currency';

interface BuyBookingModalProps {
  post: ListingPost;
  isOpen: boolean;
  onClose: () => void;
  currentUser?: PosterProfile;
  // Saves the booking on the server; resolves with its reference number.
  onConfirmBooking: (bookingData: {
    name: string;
    phone: string;
    email: string;
    date: string;
    timeSlot: string;
    bookingType: string;
    notes: string;
  }) => Promise<{ ok: boolean; reference?: string; error?: string }>;
}

export const BuyBookingModal: React.FC<BuyBookingModalProps> = ({
  post,
  isOpen,
  onClose,
  currentUser,
  onConfirmBooking,
}) => {
  const { formatPrice } = useCurrency();
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.socials?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [submitError, setSubmitError] = useState('');
  const [bookingDate, setBookingDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [timeSlot, setTimeSlot] = useState('Morning (10:00 AM - 12:00 PM)');
  const [bookingType, setBookingType] = useState(() => {
    if (post.category === 'barbers' || post.category === 'services') return 'Service Appointment';
    if (post.type === 'Let') return 'Commercial Inspection & Lease Inquiry';
    return 'Property Viewing & Rental Booking';
  });
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [bookingRefId, setBookingRefId] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError('');
    setIsSubmitting(true);
    const result = await onConfirmBooking({
      name: name || '',
      phone: phone || '',
      email: email || '',
      date: bookingDate,
      timeSlot,
      bookingType,
      notes,
    });
    setIsSubmitting(false);
    if (!result.ok) {
      setSubmitError(result.error || 'Could not place this booking. Please try again.');
      return;
    }
    setBookingRefId(result.reference || '');
    setIsSuccess(true);
  };

  // The owner's own WhatsApp/phone from their profile — no link if they haven't added one.
  const posterPhoneDigits = (post.poster.socials?.whatsapp || post.poster.socials?.phone || '').replace(/[^0-9]/g, '');

  const getWhatsAppBookingLink = () => {
    const message = encodeURIComponent(
      `Hi ${post.poster.name}, I would like to book/order "${post.title}" (${formatPrice(post.price)}${post.pricePeriod}) on AgentsHQ!\n\n` +
      `📅 Preferred Date: ${bookingDate}\n` +
      `⏰ Time Slot: ${timeSlot}\n` +
      `👤 Client: ${name || 'Customer'} (${phone || 'No phone provided'})\n` +
      `📋 Intent: ${bookingType}\n` +
      (notes ? `📝 Notes: ${notes}\n` : '') +
      `\nPlease confirm availability!`
    );
    return `https://wa.me/${posterPhoneDigits}?text=${message}`;
  };

  return (
    <div 
      id="buy-booking-modal-backdrop"
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-slate-950/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        id="buy-booking-dialog"
        className="w-full sm:max-w-lg max-h-[92dvh] detail-sheet rounded-t-[30px] sm:rounded-[30px] overflow-hidden flex flex-col mt-auto sm:my-auto animate-in slide-in-from-bottom-10 sm:slide-in-from-bottom-4 sm:zoom-in-95 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[var(--hairline)] flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-[18px] h-[18px]" />
            </div>
            <div>
              <span className="text-[12px] font-semibold text-slate-500">Booking or request</span>
              <h3 className="font-semibold tracking-[-0.02em] text-[17px] sm:text-[19px] text-slate-900">
                {isSuccess ? 'Booking Confirmed!' : 'Book or Reserve Listing'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="hdr-icon w-10 h-10 rounded-full bg-white ring-1 ring-slate-900/[0.07] text-slate-600 hover:text-slate-900 hover:rotate-90 flex items-center justify-center transition-all duration-500 cursor-pointer shrink-0"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 overscroll-contain">
          {isSuccess ? (
            /* Confirmation State */
            <div className="space-y-5 text-center py-2">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto border-2 border-emerald-300 shadow-sm animate-in zoom-in-75 duration-300">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <span className="text-[11px] font-mono font-black text-emerald-800 bg-emerald-100/80 px-3 py-1 rounded-full border border-emerald-300">
                  Ref: {bookingRefId}
                </span>
                <h4 className="text-xl font-black text-slate-900 mt-2">
                  Booking Request Sent!
                </h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1">
                  Your reservation request for <strong>{post.title}</strong> has been logged. {post.poster.name} has been notified.
                </p>
              </div>

              {/* Product Card Summary */}
              <div className="p-3.5 rounded-2xl glass-card border border-white/60 text-left flex items-center space-x-3">
                <img
                  src={post.images[0]}
                  alt={post.title}
                  className="w-16 h-14 rounded-xl object-cover shrink-0 border border-white/40"
                />
                <div className="min-w-0 flex-1">
                  <h5 className="text-xs font-bold text-slate-900 truncate">{post.title}</h5>
                  <div className="text-xs font-black text-brand-600 mt-0.5">
                    {formatPrice(post.price)}{post.pricePeriod}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center space-x-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{post.location}, {post.neighborhood}</span>
                  </div>
                </div>
              </div>

              {/* Actions to reach out directly */}
              <div className="space-y-2 pt-2">
                {posterPhoneDigits && (
                <a
                  href={getWhatsAppBookingLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition-all flex items-center justify-center space-x-2 shadow-md cursor-pointer active:scale-98"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Booking to Agent on WhatsApp</span>
                </a>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl glass-button text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  Return to Listing
                </button>
              </div>
            </div>
          ) : (
            /* Booking Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Product Preview Snippet */}
              <div className="p-3 rounded-2xl glass-panel-subtle border border-white/60 flex items-center space-x-3">
                <img
                  src={post.images[0]}
                  alt={post.title}
                  className="w-16 h-14 rounded-xl object-cover shrink-0 border border-white/40"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-brand-100 text-brand-700">
                      {post.type}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      by {post.poster.name}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 truncate mt-0.5">{post.title}</h4>
                  <div className="text-xs font-black text-brand-600 mt-0.5">
                    {formatPrice(post.price)}{post.pricePeriod}
                  </div>
                </div>
              </div>

              {/* Intent / Booking Type Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Booking Purpose</label>
                <select
                  value={bookingType}
                  onChange={(e) => setBookingType(e.target.value)}
                  className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="Property Viewing & Rental Booking">Schedule Property Viewing & Inspection</option>
                  <option value="Commercial Inspection & Lease Inquiry">Commercial Inspection & Lease Application</option>
                  <option value="Direct Purchase / Reserve Unit">Direct Purchase & Reservation Deposit</option>
                  <option value="Service Appointment">Book Barber or Pro Service Session</option>
                  <option value="General Inquiry & Quote">General Pricing & Availability Inquiry</option>
                </select>
              </div>

              {/* Preferred Date and Time Slot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>Preferred Date</span>
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Time Window</span>
                  </label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  >
                    <option value="Morning (10:00 AM - 12:00 PM)">Morning (10 AM - 12 PM)</option>
                    <option value="Afternoon (1:00 PM - 4:00 PM)">Afternoon (1 PM - 4 PM)</option>
                    <option value="Evening (5:00 PM - 7:00 PM)">Evening (5 PM - 7 PM)</option>
                    <option value="Flexible / Contact to Arrange">Flexible / Any Time</option>
                  </select>
                </div>
              </div>

              {/* Buyer Contact Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Your Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    placeholder="+234 801 234 5678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full text-xs font-semibold glass-input field rounded-2xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              </div>

              {/* Special Notes / Requests */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Special Notes or Requirements (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Move-in timeline, business type for shop lease, number of occupants..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs glass-input field rounded-2xl p-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              {/* Trust Badge */}
              <div className="p-2.5 rounded-xl glass-card border border-white/60 flex items-center space-x-2 text-[11px] text-slate-600">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Zero upfront commission fees. You pay directly with verified inspection.</span>
              </div>

              {submitError && (
                <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{submitError}</p>
              )}

              {/* Footer Buttons */}
              <div className="pt-2 border-t border-white/50 flex flex-col sm:flex-row items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl glass-button text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-97 text-white text-xs font-black shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isSubmitting ? 'Confirming...' : 'Confirm Booking & Reserve'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

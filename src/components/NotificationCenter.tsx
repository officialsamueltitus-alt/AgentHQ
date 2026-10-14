import React, { useState } from 'react';
import { 
  Bell, 
  X, 
  CheckCheck, 
  ShoppingBag, 
  Users, 
  Award, 
  Check,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Info
} from 'lucide-react';
import { AppNotification } from '../types';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkAllAsRead: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onSelectNotification?: (notif: AppNotification) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllAsRead,
  onMarkNotificationRead,
  onSelectNotification,
}) => {
  // State for popout full details modal
  const [selectedDetailNotif, setSelectedDetailNotif] = useState<AppNotification | null>(null);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleItemClick = (notif: AppNotification) => {
    if (!notif.read && onMarkNotificationRead) {
      onMarkNotificationRead(notif.id);
    }
    setSelectedDetailNotif(notif);
    onSelectNotification?.(notif);
  };

  const getTypeIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'lead':
        return <ShoppingBag className="w-4 h-4 text-white" />;
      case 'tier_upgrade':
        return <Award className="w-4 h-4 text-white" />;
      case 'inquiry':
        return <Users className="w-4 h-4 text-white" />;
      default:
        return <Bell className="w-4 h-4 text-white" />;
    }
  };

  const getTypeBg = (type: AppNotification['type']) => {
    switch (type) {
      case 'lead':
        return 'bg-emerald-600';
      case 'tier_upgrade':
        return 'bg-amber-500';
      case 'inquiry':
        return 'bg-indigo-600';
      default:
        return 'bg-brand-600';
    }
  };

  const getTypeLabel = (type: AppNotification['type']) => {
    switch (type) {
      case 'lead':
        return 'Order / Booking';
      case 'tier_upgrade':
        return 'Tier Promotion';
      case 'inquiry':
        return 'Client Inquiry';
      default:
        return 'Notification';
    }
  };

  return (
    <>
      {/* 1. Main Notifications Dropdown Panel */}
      <div 
        id="notification-center-backdrop"
        className="fixed inset-0 z-50 flex items-start justify-center sm:justify-end p-2 sm:p-4 bg-slate-950/40 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      >
        <div 
          id="notification-center-panel"
          className="w-full max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col mt-14 sm:mt-16 mr-0 sm:mr-2 max-h-[82dvh] sm:max-h-[85vh] animate-in slide-in-from-top-4 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/90">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-sm text-slate-900 flex items-center space-x-1.5 truncate">
                  <span>Alerts & Activity</span>
                  {unreadCount > 0 ? (
                    <span className="text-[10px] font-black bg-brand-600 text-white px-1.5 py-0.2 rounded-full shrink-0">
                      {unreadCount} new
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-400">
                      All caught up
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-slate-500 truncate">Tap any alert to view full details</p>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 shrink-0 ml-2">
              {unreadCount > 0 && (
                <button
                  id="btn-mark-all-read"
                  type="button"
                  onClick={onMarkAllAsRead}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Seen all</span>
                </button>
              )}
              <button
                id="btn-close-notifications"
                type="button"
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="Close alerts panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notifications Briefing List */}
          <div className="overflow-y-auto flex-1 divide-y divide-slate-100 p-2 sm:p-3 space-y-1.5">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-1" />
                <p className="text-xs font-semibold">No alerts yet</p>
                <p className="text-[11px] mt-1">When partners refer clients or engage with your listings, you will see alerts here.</p>
              </div>
            ) : (
              notifications.map((notif) => {
                const isUnread = !notif.read;
                return (
                  <div
                    key={notif.id}
                    id={`notif-item-${notif.id}`}
                    onClick={() => handleItemClick(notif)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer group flex items-center justify-between gap-3 ${
                      isUnread 
                        ? 'bg-amber-50/70 border-amber-200/90 shadow-2xs hover:bg-amber-50' 
                        : 'bg-white border-slate-100 hover:bg-slate-50 opacity-90'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                      {/* Category Icon */}
                      <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center ${getTypeBg(notif.type)} shadow-xs`}>
                        {getTypeIcon(notif.type)}
                      </div>

                      {/* Briefing Text (Compact view as requested) */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {notif.title}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">
                            {notif.timestamp}
                          </span>
                        </div>

                        {/* 1-line briefing of the notification content */}
                        <p className="text-[11px] text-slate-600 truncate mt-0.5">
                          {notif.message}
                        </p>
                      </div>
                    </div>

                    {/* Right Action Indicator */}
                    <div className="flex items-center space-x-1 shrink-0 text-slate-400 group-hover:text-brand-600 transition-colors">
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 mr-1" />
                      )}
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Note */}
          <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
            <p className="text-[10px] text-slate-400">
              Click any notification to pop out full details & transaction logs.
            </p>
          </div>
        </div>
      </div>

      {/* 2. POPOUT FULL DETAILS MODAL */}
      {selectedDetailNotif && (
        <div 
          id="notification-detail-popout-backdrop"
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setSelectedDetailNotif(null)}
        >
          <div 
            id="notification-detail-popout-dialog"
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[88dvh] flex flex-col animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Popout Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${getTypeBg(selectedDetailNotif.type)} shadow-xs`}>
                  {getTypeIcon(selectedDetailNotif.type)}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    {getTypeLabel(selectedDetailNotif.type)}
                  </span>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {selectedDetailNotif.timestamp}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDetailNotif(null)}
                className="w-8 h-8 rounded-full bg-slate-200/70 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Popout Body: Full details & writeup */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                  {selectedDetailNotif.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mt-2 whitespace-pre-line">
                  {selectedDetailNotif.message}
                </p>
              </div>

              {/* Specific metadata breakdown cards */}
              {(selectedDetailNotif.referrerName || selectedDetailNotif.productTitle || selectedDetailNotif.amount) && (
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Accredited Transaction Breakdown
                  </span>

                  {selectedDetailNotif.referrerName && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Customer / Client:</span>
                      <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                        {selectedDetailNotif.referrerName}
                      </span>
                    </div>
                  )}

                  {selectedDetailNotif.productTitle && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium shrink-0">Listing Item:</span>
                      <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200 truncate">
                        {selectedDetailNotif.productTitle}
                      </span>
                    </div>
                  )}

                  {selectedDetailNotif.amount && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Earnings Credit:</span>
                      <span className="font-black text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-md">
                        {selectedDetailNotif.amount}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Status Note */}
              <div className="flex items-center space-x-1.5 text-xs text-emerald-700 font-bold bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Marked as viewed in your activity logbook</span>
              </div>
            </div>

            {/* Popout Footer */}
            <div className="p-3.5 sm:p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDetailNotif(null)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer text-center"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

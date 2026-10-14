import React from 'react';
import { X, Mail, Bell } from 'lucide-react';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  emailNotificationsEnabled: boolean;
  onToggleEmailNotifications: (enabled: boolean) => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose,
  emailNotificationsEnabled,
  onToggleEmailNotifications,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <h3 className="text-base font-black text-slate-900">Notification Settings</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-start space-x-3 min-w-0">
            <Mail className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <span className="text-sm font-bold text-slate-900 block">Email Notifications</span>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Get an email for sign-ins, likes, sales, and other activity — in addition to seeing it
                in-app. In-app notifications always show regardless of this setting.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleEmailNotifications(!emailNotificationsEnabled)}
            aria-label="Toggle email notifications"
            className={`relative shrink-0 w-11 h-6 rounded-full transition-colors cursor-pointer ${
              emailNotificationsEnabled ? 'bg-brand-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                emailNotificationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};

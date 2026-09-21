import React, { useRef, useEffect } from 'react';
import { X as CloseIcon } from 'lucide-react';
import { PosterProfile, ListingPost, AppNotification } from '../types';
import { ProfileView } from './ProfileView';

interface UserProfileModalProps {
  user: PosterProfile | null;
  isOpen: boolean;
  onClose: () => void;
  currentUser: PosterProfile;
  onUpdateUser: (updated: PosterProfile) => void;
  onOpenContact: (profile: PosterProfile) => void;
  allPosts: ListingPost[];
  onOpenPost: (post: ListingPost) => void;
  onOpenCreatePost: () => void;
  onRateUser?: (userId: string, rating: number, comment: string, reviewerName: string, authorId?: string) => void;
  onDeleteReview?: (userId: string, reviewId: string) => void;
  notifications?: AppNotification[];
  onSimulateTask?: (taskType: 'listing' | 'affiliate_sale' | 'reset_zero') => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  user,
  isOpen,
  onClose,
  currentUser,
  onUpdateUser,
  onOpenContact,
  allPosts,
  onOpenPost,
  onOpenCreatePost,
  onRateUser,
  onDeleteReview,
  notifications = [],
  onSimulateTask,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      const backdrop = document.getElementById('user-profile-modal-backdrop');
      if (backdrop) backdrop.scrollTop = 0;
    }
  }, [isOpen, user?.id]);

  if (!isOpen || !user) return null;

  const userPosts = allPosts.filter((p) => p.poster.id === user.id);

  return (
    <div 
      id="user-profile-modal-backdrop"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        id="user-profile-modal-dialog"
        className="w-full sm:max-w-2xl md:max-w-4xl lg:max-w-5xl glass-panel rounded-t-3xl sm:rounded-3xl shadow-2xl border border-white/70 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-250"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="sticky top-0 z-30 bg-white/60 backdrop-blur-md px-4 py-3 border-b border-white/50 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-black uppercase tracking-wider glass-pill !bg-red-500/15 text-red-700 px-2 py-0.5 rounded-md border border-red-200/50">
              Agent Profile
            </span>
            <span className="text-xs font-bold text-slate-900">{user.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-full glass-button transition-colors cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content: ProfileView */}
        <div ref={scrollContainerRef} className="p-3 sm:p-4 overflow-y-auto flex-1 pb-16 sm:pb-6">
          <ProfileView
            user={user}
            currentUser={currentUser}
            onUpdateUser={onUpdateUser}
            onOpenContact={onOpenContact}
            userPosts={userPosts}
            onOpenPost={(post) => {
              onClose();
              onOpenPost(post);
            }}
            onOpenCreatePost={onOpenCreatePost}
            onRateUser={onRateUser}
            onDeleteReview={onDeleteReview}
            notifications={notifications}
            onSimulateTask={onSimulateTask}
          />
        </div>
      </div>
    </div>
  );
};

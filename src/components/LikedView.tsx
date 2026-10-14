import React from 'react';
import { Bookmark, ArrowRight } from 'lucide-react';
import { ListingPost, PosterProfile } from '../types';
import { PostCard } from './PostCard';

interface LikedViewProps {
  likedPosts: ListingPost[];
  likedPostIds?: Set<string>;
  onLikeToggle: (postId: string) => void;
  onBookmarkToggle?: (postId: string) => void;
  onOpenContact: (post: ListingPost) => void;
  onOpenShare: (post: ListingPost) => void;
  onOpenDetail: (post: ListingPost) => void;
  onOpenProfile: (poster: PosterProfile) => void;
  onGoToFeed: () => void;
}

export const LikedView: React.FC<LikedViewProps> = ({
  likedPosts,
  likedPostIds,
  onLikeToggle,
  onBookmarkToggle,
  onOpenContact,
  onOpenShare,
  onOpenDetail,
  onOpenProfile,
  onGoToFeed,
}) => {
  return (
    <div id="liked-posts-view" className="page-in space-y-6 w-full max-w-7xl mx-auto pb-16">
      <div className="flex items-center justify-between px-1 border-b border-slate-200/80 pb-4">
        <div>
          <h2 className="font-display text-[22px] sm:text-[30px] text-[var(--ink)]">
            Saved Listings
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {likedPosts.length} saved {likedPosts.length === 1 ? 'item' : 'items'} ready for quick inspection & contact
          </p>
        </div>
        <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-600">
          <Bookmark className="w-6 h-6 fill-amber-500" />
        </div>
      </div>

      {likedPosts.length === 0 ? (
        <div className="text-center py-20 px-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <Bookmark className="w-8 h-8" />
          </div>
          <h3 className="text-base sm:text-lg font-black text-slate-900">Nothing saved yet</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto mt-1 mb-6 leading-relaxed">
            Browse the feed and tap the bookmark icon on any shop, apartment, or barber service to save it here.
          </p>
          <button
            type="button"
            onClick={onGoToFeed}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-brand-500/20 transition-all cursor-pointer"
          >
            <span>Explore The Feed</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {likedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              hasLiked={likedPostIds?.has(post.id)}
              onLikeToggle={onLikeToggle}
              onBookmarkToggle={onBookmarkToggle}
              onOpenContact={onOpenContact}
              onOpenShare={onOpenShare}
              onOpenDetail={onOpenDetail}
              onOpenProfile={onOpenProfile}
            />
          ))}
        </div>
      )}
    </div>
  );
};

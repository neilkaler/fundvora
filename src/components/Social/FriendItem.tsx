import React from 'react';
import { User } from '../../types';
import UserAvatar from './UserAvatar';
import { Swords } from 'lucide-react';

interface FriendItemProps {
  friend: User;
  onChallenge: (id: string, name: string) => void;
  onViewProfile?: (user: User) => void;
}

export const FriendItem = React.memo(({ friend, onChallenge, onViewProfile }: FriendItemProps) => (
  <div 
    className="p-4 bg-main-text/5 rounded-2xl border border-white/5 flex items-center justify-between hover:bg-white/10 transition-all cursor-pointer group"
    onClick={() => onViewProfile?.(friend)}
  >
    <div className="flex items-center gap-4">
      <UserAvatar user={friend} size="md" />
      <div>
        <p className="text-main-text font-bold text-sm group-hover:text-gold transition-colors truncate max-w-[120px]">
          {friend.display_name || friend.username}
        </p>
        <p className="text-[10px] text-muted-text font-medium">@{friend.username}</p>
      </div>
    </div>
    <button
      onClick={(e) => {
        e.stopPropagation();
        onChallenge(String(friend.id), friend.username);
      }}
      className="flex items-center gap-2 text-[10px] font-bold bg-gold/10 text-gold hover:bg-gold hover:text-navy-900 px-4 py-2 rounded-xl transition-all shadow-lg shadow-gold/5"
    >
      <Swords size={12} />
      Duel
    </button>
  </div>
));

FriendItem.displayName = 'FriendItem';

import React from 'react';
import { User } from '../../types';
import { UserAvatar } from './UserAvatar';
import { Swords } from 'lucide-react';

interface FriendItemProps {
  friend: User;
  onChallenge: (id: string, name: string) => void;
}

export const FriendItem = React.memo(({ friend, onChallenge }: FriendItemProps) => (
  <div className="p-4 bg-main-text/5 rounded-2xl border border-main-text/5 flex items-center justify-between">
    <div className="flex items-center gap-4">
      <UserAvatar user={friend} />
      <div>
        <p className="text-main-text font-medium">{friend.username}</p>
      </div>
    </div>
    <button
      onClick={() => onChallenge(friend.id as string, friend.username)}
      className="flex items-center gap-2 text-xs font-bold bg-gold/20 text-gold hover:bg-gold hover:text-navy-900 px-4 py-2 rounded-lg transition-all"
    >
      <Swords size={14} />
      Challenge
    </button>
  </div>
));

FriendItem.displayName = 'FriendItem';

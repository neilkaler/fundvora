import React from 'react';
import { clsx } from 'clsx';

interface UserAvatarProps {
  user: {
    id?: string | number;
    username?: string;
    avatar_url?: string;
    current_avatar?: string;
  };
  size?: 'sm' | 'md' | 'lg';
}

export const UserAvatar = React.memo(({ user, size = "md" }: UserAvatarProps) => {
  const sizeClasses = {
    sm: "w-8 h-8 text-sm",
    md: "w-10 h-10 text-xl",
    lg: "w-16 h-16 text-3xl"
  };

  const isUrl = (str: any) => typeof str === 'string' && (str.startsWith('http') || str.startsWith('data:image'));

  const avatar = user?.current_avatar || user?.avatar_url;

  return (
    <div className={clsx(
      "relative flex items-center justify-center rounded-full bg-gold/10 select-none transition-all border-main-text/10 border-2 overflow-hidden", 
      sizeClasses[size]
    )}>
      {avatar ? (
        isUrl(avatar) ? (
          <img src={avatar} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          avatar
        )
      ) : (
        '🦁'
      )}
    </div>
  );
});

UserAvatar.displayName = 'UserAvatar';

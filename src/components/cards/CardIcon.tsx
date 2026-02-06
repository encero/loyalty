import React from 'react';
import { isLogoIcon, getLogoId, getLogoUrl } from '../../data/brandLogos';
import { isLightColor, colorWithOpacity } from '../../utils/color';

interface CardIconProps {
  icon: string;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

const IMG_SIZE = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
} as const;

const EMOJI_SIZE = {
  sm: 'text-2xl',
  md: 'text-xl',
  lg: 'text-3xl',
} as const;

const BADGE_SIZE = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
} as const;

export const CardIcon: React.FC<CardIconProps> = ({ icon, size = 'md', color }) => {
  const iconContent = isLogoIcon(icon) ? (
    <img
      src={getLogoUrl(getLogoId(icon))}
      alt=""
      className={`${IMG_SIZE[size]} object-contain rounded`}
    />
  ) : (
    <span className={EMOJI_SIZE[size]}>{icon}</span>
  );

  if (color) {
    const light = isLightColor(color);
    return (
      <div
        className={`${BADGE_SIZE[size]} rounded-lg flex items-center justify-center flex-shrink-0`}
        style={{
          backgroundColor: color,
          boxShadow: `0 0 12px ${colorWithOpacity(color, 0.4)}`,
          color: light ? '#000' : '#fff',
        }}
      >
        {iconContent}
      </div>
    );
  }

  return iconContent;
};

import React from 'react';
import { BRAND_LOGOS, getLogoUrl, isLogoIcon, getLogoId } from '../../data/brandLogos';

interface IconPickerProps {
  value: string;
  onChange: (icon: string) => void;
}

// Common loyalty card emojis organized by category
const ICON_CATEGORIES = [
  {
    name: 'FOOD_&_DRINK',
    icons: ['☕', '🍔', '🍕', '🍩', '🍦', '🥤', '🍷', '🍺', '🍴', '🥡'],
  },
  {
    name: 'RETAIL',
    icons: ['🛒', '🏪', '🏬', '🎯', '💊', '💄', '👗', '👟', '📦', '🏷️'],
  },
  {
    name: 'LIFESTYLE',
    icons: ['💪', '🏋️', '🧘', '💇', '🎬', '📚', '🎮', '🎵', '✈️', '🏨'],
  },
  {
    name: 'PETS_&_MORE',
    icons: ['🐕', '🐈', '🐠', '🌿', '🏠', '🔧', '⛽', '🚗', '🏔️', '⭐'],
  },
];

export const IconPicker: React.FC<IconPickerProps> = ({ value, onChange }) => {
  return (
    <div className="space-y-4">
      <div className="text-phosphor-dim text-sm mb-2">
        {'>'} SELECT_ICON
      </div>

      {/* Brand logos section */}
      <div className="space-y-2">
        <div className="text-phosphor-dim/70 text-xs">
          // BRANDS
        </div>
        <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-1">
          {BRAND_LOGOS.map((logo) => {
            const logoValue = `logo:${logo.id}`;
            return (
              <button
                key={logo.id}
                type="button"
                onClick={() => onChange(logoValue)}
                title={logo.name}
                className={`
                  w-full aspect-square rounded-lg
                  flex items-center justify-center p-1.5
                  border-2 transition-all
                  ${value === logoValue
                    ? 'border-phosphor-glow bg-phosphor-dim/30 shadow-lg shadow-phosphor-green/20'
                    : 'border-phosphor-dim/30 bg-phosphor-dark/50 hover:border-phosphor-dim hover:bg-phosphor-dim/10'
                  }
                `}
              >
                <img
                  src={getLogoUrl(logo.id)}
                  alt={logo.name}
                  className="w-full h-full object-contain rounded"
                />
              </button>
            );
          })}
        </div>
      </div>

      {ICON_CATEGORIES.map((category) => (
        <div key={category.name} className="space-y-2">
          <div className="text-phosphor-dim/70 text-xs">
            // {category.name}
          </div>
          <div className="grid grid-cols-5 gap-2">
            {category.icons.map((icon) => (
              <button
                key={icon}
                type="button"
                onClick={() => onChange(icon)}
                className={`
                  w-full aspect-square rounded-lg text-2xl
                  flex items-center justify-center
                  border-2 transition-all
                  ${value === icon
                    ? 'border-phosphor-glow bg-phosphor-dim/30 shadow-lg shadow-phosphor-green/20'
                    : 'border-phosphor-dim/30 bg-phosphor-dark/50 hover:border-phosphor-dim hover:bg-phosphor-dim/10'
                  }
                `}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
      ))}

      {/* Current selection */}
      <div className="flex items-center gap-3 p-3 border border-phosphor-dim/30 rounded-lg mt-4">
        {isLogoIcon(value) ? (
          <img
            src={getLogoUrl(getLogoId(value))}
            alt=""
            className="w-10 h-10 object-contain rounded"
          />
        ) : (
          <span className="text-3xl">{value}</span>
        )}
        <span className="text-phosphor-dim text-sm">SELECTED_ICON</span>
      </div>
    </div>
  );
};

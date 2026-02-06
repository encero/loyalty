import React from 'react';
import { motion } from 'framer-motion';
import { BarcodeDisplay } from './BarcodeDisplay';
import { CardIcon } from './CardIcon';
import { colorWithOpacity, accentColor } from '../../utils/color';
import type { LoyaltyCard } from '../../types';

interface HeroCardProps {
  card: LoyaltyCard;
  onSelect: (card: LoyaltyCard) => void;
  disabled?: boolean;
}

export const HeroCard: React.FC<HeroCardProps> = ({ card, onSelect, disabled = false }) => {
  const c = card.color;
  const ac = accentColor(c);

  return (
    <motion.button
      onClick={() => !disabled && onSelect(card)}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      disabled={disabled}
      className={`w-full text-left border-2 rounded-lg relative overflow-hidden transition-all
        ${disabled
          ? 'border-phosphor-dim/50 bg-phosphor-dark/30 opacity-70 cursor-not-allowed'
          : ''
        }`}
      style={disabled ? undefined : {
        borderColor: colorWithOpacity(ac, 0.6),
        boxShadow: `0 0 30px ${colorWithOpacity(ac, 0.12)}, inset 0 0 30px ${colorWithOpacity(ac, 0.05)}`,
      }}
    >
      {/* Color gradient overlay at top */}
      {!disabled && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(to bottom, ${colorWithOpacity(ac, 0.12)} 0%, transparent 60%)`,
          }}
        />
      )}

      {/* Header with icon and name */}
      <div className="relative z-10 flex items-center gap-3 p-3 pb-2">
        <CardIcon icon={card.icon} size="md" color={disabled ? undefined : c} />
        <span
          className={`text-lg ${disabled ? 'text-phosphor-dim' : 'text-phosphor-glow'}`}
          style={disabled ? undefined : {
            textShadow: `0 0 20px ${colorWithOpacity(ac, 0.5)}`,
          }}
        >
          {card.name}
        </span>
      </div>

      {/* Barcode */}
      <div className="relative z-10 mx-3 mb-3">
        <div
          className="bg-white p-4 rounded flex justify-center"
          style={disabled ? undefined : {
            boxShadow: `0 0 15px ${colorWithOpacity(ac, 0.1)}`,
          }}
        >
          <BarcodeDisplay
            value={card.code}
            format={card.codeFormat}
            width={280}
            height={card.codeFormat === 'QR' ? 140 : 80}
          />
        </div>
      </div>
    </motion.button>
  );
};

import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { CardIcon } from './CardIcon';
import { colorWithOpacity, accentColor } from '../../utils/color';
import type { LoyaltyCard } from '../../types';

interface CardRowProps {
  card: LoyaltyCard;
  onSelect: (card: LoyaltyCard) => void;
  disabled?: boolean;
}

export const CardRow: React.FC<CardRowProps> = ({ card, onSelect, disabled = false }) => {
  const c = card.color;
  const ac = accentColor(c);

  return (
    <motion.button
      onClick={() => !disabled && onSelect(card)}
      whileHover={disabled ? undefined : { x: 4 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      disabled={disabled}
      className={`w-full text-left p-3 rounded transition-all flex items-center gap-3 group
        ${disabled
          ? 'border border-phosphor-dim/50 bg-phosphor-dark/20 opacity-60 cursor-not-allowed'
          : 'border bg-phosphor-dark/30 hover:bg-phosphor-dim/10'
        }`}
      style={disabled ? undefined : {
        borderColor: colorWithOpacity(ac, 0.3),
        borderLeftWidth: 3,
        borderLeftColor: ac,
      }}
    >
      <CardIcon icon={card.icon} size="sm" color={disabled ? undefined : c} />
      <div className="flex-1 min-w-0">
        <div className={`truncate ${disabled ? 'text-phosphor-dim' : 'text-phosphor-green'}`}>
          {card.name}
        </div>
      </div>
      <div className="text-phosphor-dim text-sm hidden sm:block">
        {card.codeFormat}
      </div>
      <ChevronRight
        className={`transition-colors ${disabled ? 'text-phosphor-dim/50' : 'text-phosphor-dim group-hover:text-phosphor-green'}`}
        size={20}
      />
    </motion.button>
  );
};

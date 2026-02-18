import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CardRow } from './CardRow';
import type { LoyaltyCard } from '../../types';

interface CardListProps {
  cards: LoyaltyCard[];
  onSelect: (card: LoyaltyCard) => void;
  disabled?: boolean;
}

export const CardList: React.FC<CardListProps> = ({ cards, onSelect, disabled = false }) => {
  if (cards.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <AnimatePresence mode="popLayout">
        {cards.map((card) => (
          <motion.div
            key={card._id}
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <CardRow card={card} onSelect={onSelect} disabled={disabled} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

import React from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Plus } from 'lucide-react';

interface EmptyStateProps {
  onAddCard: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onAddCard }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
    >
      {/* ASCII art style card icon */}
      <div className="mb-6 relative">
        <motion.div
          animate={{
            opacity: [0.5, 1, 0.5],
          }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="text-phosphor-dim"
        >
          <CreditCard size={80} strokeWidth={1} />
        </motion.div>
        {/* Scan line effect */}
        <motion.div
          animate={{ top: ['0%', '100%'] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          className="absolute left-0 right-0 h-4 bg-gradient-to-b from-transparent via-phosphor-green/20 to-transparent pointer-events-none"
          style={{ top: 0 }}
        />
      </div>

      <div className="space-y-2 mb-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-phosphor-green text-xl"
        >
          {'>'} CARD_DATABASE: EMPTY
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-phosphor-dim text-sm max-w-xs"
        >
          Your wallet is empty. Add your first loyalty card to get started.
        </motion.div>
      </div>

      <motion.button
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.7 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onAddCard}
        className="flex items-center gap-2 px-6 py-3 border-2 border-phosphor-green rounded-lg
                   bg-phosphor-dark hover:bg-phosphor-dim/20 transition-colors
                   text-phosphor-green hover:text-phosphor-glow"
      >
        <Plus size={20} />
        <span>ADD_FIRST_CARD</span>
      </motion.button>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="mt-8 text-phosphor-dim text-xs"
      >
        <span className="animate-[cursor-blink_1s_infinite]">_</span> AWAITING INPUT...
      </motion.div>
    </motion.div>
  );
};

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { BarcodeDisplay } from './BarcodeDisplay';
import { CardIcon } from './CardIcon';
import { colorWithOpacity, accentColor } from '../../utils/color';
import type { LoyaltyCard } from '../../types';

interface CardModalProps {
  card: LoyaltyCard | null;
  onClose: () => void;
  onEdit?: (card: LoyaltyCard) => void;
  onDelete?: (card: LoyaltyCard) => void;
}

export const CardModal: React.FC<CardModalProps> = ({
  card,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [showControls, setShowControls] = useState(false);

  const handleEdit = () => {
    if (onEdit && card) {
      onEdit(card);
    }
  };

  const handleDelete = () => {
    if (onDelete && card) {
      onDelete(card);
    }
  };

  const c = card?.color ?? '#00ff41';
  const ac = accentColor(c);

  return (
    <AnimatePresence>
      {card && (
        <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-phosphor-dark/95 flex items-start justify-center pt-8 px-4"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm border-2 rounded-lg bg-phosphor-dark relative font-vt323 overflow-hidden"
          style={{
            borderColor: colorWithOpacity(ac, 0.6),
            boxShadow: `0 0 50px ${colorWithOpacity(ac, 0.15)}, 0 0 100px ${colorWithOpacity(ac, 0.05)}`,
          }}
        >
          {/* Color gradient at top */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(to bottom, ${colorWithOpacity(ac, 0.1)} 0%, transparent 40%)`,
            }}
          />

          {/* Compact header */}
          <div className="relative z-10 flex items-center justify-between p-4 pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex-shrink-0">
                <CardIcon icon={card.icon} size="lg" color={c} />
              </span>
              <div className="min-w-0">
                <h2
                  className="text-xl text-phosphor-glow truncate"
                  style={{ textShadow: `0 0 24px ${colorWithOpacity(ac, 0.5)}` }}
                >
                  {card.name}
                </h2>
                <div className="text-phosphor-dim text-xs">{card.code}</div>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={() => setShowControls(!showControls)}
                className={`p-2 rounded transition-colors ${
                  showControls
                    ? 'text-phosphor-green bg-phosphor-muted/30'
                    : 'text-phosphor-dim hover:text-phosphor-green'
                }`}
                aria-label="Toggle controls"
              >
                <MoreHorizontal size={20} />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-phosphor-dim hover:text-phosphor-green transition-colors"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Code display */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative z-10 mx-4 mb-4"
          >
            <div
              className="bg-white p-6 rounded-lg flex justify-center"
              style={{
                borderTop: `3px solid ${colorWithOpacity(ac, 0.5)}`,
                boxShadow: `0 0 20px ${colorWithOpacity(ac, 0.08)}`,
              }}
            >
              <BarcodeDisplay
                value={card.code}
                format={card.codeFormat}
                width={320}
                height={card.codeFormat === 'QR' ? 200 : 140}
              />
            </div>
          </motion.div>

          {/* Expandable controls */}
          <AnimatePresence>
            {showControls && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden relative z-10"
              >
                <div className="px-4 pb-4">
                  <div className="flex gap-3">
                    {onEdit && (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        onClick={handleEdit}
                        className="flex-1 flex items-center justify-center gap-2 py-2 px-3
                                   border rounded-lg
                                   hover:bg-phosphor-muted/20
                                   text-phosphor-green transition-all text-sm"
                        style={{
                          borderColor: colorWithOpacity(ac, 0.3),
                        }}
                      >
                        <Pencil size={16} />
                        <span>EDIT</span>
                      </motion.button>
                    )}
                    {onDelete && (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        onClick={handleDelete}
                        className="flex-1 flex items-center justify-center gap-2 py-2 px-3
                                   border border-phosphor-dim rounded-lg
                                   hover:border-red-500 hover:bg-red-500/10
                                   text-red-400 hover:text-red-500 transition-all text-sm"
                      >
                        <Trash2 size={16} />
                        <span>DELETE</span>
                      </motion.button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
};

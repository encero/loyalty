import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';
import { IconPicker } from '../add-card/IconPicker';
import { ColorPicker } from '../add-card/ColorPicker';
import type { LoyaltyCard } from '../../types';

interface EditCardModalProps {
  card: LoyaltyCard | null;
  onClose: () => void;
  onSave: (updates: { name?: string; icon?: string; color?: string; isFavorite?: boolean }) => void;
}

export const EditCardModal: React.FC<EditCardModalProps> = ({ card, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [color, setColor] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'icon' | 'color'>('info');
  const [prevCard, setPrevCard] = useState(card);

  if (card && card !== prevCard) {
    setPrevCard(card);
    setName(card.name);
    setIcon(card.icon);
    setColor(card.color);
    setIsFavorite(card.isFavorite);
    setActiveTab('info');
  }

  const handleSave = () => {
    if (!card || !name.trim()) return;
    const updates: Partial<{ name: string; icon: string; color: string; isFavorite: boolean }> = {};
    if (name.trim() !== card.name) updates.name = name.trim();
    if (icon !== card.icon) updates.icon = icon;
    if (color !== card.color) updates.color = color;
    if (isFavorite !== card.isFavorite) updates.isFavorite = isFavorite;
    onSave(updates);
  };

  return (
    <AnimatePresence>
      {card && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-phosphor-dark/95 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[calc(100dvh-4rem)] border-2 border-phosphor-green rounded-lg bg-phosphor-dark relative flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-phosphor-dim">
              <h2 className="text-xl text-phosphor-glow font-vt323">EDIT_CARD</h2>
              <button
                onClick={onClose}
                className="text-phosphor-dim hover:text-phosphor-green transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto flex-1 min-h-0">
              {/* Tab navigation */}
              <div className="flex border-b border-phosphor-dim mb-6">
                {(['info', 'icon', 'color'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-2 text-sm font-vt323 transition-colors border-b-2 -mb-px ${
                      activeTab === tab
                        ? 'text-phosphor-glow border-phosphor-glow'
                        : 'text-phosphor-dim border-transparent hover:text-phosphor-green'
                    }`}
                  >
                    {tab.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Info tab */}
              {activeTab === 'info' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-phosphor-green text-sm font-vt323">CARD_NAME *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full mt-1 bg-phosphor-dark border-2 border-phosphor-dim rounded-lg px-4 py-3
                                 text-phosphor-green placeholder-phosphor-dim/50 font-vt323 text-lg
                                 focus:border-phosphor-green focus:outline-none"
                    />
                  </div>

                  <div className="text-phosphor-dim text-sm font-vt323 border border-phosphor-dim/30 rounded-lg p-3">
                    <div>CODE: {card.code}</div>
                    <div>FORMAT: {card.codeFormat}</div>
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer font-vt323">
                    <input
                      type="checkbox"
                      checked={isFavorite}
                      onChange={(e) => setIsFavorite(e.target.checked)}
                      className="w-5 h-5 accent-phosphor-green"
                    />
                    <span className="text-phosphor-green">FAVORITE</span>
                  </label>
                </div>
              )}

              {/* Icon tab */}
              {activeTab === 'icon' && (
                <IconPicker value={icon} onChange={setIcon} />
              )}

              {/* Color tab */}
              {activeTab === 'color' && (
                <ColorPicker value={color} onChange={setColor} />
              )}
            </div>

            {/* Save button */}
            <div className="p-4 border-t border-phosphor-dim">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSave}
                disabled={!name.trim()}
                className={`w-full py-3 rounded-lg border-2 font-vt323 text-lg flex items-center justify-center gap-2 transition-all ${
                  name.trim()
                    ? 'border-phosphor-glow bg-phosphor-green text-phosphor-dark hover:bg-phosphor-glow cursor-pointer'
                    : 'border-phosphor-dim/30 bg-phosphor-dim/10 text-phosphor-dim cursor-not-allowed'
                }`}
              >
                <Save size={18} />
                SAVE_CHANGES
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

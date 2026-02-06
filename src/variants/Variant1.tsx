import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'react-qr-code';
import { Plus, X, ChevronRight } from 'lucide-react';
import { useCards } from '../hooks/useCards';
import { Barcode } from '../components/Barcode';
import type { LoyaltyCard } from '../data/cards';

// Phosphor Green CRT Terminal Style
export const Variant1: React.FC = () => {
  const { mostRecent, otherCards, selectedCard, selectCard, closeCard } = useCards();
  const [bootComplete, setBoot] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setBoot(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-dvh bg-phosphor-dark font-vt323 text-phosphor-green relative overflow-hidden">
      {/* CRT Effects */}
      <div className="crt-scanlines" />
      <div className="noise-overlay" />

      {/* Screen glow effect */}
      <div className="fixed inset-0 pointer-events-none bg-gradient-radial from-phosphor-dim/20 via-transparent to-transparent" />

      {/* Boot Sequence */}
      <AnimatePresence>
        {!bootComplete && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-phosphor-dark flex flex-col items-center justify-center p-8"
          >
            <BootSequence />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      {bootComplete && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="min-h-dvh pb-20"
        >
          {/* Header */}
          <header className="border-b border-phosphor-dim p-4">
            <div className="flex items-center justify-between">
              <div>
                <motion.h1
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-3xl md:text-4xl tracking-wider"
                >
                  CARDEX<span className="animate-[cursor-blink_1s_infinite]">_</span>
                </motion.h1>
                <p className="text-phosphor-dim text-sm mt-1">
                  [LOYALTY CARD TERMINAL v2.1.0]
                </p>
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3 }}
                className="text-right text-sm"
              >
                <div className="text-phosphor-dim">CARDS LOADED</div>
                <div className="text-2xl">{otherCards.length + (mostRecent ? 1 : 0)}</div>
              </motion.div>
            </div>
          </header>

          {/* Most Recent Card - Hero */}
          {mostRecent && (
            <motion.section
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="p-4"
            >
              <div className="text-phosphor-dim text-sm mb-2">
                {'>'} LAST_ACCESSED // {mostRecent.name.toUpperCase()}
              </div>
              <HeroCard card={mostRecent} onSelect={selectCard} />
            </motion.section>
          )}

          {/* Card List */}
          <section className="p-4">
            <div className="text-phosphor-dim text-sm mb-3">
              {'>'} ALL_CARDS // SORTED BY RECENT
            </div>
            <div className="space-y-2">
              {otherCards.map((card, i) => (
                <motion.div
                  key={card.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                >
                  <CardRow card={card} onSelect={selectCard} />
                </motion.div>
              ))}
            </div>
          </section>

          {/* Add Card CTA */}
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring' }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowAddModal(true)}
            className="fixed bottom-6 right-4 w-14 h-14 rounded-full bg-phosphor-green text-phosphor-dark
                       flex items-center justify-center shadow-lg shadow-phosphor-green/30
                       border-2 border-phosphor-glow hover:bg-phosphor-glow transition-colors"
          >
            <Plus size={28} strokeWidth={3} />
          </motion.button>
        </motion.div>
      )}

      {/* Selected Card Modal */}
      <AnimatePresence>
        {selectedCard && (
          <CardModal card={selectedCard} onClose={closeCard} />
        )}
      </AnimatePresence>

      {/* Add Card Modal */}
      <AnimatePresence>
        {showAddModal && (
          <AddCardModal onClose={() => setShowAddModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

const BootSequence: React.FC = () => {
  const lines = [
    'CARDEX TERMINAL v2.1.0',
    'INITIALIZING MEMORY BANKS...',
    'LOADING CARD DATABASE...',
    'SCANNING BARCODE MODULES...',
    'QR ENCODER: ONLINE',
    'SYSTEM READY.'
  ];

  return (
    <div className="font-vt323 text-phosphor-green text-lg md:text-xl space-y-2">
      {lines.map((line, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.2 }}
          className={i === lines.length - 1 ? 'text-phosphor-glow' : ''}
        >
          {'>'} {line}
          {i === lines.length - 1 && (
            <span className="animate-[cursor-blink_1s_infinite]">_</span>
          )}
        </motion.div>
      ))}
    </div>
  );
};

const HeroCard: React.FC<{ card: LoyaltyCard; onSelect: (card: LoyaltyCard) => void }> = ({ card, onSelect }) => {
  return (
    <motion.button
      onClick={() => onSelect(card)}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="w-full text-left border-2 border-phosphor-green p-4 rounded-lg
                 bg-phosphor-dark/50 hover:bg-phosphor-dim/20 transition-all
                 relative overflow-hidden group"
    >
      {/* Scan line effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ top: ['0%', '100%'] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="absolute left-0 right-0 h-8 bg-gradient-to-b from-transparent via-phosphor-green/10 to-transparent"
        />
      </div>

      <div className="flex items-start gap-4">
        <div className="text-5xl">{card.icon}</div>
        <div className="flex-1 min-w-0">
          <div className="text-xl text-phosphor-glow">{card.name}</div>
          <div className="text-phosphor-dim text-sm mt-1">
            [{card.category}] // CODE: {card.shortName}
          </div>
        </div>
        <ChevronRight className="text-phosphor-dim group-hover:text-phosphor-green transition-colors" />
      </div>

      {/* Mini code preview */}
      <div className="mt-4 p-3 bg-black/30 rounded border border-phosphor-dim/30">
        <div className="text-center">
          {card.codeType === 'qr' ? (
            <div className="inline-block p-2 bg-phosphor-green rounded">
              <QRCode value={card.code} size={80} fgColor="#0a0f0a" bgColor="#00ff41" />
            </div>
          ) : (
            <Barcode value={card.code} color="#00ff41" height={50} />
          )}
        </div>
        <div className="text-center text-phosphor-dim text-xs mt-2">
          TAP TO ENLARGE
        </div>
      </div>
    </motion.button>
  );
};

const CardRow: React.FC<{ card: LoyaltyCard; onSelect: (card: LoyaltyCard) => void }> = ({ card, onSelect }) => {
  return (
    <motion.button
      onClick={() => onSelect(card)}
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.98 }}
      className="w-full text-left border border-phosphor-dim hover:border-phosphor-green
                 p-3 rounded bg-phosphor-dark/30 hover:bg-phosphor-dim/10
                 transition-all flex items-center gap-3 group"
    >
      <span className="text-2xl">{card.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-phosphor-green truncate">{card.name}</div>
        <div className="text-phosphor-dim text-sm">[{card.category}]</div>
      </div>
      <div className="text-phosphor-dim text-sm hidden sm:block">
        {card.codeType.toUpperCase()}
      </div>
      <ChevronRight className="text-phosphor-dim group-hover:text-phosphor-green transition-colors" size={20} />
    </motion.button>
  );
};

const CardModal: React.FC<{ card: LoyaltyCard; onClose: () => void }> = ({ card, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-phosphor-dark/95 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm border-2 border-phosphor-green rounded-lg p-6 bg-phosphor-dark relative"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-phosphor-dim hover:text-phosphor-green transition-colors"
        >
          <X size={24} />
        </button>

        {/* Card info */}
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">{card.icon}</div>
          <h2 className="text-2xl text-phosphor-glow">{card.name}</h2>
          <div className="text-phosphor-dim text-sm mt-1">[{card.category}]</div>
        </div>

        {/* Code display */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-phosphor-green p-6 rounded-lg"
        >
          <div className="flex justify-center">
            {card.codeType === 'qr' ? (
              <QRCode value={card.code} size={200} fgColor="#0a0f0a" bgColor="#00ff41" />
            ) : (
              <Barcode value={card.code} color="#0a0f0a" height={100} />
            )}
          </div>
        </motion.div>

        <div className="text-center mt-4 text-phosphor-dim text-sm">
          CODE: {card.code}
        </div>

        <div className="text-center mt-6 text-phosphor-dim text-xs">
          {'>'} TAP ANYWHERE TO CLOSE
        </div>
      </motion.div>
    </motion.div>
  );
};

const AddCardModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-phosphor-dark/95 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm border-2 border-phosphor-green rounded-lg p-6 bg-phosphor-dark"
      >
        <div className="text-center">
          <div className="text-4xl mb-4">➕</div>
          <h2 className="text-2xl text-phosphor-glow mb-2">ADD NEW CARD</h2>
          <p className="text-phosphor-dim text-sm mb-6">
            {'>'} SCAN BARCODE OR ENTER MANUALLY
          </p>

          <div className="space-y-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full p-4 border border-phosphor-green rounded-lg
                         hover:bg-phosphor-dim/20 transition-colors text-left"
            >
              📷 SCAN WITH CAMERA
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full p-4 border border-phosphor-dim rounded-lg
                         hover:border-phosphor-green hover:bg-phosphor-dim/20
                         transition-colors text-left"
            >
              ⌨️ ENTER MANUALLY
            </motion.button>
          </div>

          <button
            onClick={onClose}
            className="mt-6 text-phosphor-dim hover:text-phosphor-green transition-colors text-sm"
          >
            {'>'} CANCEL
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Variant1;

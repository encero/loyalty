import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Settings, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from './hooks/useAuth';
import { AuthGate } from './components/auth';
import { useCards } from './hooks/useCards';
import { useSearch } from './hooks/useSearch';
import { HeroCard } from './components/cards/HeroCard';
import { CardList } from './components/cards/CardList';
import { CardModal } from './components/cards/CardModal';
import { EditCardModal } from './components/cards/EditCardModal';
import { EmptyState } from './components/cards/EmptyState';
import { AddCardModal } from './components/add-card/AddCardModal';
import { SearchBar } from './components/search/SearchBar';
import { SettingsModal } from './components/settings/SettingsModal';
import { OfflineBanner } from './components/OfflineBanner';
import { BootSequence } from './components/BootSequence';
import type { LoyaltyCard } from './types';

function App() {
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const {
    cards,
    mostRecent,
    otherCards,
    isOnline,
    isLoading: cardsLoading,
    addCard,
    updateCard,
    deleteCard,
    selectCard,
  } = useCards();

  const [bootComplete, setBoot] = useState(false);
  const [selectedCard, setSelectedCard] = useState<LoyaltyCard | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCard, setEditingCard] = useState<LoyaltyCard | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const { query, setQuery, filteredCards } = useSearch(cards);

  // Boot sequence
  useEffect(() => {
    const timer = setTimeout(() => setBoot(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleSelectCard = async (card: LoyaltyCard) => {
    setSelectedCard(card);
    try {
      await selectCard(card._id);
    } catch {
      // Silent fail for marking used - card is still viewable
    }
  };

  const handleCloseCard = () => {
    setSelectedCard(null);
  };

  const handleAddCard = async (cardData: Omit<LoyaltyCard, '_id' | 'lastUsed' | 'createdAt' | 'usageCount'>) => {
    try {
      await addCard({
        name: cardData.name,
        code: cardData.code,
        codeFormat: cardData.codeFormat,
        color: cardData.color,
        icon: cardData.icon,
        isFavorite: cardData.isFavorite,
      });
      toast.success('Card added successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add card');
    }
  };

  const handleEditCard = (card: LoyaltyCard) => {
    setSelectedCard(null);
    setEditingCard(card);
  };

  const handleSaveEdit = async (updates: { name?: string; icon?: string; color?: string; isFavorite?: boolean }) => {
    if (!editingCard) return;
    try {
      await updateCard(editingCard._id, updates);
      toast.success('Card updated');
      setEditingCard(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update card');
    }
  };

  const handleDeleteCard = async (card: LoyaltyCard) => {
    try {
      await deleteCard(card._id);
      setSelectedCard(null);
      toast.success('Card deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete card');
    }
  };

  // Display cards based on search mode
  const displayCards = showSearch ? filteredCards : cards;
  const displayMostRecent = showSearch ? null : mostRecent;
  const displayOtherCards = showSearch ? filteredCards : otherCards;

  // Can only perform actions when online AND authenticated
  const canPerformActions = isOnline && isAuthenticated;

  return (
    <AuthGate>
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
          className="min-h-dvh pb-24"
        >
          {/* Offline Banner */}
          <OfflineBanner />

          {/* Header */}
          <header className="border-b border-phosphor-dim p-4 sticky top-0 bg-phosphor-dark/95 z-40">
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
              <div className="flex items-center gap-2">
                <motion.button
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 }}
                  onClick={() => setShowSearch(!showSearch)}
                  className={`p-2 rounded-lg border transition-all ${
                    showSearch
                      ? 'border-phosphor-green bg-phosphor-dim/20 text-phosphor-glow'
                      : 'border-phosphor-dim hover:border-phosphor-green text-phosphor-dim hover:text-phosphor-green'
                  }`}
                  aria-label="Search"
                >
                  {showSearch ? <X size={20} /> : <Search size={20} />}
                </motion.button>
                <motion.button
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3 }}
                  onClick={() => setShowSettings(true)}
                  className="p-2 rounded-lg border border-phosphor-dim
                             hover:border-phosphor-green text-phosphor-dim hover:text-phosphor-green
                             transition-all"
                  aria-label="Settings"
                >
                  <Settings size={20} />
                </motion.button>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-right text-sm ml-2"
                >
                  <div className="text-phosphor-dim">CARDS</div>
                  <div className="text-2xl">{cards.length}</div>
                </motion.div>
              </div>
            </div>

            {/* Search Bar */}
            <AnimatePresence>
              {showSearch && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="pt-4">
                    <SearchBar
                      query={query}
                      onQueryChange={setQuery}
                      placeholder="SEARCH_CARDS..."
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </header>

          {/* Loading state */}
          {(authLoading || cardsLoading || !isAuthenticated) && cards.length === 0 && (
            <div className="flex items-center justify-center py-20">
              <div className="text-phosphor-dim text-lg animate-pulse">
                {'>'} {authLoading || !isAuthenticated ? 'AUTHENTICATING...' : 'LOADING_CARDS...'}
              </div>
            </div>
          )}

          {/* Empty state - only show after authentication is complete */}
          {!authLoading && !cardsLoading && isAuthenticated && cards.length === 0 && (
            <div className="p-4">
              <EmptyState onAddCard={() => setShowAddModal(true)} />
            </div>
          )}

          {/* Cards */}
          {displayCards.length > 0 && (
            <>
              {/* Most Recent Card - Hero (only when not searching) */}
              {displayMostRecent && (
                <motion.section
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="p-4"
                >
                  <div className="text-phosphor-dim text-sm mb-2">
                    {'>'} LAST_ACCESSED // {displayMostRecent.name.toUpperCase()}
                  </div>
                  <HeroCard
                    card={displayMostRecent}
                    onSelect={handleSelectCard}
                    disabled={!canPerformActions}
                  />
                </motion.section>
              )}

              {/* Card List */}
              {displayOtherCards.length > 0 && (
                <section className="p-4">
                  <div className="text-phosphor-dim text-sm mb-3">
                    {showSearch
                      ? `> SEARCH_RESULTS // ${displayOtherCards.length} FOUND`
                      : '> ALL_CARDS // SORTED BY RECENT'}
                  </div>
                  <CardList
                    cards={displayOtherCards}
                    onSelect={handleSelectCard}
                    disabled={!canPerformActions}
                  />
                </section>
              )}

              {/* No search results */}
              {showSearch && filteredCards.length === 0 && query && (
                <div className="p-4 text-center">
                  <div className="text-phosphor-dim text-lg">
                    {'>'} NO_RESULTS_FOR "{query.toUpperCase()}"
                  </div>
                  <div className="text-phosphor-dim/50 text-sm mt-2">
                    Try a different search term
                  </div>
                </div>
              )}
            </>
          )}

        </motion.div>
      )}

      {/* Selected Card Modal */}
      <CardModal
        card={selectedCard}
        onClose={handleCloseCard}
        onEdit={canPerformActions ? handleEditCard : undefined}
        onDelete={canPerformActions ? handleDeleteCard : undefined}
      />

      {/* Edit Card Modal */}
      <EditCardModal
        card={editingCard}
        onClose={() => setEditingCard(null)}
        onSave={handleSaveEdit}
      />

      {/* Add Card Modal */}
      <AddCardModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleAddCard}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        onAddCard={() => setShowAddModal(true)}
        cards={cards}
        onImportCards={addCard}
      />
    </div>
    </AuthGate>
  );
}

export default App;

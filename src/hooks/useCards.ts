import { useState, useCallback } from 'react';
import { type LoyaltyCard, sampleCards } from '../data/cards';

export function useCards() {
  const [cards, setCards] = useState<LoyaltyCard[]>(sampleCards);
  const [selectedCard, setSelectedCard] = useState<LoyaltyCard | null>(null);

  const selectCard = useCallback((card: LoyaltyCard) => {
    setSelectedCard(card);
    setCards(prev =>
      prev.map(c =>
        c.id === card.id
          ? { ...c, lastUsed: new Date() }
          : c
      ).sort((a, b) => b.lastUsed.getTime() - a.lastUsed.getTime())
    );
  }, []);

  const closeCard = useCallback(() => {
    setSelectedCard(null);
  }, []);

  const addCard = useCallback((card: Omit<LoyaltyCard, 'id' | 'lastUsed'>) => {
    const newCard: LoyaltyCard = {
      ...card,
      id: Date.now().toString(),
      lastUsed: new Date()
    };
    setCards(prev => [newCard, ...prev]);
  }, []);

  const sortedCards = [...cards].sort((a, b) =>
    b.lastUsed.getTime() - a.lastUsed.getTime()
  );

  const mostRecent = sortedCards[0] || null;
  const otherCards = sortedCards.slice(1);

  return {
    cards: sortedCards,
    mostRecent,
    otherCards,
    selectedCard,
    selectCard,
    closeCard,
    addCard
  };
}

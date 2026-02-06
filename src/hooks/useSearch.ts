import { useState, useMemo } from 'react';
import type { LoyaltyCard } from '../types';

interface UseSearchResult {
  query: string;
  setQuery: (q: string) => void;
  filteredCards: LoyaltyCard[];
}

export function useSearch(cards: LoyaltyCard[]): UseSearchResult {
  const [query, setQuery] = useState('');

  const filteredCards = useMemo(() => {
    if (!query.trim()) {
      return cards;
    }

    const lowerQuery = query.toLowerCase();
    return cards.filter(
      (card) => card.name.toLowerCase().includes(lowerQuery)
    );
  }, [cards, query]);

  return {
    query,
    setQuery,
    filteredCards,
  };
}

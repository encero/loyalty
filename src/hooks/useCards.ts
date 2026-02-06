import { useEffect, useMemo } from 'react';
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { storage } from "../utils/storage";
import { useOnlineStatus } from "./useOnlineStatus";
import type { LoyaltyCard, CodeFormat } from '../types';

/**
 * Card state hook with Convex integration and offline cache support.
 *
 * - Fetches cards from Convex when online
 * - Caches cards to localStorage whenever Convex data changes
 * - Falls back to cached cards when offline or during loading
 * - All mutations are disabled when offline (UI should show disabled state)
 */
export function useCards() {
  const isOnline = useOnlineStatus();

  // Query cards from Convex (returns undefined while loading, empty array if not authenticated)
  const convexCards = useQuery(api.cards.list);

  // Convex mutations
  const createMutation = useMutation(api.cards.create);
  const updateMutation = useMutation(api.cards.update);
  const removeMutation = useMutation(api.cards.remove);
  const markUsedMutation = useMutation(api.cards.markUsed);

  // Determine if we're still loading data
  const isLoading = convexCards === undefined;

  // Cache cards to localStorage whenever Convex data changes
  useEffect(() => {
    if (convexCards !== undefined && convexCards.length > 0) {
      storage.saveCards(convexCards as LoyaltyCard[]);
    }
  }, [convexCards]);

  // Get cards: use Convex data when available, fall back to cached data
  const cards: LoyaltyCard[] = useMemo(() => {
    if (!isOnline || isLoading) {
      return storage.getCards();
    }

    if (convexCards === undefined) {
      return storage.getCards();
    }

    return convexCards as LoyaltyCard[];
  }, [convexCards, isOnline, isLoading]);

  // Derived state
  const mostRecent = cards.length > 0 ? cards[0] : null;
  const otherCards = cards.slice(1);

  // Mutation wrappers that check online status
  const addCard = async (cardData: {
    name: string;
    code: string;
    codeFormat: CodeFormat;
    color: string;
    icon: string;
    isFavorite?: boolean;
  }) => {
    if (!isOnline) {
      throw new Error("Cannot add cards while offline");
    }
    return createMutation(cardData);
  };

  const updateCard = async (
    id: Id<"cards">,
    updates: {
      name?: string;
      code?: string;
      codeFormat?: CodeFormat;
      color?: string;
      icon?: string;
      isFavorite?: boolean;
    }
  ) => {
    if (!isOnline) {
      throw new Error("Cannot update cards while offline");
    }
    return updateMutation({ id, ...updates });
  };

  const deleteCard = async (id: Id<"cards">) => {
    if (!isOnline) {
      throw new Error("Cannot delete cards while offline");
    }
    return removeMutation({ id });
  };

  const selectCard = async (id: Id<"cards">) => {
    if (!isOnline) {
      // Silently skip marking as used when offline
      // User can still view the card
      return;
    }
    return markUsedMutation({ id });
  };

  return {
    cards,
    mostRecent,
    otherCards,
    isOnline,
    isLoading,
    addCard,
    updateCard,
    deleteCard,
    selectCard,
  };
}

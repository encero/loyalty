import type { LoyaltyCard } from '../types';

const CARDS_KEY = 'loyalty-cards-cache';

export const storage = {
  // Card cache for offline viewing
  getCards: (): LoyaltyCard[] => {
    try {
      const data = localStorage.getItem(CARDS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveCards: (cards: LoyaltyCard[]): void => {
    localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
  },

  // Export/Import
  exportData: (): string => {
    return JSON.stringify({
      cards: storage.getCards(),
      exportedAt: new Date().toISOString(),
    });
  },

  importData: (json: string): { cards: LoyaltyCard[] } => {
    const data = JSON.parse(json);
    if (!data || !Array.isArray(data.cards)) {
      throw new Error('Invalid import format: missing cards array');
    }
    const validCards = data.cards.filter(
      (card: unknown): card is LoyaltyCard =>
        typeof card === 'object' &&
        card !== null &&
        typeof (card as LoyaltyCard).name === 'string' &&
        typeof (card as LoyaltyCard).code === 'string' &&
        typeof (card as LoyaltyCard).codeFormat === 'string' &&
        typeof (card as LoyaltyCard).color === 'string' &&
        typeof (card as LoyaltyCard).icon === 'string'
    );
    return { cards: validCards };
  },
};

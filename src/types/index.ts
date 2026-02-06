import type { Id } from '../../convex/_generated/dataModel';

export type CodeFormat = 'CODE128' | 'EAN13' | 'EAN8' | 'UPC' | 'CODE39' | 'QR';

export interface LoyaltyCard {
  _id: Id<"cards">;
  name: string;
  code: string;
  codeFormat: CodeFormat;
  color: string;
  icon: string;
  lastUsed: number;
  createdAt: number;
  usageCount: number;
  isFavorite: boolean;
}


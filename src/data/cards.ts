export interface LoyaltyCard {
  id: string;
  name: string;
  shortName: string;
  code: string;
  codeType: 'qr' | 'barcode';
  color: string;
  icon: string;
  lastUsed: Date;
  category: string;
}

export const sampleCards: LoyaltyCard[] = [
  {
    id: '1',
    name: 'Starbucks Rewards',
    shortName: 'STRBX',
    code: '6012345678901234',
    codeType: 'qr',
    color: '#00704A',
    icon: '☕',
    lastUsed: new Date(),
    category: 'FOOD'
  },
  {
    id: '2',
    name: 'Target Circle',
    shortName: 'TRGT',
    code: '0412345678901',
    codeType: 'barcode',
    color: '#CC0000',
    icon: '🎯',
    lastUsed: new Date(Date.now() - 86400000),
    category: 'RETAIL'
  },
  {
    id: '3',
    name: 'CVS ExtraCare',
    shortName: 'CVS',
    code: '4812345678901234',
    codeType: 'barcode',
    color: '#CC0000',
    icon: '💊',
    lastUsed: new Date(Date.now() - 86400000 * 2),
    category: 'HEALTH'
  },
  {
    id: '4',
    name: 'Sephora Beauty',
    shortName: 'SPHRA',
    code: '7712345678901234',
    codeType: 'qr',
    color: '#000000',
    icon: '💄',
    lastUsed: new Date(Date.now() - 86400000 * 3),
    category: 'BEAUTY'
  },
  {
    id: '5',
    name: 'REI Co-op',
    shortName: 'REI',
    code: '5512345678901234',
    codeType: 'barcode',
    color: '#2D5F2E',
    icon: '🏕️',
    lastUsed: new Date(Date.now() - 86400000 * 5),
    category: 'OUTDOOR'
  },
  {
    id: '6',
    name: 'AMC Stubs',
    shortName: 'AMC',
    code: '9912345678901234',
    codeType: 'qr',
    color: '#E31837',
    icon: '🎬',
    lastUsed: new Date(Date.now() - 86400000 * 7),
    category: 'ENTERTAIN'
  },
  {
    id: '7',
    name: 'Whole Foods',
    shortName: 'WF',
    code: '3312345678901234',
    codeType: 'barcode',
    color: '#00674B',
    icon: '🥬',
    lastUsed: new Date(Date.now() - 86400000 * 10),
    category: 'GROCERY'
  },
  {
    id: '8',
    name: 'Best Buy',
    shortName: 'BBY',
    code: '1112345678901234',
    codeType: 'qr',
    color: '#0046BE',
    icon: '📱',
    lastUsed: new Date(Date.now() - 86400000 * 14),
    category: 'TECH'
  }
];

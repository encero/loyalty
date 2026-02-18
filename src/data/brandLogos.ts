export interface BrandLogo {
  id: string;
  name: string;
  file: string;
}

export const BRAND_LOGOS: BrandLogo[] = [
  { id: 'action', name: 'Action', file: 'action.png' },
  { id: 'albert', name: 'Albert', file: 'albert.png' },
  { id: 'alza', name: 'Alza', file: 'alza.png' },
  { id: 'bageterie-boulevard', name: 'Bageterie Boulevard', file: 'bageterie-boulevard.png' },
  { id: 'bauhaus', name: 'Bauhaus', file: 'bauhaus.png' },
  { id: 'benu', name: 'BENU', file: 'benu.png' },
  { id: 'billa', name: 'Billa', file: 'billa.png' },
  { id: 'burger-king', name: 'Burger King', file: 'burger-king.png' },
  { id: 'ca', name: 'C&A', file: 'ca.png' },
  { id: 'ccc', name: 'CCC', file: 'ccc.png' },
  { id: 'coop', name: 'COOP', file: 'coop.png' },
  { id: 'costa-coffee', name: 'Costa Coffee', file: 'costa-coffee.png' },
  { id: 'crosscafe', name: 'CrossCafe', file: 'crosscafe.png' },
  { id: 'czc', name: 'CZC', file: 'czc.png' },
  { id: 'datart', name: 'Datart', file: 'datart.png' },
  { id: 'decathlon', name: 'Decathlon', file: 'decathlon.png' },
  { id: 'deichmann', name: 'Deichmann', file: 'deichmann.png' },
  { id: 'dm', name: 'dm', file: 'dm.png' },
  { id: 'douglas', name: 'Douglas', file: 'douglas.png' },
  { id: 'drmax', name: 'Dr.Max', file: 'drmax.png' },
  { id: 'electro-world', name: 'Electro World', file: 'electro-world.png' },
  { id: 'five-guys', name: 'Five Guys', file: 'five-guys.png' },
  { id: 'foodora', name: 'Foodora', file: 'foodora.png' },
  { id: 'globus', name: 'Globus', file: 'globus.png' },
  { id: 'hervis', name: 'Hervis', file: 'hervis.png' },
  { id: 'hm', name: 'H&M', file: 'hm.png' },
  { id: 'hornbach', name: 'Hornbach', file: 'hornbach.png' },
  { id: 'ikea', name: 'IKEA', file: 'ikea.png' },
  { id: 'jysk', name: 'JYSK', file: 'jysk.png' },
  { id: 'kaufland', name: 'Kaufland', file: 'kaufland.png' },
  { id: 'kfc', name: 'KFC', file: 'kfc.png' },
  { id: 'kik', name: 'KiK', file: 'kik.png' },
  { id: 'lidl', name: 'Lidl', file: 'lidl.png' },
  { id: 'makro', name: 'Makro', file: 'makro.png' },
  { id: 'marks-and-spencer', name: 'Marks & Spencer', file: 'marks-and-spencer.png' },
  { id: 'mcdonalds', name: "McDonald's", file: 'mcdonalds.png' },
  { id: 'mountfield', name: 'Mountfield', file: 'mountfield.png' },
  { id: 'notino', name: 'Notino', file: 'notino.png' },
  { id: 'obi', name: 'OBI', file: 'obi.png' },
  { id: 'penny', name: 'Penny', file: 'penny.png' },
  { id: 'pepco', name: 'Pepco', file: 'pepco.png' },
  { id: 'pizza-hut', name: 'Pizza Hut', file: 'pizza-hut.png' },
  { id: 'popeyes', name: 'Popeyes', file: 'popeyes.png' },
  { id: 'primark', name: 'Primark', file: 'primark.png' },
  { id: 'reserved', name: 'Reserved', file: 'reserved.png' },
  { id: 'rossmann', name: 'Rossmann', file: 'rossmann.png' },
  { id: 'sephora', name: 'Sephora', file: 'sephora.png' },
  { id: 'sportisimo', name: 'Sportisimo', file: 'sportisimo.png' },
  { id: 'starbucks', name: 'Starbucks', file: 'starbucks.png' },
  { id: 'subway', name: 'Subway', file: 'subway.png' },
  { id: 'tchibo', name: 'Tchibo', file: 'tchibo.png' },
  { id: 'tesco', name: 'Tesco', file: 'tesco.png' },
  { id: 'teta', name: 'Teta', file: 'teta.png' },
  { id: 'wolt', name: 'Wolt', file: 'wolt.png' },
  { id: 'xxxlutz', name: 'XXXLutz', file: 'xxxlutz.png' },
  { id: 'zara', name: 'Zara', file: 'zara.png' },
];

export function getLogoUrl(id: string): string {
  return `/logos/${id}.png`;
}

export function isLogoIcon(icon: string): boolean {
  return icon.startsWith('logo:');
}

export function getLogoId(icon: string): string {
  return icon.slice(5);
}

type Accent = 'ink' | 'forest' | 'berry' | 'clay' | 'ocean';
type Merchant = { name: string; aliases?: string[]; accent: Accent; logo?: string };

export const merchants: Merchant[] = [
  { name: 'Amazon', aliases: ['Amazon.com', 'AMZN'], logo: 'AMZN', accent: 'clay' },
  { name: 'Apple', aliases: ['Apple Store', 'Apple.com', 'App Store', 'iTunes'], logo: 'AAPL', accent: 'ink' },
  { name: 'Barnes & Noble', aliases: ['Barnes and Noble', 'BN.com'], accent: 'forest' },
  { name: 'Bath & Body Works', aliases: ['Bath and Body Works'], logo: 'BBWI', accent: 'ocean' },
  { name: 'Best Buy', aliases: ['BestBuy.com'], logo: 'BBY', accent: 'ocean' },
  { name: 'Chipotle', aliases: ['Chipotle Mexican Grill'], logo: 'CMG', accent: 'berry' },
  { name: 'Costco', aliases: ['Costco Wholesale', 'Costco Shop Card', 'Costco.com'], logo: 'COST', accent: 'ocean' },
  { name: 'CVS', aliases: ['CVS Pharmacy'], logo: 'CVS', accent: 'berry' },
  { name: 'Disney', aliases: ['Disney Store', 'ShopDisney'], logo: 'DIS', accent: 'ocean' },
  { name: 'DoorDash', aliases: ['Door Dash', 'DoorDash.com'], logo: 'DASH', accent: 'berry' },
  { name: 'Dunkin’', aliases: ['Dunkin Donuts', 'Dunkin’ Donuts'], accent: 'clay' },
  { name: 'eBay', aliases: ['eBay.com'], logo: 'EBAY', accent: 'ocean' },
  { name: 'Etsy', aliases: ['Etsy.com'], logo: 'ETSY', accent: 'clay' },
  { name: 'GameStop', aliases: ['GameStop.com'], logo: 'GME', accent: 'ink' },
  { name: 'Google Play', aliases: ['Google Play Store'], accent: 'forest' },
  { name: 'Grubhub', aliases: ['Grub Hub'], accent: 'berry' },
  { name: 'Home Depot', aliases: ['The Home Depot', 'HomeDepot.com'], logo: 'HD', accent: 'clay' },
  { name: 'IKEA', aliases: ['IKEA.com'], accent: 'ocean' },
  { name: 'Instacart', aliases: ['Insta Cart', 'Instacart.com'], logo: 'CART', accent: 'forest' },
  { name: 'Kohl’s', aliases: ['Kohls.com'], logo: 'KSS', accent: 'berry' },
  { name: 'Kroger', aliases: ['Kroger.com'], logo: 'KR', accent: 'ocean' },
  { name: 'Lowe’s', aliases: ['Lowes.com', 'Lowe’s Home Improvement'], logo: 'LOW', accent: 'ocean' },
  { name: 'lululemon', aliases: ['lululemon Athletica'], logo: 'LULU', accent: 'berry' },
  { name: 'Lyft', aliases: ['Lyft.com'], logo: 'LYFT', accent: 'berry' },
  { name: 'Macy’s', aliases: ['Macys.com'], logo: 'M', accent: 'berry' },
  { name: 'McDonald’s', aliases: ['McDonalds.com'], logo: 'MCD', accent: 'clay' },
  { name: 'Nike', aliases: ['Nike.com', 'Nike Store'], logo: 'NKE', accent: 'ink' },
  { name: 'Nordstrom', aliases: ['Nordstrom.com'], accent: 'ink' },
  { name: 'Panera Bread', aliases: ['Panera'], accent: 'forest' },
  { name: 'PlayStation Store', aliases: ['PlayStation', 'PSN'], accent: 'ocean' },
  { name: 'REI', aliases: ['REI Co-op', 'REI.com'], accent: 'forest' },
  { name: 'Sephora', aliases: ['Sephora.com'], accent: 'ink' },
  { name: 'Starbucks', aliases: ['Starbucks Card', 'Starbucks Coffee', 'Starbucks.com'], logo: 'SBUX', accent: 'forest' },
  { name: 'Steam', aliases: ['Steam Wallet', 'Steam Wallet Card'], accent: 'ink' },
  { name: 'Target', aliases: ['Target.com', 'Target GiftCard'], logo: 'TGT', accent: 'berry' },
  { name: 'TJ Maxx', aliases: ['T.J. Maxx'], accent: 'berry' },
  { name: 'Trader Joe’s', aliases: ['Trader Joes'], accent: 'clay' },
  { name: 'Uber', aliases: ['Uber Eats', 'UberEats'], logo: 'UBER', accent: 'ink' },
  { name: 'Ulta Beauty', aliases: ['Ulta', 'Ulta.com'], accent: 'clay' },
  { name: 'Walgreens', aliases: ['Walgreens.com'], accent: 'berry' },
  { name: 'Walmart', aliases: ['Wal-Mart', 'Walmart.com'], logo: 'WMT', accent: 'ocean' },
  { name: 'Whole Foods Market', aliases: ['Whole Foods'], accent: 'forest' },
  { name: 'Xbox', aliases: ['Xbox Store'], accent: 'forest' },
];

export function merchantText(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const aliases = new Map(merchants.flatMap((merchant) => [merchant.name, ...merchant.aliases ?? []]
  .map((alias) => [merchantText(alias), merchant] as const)));

export function merchantIdentity(label: string) {
  const text = merchantText(label);
  const stripped = text.replace(/^(?:e\s*)?gift\s*card(?: for)?\s+/, '')
    .replace(/\s+(?:(?:e\s*)?gift\s*card|stored value card|egift)$/, '');
  const known = aliases.get(text) ?? aliases.get(stripped);
  const name = known?.name ?? label.trim().replace(/\s+/g, ' ');
  return {
    name,
    key: known ? merchantText(known.name) : stripped || text || name,
    accent: known?.accent ?? 'ink',
    logo: known?.logo,
    recognized: Boolean(known),
  };
}

export function merchantMark(name: string) {
  const words = name.split(/\s+/);
  return words.length > 1
    ? words.slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase()
    : Array.from(name).slice(0, 2).join('').toUpperCase();
}

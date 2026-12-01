export interface ProductMediaInfo {
  name: string;
  imageUrl: string;
}

const PRODUCT_MEDIA_MAP: Record<string, ProductMediaInfo> = {
  // Be Bodywise
  'bw-gentle-cleanser': {
    name: 'Be Bodywise 2% Salicylic Acid Face Wash',
    imageUrl: '/products/bw-cleanser.jpg'
  },
  'bw-cleanser': {
    name: 'Be Bodywise 2% Salicylic Acid Face Wash',
    imageUrl: '/products/bw-cleanser.jpg'
  },
  'bw-clarifying-serum': {
    name: 'Be Bodywise 5% Niacinamide Serum',
    imageUrl: '/products/bw-serum.png'
  },
  'bw-barrier-gel': {
    name: 'Be Bodywise Peptide & Ceramide Moisturizer',
    imageUrl: '/products/bw-barrier.jpg'
  },
  'bw-gel': {
    name: 'Be Bodywise Peptide & Ceramide Moisturizer',
    imageUrl: '/products/bw-barrier.jpg'
  },
  'bw-daily-spf': {
    name: 'Be Bodywise Ultra Light Sunscreen SPF 50+',
    imageUrl: '/products/bw-spf.jpg'
  },
  'bw-scalp-wash': {
    name: 'Be Bodywise 1% ZPTO Anti-Dandruff Shampoo',
    imageUrl: '/products/bw-scalp-wash.jpg'
  },
  'bw-parting-serum': {
    name: 'Be Bodywise Hair Growth Serum Roll-On',
    imageUrl: '/products/bw-hair-serum.jpg'
  },
  'bw-serum': {
    name: 'Be Bodywise Hair Growth Serum Roll-On',
    imageUrl: '/products/bw-hair-serum.jpg'
  },
  'bw-hair-gummies': {
    name: 'Be Bodywise Biotin Hair Health Gummies',
    imageUrl: '/products/bw-gummies.jpg'
  },
  'bw-gummies': {
    name: 'Be Bodywise Biotin Hair Health Gummies',
    imageUrl: '/products/bw-gummies.jpg'
  },
  'bw-soothing-tonic': {
    name: 'Be Bodywise 1% Ketoconazole Scalp Wash',
    imageUrl: '/products/bw-tonic.jpg'
  },

  // Man Matters
  'mm-biotin-wash': {
    name: 'Man Matters Anti-Dandruff Shampoo',
    imageUrl: '/products/mm-shampoo.jpg'
  },
  'mm-shampoo': {
    name: 'Man Matters Anti-Dandruff Shampoo',
    imageUrl: '/products/mm-shampoo.jpg'
  },
  'mm-redensyl-tonic': {
    name: 'Man Matters Advanced Hair Serum',
    imageUrl: '/products/mm-serum.png'
  },
  'mm-serum': {
    name: 'Man Matters Advanced Hair Serum',
    imageUrl: '/products/mm-serum.png'
  },
  'mm-biotin-gummies': {
    name: 'Man Matters Biotin Hair Gummies',
    imageUrl: '/products/mm-gummies.jpg'
  },
  'mm-gummies': {
    name: 'Man Matters Biotin Hair Gummies',
    imageUrl: '/products/mm-gummies.jpg'
  },
  'mm-salicylic-wash': {
    name: 'Man Matters 2% Salicylic Acid Face Wash',
    imageUrl: '/products/mm-face-wash.png'
  },
  'mm-beard-serum': {
    name: 'Man Matters BeardMax Growth Serum',
    imageUrl: '/products/mm-beard.jpg'
  },
  'mm-beard-oil': {
    name: 'Man Matters BeardMax Growth Serum',
    imageUrl: '/products/mm-beard.jpg'
  },
  'mm-matte-spf': {
    name: 'Man Matters Matte Sunscreen SPF 50+',
    imageUrl: '/products/mm-spf.jpg'
  },
  'mm-scalp-lotion': {
    name: 'Man Matters Matte Sunscreen SPF 50+',
    imageUrl: '/products/mm-spf.jpg'
  },
  'mm-roller': {
    name: 'Man Matters Derma Roller (0.5mm)',
    imageUrl: '/products/mm-roller.png'
  },

  // Little Joys
  'lj-multi-gummies': {
    name: 'Little Joys Multivitamin Gummies',
    imageUrl: '/products/lj-multi.png'
  },
  'lj-gummies': {
    name: 'Little Joys Multivitamin Gummies',
    imageUrl: '/products/lj-multi.png'
  },
  'lj-gut-fiber': {
    name: 'Little Joys Nutrimix Nutrition Powder',
    imageUrl: '/products/lj-nutrimix.jpg'
  },
  'lj-mix': {
    name: 'Little Joys Nutrimix Nutrition Powder',
    imageUrl: '/products/lj-nutrimix.jpg'
  },
  'lj-calm-gummies': {
    name: 'Little Joys Calcium + Vitamin D3 Gummies',
    imageUrl: '/products/lj-calcium.png'
  },
  'lj-dha-mix': {
    name: 'Little Joys Brain & DHA Gummies',
    imageUrl: '/products/lj-brain.png'
  }
};

export function resolveProductMedia(
  productId: string,
  fallbackName = '',
  fallbackImageUrl?: string
): { name: string; imageUrl?: string } {
  const entry = PRODUCT_MEDIA_MAP[productId];
  if (entry) {
    return {
      name: entry.name,
      imageUrl: entry.imageUrl
    };
  }
  return {
    name: fallbackName,
    imageUrl: fallbackImageUrl
  };
}

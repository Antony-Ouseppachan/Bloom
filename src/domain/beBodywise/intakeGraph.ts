import {
  DialogueGraphSchema,
  type DialogueGraph,
  type DialogueNode,
  type IntentMode
} from '@/data/beBodywise/schemas';

export const BW_INTAKE_GRAPH: DialogueGraph = DialogueGraphSchema.parse({
  startNodeId: 'ageGate',
  nodes: {
    ageGate: {
      id: 'ageGate',
      say: [
        'Hi! Let’s set up your routine in about 2 minutes — no pressure to buy anything.',
        'First, a quick check: are you 18 or older?'
      ],
      expects: 'chips',
      writes: 'isAdult',
      options: [
        { value: 'yes', label: 'I’m 18 or older' },
        { value: 'no', label: 'I’m under 18' }
      ],
      next: {
        yes: 'track',
        no: 'under18End'
      }
    },
    under18End: {
      id: 'under18End',
      say: [
        'Personalised routines here are built for adults (18+). Gentle basics — mild wash, daily SPF, and asking a parent or doctor — work best for now.'
      ],
      expects: 'chips',
      options: [{ value: 'ack', label: 'Got it' }],
      next: null
    },
    track: {
      id: 'track',
      say: ['What are we focusing on today?'],
      expects: 'chips',
      writes: 'track',
      options: [
        { value: 'skin', label: 'Skin clarity & barrier' },
        { value: 'hair', label: 'Hair fall & scalp calm' }
      ],
      next: {
        skin: 'skinConcern',
        hair: 'hairConcern'
      }
    },
    skinConcern: {
      id: 'skinConcern',
      say: ['What is your main skin goal right now? You can tap a chip or type in your own words.'],
      expects: 'chips',
      writes: 'concern',
      options: [
        { value: 'acne-marks', label: 'Acne and post-blemish marks' },
        { value: 'dullness-tone', label: 'Dullness and uneven tone' },
        { value: 'dryness-sensitivity', label: 'Dryness and sensitivity' },
        {
          value: 'pcos-medical',
          label: 'PCOS, hormonal cycle, or medical skin care',
          isRedFlag: true,
          flagLabel: 'Hormonal / PCOS care requires doctor guidance first'
        }
      ],
      next: 'safetyMedical'
    },
    hairConcern: {
      id: 'hairConcern',
      say: ['What is your main hair goal right now? You can tap a chip or describe it below.'],
      expects: 'chips',
      writes: 'concern',
      options: [
        { value: 'hair-fall', label: 'Reduce daily hair fall' },
        { value: 'thinning', label: 'Support fuller parting & density' },
        { value: 'dandruff', label: 'Calm flaky or itchy scalp' }
      ],
      next: 'safetyMedical'
    },
    safetyMedical: {
      id: 'safetyMedical',
      say: ['Before we talk routines or products, a quick safety check — do any of these apply?'],
      expects: 'chips',
      writes: 'safetyMedical',
      options: [
        { value: 'none', label: 'None of these apply' },
        {
          value: 'pregnant',
          label: 'Pregnant, breastfeeding, or planning',
          isRedFlag: true,
          flagLabel: 'Pregnancy or breastfeeding'
        },
        {
          value: 'prescription',
          label: 'On prescription treatment (acne, hair, thyroid, hormonal)',
          isRedFlag: true,
          flagLabel: 'Currently on prescription treatment'
        },
        {
          value: 'severe-painful',
          label: 'Severe/painful cystic acne or recent procedure',
          isRedFlag: true,
          flagLabel: 'Severe/painful symptoms or recent procedure'
        },
        {
          value: 'allergy',
          label: 'Known severe allergy to topical products',
          isRedFlag: true,
          flagLabel: 'Known severe product allergy'
        }
      ],
      next: 'intent'
    },
    intent: {
      id: 'intent',
      say: ['Do you already use products, and what would you like from Bloom?'],
      expects: 'chips',
      writes: 'intent',
      options: [
        { value: 'plan', label: 'Build me a plan' },
        { value: 'have', label: 'I already have products' },
        { value: 'track', label: 'Just track my routine' },
        { value: 'mix', label: 'Not sure yet' }
      ],
      next: 'routeAfterIntent'
    },
    routeAfterIntent: {
      id: 'routeAfterIntent',
      say: ['Got it — you can change this anytime.'],
      expects: 'chips',
      options: [{ value: 'continue', label: 'Continue' }],
      next: 'skinType'
    },
    skinType: {
      id: 'skinType',
      say: ['How does your skin usually feel by midday?'],
      expects: 'chips',
      writes: 'skinType',
      options: [
        { value: 'tight', label: 'Tight or flaky' },
        { value: 'balanced', label: 'Mostly balanced' },
        { value: 'oily', label: 'Shiny or oily all over' },
        { value: 'mixed', label: 'Oily T-zone, dry cheeks' }
      ],
      next: 'sensitivity'
    },
    sensitivity: {
      id: 'sensitivity',
      say: ['How easily does your skin sting or flush with new products?'],
      expects: 'chips',
      writes: 'sensitivity',
      options: [
        { value: 'low', label: 'Rarely — tolerates most formulas' },
        { value: 'moderate', label: 'Sometimes — needs gentle pacing' },
        { value: 'high', label: 'Easily — stings or turns red quickly' }
      ],
      next: 'preference'
    },
    hairOnset: {
      id: 'hairOnset',
      say: ['How did the change start?'],
      expects: 'chips',
      writes: 'onset',
      options: [
        { value: 'gradual', label: 'Gradually over months' },
        {
          value: 'sudden-patchy',
          label: 'Sudden shedding or patchy spots',
          isRedFlag: true,
          flagLabel: 'Sudden or patchy hair loss needs a doctor check'
        }
      ],
      next: 'scalpFeel'
    },
    scalpFeel: {
      id: 'scalpFeel',
      say: ['How does your scalp feel 2 days after a wash?'],
      expects: 'chips',
      writes: 'scalpFeel',
      options: [
        { value: 'dry', label: 'Dry or tight' },
        { value: 'balanced', label: 'Comfortable' },
        { value: 'oily', label: 'Greasy at the roots' },
        { value: 'flaky', label: 'Flaky or itchy' }
      ],
      next: 'preference'
    },
    preference: {
      id: 'preference',
      say: ['What kind of routine can you honestly stick to?'],
      expects: 'chips',
      writes: 'preference',
      options: [
        { value: 'minimal', label: 'Minimal (2–3 quick steps only)' },
        { value: 'complete', label: 'Complete (full AM + PM care)' }
      ],
      next: 'shelfAdd'
    },
    shelfAdd: {
      id: 'shelfAdd',
      say: [
        'Add what you have. Scan a barcode, snap the label, or pick from a list — or skip if you just want generic steps.'
      ],
      expects: 'shelf-add',
      options: [{ value: 'done', label: 'That’s all' }],
      next: 'additionalInfo'
    },
    additionalInfo: {
      id: 'additionalInfo',
      say: ['Anything else about your routine or skin/hair you want noted? (Optional)'],
      expects: 'text',
      writes: 'additionalInfo',
      options: [],
      next: 'summary'
    },
    summary: {
      id: 'summary',
      say: ['All set! Let’s review your routine.'],
      expects: 'chips',
      options: [{ value: 'finish', label: 'See my routine' }],
      next: null
    }
  }
});

export function resolveNextNodeId(
  node: DialogueNode,
  answer: string,
  context: { track?: 'skin' | 'hair'; intent?: IntentMode }
): string | null {
  if (node.id === 'intent') {
    if (context.track === 'hair') return 'hairOnset';
    return 'skinType';
  }
  if (node.id === 'preference') {
    if (context.intent === 'plan') return 'additionalInfo';
    return 'shelfAdd';
  }
  if (node.next === null) return null;
  if (typeof node.next === 'string') return node.next;
  return node.next[answer] ?? Object.values(node.next)[0] ?? null;
}

export function validateDialogueGraph(graph: DialogueGraph): {
  valid: boolean;
  unreachable: string[];
  deadEnds: string[];
  safetyBeforeIntent: boolean;
} {
  const visited = new Set<string>();
  const queue: string[] = [graph.startNodeId];
  const order: string[] = [];

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    order.push(id);
    const node = graph.nodes[id];
    if (!node) continue;

    if (id === 'intent') {
      queue.push('skinType', 'hairOnset');
    } else if (id === 'preference') {
      queue.push('shelfAdd', 'additionalInfo');
    } else if (typeof node.next === 'string') {
      queue.push(node.next);
    } else if (node.next && typeof node.next === 'object') {
      Object.values(node.next).forEach((n) => queue.push(n));
    }
  }

  const allIds = Object.keys(graph.nodes);
  const unreachable = allIds.filter((id) => !visited.has(id) && id !== 'routeAfterIntent');
  const deadEnds = allIds.filter((id) => {
    const node = graph.nodes[id]!;
    if (node.next === null) return false;
    if (typeof node.next === 'string') return !graph.nodes[node.next];
    return Object.values(node.next).some((target) => !graph.nodes[target]);
  });

  const safetyIdx = order.indexOf('safetyMedical');
  const intentIdx = order.indexOf('intent');
  const safetyBeforeIntent = safetyIdx !== -1 && intentIdx !== -1 && safetyIdx < intentIdx;

  return {
    valid: unreachable.length === 0 && deadEnds.length === 0 && safetyBeforeIntent,
    unreachable,
    deadEnds,
    safetyBeforeIntent
  };
}

export interface FreeTextParseResult {
  matched: Record<string, string>;
  unsure: boolean;
}

export function parseFreeTextAnswer(nodeId: string, rawText: string): FreeTextParseResult {
  const text = rawText.trim().toLowerCase();
  if (!text) return { matched: {}, unsure: true };

  const matched: Record<string, string> = {};

  if (
    text.includes('acne') ||
    text.includes('pimple') ||
    text.includes('breakout') ||
    text.includes('breaks out') ||
    text.includes('mark')
  ) {
    matched.concern = 'acne-marks';
  } else if (
    text.includes('dull') ||
    text.includes('pigment') ||
    text.includes('tan') ||
    text.includes('tone')
  ) {
    matched.concern = 'dullness-tone';
  } else if (text.includes('dry') || text.includes('flak') || text.includes('sensitiv')) {
    matched.concern = nodeId === 'hairConcern' ? 'dandruff' : 'dryness-sensitivity';
  } else if (text.includes('hair fall') || text.includes('shedding')) {
    matched.concern = 'hair-fall';
  } else if (text.includes('thin') || text.includes('parting')) {
    matched.concern = 'thinning';
  } else if (text.includes('dandruff') || text.includes('itch')) {
    matched.concern = 'dandruff';
  }

  if (text.includes('oily') || text.includes('greasy') || text.includes('shiny')) {
    matched.skinType = 'oily';
    matched.scalpFeel = 'oily';
  } else if (text.includes('tight') || text.includes('dry')) {
    matched.skinType = 'tight';
    matched.scalpFeel = 'dry';
  } else if (text.includes('mixed') || text.includes('t-zone')) {
    matched.skinType = 'mixed';
  } else if (text.includes('balanced')) {
    matched.skinType = 'balanced';
    matched.scalpFeel = 'balanced';
  }

  if (text.includes('minimal') || text.includes('simple') || text.includes('quick')) {
    matched.preference = 'minimal';
  } else if (text.includes('complete') || text.includes('full')) {
    matched.preference = 'complete';
  }

  if (text.includes('already have') || text.includes('own')) {
    matched.intent = 'have';
  } else if (text.includes('just track') || text.includes('streak')) {
    matched.intent = 'track';
  } else if (text.includes('build') || text.includes('recommend')) {
    matched.intent = 'plan';
  }

  return {
    matched,
    unsure: Object.keys(matched).length === 0
  };
}

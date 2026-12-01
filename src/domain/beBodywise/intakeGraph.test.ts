import { describe, it, expect } from 'vitest';
import {
  BW_INTAKE_GRAPH,
  parseFreeTextAnswer,
  resolveNextNodeId,
  validateDialogueGraph
} from './intakeGraph';

describe('Be Bodywise intakeGraph', () => {
  it('passes structural validation with no unreachable nodes, no dead ends, and safety before intent', () => {
    const result = validateDialogueGraph(BW_INTAKE_GRAPH);
    expect(result.valid).toBe(true);
    expect(result.unreachable).toEqual([]);
    expect(result.deadEnds).toEqual([]);
    expect(result.safetyBeforeIntent).toBe(true);
  });

  it('routes intent to skinType or hairOnset and preference to shelfAdd when not plan', () => {
    expect(
      resolveNextNodeId(BW_INTAKE_GRAPH.nodes.intent!, 'have', { track: 'skin', intent: 'have' })
    ).toBe('skinType');
    expect(
      resolveNextNodeId(BW_INTAKE_GRAPH.nodes.intent!, 'track', { track: 'hair', intent: 'track' })
    ).toBe('hairOnset');
    expect(
      resolveNextNodeId(BW_INTAKE_GRAPH.nodes.preference!, 'minimal', {
        track: 'skin',
        intent: 'have'
      })
    ).toBe('shelfAdd');
    expect(
      resolveNextNodeId(BW_INTAKE_GRAPH.nodes.preference!, 'minimal', {
        track: 'skin',
        intent: 'plan'
      })
    ).toBe('additionalInfo');
  });

  it('parses local free-text answers into profile fields and flags unsure input', () => {
    const oilyAcne = parseFreeTextAnswer('skinConcern', 'my skin is oily and breaks out');
    expect(oilyAcne.unsure).toBe(false);
    expect(oilyAcne.matched.concern).toBe('acne-marks');
    expect(oilyAcne.matched.skinType).toBe('oily');

    const unsure = parseFreeTextAnswer('skinConcern', 'hello world');
    expect(unsure.unsure).toBe(true);
    expect(unsure.matched).toEqual({});
  });
});

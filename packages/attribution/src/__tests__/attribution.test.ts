import { describe, it, expect, beforeEach } from 'vitest';
import type { Journey, Touchpoint, Conversion, AttributionResult } from '@attribridge/shared';
import { FirstTouchModel } from '../models/first-touch';
import { LastTouchModel } from '../models/last-touch';
import { LinearModel } from '../models/linear';
import { TimeDecayModel } from '../models/time-decay';
import { PositionBasedModel } from '../models/position-based';
import { DataDrivenModel } from '../models/data-driven';
import { AttributionEngine } from '../engine';

// =============================================================================
// Test Helpers
// =============================================================================

/** Create a touchpoint with sensible defaults. */
function makeTouchpoint(overrides: Partial<Touchpoint> & { eventId: string; channel: string; timestamp: Date }): Touchpoint {
  return {
    platform: 'google_ads',
    source: 'google',
    medium: 'cpc',
    ...overrides,
  };
}

/** Create a conversion with sensible defaults. */
function makeConversion(overrides?: Partial<Conversion>): Conversion {
  return {
    conversionId: 'conv-1',
    visitorId: 'visitor-1',
    timestamp: new Date('2024-01-15T12:00:00Z'),
    type: 'purchase',
    revenue: 100,
    ...overrides,
  };
}

/** Create a journey with the given touchpoints and optional conversion overrides. */
function makeJourney(
  touchpoints: Touchpoint[],
  conversionOverrides?: Partial<Conversion>
): Journey {
  return {
    visitorId: 'visitor-1',
    touchpoints,
    conversion: makeConversion(conversionOverrides),
  };
}

/** Assert that all credits in the results sum to approximately 1.0. */
function assertCreditsSumToOne(results: AttributionResult[]): void {
  if (results.length === 0) return;
  const totalCredit = results.reduce((sum, r) => sum + r.credit, 0);
  expect(totalCredit).toBeCloseTo(1.0, 10);
}

/** Assert that all attributed revenues sum to the conversion revenue. */
function assertRevenueSumsCorrectly(results: AttributionResult[], expectedRevenue: number): void {
  if (results.length === 0) return;
  const totalRevenue = results.reduce((sum, r) => sum + r.attributedRevenue, 0);
  expect(totalRevenue).toBeCloseTo(expectedRevenue, 10);
}

// =============================================================================
// Standard test journey fixtures
// =============================================================================

const singleTouchpoint: Touchpoint[] = [
  makeTouchpoint({
    eventId: 'tp-1',
    channel: 'organic_search',
    timestamp: new Date('2024-01-10T10:00:00Z'),
  }),
];

const twoTouchpoints: Touchpoint[] = [
  makeTouchpoint({
    eventId: 'tp-1',
    channel: 'organic_search',
    timestamp: new Date('2024-01-08T10:00:00Z'),
  }),
  makeTouchpoint({
    eventId: 'tp-2',
    channel: 'paid_social',
    timestamp: new Date('2024-01-14T10:00:00Z'),
  }),
];

const manyTouchpoints: Touchpoint[] = [
  makeTouchpoint({
    eventId: 'tp-1',
    channel: 'organic_search',
    timestamp: new Date('2024-01-01T10:00:00Z'),
  }),
  makeTouchpoint({
    eventId: 'tp-2',
    channel: 'paid_social',
    timestamp: new Date('2024-01-05T10:00:00Z'),
  }),
  makeTouchpoint({
    eventId: 'tp-3',
    channel: 'email',
    timestamp: new Date('2024-01-08T10:00:00Z'),
  }),
  makeTouchpoint({
    eventId: 'tp-4',
    channel: 'display',
    timestamp: new Date('2024-01-12T10:00:00Z'),
  }),
  makeTouchpoint({
    eventId: 'tp-5',
    channel: 'direct',
    timestamp: new Date('2024-01-14T10:00:00Z'),
  }),
];

// =============================================================================
// First Touch Model Tests
// =============================================================================

describe('FirstTouchModel', () => {
  const model = new FirstTouchModel();

  it('should have the correct model name', () => {
    expect(model.name).toBe('first_touch');
  });

  it('should return empty array for journey with no touchpoints', () => {
    const journey = makeJourney([]);
    const results = model.compute(journey);
    expect(results).toEqual([]);
  });

  it('should assign 100% credit to single touchpoint', () => {
    const journey = makeJourney(singleTouchpoint);
    const results = model.compute(journey);
    expect(results).toHaveLength(1);
    expect(results[0].credit).toBe(1.0);
    expect(results[0].attributedRevenue).toBe(100);
    assertCreditsSumToOne(results);
  });

  it('should assign 100% credit to first of two touchpoints', () => {
    const journey = makeJourney(twoTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(2);
    expect(results[0].credit).toBe(1.0);
    expect(results[0].touchpointEventId).toBe('tp-1');
    expect(results[1].credit).toBe(0.0);
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });

  it('should assign 100% credit to first of many touchpoints', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(5);
    expect(results[0].credit).toBe(1.0);
    expect(results[0].touchpointEventId).toBe('tp-1');
    for (let i = 1; i < results.length; i++) {
      expect(results[i].credit).toBe(0.0);
    }
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });

  it('should handle unsorted touchpoints correctly', () => {
    // Provide touchpoints in reverse order
    const reversed = [...manyTouchpoints].reverse();
    const journey = makeJourney(reversed);
    const results = model.compute(journey);
    // First touchpoint chronologically should get credit
    expect(results[0].touchpointEventId).toBe('tp-1');
    expect(results[0].credit).toBe(1.0);
  });

  it('should set journeyLength correctly', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = model.compute(journey);
    results.forEach((r) => {
      expect(r.journeyLength).toBe(5);
    });
  });
});

// =============================================================================
// Last Touch Model Tests
// =============================================================================

describe('LastTouchModel', () => {
  const model = new LastTouchModel();

  it('should have the correct model name', () => {
    expect(model.name).toBe('last_touch');
  });

  it('should return empty array for journey with no touchpoints', () => {
    const journey = makeJourney([]);
    const results = model.compute(journey);
    expect(results).toEqual([]);
  });

  it('should assign 100% credit to single touchpoint', () => {
    const journey = makeJourney(singleTouchpoint);
    const results = model.compute(journey);
    expect(results).toHaveLength(1);
    expect(results[0].credit).toBe(1.0);
    expect(results[0].attributedRevenue).toBe(100);
    assertCreditsSumToOne(results);
  });

  it('should assign 100% credit to last of two touchpoints', () => {
    const journey = makeJourney(twoTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(2);
    expect(results[0].credit).toBe(0.0);
    expect(results[1].credit).toBe(1.0);
    expect(results[1].touchpointEventId).toBe('tp-2');
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });

  it('should assign 100% credit to last of many touchpoints', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(5);
    for (let i = 0; i < results.length - 1; i++) {
      expect(results[i].credit).toBe(0.0);
    }
    expect(results[4].credit).toBe(1.0);
    expect(results[4].touchpointEventId).toBe('tp-5');
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });
});

// =============================================================================
// Linear Model Tests
// =============================================================================

describe('LinearModel', () => {
  const model = new LinearModel();

  it('should have the correct model name', () => {
    expect(model.name).toBe('linear');
  });

  it('should return empty array for journey with no touchpoints', () => {
    const journey = makeJourney([]);
    const results = model.compute(journey);
    expect(results).toEqual([]);
  });

  it('should assign 100% credit to single touchpoint', () => {
    const journey = makeJourney(singleTouchpoint);
    const results = model.compute(journey);
    expect(results).toHaveLength(1);
    expect(results[0].credit).toBe(1.0);
    assertCreditsSumToOne(results);
  });

  it('should split credit equally between two touchpoints', () => {
    const journey = makeJourney(twoTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(2);
    expect(results[0].credit).toBeCloseTo(0.5, 10);
    expect(results[1].credit).toBeCloseTo(0.5, 10);
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });

  it('should split credit equally among many touchpoints', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(5);
    const expectedCredit = 1 / 5;
    results.forEach((r) => {
      expect(r.credit).toBeCloseTo(expectedCredit, 10);
      expect(r.attributedRevenue).toBeCloseTo(100 / 5, 10);
    });
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });
});

// =============================================================================
// Time Decay Model Tests
// =============================================================================

describe('TimeDecayModel', () => {
  it('should have the correct model name', () => {
    const model = new TimeDecayModel();
    expect(model.name).toBe('time_decay');
  });

  it('should throw for invalid halfLifeHours', () => {
    expect(() => new TimeDecayModel(0)).toThrow();
    expect(() => new TimeDecayModel(-1)).toThrow();
  });

  it('should return empty array for journey with no touchpoints', () => {
    const model = new TimeDecayModel();
    const journey = makeJourney([]);
    const results = model.compute(journey);
    expect(results).toEqual([]);
  });

  it('should assign 100% credit to single touchpoint', () => {
    const model = new TimeDecayModel();
    const journey = makeJourney(singleTouchpoint);
    const results = model.compute(journey);
    expect(results).toHaveLength(1);
    expect(results[0].credit).toBeCloseTo(1.0, 10);
    assertCreditsSumToOne(results);
  });

  it('should give more credit to touchpoints closer to conversion', () => {
    const model = new TimeDecayModel(168); // 7-day half-life
    const journey = makeJourney(manyTouchpoints);
    const results = model.compute(journey);

    // Credits should increase as we get closer to conversion time
    for (let i = 0; i < results.length - 1; i++) {
      expect(results[i].credit).toBeLessThan(results[i + 1].credit);
    }
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });

  it('should compute correct weights with known half-life', () => {
    // Use a 24-hour half-life for easy calculation
    // Touchpoint 1: 48 hours before conversion -> weight = 2^(-48/24) = 2^(-2) = 0.25
    // Touchpoint 2: 24 hours before conversion -> weight = 2^(-24/24) = 2^(-1) = 0.5
    // Touchpoint 3: at conversion time          -> weight = 2^(0/24)   = 2^0   = 1.0
    // Total = 1.75
    // Normalized: 0.25/1.75 = 1/7, 0.5/1.75 = 2/7, 1.0/1.75 = 4/7
    const model = new TimeDecayModel(24);
    const conversionTime = new Date('2024-01-15T12:00:00Z');
    const touchpoints: Touchpoint[] = [
      makeTouchpoint({
        eventId: 'tp-1',
        channel: 'organic',
        timestamp: new Date('2024-01-13T12:00:00Z'), // 48h before
      }),
      makeTouchpoint({
        eventId: 'tp-2',
        channel: 'paid',
        timestamp: new Date('2024-01-14T12:00:00Z'), // 24h before
      }),
      makeTouchpoint({
        eventId: 'tp-3',
        channel: 'direct',
        timestamp: conversionTime, // at conversion
      }),
    ];

    const journey = makeJourney(touchpoints, { timestamp: conversionTime });
    const results = model.compute(journey);

    expect(results[0].credit).toBeCloseTo(1 / 7, 8);
    expect(results[1].credit).toBeCloseTo(2 / 7, 8);
    expect(results[2].credit).toBeCloseTo(4 / 7, 8);
    assertCreditsSumToOne(results);
  });

  it('should give equal credit when all touchpoints are at the same time', () => {
    const model = new TimeDecayModel();
    const sameTime = new Date('2024-01-15T10:00:00Z');
    const touchpoints: Touchpoint[] = [
      makeTouchpoint({ eventId: 'tp-1', channel: 'a', timestamp: sameTime }),
      makeTouchpoint({ eventId: 'tp-2', channel: 'b', timestamp: sameTime }),
      makeTouchpoint({ eventId: 'tp-3', channel: 'c', timestamp: sameTime }),
    ];

    const journey = makeJourney(touchpoints);
    const results = model.compute(journey);

    // All touchpoints at same time should get equal credit
    results.forEach((r) => {
      expect(r.credit).toBeCloseTo(1 / 3, 10);
    });
    assertCreditsSumToOne(results);
  });
});

// =============================================================================
// Position-Based Model Tests
// =============================================================================

describe('PositionBasedModel', () => {
  it('should have the correct model name', () => {
    const model = new PositionBasedModel();
    expect(model.name).toBe('position_based');
  });

  it('should throw for invalid weights', () => {
    expect(() => new PositionBasedModel(-0.1, 0.4)).toThrow();
    expect(() => new PositionBasedModel(0.4, -0.1)).toThrow();
    expect(() => new PositionBasedModel(0.7, 0.4)).toThrow(); // sum > 1
  });

  it('should return empty array for journey with no touchpoints', () => {
    const model = new PositionBasedModel();
    const journey = makeJourney([]);
    const results = model.compute(journey);
    expect(results).toEqual([]);
  });

  it('should assign 100% credit to single touchpoint', () => {
    const model = new PositionBasedModel();
    const journey = makeJourney(singleTouchpoint);
    const results = model.compute(journey);
    expect(results).toHaveLength(1);
    expect(results[0].credit).toBe(1.0);
    assertCreditsSumToOne(results);
  });

  it('should split proportionally for two touchpoints (default 40/40)', () => {
    const model = new PositionBasedModel(0.4, 0.4);
    const journey = makeJourney(twoTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(2);
    // 40/40 -> 50/50
    expect(results[0].credit).toBeCloseTo(0.5, 10);
    expect(results[1].credit).toBeCloseTo(0.5, 10);
    assertCreditsSumToOne(results);
  });

  it('should split proportionally for two touchpoints (asymmetric weights)', () => {
    const model = new PositionBasedModel(0.3, 0.6);
    const journey = makeJourney(twoTouchpoints);
    const results = model.compute(journey);
    expect(results).toHaveLength(2);
    // 0.3 / 0.9 = 1/3, 0.6 / 0.9 = 2/3
    expect(results[0].credit).toBeCloseTo(1 / 3, 10);
    expect(results[1].credit).toBeCloseTo(2 / 3, 10);
    assertCreditsSumToOne(results);
  });

  it('should use standard 40-20-40 split for three touchpoints', () => {
    const model = new PositionBasedModel(0.4, 0.4);
    const touchpoints: Touchpoint[] = [
      makeTouchpoint({ eventId: 'tp-1', channel: 'a', timestamp: new Date('2024-01-01') }),
      makeTouchpoint({ eventId: 'tp-2', channel: 'b', timestamp: new Date('2024-01-05') }),
      makeTouchpoint({ eventId: 'tp-3', channel: 'c', timestamp: new Date('2024-01-10') }),
    ];
    const journey = makeJourney(touchpoints);
    const results = model.compute(journey);

    expect(results[0].credit).toBeCloseTo(0.4, 10);  // first
    expect(results[1].credit).toBeCloseTo(0.2, 10);  // middle
    expect(results[2].credit).toBeCloseTo(0.4, 10);  // last
    assertCreditsSumToOne(results);
  });

  it('should distribute middle weight equally among many middle touchpoints', () => {
    const model = new PositionBasedModel(0.4, 0.4);
    const journey = makeJourney(manyTouchpoints);
    const results = model.compute(journey);

    expect(results).toHaveLength(5);
    expect(results[0].credit).toBeCloseTo(0.4, 10);     // first
    expect(results[4].credit).toBeCloseTo(0.4, 10);     // last

    // 3 middle touchpoints share 0.2
    const middleCredit = 0.2 / 3;
    expect(results[1].credit).toBeCloseTo(middleCredit, 10);
    expect(results[2].credit).toBeCloseTo(middleCredit, 10);
    expect(results[3].credit).toBeCloseTo(middleCredit, 10);

    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });
});

// =============================================================================
// Data-Driven Model Tests
// =============================================================================

describe('DataDrivenModel', () => {
  let model: DataDrivenModel;

  beforeEach(() => {
    model = new DataDrivenModel();
  });

  it('should have the correct model name', () => {
    expect(model.name).toBe('data_driven');
  });

  it('should throw when computing without channel weights', () => {
    const journey = makeJourney(singleTouchpoint);
    expect(() => model.compute(journey)).toThrow(/channel weights/i);
  });

  it('should return empty weights for empty journeys', () => {
    const weights = model.computeMarkovWeights([]);
    expect(weights).toEqual({});
  });

  it('should compute weights for a single-channel dataset', () => {
    const journeys: Journey[] = Array.from({ length: 10 }, (_, i) =>
      makeJourney(
        [
          makeTouchpoint({
            eventId: `tp-${i}`,
            channel: 'organic',
            timestamp: new Date('2024-01-10'),
          }),
        ],
        { conversionId: `conv-${i}` }
      )
    );

    const weights = model.computeMarkovWeights(journeys);
    expect(weights['organic']).toBeCloseTo(1.0, 5);
    assertCreditsSumToOne(
      model.compute(journeys[0], weights)
    );
  });

  it('should compute weights for multi-channel journeys', () => {
    // Create journeys with different channel patterns to test Markov chain
    const journeys: Journey[] = [
      // Journeys going through organic -> paid -> conversion
      ...Array.from({ length: 20 }, (_, i) =>
        makeJourney(
          [
            makeTouchpoint({
              eventId: `a-tp1-${i}`,
              channel: 'organic',
              timestamp: new Date('2024-01-01'),
            }),
            makeTouchpoint({
              eventId: `a-tp2-${i}`,
              channel: 'paid',
              timestamp: new Date('2024-01-05'),
            }),
          ],
          { conversionId: `conv-a-${i}` }
        )
      ),
      // Journeys going through paid -> conversion only
      ...Array.from({ length: 10 }, (_, i) =>
        makeJourney(
          [
            makeTouchpoint({
              eventId: `b-tp1-${i}`,
              channel: 'paid',
              timestamp: new Date('2024-01-03'),
            }),
          ],
          { conversionId: `conv-b-${i}` }
        )
      ),
      // Journeys going through organic -> conversion only
      ...Array.from({ length: 5 }, (_, i) =>
        makeJourney(
          [
            makeTouchpoint({
              eventId: `c-tp1-${i}`,
              channel: 'organic',
              timestamp: new Date('2024-01-02'),
            }),
          ],
          { conversionId: `conv-c-${i}` }
        )
      ),
    ];

    const weights = model.computeMarkovWeights(journeys);

    // Both channels should have positive weights
    expect(weights['organic']).toBeGreaterThan(0);
    expect(weights['paid']).toBeGreaterThan(0);

    // Weights should sum to 1.0
    const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);
    expect(totalWeight).toBeCloseTo(1.0, 10);
  });

  it('should distribute credit correctly for individual journeys', () => {
    // Pre-set known channel weights
    const channelWeights = { organic: 0.4, paid: 0.35, email: 0.25 };

    const touchpoints: Touchpoint[] = [
      makeTouchpoint({ eventId: 'tp-1', channel: 'organic', timestamp: new Date('2024-01-01') }),
      makeTouchpoint({ eventId: 'tp-2', channel: 'paid', timestamp: new Date('2024-01-05') }),
      makeTouchpoint({ eventId: 'tp-3', channel: 'email', timestamp: new Date('2024-01-10') }),
    ];

    const journey = makeJourney(touchpoints);
    const results = model.compute(journey, channelWeights);

    expect(results).toHaveLength(3);
    // Each channel appears once, so each touchpoint gets its channel's weight (normalized)
    expect(results[0].credit).toBeCloseTo(0.4, 10);
    expect(results[1].credit).toBeCloseTo(0.35, 10);
    expect(results[2].credit).toBeCloseTo(0.25, 10);
    assertCreditsSumToOne(results);
    assertRevenueSumsCorrectly(results, 100);
  });

  it('should split channel weight when same channel appears multiple times', () => {
    const channelWeights = { organic: 0.6, paid: 0.4 };

    // organic appears twice in this journey
    const touchpoints: Touchpoint[] = [
      makeTouchpoint({ eventId: 'tp-1', channel: 'organic', timestamp: new Date('2024-01-01') }),
      makeTouchpoint({ eventId: 'tp-2', channel: 'paid', timestamp: new Date('2024-01-05') }),
      makeTouchpoint({ eventId: 'tp-3', channel: 'organic', timestamp: new Date('2024-01-10') }),
    ];

    const journey = makeJourney(touchpoints);
    const results = model.compute(journey, channelWeights);

    expect(results).toHaveLength(3);
    // organic (weight 0.6) appears twice -> each organic touchpoint gets 0.3
    // paid (weight 0.4) appears once -> gets 0.4
    // Total raw = 0.3 + 0.4 + 0.3 = 1.0 (already normalized)
    expect(results[0].credit).toBeCloseTo(0.3, 10);  // organic #1
    expect(results[1].credit).toBeCloseTo(0.4, 10);  // paid
    expect(results[2].credit).toBeCloseTo(0.3, 10);  // organic #2
    assertCreditsSumToOne(results);
  });

  it('should handle channels in journey not present in weights', () => {
    const channelWeights = { organic: 0.6, paid: 0.4 };

    // "email" is not in weights
    const touchpoints: Touchpoint[] = [
      makeTouchpoint({ eventId: 'tp-1', channel: 'organic', timestamp: new Date('2024-01-01') }),
      makeTouchpoint({ eventId: 'tp-2', channel: 'email', timestamp: new Date('2024-01-05') }),
    ];

    const journey = makeJourney(touchpoints);
    const results = model.compute(journey, channelWeights);

    expect(results).toHaveLength(2);
    // organic gets 0.6 raw, email gets 0 raw, total = 0.6
    // Normalized: organic = 1.0, email = 0.0
    expect(results[0].credit).toBeCloseTo(1.0, 10);
    expect(results[1].credit).toBeCloseTo(0.0, 10);
    assertCreditsSumToOne(results);
  });

  it('should store computed weights and allow retrieval', () => {
    const journeys: Journey[] = Array.from({ length: 5 }, (_, i) =>
      makeJourney(
        [
          makeTouchpoint({
            eventId: `tp-${i}`,
            channel: 'organic',
            timestamp: new Date('2024-01-10'),
          }),
        ],
        { conversionId: `conv-${i}` }
      )
    );

    expect(model.getChannelWeights()).toBeNull();
    model.computeMarkovWeights(journeys);
    const weights = model.getChannelWeights();
    expect(weights).not.toBeNull();
    expect(weights!['organic']).toBeCloseTo(1.0, 5);
  });

  it('should compute after calling computeMarkovWeights without explicit weights', () => {
    const journeys: Journey[] = Array.from({ length: 5 }, (_, i) =>
      makeJourney(
        [
          makeTouchpoint({
            eventId: `tp-${i}`,
            channel: 'organic',
            timestamp: new Date('2024-01-10'),
          }),
        ],
        { conversionId: `conv-${i}` }
      )
    );

    model.computeMarkovWeights(journeys);
    // Should work without explicit weights since computeMarkovWeights stores them
    const results = model.compute(journeys[0]);
    expect(results).toHaveLength(1);
    assertCreditsSumToOne(results);
  });

  it('should produce meaningful differences between channels with Markov chain', () => {
    // Create a dataset where channel A is critical (always appears before conversion)
    // and channel B is less critical (only sometimes appears)
    const journeys: Journey[] = [
      // A -> conversion (A is always present)
      ...Array.from({ length: 30 }, (_, i) =>
        makeJourney(
          [
            makeTouchpoint({
              eventId: `solo-a-${i}`,
              channel: 'channel_a',
              timestamp: new Date('2024-01-10'),
            }),
          ],
          { conversionId: `conv-solo-a-${i}` }
        )
      ),
      // B -> A -> conversion
      ...Array.from({ length: 20 }, (_, i) =>
        makeJourney(
          [
            makeTouchpoint({
              eventId: `ba-b-${i}`,
              channel: 'channel_b',
              timestamp: new Date('2024-01-08'),
            }),
            makeTouchpoint({
              eventId: `ba-a-${i}`,
              channel: 'channel_a',
              timestamp: new Date('2024-01-10'),
            }),
          ],
          { conversionId: `conv-ba-${i}` }
        )
      ),
    ];

    const weights = model.computeMarkovWeights(journeys);

    // Channel A appears in all journeys, so removing it should have a larger effect
    expect(weights['channel_a']).toBeGreaterThan(weights['channel_b']);
    expect(weights['channel_a'] + weights['channel_b']).toBeCloseTo(1.0, 10);
  });
});

// =============================================================================
// Attribution Engine Tests
// =============================================================================

describe('AttributionEngine', () => {
  let engine: AttributionEngine;

  beforeEach(() => {
    engine = new AttributionEngine();
  });

  it('should list all available models', () => {
    const models = engine.getAvailableModels();
    expect(models).toContain('first_touch');
    expect(models).toContain('last_touch');
    expect(models).toContain('linear');
    expect(models).toContain('time_decay');
    expect(models).toContain('position_based');
    expect(models).toContain('data_driven');
  });

  it('should compute first_touch attribution via engine', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = engine.computeForJourney('first_touch', journey);
    expect(results).toHaveLength(5);
    expect(results[0].credit).toBe(1.0);
    assertCreditsSumToOne(results);
  });

  it('should compute last_touch attribution via engine', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = engine.computeForJourney('last_touch', journey);
    expect(results).toHaveLength(5);
    expect(results[4].credit).toBe(1.0);
    assertCreditsSumToOne(results);
  });

  it('should compute linear attribution via engine', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = engine.computeForJourney('linear', journey);
    expect(results).toHaveLength(5);
    results.forEach((r) => expect(r.credit).toBeCloseTo(0.2, 10));
    assertCreditsSumToOne(results);
  });

  it('should compute time_decay attribution via engine', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = engine.computeForJourney('time_decay', journey);
    expect(results).toHaveLength(5);
    // Later touchpoints should have more credit
    for (let i = 0; i < results.length - 1; i++) {
      expect(results[i].credit).toBeLessThan(results[i + 1].credit);
    }
    assertCreditsSumToOne(results);
  });

  it('should compute position_based attribution via engine', () => {
    const journey = makeJourney(manyTouchpoints);
    const results = engine.computeForJourney('position_based', journey);
    expect(results).toHaveLength(5);
    expect(results[0].credit).toBeCloseTo(0.4, 10);
    expect(results[4].credit).toBeCloseTo(0.4, 10);
    assertCreditsSumToOne(results);
  });

  it('should throw when using computeForJourney with data_driven', () => {
    const journey = makeJourney(manyTouchpoints);
    expect(() => engine.computeForJourney('data_driven', journey)).toThrow();
  });

  it('should throw for unknown model name', () => {
    const journey = makeJourney(manyTouchpoints);
    expect(() =>
      engine.computeForJourney('nonexistent' as any, journey)
    ).toThrow(/unknown/i);
  });

  it('should compute batch attribution across multiple journeys', () => {
    const journey1 = makeJourney(twoTouchpoints, { conversionId: 'conv-1', revenue: 100 });
    const journey2 = makeJourney(manyTouchpoints, { conversionId: 'conv-2', revenue: 200 });

    const results = engine.computeBatch('linear', [journey1, journey2]);

    // 2 + 5 = 7 total results
    expect(results).toHaveLength(7);

    // Check journey 1 results
    const j1Results = results.filter((r) => r.conversionId === 'conv-1');
    expect(j1Results).toHaveLength(2);
    assertCreditsSumToOne(j1Results);

    // Check journey 2 results
    const j2Results = results.filter((r) => r.conversionId === 'conv-2');
    expect(j2Results).toHaveLength(5);
    assertCreditsSumToOne(j2Results);
    assertRevenueSumsCorrectly(j2Results, 200);
  });

  it('should throw when using computeBatch with data_driven', () => {
    expect(() =>
      engine.computeBatch('data_driven', [makeJourney(singleTouchpoint)])
    ).toThrow();
  });

  it('should compute data-driven attribution end-to-end', () => {
    const journeys: Journey[] = [
      ...Array.from({ length: 15 }, (_, i) =>
        makeJourney(
          [
            makeTouchpoint({
              eventId: `a-${i}`,
              channel: 'organic',
              timestamp: new Date('2024-01-05'),
            }),
            makeTouchpoint({
              eventId: `b-${i}`,
              channel: 'paid',
              timestamp: new Date('2024-01-10'),
            }),
          ],
          { conversionId: `conv-${i}`, revenue: 50 }
        )
      ),
      ...Array.from({ length: 10 }, (_, i) =>
        makeJourney(
          [
            makeTouchpoint({
              eventId: `c-${i}`,
              channel: 'paid',
              timestamp: new Date('2024-01-08'),
            }),
          ],
          { conversionId: `conv-paid-${i}`, revenue: 75 }
        )
      ),
    ];

    const { channelWeights, results } = engine.computeDataDriven(journeys);

    // Weights should sum to 1
    const weightSum = Object.values(channelWeights).reduce((s, w) => s + w, 0);
    expect(weightSum).toBeCloseTo(1.0, 10);

    // Should have results for all journeys
    // 15 journeys with 2 touchpoints + 10 journeys with 1 touchpoint = 40 results
    expect(results).toHaveLength(40);

    // Each journey's results should sum to 1
    const convIds = new Set(results.map((r) => r.conversionId));
    for (const convId of convIds) {
      const journeyResults = results.filter((r) => r.conversionId === convId);
      assertCreditsSumToOne(journeyResults);
    }
  });

  it('should allow registering custom models', () => {
    const customModel = {
      name: 'custom',
      compute: (journey: Journey): AttributionResult[] => {
        return journey.touchpoints.map((tp, i) => ({
          conversionId: journey.conversion.conversionId,
          touchpointEventId: tp.eventId,
          credit: i === 0 ? 1 : 0,
          attributedRevenue: i === 0 ? journey.conversion.revenue : 0,
          touchpointPosition: i,
          journeyLength: journey.touchpoints.length,
        }));
      },
    };

    engine.registerModel(customModel);
    expect(engine.getAvailableModels()).toContain('custom');
  });
});

// =============================================================================
// Cross-Model Invariant Tests
// =============================================================================

describe('Cross-Model Invariants', () => {
  const models = [
    new FirstTouchModel(),
    new LastTouchModel(),
    new LinearModel(),
    new TimeDecayModel(),
    new PositionBasedModel(),
  ];

  const journeys = [
    makeJourney(singleTouchpoint, { revenue: 50 }),
    makeJourney(twoTouchpoints, { revenue: 200 }),
    makeJourney(manyTouchpoints, { revenue: 1000 }),
  ];

  for (const model of models) {
    describe(`${model.name}`, () => {
      for (const journey of journeys) {
        const tpCount = journey.touchpoints.length;

        it(`credits sum to 1.0 for journey with ${tpCount} touchpoint(s)`, () => {
          const results = model.compute(journey);
          assertCreditsSumToOne(results);
        });

        it(`attributed revenue sums correctly for journey with ${tpCount} touchpoint(s)`, () => {
          const results = model.compute(journey);
          assertRevenueSumsCorrectly(results, journey.conversion.revenue);
        });

        it(`returns correct number of results for journey with ${tpCount} touchpoint(s)`, () => {
          const results = model.compute(journey);
          expect(results).toHaveLength(tpCount);
        });

        it(`all credits are non-negative for journey with ${tpCount} touchpoint(s)`, () => {
          const results = model.compute(journey);
          results.forEach((r) => {
            expect(r.credit).toBeGreaterThanOrEqual(0);
          });
        });

        it(`sets correct journeyLength for journey with ${tpCount} touchpoint(s)`, () => {
          const results = model.compute(journey);
          results.forEach((r) => {
            expect(r.journeyLength).toBe(tpCount);
          });
        });

        it(`sets correct conversionId for journey with ${tpCount} touchpoint(s)`, () => {
          const results = model.compute(journey);
          results.forEach((r) => {
            expect(r.conversionId).toBe(journey.conversion.conversionId);
          });
        });
      }
    });
  }
});

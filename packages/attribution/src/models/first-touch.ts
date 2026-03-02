import type { Journey, AttributionResult, AttributionModel } from '@attribridge/shared';

/**
 * First Touch Attribution Model
 *
 * Assigns 100% of the conversion credit to the first touchpoint in the journey.
 * This model is useful for understanding which channels are most effective at
 * introducing new prospects into the funnel.
 */
export class FirstTouchModel implements AttributionModel {
  public readonly name = 'first_touch';

  compute(journey: Journey): AttributionResult[] {
    const { touchpoints, conversion } = journey;

    if (touchpoints.length === 0) {
      return [];
    }

    // Sort touchpoints chronologically to ensure we identify the true first touch
    const sorted = [...touchpoints].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );

    return sorted.map((tp, index) => ({
      conversionId: conversion.conversionId,
      touchpointEventId: tp.eventId,
      // 100% credit to the first touchpoint, 0% to all others
      credit: index === 0 ? 1.0 : 0.0,
      attributedRevenue: index === 0 ? conversion.revenue : 0.0,
      touchpointPosition: index,
      journeyLength: sorted.length,
    }));
  }
}

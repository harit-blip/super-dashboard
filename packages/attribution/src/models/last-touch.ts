import type { Journey, AttributionResult, AttributionModel } from '@attribridge/shared';

/**
 * Last Touch Attribution Model
 *
 * Assigns 100% of the conversion credit to the last touchpoint in the journey.
 * This model emphasizes the closing interaction -- the touchpoint that directly
 * preceded the conversion event.
 */
export class LastTouchModel implements AttributionModel {
  public readonly name = 'last_touch';

  compute(journey: Journey): AttributionResult[] {
    const { touchpoints, conversion } = journey;

    if (touchpoints.length === 0) {
      return [];
    }

    // Sort touchpoints chronologically to ensure we identify the true last touch
    const sorted = [...touchpoints].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );

    const lastIndex = sorted.length - 1;

    return sorted.map((tp, index) => ({
      conversionId: conversion.conversionId,
      touchpointEventId: tp.eventId,
      // 100% credit to the last touchpoint, 0% to all others
      credit: index === lastIndex ? 1.0 : 0.0,
      attributedRevenue: index === lastIndex ? conversion.revenue : 0.0,
      touchpointPosition: index,
      journeyLength: sorted.length,
    }));
  }
}

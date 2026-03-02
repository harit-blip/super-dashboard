import type { Journey, AttributionResult, AttributionModel } from '@attribridge/shared';

/**
 * Linear Attribution Model
 *
 * Distributes conversion credit equally across all touchpoints in the journey.
 * Each touchpoint receives 1/N of the total credit, where N is the number of
 * touchpoints. This model treats every interaction as equally important.
 */
export class LinearModel implements AttributionModel {
  public readonly name = 'linear';

  compute(journey: Journey): AttributionResult[] {
    const { touchpoints, conversion } = journey;

    if (touchpoints.length === 0) {
      return [];
    }

    // Sort touchpoints chronologically for consistent ordering
    const sorted = [...touchpoints].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );

    // Equal credit per touchpoint: 1 / N
    const credit = 1.0 / sorted.length;
    const attributedRevenue = conversion.revenue / sorted.length;

    return sorted.map((tp, index) => ({
      conversionId: conversion.conversionId,
      touchpointEventId: tp.eventId,
      credit,
      attributedRevenue,
      touchpointPosition: index,
      journeyLength: sorted.length,
    }));
  }
}

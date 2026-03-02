import type { Journey, AttributionResult, AttributionModel } from '@attribridge/shared';

/**
 * Time Decay Attribution Model
 *
 * Assigns more credit to touchpoints that occurred closer to the conversion event.
 * Uses an exponential decay function based on half-life:
 *
 *   raw_weight(tp) = 2^( -(conversionTime - touchpointTime) / halfLife )
 *
 * The half-life parameter controls how quickly credit decays. With a 7-day half-life
 * (default), a touchpoint that occurred 7 days before conversion receives half the
 * credit of one that occurred at conversion time. A touchpoint 14 days before
 * receives 1/4 the credit, and so on.
 *
 * After computing raw weights, they are normalized so all credits sum to 1.0.
 */
export class TimeDecayModel implements AttributionModel {
  public readonly name = 'time_decay';

  /** Half-life in hours. Default is 168 hours (7 days). */
  private readonly halfLifeHours: number;

  constructor(halfLifeHours: number = 168) {
    if (halfLifeHours <= 0) {
      throw new Error('halfLifeHours must be a positive number');
    }
    this.halfLifeHours = halfLifeHours;
  }

  compute(journey: Journey): AttributionResult[] {
    const { touchpoints, conversion } = journey;

    if (touchpoints.length === 0) {
      return [];
    }

    // Sort touchpoints chronologically
    const sorted = [...touchpoints].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );

    const conversionTimeMs = conversion.timestamp.getTime();
    const halfLifeMs = this.halfLifeHours * 60 * 60 * 1000;

    // Compute raw weights using exponential decay formula:
    //   weight = 2^( -(conversionTime - touchpointTime) / halfLife )
    //
    // Touchpoints closer to conversion get higher weights.
    // A touchpoint at exactly conversion time gets weight = 2^0 = 1.0
    // A touchpoint one half-life before conversion gets weight = 2^(-1) = 0.5
    const rawWeights = sorted.map((tp) => {
      const timeDiffMs = conversionTimeMs - tp.timestamp.getTime();
      return Math.pow(2, -(timeDiffMs / halfLifeMs));
    });

    // Normalize weights so they sum to 1.0
    const totalWeight = rawWeights.reduce((sum, w) => sum + w, 0);

    return sorted.map((tp, index) => {
      const normalizedCredit = rawWeights[index] / totalWeight;
      return {
        conversionId: conversion.conversionId,
        touchpointEventId: tp.eventId,
        credit: normalizedCredit,
        attributedRevenue: normalizedCredit * conversion.revenue,
        touchpointPosition: index,
        journeyLength: sorted.length,
      };
    });
  }
}

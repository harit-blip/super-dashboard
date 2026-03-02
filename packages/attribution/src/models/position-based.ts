import type { Journey, AttributionResult, AttributionModel } from '@attribridge/shared';

/**
 * Position-Based (U-Shaped) Attribution Model
 *
 * Assigns higher credit to the first and last touchpoints, with remaining credit
 * distributed equally among middle touchpoints. The default configuration is often
 * called the "40-20-40" model:
 *   - First touchpoint: 40% credit
 *   - Last touchpoint:  40% credit
 *   - Middle touchpoints: 20% split equally
 *
 * Edge cases:
 *   - 1 touchpoint:  receives 100% credit (it is both first and last)
 *   - 2 touchpoints: split proportionally based on firstWeight / lastWeight
 *                     e.g., 40/40 -> 50%/50%, 30/40 -> ~43%/57%
 *   - 3+ touchpoints: standard position-based allocation
 */
export class PositionBasedModel implements AttributionModel {
  public readonly name = 'position_based';

  /** Weight assigned to the first touchpoint (0 to 1). */
  private readonly firstWeight: number;

  /** Weight assigned to the last touchpoint (0 to 1). */
  private readonly lastWeight: number;

  constructor(firstWeight: number = 0.4, lastWeight: number = 0.4) {
    if (firstWeight < 0 || lastWeight < 0) {
      throw new Error('Weights must be non-negative');
    }
    if (firstWeight + lastWeight > 1.0 + 1e-9) {
      throw new Error('Sum of firstWeight and lastWeight must not exceed 1.0');
    }
    this.firstWeight = firstWeight;
    this.lastWeight = lastWeight;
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

    const credits = this.computeCredits(sorted.length);

    return sorted.map((tp, index) => ({
      conversionId: conversion.conversionId,
      touchpointEventId: tp.eventId,
      credit: credits[index],
      attributedRevenue: credits[index] * conversion.revenue,
      touchpointPosition: index,
      journeyLength: sorted.length,
    }));
  }

  /**
   * Compute the credit distribution for a given number of touchpoints.
   *
   * @param count - Number of touchpoints in the journey
   * @returns Array of credit values summing to 1.0
   */
  private computeCredits(count: number): number[] {
    if (count === 1) {
      // Single touchpoint is both first and last -- gets all credit
      return [1.0];
    }

    if (count === 2) {
      // Two touchpoints: split proportionally based on first/last weights.
      // If firstWeight=0.4, lastWeight=0.4, each gets 0.5.
      // If firstWeight=0.3, lastWeight=0.4, first gets 3/7, last gets 4/7.
      const total = this.firstWeight + this.lastWeight;
      if (total === 0) {
        // Both weights are zero -- split equally
        return [0.5, 0.5];
      }
      return [this.firstWeight / total, this.lastWeight / total];
    }

    // 3+ touchpoints: standard position-based allocation
    const middleCount = count - 2;
    // Remaining weight for middle touchpoints: 1 - first - last
    const middleTotal = 1.0 - this.firstWeight - this.lastWeight;
    const middleCredit = middleTotal / middleCount;

    const credits: number[] = [this.firstWeight];
    for (let i = 0; i < middleCount; i++) {
      credits.push(middleCredit);
    }
    credits.push(this.lastWeight);

    return credits;
  }
}

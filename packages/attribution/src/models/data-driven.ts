import type { Journey, AttributionResult, AttributionModel } from '@attribridge/shared';

/**
 * Data-Driven Attribution Model (Markov Chain with Removal Effect)
 *
 * This model uses a Markov chain to estimate the contribution of each marketing
 * channel based on observed customer journey data. The key idea is the "removal
 * effect": for each channel, we remove it from the transition graph and measure
 * how much the overall conversion probability drops. Channels whose removal
 * causes a larger drop in conversions are deemed more important.
 *
 * Algorithm Overview:
 * 1. Build a transition matrix from observed journey sequences.
 *    States: "start", each unique channel, "conversion", "null" (drop-off).
 * 2. Compute the baseline conversion probability using absorbing Markov chain math.
 * 3. For each channel, remove it (redirect its transitions to "null") and
 *    recompute the conversion probability.
 * 4. The removal effect for each channel = 1 - (conversion_without / conversion_with).
 * 5. Normalize removal effects across channels so they sum to 1.0.
 *
 * These normalized weights represent each channel's contribution and can be
 * applied to individual journeys.
 */

/**
 * Map of channel names to their normalized attribution weights (summing to 1.0).
 */
export type ChannelWeights = Record<string, number>;

export class DataDrivenModel implements AttributionModel {
  public readonly name = 'data_driven';

  /**
   * Pre-computed channel weights from the Markov chain analysis.
   * Must be set via computeMarkovWeights() before calling compute().
   */
  private channelWeights: ChannelWeights | null = null;

  /**
   * Compute attribution for a single journey using pre-computed channel weights.
   *
   * Each touchpoint receives credit based on its channel's weight. When multiple
   * touchpoints in the same journey share a channel, that channel's weight is
   * split equally among them.
   *
   * @param journey - The customer journey to attribute
   * @returns Attribution results for each touchpoint
   * @throws Error if channel weights have not been computed yet
   */
  compute(journey: Journey): AttributionResult[];

  /**
   * Compute attribution for a single journey using provided channel weights.
   *
   * @param journey - The customer journey to attribute
   * @param channelWeights - Pre-computed channel weights to use
   * @returns Attribution results for each touchpoint
   */
  compute(journey: Journey, channelWeights: ChannelWeights): AttributionResult[];

  compute(journey: Journey, channelWeights?: ChannelWeights): AttributionResult[] {
    const weights = channelWeights ?? this.channelWeights;
    if (!weights) {
      throw new Error(
        'Channel weights have not been computed. Call computeMarkovWeights() first ' +
        'or pass channelWeights as a parameter.'
      );
    }

    const { touchpoints, conversion } = journey;

    if (touchpoints.length === 0) {
      return [];
    }

    // Sort touchpoints chronologically
    const sorted = [...touchpoints].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );

    // Count how many touchpoints exist per channel in this journey.
    // When a channel appears multiple times, its weight is split among those touchpoints.
    const channelCounts = new Map<string, number>();
    for (const tp of sorted) {
      channelCounts.set(tp.channel, (channelCounts.get(tp.channel) ?? 0) + 1);
    }

    // Compute raw credit for each touchpoint:
    //   credit(tp) = channelWeight(tp.channel) / count(tp.channel in journey)
    const rawCredits = sorted.map((tp) => {
      const channelWeight = weights[tp.channel] ?? 0;
      const count = channelCounts.get(tp.channel) ?? 1;
      return channelWeight / count;
    });

    // Normalize credits to sum to 1.0 (handles channels not present in weights)
    const totalCredit = rawCredits.reduce((sum, c) => sum + c, 0);

    return sorted.map((tp, index) => {
      const normalizedCredit = totalCredit > 0 ? rawCredits[index] / totalCredit : 1 / sorted.length;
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

  /**
   * Analyze all customer journeys to compute channel weights using a Markov chain
   * with the removal effect method.
   *
   * This is the core algorithm:
   * 1. Extract channel sequences from journeys (including non-converting paths).
   * 2. Build a transition probability matrix.
   * 3. Compute baseline conversion rate via absorbing Markov chain.
   * 4. Remove each channel one at a time and recompute conversion rate.
   * 5. The removal effect = 1 - P(conv without channel) / P(conv with all channels).
   * 6. Normalize removal effects to get final channel weights.
   *
   * @param allJourneys - All observed journeys (both converting and implicitly converting here)
   * @returns Normalized channel weights (channel name -> weight, summing to 1.0)
   */
  computeMarkovWeights(allJourneys: Journey[]): ChannelWeights {
    if (allJourneys.length === 0) {
      this.channelWeights = {};
      return {};
    }

    // -----------------------------------------------------------------------
    // Step 1: Extract unique channels and build path sequences
    // -----------------------------------------------------------------------

    const channelSet = new Set<string>();
    const paths: string[][] = [];

    for (const journey of allJourneys) {
      const sorted = [...journey.touchpoints].sort(
        (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
      );
      const channelPath = sorted.map((tp) => tp.channel);
      for (const ch of channelPath) {
        channelSet.add(ch);
      }
      paths.push(channelPath);
    }

    const channels = Array.from(channelSet).sort();

    // -----------------------------------------------------------------------
    // Step 2: Build transition matrix
    // -----------------------------------------------------------------------
    // States: "start", ...channels, "conversion", "null"
    // "start" -> first channel in each path
    // channel_i -> channel_{i+1} (sequential transitions within a path)
    // last channel -> "conversion" (all provided journeys converted)
    //
    // We also need non-converting journeys to model the "null" absorbing state.
    // Since we only receive converting journeys, we model drop-off implicitly:
    // each channel state has some probability of going to "null" based on paths
    // that could have ended. For a purely converting dataset, we add a small
    // null transition probability to avoid degenerate matrices.

    const SPECIAL_STATES = ['start', 'conversion', 'null'] as const;
    const allStates = ['start', ...channels, 'conversion', 'null'];
    const stateIndex = new Map<string, number>();
    allStates.forEach((s, i) => stateIndex.set(s, i));
    const n = allStates.length;

    // Raw transition counts
    const transitionCounts: number[][] = Array.from({ length: n }, () =>
      Array(n).fill(0)
    );

    for (const path of paths) {
      if (path.length === 0) continue;

      // start -> first channel
      const startIdx = stateIndex.get('start')!;
      const firstChIdx = stateIndex.get(path[0])!;
      transitionCounts[startIdx][firstChIdx]++;

      // Channel-to-channel transitions
      for (let i = 0; i < path.length - 1; i++) {
        const fromIdx = stateIndex.get(path[i])!;
        const toIdx = stateIndex.get(path[i + 1])!;
        transitionCounts[fromIdx][toIdx]++;
      }

      // Last channel -> conversion
      const lastChIdx = stateIndex.get(path[path.length - 1])!;
      const convIdx = stateIndex.get('conversion')!;
      transitionCounts[lastChIdx][convIdx]++;
    }

    // Add small null transitions for channel states to avoid degenerate case
    // where conversion probability is exactly 1.0 (which would make removal
    // effects all zero). This represents a small probability of drop-off at
    // each stage.
    const nullIdx = stateIndex.get('null')!;
    for (const ch of channels) {
      const chIdx = stateIndex.get(ch)!;
      const rowSum = transitionCounts[chIdx].reduce((a, b) => a + b, 0);
      // Add null transitions proportional to 1% of total outgoing transitions
      // This ensures the model can differentiate between channels
      const nullCount = Math.max(1, Math.ceil(rowSum * 0.01));
      transitionCounts[chIdx][nullIdx] += nullCount;
    }

    // Absorbing states: conversion and null transition to themselves
    const convIdx = stateIndex.get('conversion')!;
    transitionCounts[convIdx][convIdx] = 1;
    transitionCounts[nullIdx][nullIdx] = 1;

    // Normalize rows to get transition probabilities
    const transitionMatrix = this.normalizeRows(transitionCounts);

    // -----------------------------------------------------------------------
    // Step 3: Compute baseline conversion probability
    // -----------------------------------------------------------------------
    const baselineConvProb = this.computeConversionProbability(
      transitionMatrix,
      allStates,
      stateIndex
    );

    // -----------------------------------------------------------------------
    // Step 4: Remove each channel and compute conversion probability
    // -----------------------------------------------------------------------
    const removalEffects = new Map<string, number>();

    for (const channel of channels) {
      const chIdx = stateIndex.get(channel)!;

      // Create modified transition matrix: redirect all transitions TO the
      // removed channel to "null" instead
      const modified = transitionMatrix.map((row) => [...row]);

      // For every state that transitions to the removed channel,
      // redirect that probability to "null"
      for (let i = 0; i < n; i++) {
        if (modified[i][chIdx] > 0) {
          modified[i][nullIdx] += modified[i][chIdx];
          modified[i][chIdx] = 0;
        }
      }

      // Also remove outgoing transitions from the channel (set row to go to null)
      modified[chIdx] = Array(n).fill(0);
      modified[chIdx][nullIdx] = 1;

      const convProbWithout = this.computeConversionProbability(
        modified,
        allStates,
        stateIndex
      );

      // Removal effect: how much conversion probability drops when channel is removed
      // removal_effect = 1 - P(conv without channel) / P(conv with all channels)
      const effect =
        baselineConvProb > 0
          ? 1 - convProbWithout / baselineConvProb
          : 0;

      // Clamp to non-negative (numerical precision can cause tiny negatives)
      removalEffects.set(channel, Math.max(0, effect));
    }

    // -----------------------------------------------------------------------
    // Step 5: Normalize removal effects to get final channel weights
    // -----------------------------------------------------------------------
    const totalEffect = Array.from(removalEffects.values()).reduce(
      (sum, e) => sum + e,
      0
    );

    const weights: ChannelWeights = {};
    if (totalEffect > 0) {
      for (const [channel, effect] of removalEffects) {
        weights[channel] = effect / totalEffect;
      }
    } else {
      // Fallback: equal weights if no removal effects detected
      const equalWeight = 1 / channels.length;
      for (const channel of channels) {
        weights[channel] = equalWeight;
      }
    }

    this.channelWeights = weights;
    return weights;
  }

  /**
   * Get the currently stored channel weights, or null if not yet computed.
   */
  getChannelWeights(): ChannelWeights | null {
    return this.channelWeights ? { ...this.channelWeights } : null;
  }

  // =========================================================================
  // Private helper methods
  // =========================================================================

  /**
   * Normalize each row of a matrix so that row values sum to 1.0.
   * Rows with zero sum remain as zeros.
   */
  private normalizeRows(matrix: number[][]): number[][] {
    return matrix.map((row) => {
      const sum = row.reduce((a, b) => a + b, 0);
      if (sum === 0) return row.map(() => 0);
      return row.map((val) => val / sum);
    });
  }

  /**
   * Compute the probability of reaching "conversion" from "start" in an
   * absorbing Markov chain.
   *
   * The chain has two absorbing states: "conversion" and "null".
   * All channel states are transient.
   *
   * For an absorbing Markov chain, the canonical form of the transition matrix is:
   *
   *   P = | Q  R |
   *       | 0  I |
   *
   * Where:
   *   Q = transitions among transient states (start + channels)
   *   R = transitions from transient states to absorbing states (conversion, null)
   *   I = identity matrix for absorbing states
   *
   * The fundamental matrix is N = (I - Q)^(-1)
   * The absorption probability matrix is B = N * R
   *
   * B[start][conversion] gives us the probability of eventually converting.
   *
   * @param matrix - Full transition probability matrix
   * @param allStates - Ordered list of state names
   * @param stateIndex - Map of state name to matrix index
   * @returns Probability of reaching "conversion" from "start"
   */
  private computeConversionProbability(
    matrix: number[][],
    allStates: string[],
    stateIndex: Map<string, number>
  ): number {
    // Identify transient states (start + channels) and absorbing states (conversion, null)
    const absorbingStates = ['conversion', 'null'];
    const transientStates = allStates.filter(
      (s) => !absorbingStates.includes(s)
    );

    const t = transientStates.length; // number of transient states
    const a = absorbingStates.length; // number of absorbing states

    if (t === 0) return 0;

    // Build Q matrix (transient -> transient transitions)
    const Q: number[][] = Array.from({ length: t }, () => Array(t).fill(0));
    for (let i = 0; i < t; i++) {
      for (let j = 0; j < t; j++) {
        const fromIdx = stateIndex.get(transientStates[i])!;
        const toIdx = stateIndex.get(transientStates[j])!;
        Q[i][j] = matrix[fromIdx][toIdx];
      }
    }

    // Build R matrix (transient -> absorbing transitions)
    const R: number[][] = Array.from({ length: t }, () => Array(a).fill(0));
    for (let i = 0; i < t; i++) {
      for (let j = 0; j < a; j++) {
        const fromIdx = stateIndex.get(transientStates[i])!;
        const toIdx = stateIndex.get(absorbingStates[j])!;
        R[i][j] = matrix[fromIdx][toIdx];
      }
    }

    // Compute N = (I - Q)^(-1) -- the fundamental matrix
    // First, compute (I - Q)
    const IminusQ: number[][] = Array.from({ length: t }, (_, i) =>
      Array.from({ length: t }, (_, j) => (i === j ? 1 : 0) - Q[i][j])
    );

    // Invert (I - Q) using Gaussian elimination with partial pivoting
    const N = this.invertMatrix(IminusQ);
    if (!N) {
      // Matrix is singular -- return 0 as a safe fallback
      return 0;
    }

    // Compute B = N * R (absorption probabilities)
    const B: number[][] = Array.from({ length: t }, () => Array(a).fill(0));
    for (let i = 0; i < t; i++) {
      for (let j = 0; j < a; j++) {
        let sum = 0;
        for (let k = 0; k < t; k++) {
          sum += N[i][k] * R[k][j];
        }
        B[i][j] = sum;
      }
    }

    // Find the index of "start" in transient states and "conversion" in absorbing states
    const startTransientIdx = transientStates.indexOf('start');
    const convAbsorbingIdx = absorbingStates.indexOf('conversion');

    if (startTransientIdx === -1 || convAbsorbingIdx === -1) {
      return 0;
    }

    // B[start][conversion] = probability of eventually being absorbed by "conversion"
    return Math.max(0, Math.min(1, B[startTransientIdx][convAbsorbingIdx]));
  }

  /**
   * Invert a square matrix using Gaussian elimination with partial pivoting.
   *
   * @param matrix - Square matrix to invert
   * @returns The inverted matrix, or null if the matrix is singular
   */
  private invertMatrix(matrix: number[][]): number[][] | null {
    const n = matrix.length;

    // Create augmented matrix [A | I]
    const augmented: number[][] = matrix.map((row, i) => {
      const identityRow = Array(n).fill(0);
      identityRow[i] = 1;
      return [...row, ...identityRow];
    });

    // Forward elimination with partial pivoting
    for (let col = 0; col < n; col++) {
      // Find the row with the largest absolute value in this column (pivot)
      let maxRow = col;
      let maxVal = Math.abs(augmented[col][col]);
      for (let row = col + 1; row < n; row++) {
        const absVal = Math.abs(augmented[row][col]);
        if (absVal > maxVal) {
          maxVal = absVal;
          maxRow = row;
        }
      }

      // Check for singularity
      if (maxVal < 1e-12) {
        return null;
      }

      // Swap rows if necessary
      if (maxRow !== col) {
        [augmented[col], augmented[maxRow]] = [augmented[maxRow], augmented[col]];
      }

      // Scale pivot row so the pivot element becomes 1
      const pivotVal = augmented[col][col];
      for (let j = 0; j < 2 * n; j++) {
        augmented[col][j] /= pivotVal;
      }

      // Eliminate all other rows in this column
      for (let row = 0; row < n; row++) {
        if (row === col) continue;
        const factor = augmented[row][col];
        if (factor === 0) continue;
        for (let j = 0; j < 2 * n; j++) {
          augmented[row][j] -= factor * augmented[col][j];
        }
      }
    }

    // Extract the inverse from the right half of the augmented matrix
    return augmented.map((row) => row.slice(n));
  }
}

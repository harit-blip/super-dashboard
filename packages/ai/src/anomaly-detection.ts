/**
 * Anomaly detection for marketing time-series data.
 *
 * Uses a modified Z-score approach based on the median and median absolute
 * deviation (MAD) which is robust to outliers — a critical property when the
 * goal is to *find* outliers in noisy ad-spend / conversion data.
 */

/** A single observation in a time-ordered series. */
export interface TimeSeriesPoint {
  /** ISO-8601 date string (e.g. "2025-06-15"). */
  date: string;
  /** Observed metric value (e.g. spend, ROAS, conversions). */
  value: number;
}

/** A detected anomaly in a time-series. */
export interface Anomaly {
  /** ISO-8601 date on which the anomaly occurred. */
  date: string;
  /** Name of the metric that exhibited anomalous behavior. */
  metric: string;
  /** Observed value on the anomaly date. */
  value: number;
  /** Expected value (rolling median) for the anomaly date. */
  expected: number;
  /** Absolute modified Z-score quantifying how far the value deviated. */
  deviation: number;
  /** Severity bucket derived from the Z-score magnitude. */
  severity: 'low' | 'medium' | 'high';
  /** Whether the anomaly was an unexpected increase or decrease. */
  direction: 'increase' | 'decrease';
  /** Human-readable description of the anomaly. */
  description: string;
}

/**
 * Detects anomalies in marketing time-series data using robust statistics.
 *
 * The detector operates on a rolling window so that seasonality and gradual
 * trend shifts do not generate false positives.
 */
export class AnomalyDetector {
  /**
   * Compute the median of a numeric array.
   *
   * @param values - Array of numbers (will not be mutated).
   * @returns The median value, or 0 for an empty array.
   */
  private median(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
      ? sorted[mid]!
      : (sorted[mid - 1]! + sorted[mid]!) / 2;
  }

  /**
   * Compute the Median Absolute Deviation (MAD) of a numeric array.
   *
   * MAD = median(|x_i - median(x)|)
   *
   * @param values - Array of numbers.
   * @returns The MAD value.
   */
  private mad(values: number[]): number {
    const med = this.median(values);
    const absoluteDeviations = values.map((v) => Math.abs(v - med));
    return this.median(absoluteDeviations);
  }

  /**
   * Map an absolute modified Z-score to a severity bucket.
   *
   * | |z| range | severity |
   * |-----------|----------|
   * | > 5       | high     |
   * | > 4       | medium   |
   * | > 3       | low      |
   *
   * Values with |z| <= 3 are not considered anomalies and are filtered
   * upstream; this method should only be called for confirmed anomalies.
   *
   * @param absZ - Absolute value of the modified Z-score.
   * @returns The severity level.
   */
  private severity(absZ: number): 'low' | 'medium' | 'high' {
    if (absZ > 5) return 'high';
    if (absZ > 4) return 'medium';
    return 'low';
  }

  /**
   * Detect anomalies in a time-series using the modified Z-score method.
   *
   * For each point in the series the algorithm considers a trailing window of
   * up to `windowSize` observations (default 30 days) and computes:
   *
   *   modified Z-score = 0.6745 * (x_i - median) / MAD
   *
   * The constant 0.6745 is the 0.75th quantile of the standard normal
   * distribution and makes the modified Z-score comparable in scale to a
   * standard Z-score for normally distributed data.
   *
   * Points whose |modified Z-score| exceeds the `threshold` (default 3.0) are
   * flagged as anomalies.
   *
   * @param series       - Chronologically ordered time-series observations.
   * @param metric       - Name of the metric (used in output labels).
   * @param threshold    - Modified Z-score threshold for anomaly detection (default 3.0).
   * @param windowSize   - Number of trailing observations in the rolling window (default 30).
   * @returns An array of detected {@link Anomaly} objects, ordered by date.
   */
  detectZScore(
    series: TimeSeriesPoint[],
    metric: string,
    threshold: number = 3.0,
    windowSize: number = 30,
  ): Anomaly[] {
    const anomalies: Anomaly[] = [];

    // We need at least a few data points to compute meaningful statistics.
    if (series.length < 3) {
      return anomalies;
    }

    for (let i = 0; i < series.length; i++) {
      // Determine the rolling window: up to `windowSize` points *preceding*
      // (and including) the current observation, but never fewer than 3.
      const windowStart = Math.max(0, i - windowSize + 1);
      const window = series.slice(windowStart, i + 1);

      if (window.length < 3) {
        continue;
      }

      const windowValues = window.map((p) => p.value);
      const med = this.median(windowValues);
      const madValue = this.mad(windowValues);

      // If MAD is zero every value in the window is identical.  A non-zero
      // deviation from that constant is treated as maximally anomalous; a zero
      // deviation is perfectly normal.
      const current = series[i]!;
      const diff = current.value - med;

      let modifiedZ: number;
      if (madValue === 0) {
        // All window values are the same.  If the current value also equals
        // the median it is not anomalous; otherwise assign a large score.
        modifiedZ = diff === 0 ? 0 : Infinity;
      } else {
        modifiedZ = (0.6745 * diff) / madValue;
      }

      const absZ = Math.abs(modifiedZ);

      if (absZ > threshold) {
        const direction: 'increase' | 'decrease' =
          diff > 0 ? 'increase' : 'decrease';
        const severityLevel = this.severity(absZ);
        const pctChange = med !== 0 ? ((diff / med) * 100).toFixed(1) : 'N/A';

        anomalies.push({
          date: current.date,
          metric,
          value: current.value,
          expected: med,
          deviation: Math.round(absZ * 100) / 100,
          severity: severityLevel,
          direction,
          description:
            `${severityLevel.toUpperCase()} anomaly: ${metric} was ${current.value.toLocaleString()} ` +
            `on ${current.date} (expected ~${med.toLocaleString()}, ` +
            `${direction} of ${pctChange}%, modified Z-score ${absZ.toFixed(2)}).`,
        });
      }
    }

    return anomalies;
  }
}

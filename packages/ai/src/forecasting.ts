/**
 * Time-series forecasting using the Holt-Winters additive method.
 *
 * This module implements triple exponential smoothing with additive
 * seasonality, which is well-suited for marketing metrics that exhibit
 * weekly patterns (e.g. lower weekend spend, Monday spikes in conversions).
 */

/** A single observation in a time-ordered series. */
export interface TimeSeriesPoint {
  /** ISO-8601 date string (e.g. "2025-06-15"). */
  date: string;
  /** Observed metric value. */
  value: number;
}

/** The output of a forecast operation. */
export interface ForecastResult {
  /** Point forecasts for each future date. */
  forecast: number[];
  /** Lower bound of the 95 % prediction interval. */
  lowerBound: number[];
  /** Upper bound of the 95 % prediction interval. */
  upperBound: number[];
  /** ISO-8601 date strings corresponding to each forecast point. */
  dates: string[];
}

/**
 * Produces time-series forecasts using Holt-Winters triple exponential
 * smoothing with additive seasonality.
 */
export class Forecaster {
  /**
   * Generate a forecast using the Holt-Winters additive method.
   *
   * ## Algorithm outline
   *
   * **Initialization (first full season)**
   * - Level (l_0): mean of the first season.
   * - Trend (b_0): average per-period change between the first two seasons
   *   (or zero if fewer than two full seasons are available).
   * - Seasonal components (s_0 .. s_{m-1}): deviation of each observation in
   *   the first season from the initial level.
   *
   * **Smoothing (observation-by-observation update)**
   * ```
   *   l_t = alpha  * (y_t - s_{t-m})       + (1 - alpha) * (l_{t-1} + b_{t-1})
   *   b_t = beta   * (l_t - l_{t-1})        + (1 - beta)  * b_{t-1}
   *   s_t = gamma  * (y_t - l_t)            + (1 - gamma) * s_{t-m}
   * ```
   *
   * **Forecasting**
   * ```
   *   y_{t+h} = l_t + h * b_t + s_{t - m + 1 + ((h - 1) mod m)}
   * ```
   *
   * **Prediction intervals**
   *
   * A 95 % interval is constructed as `forecast +/- 1.96 * sigma` where sigma
   * is the standard deviation of the in-sample one-step-ahead residuals.
   *
   * @param series        - Chronologically ordered historical observations.
   *                        Must contain at least one full season of data.
   * @param seasonLength  - Number of periods in one seasonal cycle (default 7 for weekly).
   * @param horizonDays   - Number of future periods to forecast (default 30).
   * @param alpha         - Level smoothing factor in (0, 1) (default 0.3).
   * @param beta          - Trend smoothing factor in (0, 1) (default 0.1).
   * @param gamma         - Seasonal smoothing factor in (0, 1) (default 0.3).
   * @returns A {@link ForecastResult} with point forecasts and 95 % bounds.
   * @throws {Error} If the series contains fewer observations than one season.
   */
  holtWinters(
    series: TimeSeriesPoint[],
    seasonLength: number = 7,
    horizonDays: number = 30,
    alpha: number = 0.3,
    beta: number = 0.1,
    gamma: number = 0.3,
  ): ForecastResult {
    const n = series.length;
    if (n < seasonLength) {
      throw new Error(
        `Holt-Winters requires at least one full season of data (${seasonLength} points). ` +
          `Received ${n}.`,
      );
    }

    const y = series.map((p) => p.value);

    // ---------------------------------------------------------------
    // 1. Initialization
    // ---------------------------------------------------------------

    // Initial level: mean of the first season.
    let level = 0;
    for (let i = 0; i < seasonLength; i++) {
      level += y[i]!;
    }
    level /= seasonLength;

    // Initial trend: if we have at least two full seasons, compute the
    // average per-period difference between corresponding points in the
    // first two seasons.  Otherwise default to zero.
    let trend = 0;
    if (n >= 2 * seasonLength) {
      for (let i = 0; i < seasonLength; i++) {
        trend += (y[seasonLength + i]! - y[i]!) / seasonLength;
      }
      trend /= seasonLength;
    }

    // Initial seasonal components: deviation of each observation in the
    // first season from the initial level.
    const seasonal: number[] = new Array(n + horizonDays).fill(0);
    for (let i = 0; i < seasonLength; i++) {
      seasonal[i] = y[i]! - level;
    }

    // ---------------------------------------------------------------
    // 2. Smoothing phase — update level, trend, seasonal for each obs
    // ---------------------------------------------------------------
    const residuals: number[] = [];

    for (let t = seasonLength; t < n; t++) {
      const observed = y[t]!;
      const prevSeasonal = seasonal[t - seasonLength]!;

      // One-step-ahead forecast (before updating components).
      const fitted = level + trend + prevSeasonal;
      residuals.push(observed - fitted);

      // Update level.
      const newLevel =
        alpha * (observed - prevSeasonal) + (1 - alpha) * (level + trend);

      // Update trend.
      const newTrend = beta * (newLevel - level) + (1 - beta) * trend;

      // Update seasonal.
      seasonal[t] = gamma * (observed - newLevel) + (1 - gamma) * prevSeasonal;

      level = newLevel;
      trend = newTrend;
    }

    // ---------------------------------------------------------------
    // 3. Compute residual standard deviation for prediction intervals
    // ---------------------------------------------------------------
    let sigma = 0;
    if (residuals.length > 1) {
      const meanResidual =
        residuals.reduce((sum, r) => sum + r, 0) / residuals.length;
      const variance =
        residuals.reduce((sum, r) => sum + (r - meanResidual) ** 2, 0) /
        (residuals.length - 1);
      sigma = Math.sqrt(variance);
    }

    // ---------------------------------------------------------------
    // 4. Forecasting phase
    // ---------------------------------------------------------------
    const forecast: number[] = [];
    const lowerBound: number[] = [];
    const upperBound: number[] = [];
    const dates: string[] = [];

    // Determine the last date in the series so we can generate future dates.
    const lastDate = new Date(series[n - 1]!.date);

    for (let h = 1; h <= horizonDays; h++) {
      // Seasonal index: wrap around using the most recently estimated
      // seasonal components.
      //
      // We want the seasonal component corresponding to position
      //   (n - seasonLength) + ((h - 1) mod seasonLength)
      // in the seasonal array, which is equivalent to picking the
      // correct day-of-week from the last full set of updated components.
      const seasonalIndex =
        n - seasonLength + ((h - 1) % seasonLength);
      const seasonalComponent = seasonal[seasonalIndex] ?? 0;

      const pointForecast = level + h * trend + seasonalComponent;

      // 95 % prediction interval.  For simplicity the interval width
      // grows with sqrt(h) to account for increasing uncertainty.
      const intervalWidth = 1.96 * sigma * Math.sqrt(h);

      forecast.push(Math.round(pointForecast * 100) / 100);
      lowerBound.push(
        Math.round((pointForecast - intervalWidth) * 100) / 100,
      );
      upperBound.push(
        Math.round((pointForecast + intervalWidth) * 100) / 100,
      );

      // Generate the forecast date.
      const forecastDate = new Date(lastDate);
      forecastDate.setDate(forecastDate.getDate() + h);
      dates.push(forecastDate.toISOString().slice(0, 10));
    }

    return { forecast, lowerBound, upperBound, dates };
  }
}

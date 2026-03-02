/**
 * @attribridge/ai — AI/ML pipeline for the AttriBridge marketing analytics platform.
 *
 * This package provides:
 * - **Anomaly detection** — modified Z-score analysis for marketing time-series.
 * - **Forecasting** — Holt-Winters triple exponential smoothing.
 * - **Recommendations** — budget re-allocation and creative fatigue detection.
 * - **LLM insights** — natural-language summaries and advice via Claude.
 */

export {
  AnomalyDetector,
  type Anomaly,
  type TimeSeriesPoint as AnomalyTimeSeriesPoint,
} from './anomaly-detection';

export {
  Forecaster,
  type ForecastResult,
  type TimeSeriesPoint as ForecastTimeSeriesPoint,
} from './forecasting';

export {
  RecommendationEngine,
  type CampaignMetricSummary,
  type BudgetRecommendation,
  type CreativeTimeSeries,
  type CreativeTimeSeriesPoint,
  type CreativeFatigueAlert,
} from './recommendations';

export {
  LLMInsights,
  type LLMInsightsOptions,
  type PerformanceMetrics,
  type ChannelMetrics,
  type AttributionSummary,
  type CampaignData,
} from './llm-insights';

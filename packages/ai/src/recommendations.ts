/**
 * Recommendation engine for marketing budget allocation and creative health.
 *
 * Provides two core capabilities:
 * 1. **Budget recommendations** — ranks campaigns by marginal ROAS and
 *    suggests budget re-allocations from under-performers to top performers.
 * 2. **Creative fatigue detection** — identifies ad creatives whose CTR is
 *    declining while impressions remain stable, signalling audience fatigue.
 */

/** Aggregated performance metrics for a single campaign. */
export interface CampaignMetricSummary {
  /** Unique campaign identifier. */
  campaignId: string;
  /** Human-readable campaign name. */
  name: string;
  /** Advertising platform (e.g. "google_ads", "meta"). */
  platform: string;
  /** Total spend in the reporting period. */
  spend: number;
  /** Total attributed revenue in the reporting period. */
  revenue: number;
  /** Return on ad spend (revenue / spend). */
  roas: number;
  /** Total conversions. */
  conversions: number;
  /** Cost per acquisition (spend / conversions). */
  cpa: number;
  /**
   * Recent spend trend as a fractional change (e.g. 0.05 = 5 % increase).
   * A positive value means spend is rising; negative means it is falling.
   */
  spendTrend: number;
}

/** A budget re-allocation recommendation for a single campaign. */
export interface BudgetRecommendation {
  /** Campaign identifier. */
  campaignId: string;
  /** Human-readable campaign name. */
  name: string;
  /** Current daily / period spend. */
  currentSpend: number;
  /** Recommended daily / period spend. */
  recommendedSpend: number;
  /** Percentage change from current to recommended (positive = increase). */
  changePercent: number;
  /** Plain-English explanation of why the change is recommended. */
  reason: string;
  /** Confidence level in the recommendation. */
  confidence: 'low' | 'medium' | 'high';
}

/** A single time-series observation for a creative asset. */
export interface CreativeTimeSeriesPoint {
  /** ISO-8601 date string. */
  date: string;
  /** Click-through rate on this date. */
  ctr: number;
  /** Number of impressions on this date. */
  impressions: number;
}

/** Input structure for creative fatigue detection. */
export interface CreativeTimeSeries {
  /** Unique creative identifier. */
  creativeId: string;
  /** Platform the creative runs on. */
  platform: string;
  /** Number of days the creative has been active. */
  daysActive: number;
  /** Daily observations ordered chronologically. */
  timeSeries: CreativeTimeSeriesPoint[];
}

/** Alert emitted when a creative shows signs of fatigue. */
export interface CreativeFatigueAlert {
  /** Unique creative identifier. */
  creativeId: string;
  /** Platform the creative runs on. */
  platform: string;
  /** Percentage decline in CTR over the evaluation window. */
  ctrDeclinePct: number;
  /** Total number of days the creative has been live. */
  daysActive: number;
  /** Plain-English recommended action. */
  recommendation: string;
}

/**
 * Generates actionable marketing recommendations from campaign performance
 * data.
 */
export class RecommendationEngine {
  /** Maximum fraction of a campaign's budget that can be reallocated in one cycle. */
  private static readonly MAX_REALLOCATION_PCT = 0.2;

  /** Minimum number of data points required for fatigue detection. */
  private static readonly FATIGUE_WINDOW_DAYS = 14;

  /** CTR decline threshold (fraction) to trigger a fatigue alert. */
  private static readonly FATIGUE_CTR_DECLINE_THRESHOLD = 0.2;

  /**
   * Maximum allowed coefficient of variation in impressions for a creative
   * to be considered "stable" during fatigue evaluation.
   */
  private static readonly IMPRESSION_STABILITY_CV = 0.3;

  /**
   * Generate budget re-allocation recommendations across a set of campaigns.
   *
   * The algorithm:
   * 1. Compute a "marginal ROAS" score for each campaign.  This is the raw
   *    ROAS adjusted by the spend trend — campaigns whose ROAS is high but
   *    whose spend is already rising rapidly receive a smaller marginal score
   *    to avoid over-concentration.
   * 2. Rank campaigns by marginal ROAS.
   * 3. Identify *donors* (bottom quartile) and *recipients* (top quartile).
   * 4. Shift budget from donors to recipients, capped at
   *    {@link MAX_REALLOCATION_PCT} (20 %) of each donor's current spend per
   *    cycle to limit risk.
   *
   * The total budget is held constant — every dollar removed from a donor is
   * added to a recipient.
   *
   * @param campaigns - Array of campaign performance summaries.
   * @returns An array of {@link BudgetRecommendation} objects, one per campaign
   *          that should change its budget.
   */
  generateBudgetRecommendations(
    campaigns: CampaignMetricSummary[],
  ): BudgetRecommendation[] {
    if (campaigns.length < 2) {
      return [];
    }

    // Step 1 — compute marginal ROAS for ranking.
    // Penalise campaigns whose spend is already growing quickly so we don't
    // pile into a single campaign.
    const scored = campaigns.map((c) => {
      const trendPenalty = 1 - Math.min(Math.abs(c.spendTrend), 0.5);
      const marginalRoas = c.roas * trendPenalty;
      return { campaign: c, marginalRoas };
    });

    // Step 2 — sort descending by marginal ROAS.
    scored.sort((a, b) => b.marginalRoas - a.marginalRoas);

    // Step 3 — split into recipients (top quartile) and donors (bottom quartile).
    const quartileSize = Math.max(1, Math.floor(scored.length / 4));
    const recipients = scored.slice(0, quartileSize);
    const donors = scored.slice(scored.length - quartileSize);

    // Step 4 — compute total budget available for reallocation.
    let totalPool = 0;
    for (const d of donors) {
      totalPool += d.campaign.spend * RecommendationEngine.MAX_REALLOCATION_PCT;
    }

    // Distribute the pool to recipients proportionally to their marginal ROAS.
    const totalRecipientMarginal = recipients.reduce(
      (sum, r) => sum + r.marginalRoas,
      0,
    );

    const recommendations: BudgetRecommendation[] = [];

    // Donor recommendations — decrease budget.
    for (const d of donors) {
      const reduction =
        d.campaign.spend * RecommendationEngine.MAX_REALLOCATION_PCT;
      const recommendedSpend = d.campaign.spend - reduction;
      const changePercent = -RecommendationEngine.MAX_REALLOCATION_PCT * 100;

      recommendations.push({
        campaignId: d.campaign.campaignId,
        name: d.campaign.name,
        currentSpend: d.campaign.spend,
        recommendedSpend: Math.round(recommendedSpend * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        reason:
          `Low marginal ROAS (${d.marginalRoas.toFixed(2)}). ` +
          `ROAS of ${d.campaign.roas.toFixed(2)} with CPA $${d.campaign.cpa.toFixed(2)} ` +
          `under-performs the portfolio. Recommend reducing spend by ` +
          `${(RecommendationEngine.MAX_REALLOCATION_PCT * 100).toFixed(0)}% ` +
          `and re-allocating to higher-performing campaigns.`,
        confidence: this.donorConfidence(d.campaign, d.marginalRoas, scored),
      });
    }

    // Recipient recommendations — increase budget.
    for (const r of recipients) {
      const share =
        totalRecipientMarginal > 0
          ? r.marginalRoas / totalRecipientMarginal
          : 1 / recipients.length;
      const increase = totalPool * share;
      const recommendedSpend = r.campaign.spend + increase;
      const changePercent =
        r.campaign.spend > 0 ? (increase / r.campaign.spend) * 100 : 0;

      recommendations.push({
        campaignId: r.campaign.campaignId,
        name: r.campaign.name,
        currentSpend: r.campaign.spend,
        recommendedSpend: Math.round(recommendedSpend * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        reason:
          `High marginal ROAS (${r.marginalRoas.toFixed(2)}). ` +
          `ROAS of ${r.campaign.roas.toFixed(2)} with CPA $${r.campaign.cpa.toFixed(2)} ` +
          `is among the best in the portfolio. Recommend increasing spend ` +
          `by ${changePercent.toFixed(1)}% to capture incremental returns.`,
        confidence: this.recipientConfidence(
          r.campaign,
          r.marginalRoas,
          scored,
        ),
      });
    }

    return recommendations;
  }

  /**
   * Detect creative fatigue by looking for a sustained CTR decline while
   * impressions remain stable.
   *
   * A creative is flagged if, over the most recent 14-day window:
   * - CTR declined by more than 20 % (comparing the first-half average to the
   *   second-half average of the window).
   * - Impressions remained reasonably stable (coefficient of variation < 0.3)
   *   — this filters out CTR drops caused by reduced delivery rather than
   *   audience fatigue.
   *
   * @param creatives - Array of creative time-series data.
   * @returns An array of {@link CreativeFatigueAlert} objects for fatigued creatives.
   */
  detectCreativeFatigue(
    creatives: CreativeTimeSeries[],
  ): CreativeFatigueAlert[] {
    const alerts: CreativeFatigueAlert[] = [];

    for (const creative of creatives) {
      const ts = creative.timeSeries;
      const windowSize = RecommendationEngine.FATIGUE_WINDOW_DAYS;

      if (ts.length < windowSize) {
        continue;
      }

      // Take the most recent `windowSize` observations.
      const window = ts.slice(ts.length - windowSize);

      // Split the window into two halves for comparison.
      const halfSize = Math.floor(windowSize / 2);
      const firstHalf = window.slice(0, halfSize);
      const secondHalf = window.slice(halfSize);

      // Compute average CTR in each half.
      const avgCtrFirst =
        firstHalf.reduce((sum, p) => sum + p.ctr, 0) / firstHalf.length;
      const avgCtrSecond =
        secondHalf.reduce((sum, p) => sum + p.ctr, 0) / secondHalf.length;

      // Avoid division by zero.
      if (avgCtrFirst === 0) {
        continue;
      }

      const ctrDeclineFraction = (avgCtrFirst - avgCtrSecond) / avgCtrFirst;

      // Check impression stability (coefficient of variation).
      const impressions = window.map((p) => p.impressions);
      const meanImpressions =
        impressions.reduce((sum, v) => sum + v, 0) / impressions.length;

      if (meanImpressions === 0) {
        continue;
      }

      const varianceImpressions =
        impressions.reduce(
          (sum, v) => sum + (v - meanImpressions) ** 2,
          0,
        ) / impressions.length;
      const cvImpressions = Math.sqrt(varianceImpressions) / meanImpressions;

      // Flag if CTR declined significantly and impressions are stable.
      if (
        ctrDeclineFraction >=
          RecommendationEngine.FATIGUE_CTR_DECLINE_THRESHOLD &&
        cvImpressions <= RecommendationEngine.IMPRESSION_STABILITY_CV
      ) {
        const declinePct =
          Math.round(ctrDeclineFraction * 100 * 100) / 100;

        let recommendation: string;
        if (declinePct > 40) {
          recommendation =
            `Creative ${creative.creativeId} is severely fatigued ` +
            `(CTR down ${declinePct}% over ${windowSize} days). ` +
            `Pause immediately and replace with fresh creative.`;
        } else if (declinePct > 30) {
          recommendation =
            `Creative ${creative.creativeId} shows significant fatigue ` +
            `(CTR down ${declinePct}% over ${windowSize} days). ` +
            `Begin A/B testing replacement creatives and reduce delivery weight.`;
        } else {
          recommendation =
            `Creative ${creative.creativeId} shows early signs of fatigue ` +
            `(CTR down ${declinePct}% over ${windowSize} days). ` +
            `Monitor closely and prepare replacement creatives.`;
        }

        alerts.push({
          creativeId: creative.creativeId,
          platform: creative.platform,
          ctrDeclinePct: declinePct,
          daysActive: creative.daysActive,
          recommendation,
        });
      }
    }

    return alerts;
  }

  /**
   * Determine confidence for a donor (budget decrease) recommendation.
   *
   * Higher confidence when the campaign has significantly lower marginal ROAS
   * than the portfolio median and sufficient spend to be statistically
   * meaningful.
   */
  private donorConfidence(
    campaign: CampaignMetricSummary,
    marginalRoas: number,
    scored: { marginalRoas: number }[],
  ): 'low' | 'medium' | 'high' {
    const medianMarginal = this.medianOf(scored.map((s) => s.marginalRoas));
    const ratio = medianMarginal > 0 ? marginalRoas / medianMarginal : 0;

    if (ratio < 0.3 && campaign.conversions >= 10) return 'high';
    if (ratio < 0.6 && campaign.conversions >= 5) return 'medium';
    return 'low';
  }

  /**
   * Determine confidence for a recipient (budget increase) recommendation.
   *
   * Higher confidence when the campaign has significantly higher marginal ROAS
   * than the portfolio median and a proven track record of conversions.
   */
  private recipientConfidence(
    campaign: CampaignMetricSummary,
    marginalRoas: number,
    scored: { marginalRoas: number }[],
  ): 'low' | 'medium' | 'high' {
    const medianMarginal = this.medianOf(scored.map((s) => s.marginalRoas));
    const ratio = medianMarginal > 0 ? marginalRoas / medianMarginal : 0;

    if (ratio > 2.0 && campaign.conversions >= 20) return 'high';
    if (ratio > 1.5 && campaign.conversions >= 10) return 'medium';
    return 'low';
  }

  /**
   * Compute the median of a numeric array.
   *
   * @param values - Array of numbers.
   * @returns Median value, or 0 for an empty array.
   */
  private medianOf(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
      ? sorted[mid]!
      : (sorted[mid - 1]! + sorted[mid]!) / 2;
  }
}

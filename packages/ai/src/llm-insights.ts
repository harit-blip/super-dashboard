/**
 * LLM-powered insight generation using the Anthropic Claude API.
 *
 * This module takes structured marketing analytics data (metrics, anomalies,
 * attribution results) and produces natural-language executive summaries and
 * campaign-level advice via Claude.
 */

import Anthropic from '@anthropic-ai/sdk';

import type { Anomaly } from './anomaly-detection';

/** High-level marketing performance metrics fed to the LLM. */
export interface PerformanceMetrics {
  /** Reporting period start (ISO-8601 date). */
  periodStart: string;
  /** Reporting period end (ISO-8601 date). */
  periodEnd: string;
  /** Total ad spend across all channels. */
  totalSpend: number;
  /** Total attributed revenue. */
  totalRevenue: number;
  /** Blended ROAS across all channels. */
  blendedRoas: number;
  /** Total conversions. */
  totalConversions: number;
  /** Average cost per acquisition. */
  averageCpa: number;
  /** Per-channel breakdown. */
  channelBreakdown: ChannelMetrics[];
}

/** Metrics for a single advertising channel. */
export interface ChannelMetrics {
  /** Channel name (e.g. "Google Ads", "Meta Ads"). */
  channel: string;
  /** Total spend on this channel. */
  spend: number;
  /** Total attributed revenue from this channel. */
  revenue: number;
  /** Channel-level ROAS. */
  roas: number;
  /** Number of conversions attributed to this channel. */
  conversions: number;
  /** Cost per acquisition for this channel. */
  cpa: number;
}

/** Attribution data summarising how credit is distributed across touchpoints. */
export interface AttributionSummary {
  /** Attribution model name (e.g. "markov_chain", "shapley"). */
  model: string;
  /** Per-channel attribution weights / shares. */
  channelAttribution: { channel: string; share: number; conversions: number }[];
  /** Top converting paths (up to 5). */
  topPaths: { path: string[]; conversions: number }[];
}

/** Structured campaign data for campaign-specific advice. */
export interface CampaignData {
  /** Unique campaign identifier. */
  campaignId: string;
  /** Human-readable campaign name. */
  name: string;
  /** Advertising platform. */
  platform: string;
  /** Campaign objective (e.g. "conversions", "awareness"). */
  objective: string;
  /** Total spend in the reporting period. */
  spend: number;
  /** Total attributed revenue. */
  revenue: number;
  /** Return on ad spend. */
  roas: number;
  /** Total conversions. */
  conversions: number;
  /** Cost per acquisition. */
  cpa: number;
  /** Click-through rate (0-1). */
  ctr: number;
  /** Conversion rate (0-1). */
  conversionRate: number;
  /** Historical daily metrics for the last 30 days. */
  dailyMetrics: {
    date: string;
    spend: number;
    revenue: number;
    conversions: number;
    ctr: number;
  }[];
  /** Target audience description. */
  audience: string;
}

/** Options for configuring the LLMInsights client. */
export interface LLMInsightsOptions {
  /**
   * Anthropic API key.  If omitted the SDK will use the `ANTHROPIC_API_KEY`
   * environment variable.
   */
  apiKey?: string;
  /** Maximum tokens to generate per response (default 1024). */
  maxTokens?: number;
}

/**
 * Generates natural-language marketing insights by feeding structured data
 * to Claude and returning formatted executive summaries and advice.
 */
export class LLMInsights {
  private readonly client: Anthropic;
  private readonly model = 'claude-sonnet-4-20250514';
  private readonly maxTokens: number;

  /**
   * Create a new LLMInsights instance.
   *
   * @param options - Configuration options.  See {@link LLMInsightsOptions}.
   */
  constructor(options: LLMInsightsOptions = {}) {
    this.client = new Anthropic({
      apiKey: options.apiKey,
    });
    this.maxTokens = options.maxTokens ?? 1024;
  }

  /**
   * Generate an executive-level performance summary.
   *
   * Feeds the supplied metrics, anomalies, and attribution data to Claude and
   * returns a natural-language summary with bullet points suitable for
   * inclusion in a dashboard or email report.
   *
   * @param metrics      - High-level performance metrics for the period.
   * @param anomalies    - Any anomalies detected during the period.
   * @param attribution  - Attribution model results for the period.
   * @returns A markdown-formatted executive summary string.
   */
  async generatePerformanceSummary(
    metrics: PerformanceMetrics,
    anomalies: Anomaly[],
    attribution: AttributionSummary,
  ): Promise<string> {
    const systemPrompt = [
      'You are a senior marketing analytics advisor.',
      'Given structured performance data, produce a concise executive summary suitable for a CMO.',
      'Use markdown formatting with bullet points.',
      'Focus on actionable insights, not just restating numbers.',
      'Highlight what is going well, what needs attention, and recommended next steps.',
      'Keep the summary under 500 words.',
    ].join(' ');

    const userPrompt = this.buildPerformanceSummaryPrompt(
      metrics,
      anomalies,
      attribution,
    );

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: this.maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    });

    return this.extractTextContent(response);
  }

  /**
   * Generate specific, actionable advice for a single campaign.
   *
   * Sends detailed campaign data to Claude and returns recommendations for
   * improving performance, adjusting targeting, or modifying creative strategy.
   *
   * @param campaignData - Detailed campaign metrics and history.
   * @returns A markdown-formatted advice string.
   */
  async generateCampaignAdvice(campaignData: CampaignData): Promise<string> {
    const systemPrompt = [
      'You are an expert paid media strategist.',
      'Given detailed campaign data, provide specific and actionable recommendations.',
      'Structure your response with clear sections: Performance Assessment, Key Issues, and Recommended Actions.',
      'Use markdown formatting.',
      'Be specific — reference actual numbers from the data.',
      'Keep the response under 400 words.',
    ].join(' ');

    const userPrompt = this.buildCampaignAdvicePrompt(campaignData);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: this.maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    });

    return this.extractTextContent(response);
  }

  /**
   * Build the user prompt for a performance summary request.
   */
  private buildPerformanceSummaryPrompt(
    metrics: PerformanceMetrics,
    anomalies: Anomaly[],
    attribution: AttributionSummary,
  ): string {
    const sections: string[] = [];

    // Overall performance.
    sections.push(
      '## Overall Performance',
      `Period: ${metrics.periodStart} to ${metrics.periodEnd}`,
      `Total Spend: $${metrics.totalSpend.toLocaleString()}`,
      `Total Revenue: $${metrics.totalRevenue.toLocaleString()}`,
      `Blended ROAS: ${metrics.blendedRoas.toFixed(2)}`,
      `Total Conversions: ${metrics.totalConversions.toLocaleString()}`,
      `Average CPA: $${metrics.averageCpa.toFixed(2)}`,
      '',
    );

    // Channel breakdown.
    sections.push('## Channel Breakdown');
    for (const ch of metrics.channelBreakdown) {
      sections.push(
        `- **${ch.channel}**: Spend $${ch.spend.toLocaleString()}, ` +
          `Revenue $${ch.revenue.toLocaleString()}, ` +
          `ROAS ${ch.roas.toFixed(2)}, ` +
          `Conversions ${ch.conversions}, ` +
          `CPA $${ch.cpa.toFixed(2)}`,
      );
    }
    sections.push('');

    // Anomalies.
    if (anomalies.length > 0) {
      sections.push('## Anomalies Detected');
      for (const a of anomalies.slice(0, 10)) {
        sections.push(
          `- [${a.severity.toUpperCase()}] ${a.metric} on ${a.date}: ` +
            `${a.value} (expected ${a.expected}, ${a.direction} ` +
            `of ${((a.deviation / a.expected) * 100).toFixed(1)}%)`,
        );
      }
      if (anomalies.length > 10) {
        sections.push(`- ... and ${anomalies.length - 10} more anomalies`);
      }
      sections.push('');
    }

    // Attribution.
    sections.push(
      `## Attribution (${attribution.model} model)`,
    );
    for (const ca of attribution.channelAttribution) {
      sections.push(
        `- **${ca.channel}**: ${(ca.share * 100).toFixed(1)}% share, ` +
          `${ca.conversions} conversions`,
      );
    }
    sections.push('');

    if (attribution.topPaths.length > 0) {
      sections.push('## Top Converting Paths');
      for (const p of attribution.topPaths.slice(0, 5)) {
        sections.push(
          `- ${p.path.join(' -> ')}: ${p.conversions} conversions`,
        );
      }
      sections.push('');
    }

    sections.push(
      'Please provide an executive summary of this marketing performance data ' +
        'with actionable insights and recommended next steps.',
    );

    return sections.join('\n');
  }

  /**
   * Build the user prompt for a campaign advice request.
   */
  private buildCampaignAdvicePrompt(data: CampaignData): string {
    const sections: string[] = [];

    sections.push(
      '## Campaign Overview',
      `Name: ${data.name}`,
      `Platform: ${data.platform}`,
      `Objective: ${data.objective}`,
      `Audience: ${data.audience}`,
      '',
      '## Performance Summary',
      `Spend: $${data.spend.toLocaleString()}`,
      `Revenue: $${data.revenue.toLocaleString()}`,
      `ROAS: ${data.roas.toFixed(2)}`,
      `Conversions: ${data.conversions}`,
      `CPA: $${data.cpa.toFixed(2)}`,
      `CTR: ${(data.ctr * 100).toFixed(2)}%`,
      `Conversion Rate: ${(data.conversionRate * 100).toFixed(2)}%`,
      '',
    );

    // Recent daily trend (last 7 days for readability).
    const recentDays = data.dailyMetrics.slice(-7);
    if (recentDays.length > 0) {
      sections.push('## Recent Daily Trend (Last 7 Days)');
      for (const day of recentDays) {
        sections.push(
          `- ${day.date}: Spend $${day.spend.toFixed(0)}, ` +
            `Revenue $${day.revenue.toFixed(0)}, ` +
            `Conversions ${day.conversions}, ` +
            `CTR ${(day.ctr * 100).toFixed(2)}%`,
        );
      }
      sections.push('');
    }

    // 30-day trend indicators.
    if (data.dailyMetrics.length >= 14) {
      const firstWeek = data.dailyMetrics.slice(0, 7);
      const lastWeek = data.dailyMetrics.slice(-7);

      const avgSpendFirst =
        firstWeek.reduce((s, d) => s + d.spend, 0) / firstWeek.length;
      const avgSpendLast =
        lastWeek.reduce((s, d) => s + d.spend, 0) / lastWeek.length;
      const spendTrend =
        avgSpendFirst > 0
          ? (((avgSpendLast - avgSpendFirst) / avgSpendFirst) * 100).toFixed(1)
          : 'N/A';

      const avgCtrFirst =
        firstWeek.reduce((s, d) => s + d.ctr, 0) / firstWeek.length;
      const avgCtrLast =
        lastWeek.reduce((s, d) => s + d.ctr, 0) / lastWeek.length;
      const ctrTrend =
        avgCtrFirst > 0
          ? (((avgCtrLast - avgCtrFirst) / avgCtrFirst) * 100).toFixed(1)
          : 'N/A';

      sections.push(
        '## 30-Day Trends',
        `- Spend trend: ${spendTrend}%`,
        `- CTR trend: ${ctrTrend}%`,
        '',
      );
    }

    sections.push(
      'Please provide a detailed performance assessment and specific, ' +
        'actionable recommendations for this campaign.',
    );

    return sections.join('\n');
  }

  /**
   * Extract the text content from a Claude API response.
   *
   * @param response - The raw API response from `messages.create`.
   * @returns The concatenated text blocks from the response.
   */
  private extractTextContent(
    response: Anthropic.Messages.Message,
  ): string {
    return response.content
      .filter((block): block is Anthropic.Messages.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('\n');
  }
}

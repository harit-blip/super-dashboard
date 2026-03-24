import type { ClickHouseClient } from '../index';

export interface DashboardOverviewParams {
  tenantId: string;
  dateFrom: string;
  dateTo: string;
  platforms?: string[];
}

export interface DashboardKPIs {
  totalSpend: number;
  totalRevenue: number;
  totalConversions: number;
  roas: number;
  cpa: number;
  totalImpressions: number;
  totalClicks: number;
  avgCtr: number;
  avgCpc: number;
}

export async function getDashboardOverview(
  ch: ClickHouseClient,
  params: DashboardOverviewParams
): Promise<DashboardKPIs> {
  const allowedPlatforms = new Set(['meta', 'google_ads', 'tiktok']);
  const safePlatforms =
    params.platforms?.filter((p) => allowedPlatforms.has(p)) ?? [];
  const platformFilter =
    safePlatforms.length > 0
      ? `AND platform IN ({platforms:Array(String)})`
      : '';

  const queryParams: Record<string, unknown> = {
    tenantId: params.tenantId,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  };
  if (safePlatforms.length > 0) {
    queryParams.platforms = safePlatforms;
  }

  const result = await ch.query({
    query: `
      SELECT
        sum(spend) AS total_spend,
        sum(impressions) AS total_impressions,
        sum(clicks) AS total_clicks,
        sum(platform_conversions) AS total_conversions,
        sum(platform_conversion_value) AS total_revenue,
        if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas,
        if(sum(platform_conversions) > 0, sum(spend) / sum(platform_conversions), 0) AS cpa,
        if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS avg_ctr,
        if(sum(clicks) > 0, sum(spend) / sum(clicks), 0) AS avg_cpc
      FROM ad_metrics_daily
      WHERE tenant_id = {tenantId:UUID}
        AND date >= {dateFrom:Date}
        AND date <= {dateTo:Date}
        ${platformFilter}
    `,
    query_params: queryParams,
    format: 'JSONEachRow',
  });

  const rows = await result.json<DashboardKPIs[]>();
  return (
    rows[0] ?? {
      totalSpend: 0,
      totalRevenue: 0,
      totalConversions: 0,
      roas: 0,
      cpa: 0,
      totalImpressions: 0,
      totalClicks: 0,
      avgCtr: 0,
      avgCpc: 0,
    }
  );
}

export interface TimeSeriesPoint {
  date: string;
  value: number;
}

export async function getMetricsTimeseries(
  ch: ClickHouseClient,
  params: DashboardOverviewParams & {
    metric: string;
    granularity: 'hourly' | 'daily' | 'weekly' | 'monthly';
  }
): Promise<TimeSeriesPoint[]> {
  const metricCol = {
    spend: 'sum(spend)',
    revenue: 'sum(platform_conversion_value)',
    conversions: 'sum(platform_conversions)',
    impressions: 'sum(impressions)',
    clicks: 'sum(clicks)',
    roas: 'if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0)',
    cpa: 'if(sum(platform_conversions) > 0, sum(spend) / sum(platform_conversions), 0)',
    ctr: 'if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0)',
    cpc: 'if(sum(clicks) > 0, sum(spend) / sum(clicks), 0)',
  }[params.metric] ?? 'sum(spend)';

  const dateGroup = {
    hourly: 'toStartOfHour(toDateTime(date))',
    daily: 'date',
    weekly: 'toMonday(date)',
    monthly: 'toStartOfMonth(date)',
  }[params.granularity];

  const allowedPlatforms = new Set(['meta', 'google_ads', 'tiktok']);
  const safePlatforms =
    params.platforms?.filter((p) => allowedPlatforms.has(p)) ?? [];
  const platformFilter =
    safePlatforms.length > 0
      ? `AND platform IN ({platforms:Array(String)})`
      : '';

  const queryParams: Record<string, unknown> = {
    tenantId: params.tenantId,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  };
  if (safePlatforms.length > 0) {
    queryParams.platforms = safePlatforms;
  }

  const result = await ch.query({
    query: `
      SELECT
        toString(${dateGroup}) AS date,
        ${metricCol} AS value
      FROM ad_metrics_daily
      WHERE tenant_id = {tenantId:UUID}
        AND date >= {dateFrom:Date}
        AND date <= {dateTo:Date}
        ${platformFilter}
      GROUP BY toString(${dateGroup})
      ORDER BY toString(${dateGroup})
    `,
    query_params: queryParams,
    format: 'JSONEachRow',
  });

  return result.json<TimeSeriesPoint[]>();
}

export interface PlatformBreakdown {
  platform: string;
  spend: number;
  revenue: number;
  conversions: number;
  roas: number;
  impressions: number;
  clicks: number;
}

export async function getPlatformBreakdown(
  ch: ClickHouseClient,
  params: DashboardOverviewParams
): Promise<PlatformBreakdown[]> {
  const result = await ch.query({
    query: `
      SELECT
        platform,
        sum(spend) AS spend,
        sum(platform_conversion_value) AS revenue,
        sum(platform_conversions) AS conversions,
        if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas,
        sum(impressions) AS impressions,
        sum(clicks) AS clicks
      FROM ad_metrics_daily
      WHERE tenant_id = {tenantId:UUID}
        AND date >= {dateFrom:Date}
        AND date <= {dateTo:Date}
      GROUP BY platform
      ORDER BY spend DESC
    `,
    query_params: {
      tenantId: params.tenantId,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
    },
    format: 'JSONEachRow',
  });

  return result.json<PlatformBreakdown[]>();
}

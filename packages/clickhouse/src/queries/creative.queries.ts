import type { ClickHouseClient } from '../index';

export interface CreativeRankingRow {
  creativeId: string;
  platform: string;
  impressions: number;
  clicks: number;
  spend: number;
  ctr: number;
  cpc: number;
  conversions: number;
  revenue: number;
  roas: number;
}

export async function getCreativeRankings(
  ch: ClickHouseClient,
  params: {
    tenantId: string;
    dateFrom: string;
    dateTo: string;
    sortBy: string;
    platform?: string;
    limit: number;
  }
): Promise<CreativeRankingRow[]> {
  const platformFilter = params.platform ? `AND platform = '${params.platform}'` : '';

  const sortCol = {
    spend: 'spend',
    roas: 'roas',
    ctr: 'ctr',
    conversions: 'conversions',
    cpa: 'cpa',
  }[params.sortBy] ?? 'spend';

  const result = await ch.query({
    query: `
      SELECT
        creative_id AS creative_id,
        platform,
        sum(impressions) AS impressions,
        sum(clicks) AS clicks,
        sum(spend) AS spend,
        if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS ctr,
        if(sum(clicks) > 0, sum(spend) / sum(clicks), 0) AS cpc,
        sum(platform_conversions) AS conversions,
        sum(platform_conversion_value) AS revenue,
        if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas
      FROM ad_metrics_daily
      WHERE tenant_id = {tenantId:UUID}
        AND date >= {dateFrom:Date}
        AND date <= {dateTo:Date}
        AND creative_id IS NOT NULL
        ${platformFilter}
      GROUP BY creative_id, platform
      ORDER BY ${sortCol} DESC
      LIMIT {limit:UInt32}
    `,
    query_params: {
      tenantId: params.tenantId,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
      limit: params.limit,
    },
    format: 'JSONEachRow',
  });

  return result.json<CreativeRankingRow[]>();
}

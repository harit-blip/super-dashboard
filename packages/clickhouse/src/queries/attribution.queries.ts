import type { ClickHouseClient } from '../index';

export interface AttributionQueryParams {
  tenantId: string;
  dateFrom: string;
  dateTo: string;
  model: string;
  groupBy: 'platform' | 'campaign' | 'ad_set' | 'ad' | 'creative' | 'source';
  conversionType?: string;
}

export interface AttributionRow {
  groupKey: string;
  attributedConversions: number;
  attributedRevenue: number;
  totalCredit: number;
  avgCredit: number;
}

export async function getAttributionResults(
  ch: ClickHouseClient,
  params: AttributionQueryParams
): Promise<AttributionRow[]> {
  const groupCol = {
    platform: 'platform',
    campaign: 'campaign_id',
    ad_set: 'ad_set_id',
    ad: 'ad_id',
    creative: 'creative_id',
    source: 'source',
  }[params.groupBy];

  const conversionFilter = params.conversionType
    ? `AND conversion_type = '${params.conversionType}'`
    : '';

  const result = await ch.query({
    query: `
      SELECT
        ${groupCol} AS group_key,
        count(DISTINCT conversion_id) AS attributed_conversions,
        sum(attributed_revenue) AS attributed_revenue,
        sum(credit) AS total_credit,
        avg(credit) AS avg_credit
      FROM attribution_results FINAL
      WHERE tenant_id = {tenantId:UUID}
        AND model = {model:String}
        AND conversion_date >= {dateFrom:Date}
        AND conversion_date <= {dateTo:Date}
        ${conversionFilter}
      GROUP BY group_key
      ORDER BY attributed_revenue DESC
    `,
    query_params: {
      tenantId: params.tenantId,
      model: params.model,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
    },
    format: 'JSONEachRow',
  });

  return result.json<AttributionRow[]>();
}

export interface ModelComparisonRow {
  model: string;
  groupKey: string;
  attributedRevenue: number;
  attributedConversions: number;
}

export async function getModelComparison(
  ch: ClickHouseClient,
  params: {
    tenantId: string;
    dateFrom: string;
    dateTo: string;
    models: string[];
    groupBy: string;
  }
): Promise<ModelComparisonRow[]> {
  const groupCol = {
    platform: 'platform',
    campaign: 'campaign_id',
    source: 'source',
  }[params.groupBy] ?? 'platform';

  const result = await ch.query({
    query: `
      SELECT
        model,
        ${groupCol} AS group_key,
        sum(attributed_revenue) AS attributed_revenue,
        count(DISTINCT conversion_id) AS attributed_conversions
      FROM attribution_results FINAL
      WHERE tenant_id = {tenantId:UUID}
        AND model IN ({models:Array(String)})
        AND conversion_date >= {dateFrom:Date}
        AND conversion_date <= {dateTo:Date}
      GROUP BY model, group_key
      ORDER BY model, attributed_revenue DESC
    `,
    query_params: {
      tenantId: params.tenantId,
      models: params.models,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
    },
    format: 'JSONEachRow',
  });

  return result.json<ModelComparisonRow[]>();
}

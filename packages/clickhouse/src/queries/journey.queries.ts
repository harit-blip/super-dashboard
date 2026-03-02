import type { ClickHouseClient } from '../index';

export interface ConversionPath {
  path: string[];
  conversions: number;
  revenue: number;
  avgTouchpoints: number;
}

export async function getTopConversionPaths(
  ch: ClickHouseClient,
  params: {
    tenantId: string;
    dateFrom: string;
    dateTo: string;
    conversionType?: string;
    limit: number;
  }
): Promise<ConversionPath[]> {
  const conversionFilter = params.conversionType
    ? `AND c.conversion_type = '${params.conversionType}'`
    : '';

  const result = await ch.query({
    query: `
      WITH visitor_journeys AS (
        SELECT
          e.visitor_id,
          groupArray(e.source) AS path,
          length(groupArray(e.source)) AS touchpoints
        FROM events e
        INNER JOIN conversions c ON e.tenant_id = c.tenant_id
          AND e.visitor_id = c.visitor_id
          AND e.event_timestamp <= c.conversion_timestamp
          AND e.event_timestamp >= c.conversion_timestamp - INTERVAL 30 DAY
        WHERE e.tenant_id = {tenantId:UUID}
          AND c.conversion_date >= {dateFrom:Date}
          AND c.conversion_date <= {dateTo:Date}
          ${conversionFilter}
        GROUP BY e.visitor_id, c.conversion_id
      )
      SELECT
        path,
        count() AS conversions,
        avg(touchpoints) AS avg_touchpoints
      FROM visitor_journeys
      GROUP BY path
      ORDER BY conversions DESC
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

  return result.json<ConversionPath[]>();
}

export interface JourneyStats {
  avgTouchpoints: number;
  avgDaysToConversion: number;
  totalConversions: number;
  singleTouchPct: number;
  multiTouchPct: number;
}

export async function getJourneyStats(
  ch: ClickHouseClient,
  params: {
    tenantId: string;
    dateFrom: string;
    dateTo: string;
  }
): Promise<JourneyStats> {
  const result = await ch.query({
    query: `
      WITH journey_lengths AS (
        SELECT
          c.conversion_id,
          count(e.event_id) AS touchpoints,
          dateDiff('day', min(e.event_timestamp), c.conversion_timestamp) AS days_to_conv
        FROM conversions c
        LEFT JOIN events e ON e.tenant_id = c.tenant_id
          AND e.visitor_id = c.visitor_id
          AND e.event_timestamp <= c.conversion_timestamp
          AND e.event_timestamp >= c.conversion_timestamp - INTERVAL 30 DAY
        WHERE c.tenant_id = {tenantId:UUID}
          AND c.conversion_date >= {dateFrom:Date}
          AND c.conversion_date <= {dateTo:Date}
        GROUP BY c.conversion_id, c.conversion_timestamp
      )
      SELECT
        avg(touchpoints) AS avg_touchpoints,
        avg(days_to_conv) AS avg_days_to_conversion,
        count() AS total_conversions,
        countIf(touchpoints = 1) / count() * 100 AS single_touch_pct,
        countIf(touchpoints > 1) / count() * 100 AS multi_touch_pct
      FROM journey_lengths
    `,
    query_params: {
      tenantId: params.tenantId,
      dateFrom: params.dateFrom,
      dateTo: params.dateTo,
    },
    format: 'JSONEachRow',
  });

  const rows = await result.json<JourneyStats[]>();
  return rows[0] ?? { avgTouchpoints: 0, avgDaysToConversion: 0, totalConversions: 0, singleTouchPct: 0, multiTouchPct: 0 };
}

CREATE DATABASE IF NOT EXISTS attribridge;

-- Raw events from server-side pixel
CREATE TABLE IF NOT EXISTS attribridge.events (
    tenant_id       UUID,
    event_id        UUID,
    visitor_id      String,
    user_id         Nullable(String),
    session_id      String,
    event_name      LowCardinality(String),
    event_timestamp DateTime64(3, 'UTC'),
    event_date      Date MATERIALIZED toDate(event_timestamp),

    -- Source / UTM
    source          LowCardinality(String),
    medium          LowCardinality(String),
    campaign_id     Nullable(String),
    ad_set_id       Nullable(String),
    ad_id           Nullable(String),
    creative_id     Nullable(String),
    utm_source      Nullable(String),
    utm_medium      Nullable(String),
    utm_campaign    Nullable(String),
    utm_content     Nullable(String),
    utm_term        Nullable(String),

    -- Page / interaction
    page_url        String DEFAULT '',
    referrer_url    Nullable(String),
    device_type     LowCardinality(String) DEFAULT 'unknown',
    browser         LowCardinality(String) DEFAULT 'unknown',
    os              LowCardinality(String) DEFAULT 'unknown',
    country         LowCardinality(String) DEFAULT 'unknown',
    region          Nullable(String),
    city            Nullable(String),
    ip_hash         String DEFAULT '',

    -- Conversion data
    revenue         Nullable(Decimal(12, 2)),
    currency        LowCardinality(String) DEFAULT 'USD',
    order_id        Nullable(String),

    -- Flexible properties
    properties      Map(String, String)
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(event_timestamp)
ORDER BY (tenant_id, event_date, visitor_id, event_timestamp)
TTL event_date + INTERVAL 24 MONTH
SETTINGS index_granularity = 8192;

-- Daily ad platform metrics
CREATE TABLE IF NOT EXISTS attribridge.ad_metrics_daily (
    tenant_id       UUID,
    date            Date,
    platform        LowCardinality(String),
    account_id      String,
    campaign_id     String,
    ad_set_id       String,
    ad_id           String,
    creative_id     Nullable(String),

    impressions     UInt64 DEFAULT 0,
    clicks          UInt64 DEFAULT 0,
    spend           Decimal(12, 2) DEFAULT 0,
    reach           UInt64 DEFAULT 0,
    frequency       Float32 DEFAULT 0,
    cpm             Decimal(10, 4) DEFAULT 0,
    cpc             Decimal(10, 4) DEFAULT 0,
    ctr             Float32 DEFAULT 0,

    -- Platform-reported conversions
    platform_conversions        UInt32 DEFAULT 0,
    platform_conversion_value   Decimal(12, 2) DEFAULT 0,

    -- Video metrics
    video_views             Nullable(UInt64),
    video_views_p25         Nullable(UInt64),
    video_views_p50         Nullable(UInt64),
    video_views_p75         Nullable(UInt64),
    video_views_p100        Nullable(UInt64),
    video_avg_watch_time    Nullable(Float32),

    -- Engagement
    likes           Nullable(UInt64),
    comments        Nullable(UInt64),
    shares          Nullable(UInt64),
    saves           Nullable(UInt64),

    synced_at       DateTime64(3, 'UTC')
)
ENGINE = ReplacingMergeTree(synced_at)
PARTITION BY toYYYYMM(date)
ORDER BY (tenant_id, date, platform, campaign_id, ad_set_id, ad_id);

-- Conversions
CREATE TABLE IF NOT EXISTS attribridge.conversions (
    tenant_id           UUID,
    conversion_id       UUID,
    visitor_id          String,
    user_id             Nullable(String),
    conversion_type     LowCardinality(String),
    conversion_timestamp DateTime64(3, 'UTC'),
    conversion_date     Date MATERIALIZED toDate(conversion_timestamp),
    revenue             Decimal(12, 2) DEFAULT 0,
    currency            LowCardinality(String) DEFAULT 'USD',
    order_id            Nullable(String),
    product_ids         Array(String),
    metadata            Map(String, String),

    source_type         LowCardinality(String),
    platform            LowCardinality(String),
    campaign_id         Nullable(String),
    ad_id               Nullable(String)
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(conversion_timestamp)
ORDER BY (tenant_id, conversion_date, visitor_id, conversion_timestamp);

-- Attribution results
CREATE TABLE IF NOT EXISTS attribridge.attribution_results (
    tenant_id           UUID,
    computation_id      UUID,
    computed_at         DateTime64(3, 'UTC'),
    model               LowCardinality(String),
    lookback_window_days UInt16,

    conversion_id       UUID,
    conversion_type     LowCardinality(String),
    conversion_timestamp DateTime64(3, 'UTC'),
    conversion_date     Date MATERIALIZED toDate(conversion_timestamp),
    revenue             Decimal(12, 2),

    touchpoint_event_id UUID,
    touchpoint_timestamp DateTime64(3, 'UTC'),
    platform            LowCardinality(String),
    campaign_id         Nullable(String),
    ad_set_id           Nullable(String),
    ad_id               Nullable(String),
    creative_id         Nullable(String),
    source              LowCardinality(String),
    medium              LowCardinality(String),

    credit              Float64,
    attributed_revenue  Decimal(12, 2),

    journey_length      UInt16,
    touchpoint_position UInt16
)
ENGINE = ReplacingMergeTree(computed_at)
PARTITION BY toYYYYMM(conversion_timestamp)
ORDER BY (tenant_id, model, conversion_date, conversion_id, touchpoint_event_id);

-- Materialized view: Daily campaign summary
CREATE MATERIALIZED VIEW IF NOT EXISTS attribridge.mv_campaign_daily_summary
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (tenant_id, date, platform, campaign_id, model)
AS SELECT
    tenant_id,
    conversion_date AS date,
    platform,
    campaign_id,
    model,
    count() AS attributed_conversions,
    sum(attributed_revenue) AS total_attributed_revenue,
    sum(credit) AS total_credit
FROM attribridge.attribution_results
GROUP BY tenant_id, conversion_date, platform, campaign_id, model;

-- Materialized view: Hourly event counts
CREATE MATERIALIZED VIEW IF NOT EXISTS attribridge.mv_events_hourly
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(hour)
ORDER BY (tenant_id, hour, event_name, source)
AS SELECT
    tenant_id,
    toStartOfHour(event_timestamp) AS hour,
    event_name,
    source,
    count() AS event_count,
    uniqExact(visitor_id) AS unique_visitors,
    sum(revenue) AS total_revenue
FROM attribridge.events
GROUP BY tenant_id, hour, event_name, source;

-- Materialized view: Creative performance daily
CREATE MATERIALIZED VIEW IF NOT EXISTS attribridge.mv_creative_performance_daily
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (tenant_id, date, creative_id, platform)
AS SELECT
    tenant_id,
    date,
    creative_id,
    platform,
    sum(impressions) AS impressions,
    sum(clicks) AS clicks,
    sum(spend) AS spend,
    sum(video_views) AS video_views
FROM attribridge.ad_metrics_daily
WHERE creative_id IS NOT NULL
GROUP BY tenant_id, date, creative_id, platform;

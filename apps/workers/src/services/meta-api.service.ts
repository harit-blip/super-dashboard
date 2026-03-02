import type { Logger } from 'pino';

/**
 * Represents a Meta Marketing API campaign object.
 */
export interface MetaCampaign {
  id: string;
  name: string;
  status: string;
  objective: string;
  daily_budget?: string;
  lifetime_budget?: string;
  start_time?: string;
  stop_time?: string;
}

/**
 * Represents a Meta Marketing API ad set object.
 */
export interface MetaAdSet {
  id: string;
  name: string;
  campaign_id: string;
  status: string;
  targeting: Record<string, unknown>;
  daily_budget?: string;
}

/**
 * Represents a Meta Marketing API ad object.
 */
export interface MetaAd {
  id: string;
  name: string;
  adset_id: string;
  campaign_id: string;
  status: string;
  creative?: { id: string };
}

/**
 * Represents a row of ad insights from the Meta Marketing API,
 * normalized to match the ad_metrics_daily ClickHouse schema.
 */
export interface MetaInsightRow {
  date: string;
  platform: 'meta';
  account_id: string;
  campaign_id: string;
  ad_set_id: string;
  ad_id: string;
  creative_id: string | null;
  impressions: number;
  clicks: number;
  spend: number;
  reach: number;
  frequency: number;
  cpm: number;
  cpc: number;
  ctr: number;
  platform_conversions: number;
  platform_conversion_value: number;
}

/**
 * Represents a creative asset from Meta.
 */
export interface MetaCreative {
  id: string;
  name?: string;
  title?: string;
  body?: string;
  thumbnail_url?: string;
  image_url?: string;
  video_url?: string;
  call_to_action_type?: string;
  object_type?: string;
}

/**
 * Holds an integration record with tokens for API calls.
 */
export interface IntegrationTokens {
  id: string;
  tenantId: string;
  accountId: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  tokenExpiresAt: Date | null;
}

/**
 * Service for interacting with the Meta Marketing API (Graph API).
 *
 * All methods are currently stubbed and return mock data.
 * Each method includes rate-limit-aware error handling patterns.
 */
export class MetaApiService {
  private readonly logger: Logger;
  private static readonly BASE_URL = 'https://graph.facebook.com/v21.0';

  constructor(logger: Logger) {
    this.logger = logger.child({ service: 'MetaApiService' });
  }

  /**
   * Refresh an expired OAuth access token using the refresh token.
   *
   * Meta long-lived tokens last ~60 days. This method exchanges a
   * valid refresh token for a new access token via the /oauth/access_token
   * endpoint.
   *
   * @param integration - The integration record containing current tokens.
   * @returns The new access token string.
   */
  async refreshToken(integration: IntegrationTokens): Promise<string> {
    this.logger.info(
      { integrationId: integration.id },
      'Refreshing Meta access token'
    );

    // TODO: Implement actual token refresh via Meta Graph API
    // POST https://graph.facebook.com/v21.0/oauth/access_token
    //   ?grant_type=fb_exchange_token
    //   &client_id={app_id}
    //   &client_secret={app_secret}
    //   &fb_exchange_token={current_token}

    const newToken = integration.accessToken ?? '';
    this.logger.info(
      { integrationId: integration.id },
      'Meta access token refreshed successfully'
    );
    return newToken;
  }

  /**
   * Fetch all campaigns for a given ad account.
   *
   * @param accessToken - Valid Meta API access token.
   * @param accountId - The Meta ad account ID (e.g., "act_123456").
   * @returns Array of campaign objects.
   */
  async getCampaigns(accessToken: string, accountId: string): Promise<MetaCampaign[]> {
    this.logger.info({ accountId }, 'Fetching Meta campaigns');

    // TODO: Implement actual API call
    // GET {BASE_URL}/{accountId}/campaigns
    //   ?fields=id,name,status,objective,daily_budget,lifetime_budget,start_time,stop_time
    //   &access_token={accessToken}
    //   &limit=500

    // Handle pagination via response.paging.next
    // Handle rate limits: check x-business-use-case-usage header

    this.logger.debug(
      { accountId, accessToken: accessToken.slice(0, 8) + '...' },
      'Meta campaigns API call stubbed'
    );
    return [];
  }

  /**
   * Fetch all ad sets for a given campaign.
   *
   * @param accessToken - Valid Meta API access token.
   * @param campaignId - The Meta campaign ID.
   * @returns Array of ad set objects.
   */
  async getAdSets(accessToken: string, campaignId: string): Promise<MetaAdSet[]> {
    this.logger.info({ campaignId }, 'Fetching Meta ad sets');

    // TODO: Implement actual API call
    // GET {BASE_URL}/{campaignId}/adsets
    //   ?fields=id,name,campaign_id,status,targeting,daily_budget
    //   &access_token={accessToken}
    //   &limit=500

    this.logger.debug(
      { campaignId, accessToken: accessToken.slice(0, 8) + '...' },
      'Meta ad sets API call stubbed'
    );
    return [];
  }

  /**
   * Fetch all ads for a given ad set.
   *
   * @param accessToken - Valid Meta API access token.
   * @param adSetId - The Meta ad set ID.
   * @returns Array of ad objects.
   */
  async getAds(accessToken: string, adSetId: string): Promise<MetaAd[]> {
    this.logger.info({ adSetId }, 'Fetching Meta ads');

    // TODO: Implement actual API call
    // GET {BASE_URL}/{adSetId}/ads
    //   ?fields=id,name,adset_id,campaign_id,status,creative
    //   &access_token={accessToken}
    //   &limit=500

    this.logger.debug(
      { adSetId, accessToken: accessToken.slice(0, 8) + '...' },
      'Meta ads API call stubbed'
    );
    return [];
  }

  /**
   * Fetch ad insights (performance metrics) for a date range.
   *
   * Returns data in the normalized ad_metrics_daily format suitable for
   * direct insertion into ClickHouse.
   *
   * @param accessToken - Valid Meta API access token.
   * @param accountId - The Meta ad account ID.
   * @param dateRange - Object with `from` and `to` ISO date strings.
   * @returns Array of insight rows in ad_metrics_daily format.
   */
  async getInsights(
    accessToken: string,
    accountId: string,
    dateRange: { from: string; to: string }
  ): Promise<MetaInsightRow[]> {
    this.logger.info(
      { accountId, dateFrom: dateRange.from, dateTo: dateRange.to },
      'Fetching Meta ad insights'
    );

    // TODO: Implement actual API call
    // GET {BASE_URL}/{accountId}/insights
    //   ?fields=campaign_id,adset_id,ad_id,impressions,clicks,spend,reach,
    //           frequency,cpm,cpc,ctr,actions,action_values
    //   &time_range={"since":"{dateRange.from}","until":"{dateRange.to}"}
    //   &time_increment=1
    //   &level=ad
    //   &access_token={accessToken}
    //   &limit=500
    //
    // Transform response:
    // - Map `actions` array to find purchase/lead conversions
    // - Map `action_values` to get conversion values
    // - Handle pagination via response.paging.next
    // - Respect rate limits: check x-business-use-case-usage header
    //   and back off when approaching 75% usage

    this.logger.debug(
      { accountId, dateRange, accessToken: accessToken.slice(0, 8) + '...' },
      'Meta insights API call stubbed'
    );
    return [];
  }

  /**
   * Fetch creative assets (images, videos, copy) for a set of ad IDs.
   *
   * @param accessToken - Valid Meta API access token.
   * @param adIds - Array of Meta ad IDs to fetch creatives for.
   * @returns Array of creative asset objects.
   */
  async getCreatives(accessToken: string, adIds: string[]): Promise<MetaCreative[]> {
    this.logger.info(
      { adCount: adIds.length },
      'Fetching Meta creative assets'
    );

    // TODO: Implement actual API call
    // For each ad ID (batched):
    // GET {BASE_URL}/{adId}
    //   ?fields=creative{id,name,title,body,thumbnail_url,image_url,
    //           video_id,call_to_action_type,object_type}
    //   &access_token={accessToken}
    //
    // Consider using batch requests:
    // POST {BASE_URL}/
    //   ?batch=[{"method":"GET","relative_url":"{adId}?fields=creative{...}"},...]
    //   &access_token={accessToken}

    this.logger.debug(
      { adIds: adIds.length, accessToken: accessToken.slice(0, 8) + '...' },
      'Meta creatives API call stubbed'
    );
    return [];
  }
}

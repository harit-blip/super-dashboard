import type { Logger } from 'pino';

/**
 * Represents a TikTok Business API campaign object.
 */
export interface TikTokCampaign {
  campaign_id: string;
  campaign_name: string;
  campaign_type: string;
  budget: number;
  budget_mode: string;
  status: string;
  objective_type: string;
  create_time: string;
  modify_time: string;
}

/**
 * Represents a TikTok Business API ad group object.
 */
export interface TikTokAdGroup {
  adgroup_id: string;
  adgroup_name: string;
  campaign_id: string;
  status: string;
  budget: number;
  budget_mode: string;
  placement_type: string;
  targeting: Record<string, unknown>;
}

/**
 * Represents a TikTok Business API ad object.
 */
export interface TikTokAd {
  ad_id: string;
  ad_name: string;
  adgroup_id: string;
  campaign_id: string;
  status: string;
  creative_type: string;
  image_ids?: string[];
  video_id?: string;
}

/**
 * Represents a row of ad metrics from the TikTok Business API,
 * normalized to match the ad_metrics_daily ClickHouse schema.
 */
export interface TikTokInsightRow {
  date: string;
  platform: 'tiktok';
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
 * Represents a creative asset from TikTok.
 */
export interface TikTokCreative {
  creative_id: string;
  creative_type: string;
  title?: string;
  text?: string;
  image_url?: string;
  video_url?: string;
  thumbnail_url?: string;
  call_to_action?: string;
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
 * Service for interacting with the TikTok Business API (v1.3).
 *
 * All methods are currently stubbed and return mock data.
 * TikTok uses long-lived access tokens and requires an app_id
 * and secret for token refresh.
 */
export class TikTokApiService {
  private readonly logger: Logger;
  private static readonly BASE_URL = 'https://business-api.tiktok.com/open_api/v1.3';

  constructor(logger: Logger) {
    this.logger = logger.child({ service: 'TikTokApiService' });
  }

  /**
   * Refresh an expired OAuth access token.
   *
   * TikTok access tokens are long-lived (typically 24 hours) and can
   * be refreshed using the refresh token without user interaction.
   *
   * @param integration - The integration record containing current tokens.
   * @returns The new access token string.
   */
  async refreshToken(integration: IntegrationTokens): Promise<string> {
    this.logger.info(
      { integrationId: integration.id },
      'Refreshing TikTok access token'
    );

    // TODO: Implement actual token refresh via TikTok OAuth
    // POST https://business-api.tiktok.com/open_api/v1.3/oauth2/access_token/
    //   Body: {
    //     "app_id": "{TIKTOK_APP_ID}",
    //     "secret": "{TIKTOK_APP_SECRET}",
    //     "auth_code": "{refresh_token}",
    //     "grant_type": "refresh_token"
    //   }

    const newToken = integration.accessToken ?? '';
    this.logger.info(
      { integrationId: integration.id },
      'TikTok access token refreshed successfully'
    );
    return newToken;
  }

  /**
   * Fetch all campaigns for a given advertiser account.
   *
   * @param accessToken - Valid TikTok API access token.
   * @param advertiserId - The TikTok advertiser ID.
   * @returns Array of campaign objects.
   */
  async getCampaigns(accessToken: string, advertiserId: string): Promise<TikTokCampaign[]> {
    this.logger.info({ advertiserId }, 'Fetching TikTok campaigns');

    // TODO: Implement actual API call
    // GET {BASE_URL}/campaign/get/
    //   Headers: { "Access-Token": accessToken }
    //   Params: {
    //     "advertiser_id": advertiserId,
    //     "fields": ["campaign_id","campaign_name","campaign_type","budget",
    //                "budget_mode","status","objective_type","create_time","modify_time"],
    //     "page": 1,
    //     "page_size": 100
    //   }
    //
    // Handle pagination: check response.data.page_info.total_page

    this.logger.debug(
      { advertiserId, accessToken: accessToken.slice(0, 8) + '...' },
      'TikTok campaigns API call stubbed'
    );
    return [];
  }

  /**
   * Fetch all ad groups for a given campaign.
   *
   * @param accessToken - Valid TikTok API access token.
   * @param advertiserId - The TikTok advertiser ID.
   * @param campaignId - The TikTok campaign ID.
   * @returns Array of ad group objects.
   */
  async getAdGroups(
    accessToken: string,
    advertiserId: string,
    campaignId: string
  ): Promise<TikTokAdGroup[]> {
    this.logger.info({ advertiserId, campaignId }, 'Fetching TikTok ad groups');

    // TODO: Implement actual API call
    // GET {BASE_URL}/adgroup/get/
    //   Headers: { "Access-Token": accessToken }
    //   Params: {
    //     "advertiser_id": advertiserId,
    //     "filtering": { "campaign_ids": [campaignId] },
    //     "fields": ["adgroup_id","adgroup_name","campaign_id","status",
    //                "budget","budget_mode","placement_type","targeting"],
    //     "page": 1,
    //     "page_size": 100
    //   }

    this.logger.debug(
      { advertiserId, campaignId, accessToken: accessToken.slice(0, 8) + '...' },
      'TikTok ad groups API call stubbed'
    );
    return [];
  }

  /**
   * Fetch all ads for a given ad group.
   *
   * @param accessToken - Valid TikTok API access token.
   * @param advertiserId - The TikTok advertiser ID.
   * @param adGroupId - The TikTok ad group ID.
   * @returns Array of ad objects.
   */
  async getAds(
    accessToken: string,
    advertiserId: string,
    adGroupId: string
  ): Promise<TikTokAd[]> {
    this.logger.info({ advertiserId, adGroupId }, 'Fetching TikTok ads');

    // TODO: Implement actual API call
    // GET {BASE_URL}/ad/get/
    //   Headers: { "Access-Token": accessToken }
    //   Params: {
    //     "advertiser_id": advertiserId,
    //     "filtering": { "adgroup_ids": [adGroupId] },
    //     "fields": ["ad_id","ad_name","adgroup_id","campaign_id",
    //                "status","creative_type","image_ids","video_id"],
    //     "page": 1,
    //     "page_size": 100
    //   }

    this.logger.debug(
      { advertiserId, adGroupId, accessToken: accessToken.slice(0, 8) + '...' },
      'TikTok ads API call stubbed'
    );
    return [];
  }

  /**
   * Fetch ad performance metrics for a date range.
   *
   * Returns data in the normalized ad_metrics_daily format suitable for
   * direct insertion into ClickHouse.
   *
   * @param accessToken - Valid TikTok API access token.
   * @param advertiserId - The TikTok advertiser ID.
   * @param dateRange - Object with `from` and `to` ISO date strings.
   * @returns Array of insight rows in ad_metrics_daily format.
   */
  async getInsights(
    accessToken: string,
    advertiserId: string,
    dateRange: { from: string; to: string }
  ): Promise<TikTokInsightRow[]> {
    this.logger.info(
      { advertiserId, dateFrom: dateRange.from, dateTo: dateRange.to },
      'Fetching TikTok ad insights'
    );

    // TODO: Implement actual API call
    // GET {BASE_URL}/report/integrated/get/
    //   Headers: { "Access-Token": accessToken }
    //   Params: {
    //     "advertiser_id": advertiserId,
    //     "report_type": "BASIC",
    //     "data_level": "AUCTION_AD",
    //     "dimensions": ["ad_id", "stat_time_day"],
    //     "metrics": ["impressions","clicks","spend","reach","frequency",
    //                 "cpm","cpc","ctr","complete_payment","total_complete_payment_rate"],
    //     "start_date": dateRange.from,
    //     "end_date": dateRange.to,
    //     "page": 1,
    //     "page_size": 200
    //   }
    //
    // Transform response:
    // - Map complete_payment to platform_conversions
    // - Map purchase value metrics to platform_conversion_value
    // - Handle pagination: check response.data.page_info.total_page
    // - Respect rate limits: HTTP 40100 code with Retry-After header

    this.logger.debug(
      { advertiserId, dateRange, accessToken: accessToken.slice(0, 8) + '...' },
      'TikTok insights API call stubbed'
    );
    return [];
  }

  /**
   * Fetch creative assets (images, videos, copy) for ad IDs.
   *
   * @param accessToken - Valid TikTok API access token.
   * @param advertiserId - The TikTok advertiser ID.
   * @param adIds - Array of TikTok ad IDs to fetch creatives for.
   * @returns Array of creative asset objects.
   */
  async getCreatives(
    accessToken: string,
    advertiserId: string,
    adIds: string[]
  ): Promise<TikTokCreative[]> {
    this.logger.info(
      { advertiserId, adCount: adIds.length },
      'Fetching TikTok creative assets'
    );

    // TODO: Implement actual API call
    // GET {BASE_URL}/creative/get/
    //   Headers: { "Access-Token": accessToken }
    //   Params: {
    //     "advertiser_id": advertiserId,
    //     "filtering": { "ad_ids": adIds },
    //     "page": 1,
    //     "page_size": 100
    //   }
    //
    // For video creatives, also fetch video info:
    // GET {BASE_URL}/file/video/ad/info/
    //   Params: {
    //     "advertiser_id": advertiserId,
    //     "video_ids": [video_id]
    //   }

    this.logger.debug(
      { advertiserId, adIds: adIds.length, accessToken: accessToken.slice(0, 8) + '...' },
      'TikTok creatives API call stubbed'
    );
    return [];
  }
}

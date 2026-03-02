import type { Logger } from 'pino';

/**
 * Represents a Google Ads campaign object.
 */
export interface GoogleCampaign {
  id: string;
  name: string;
  status: string;
  advertisingChannelType: string;
  budget?: {
    amountMicros: string;
    deliveryMethod: string;
  };
  startDate?: string;
  endDate?: string;
}

/**
 * Represents a Google Ads ad group object.
 */
export interface GoogleAdGroup {
  id: string;
  name: string;
  campaignId: string;
  status: string;
  cpcBidMicros?: string;
  targeting?: Record<string, unknown>;
}

/**
 * Represents a Google Ads ad object.
 */
export interface GoogleAd {
  id: string;
  name: string;
  adGroupId: string;
  campaignId: string;
  status: string;
  type: string;
  finalUrls?: string[];
}

/**
 * Represents a row of ad metrics from the Google Ads API,
 * normalized to match the ad_metrics_daily ClickHouse schema.
 */
export interface GoogleInsightRow {
  date: string;
  platform: 'google_ads';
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
 * Represents a Google Ads creative/asset.
 */
export interface GoogleCreative {
  id: string;
  name?: string;
  type: string;
  headlines?: string[];
  descriptions?: string[];
  imageUrl?: string;
  videoUrl?: string;
  finalUrl?: string;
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
 * Service for interacting with the Google Ads API (REST v17).
 *
 * All methods are currently stubbed and return mock data.
 * Google Ads uses OAuth 2.0 with refresh tokens and requires
 * a developer token in the request headers.
 */
export class GoogleAdsApiService {
  private readonly logger: Logger;
  private static readonly BASE_URL = 'https://googleads.googleapis.com/v17';

  constructor(logger: Logger) {
    this.logger = logger.child({ service: 'GoogleAdsApiService' });
  }

  /**
   * Refresh an expired OAuth access token using the refresh token.
   *
   * Google OAuth tokens expire every 60 minutes. This method exchanges
   * a refresh token for a new access token via Google's token endpoint.
   *
   * @param integration - The integration record containing current tokens.
   * @returns The new access token string.
   */
  async refreshToken(integration: IntegrationTokens): Promise<string> {
    this.logger.info(
      { integrationId: integration.id },
      'Refreshing Google Ads access token'
    );

    // TODO: Implement actual token refresh via Google OAuth2
    // POST https://oauth2.googleapis.com/token
    //   grant_type=refresh_token
    //   client_id={client_id}
    //   client_secret={client_secret}
    //   refresh_token={integration.refreshToken}

    const newToken = integration.accessToken ?? '';
    this.logger.info(
      { integrationId: integration.id },
      'Google Ads access token refreshed successfully'
    );
    return newToken;
  }

  /**
   * Fetch all campaigns for a given Google Ads customer account.
   *
   * Uses the Google Ads Query Language (GAQL) to retrieve campaign data.
   *
   * @param accessToken - Valid Google OAuth access token.
   * @param customerId - The Google Ads customer ID (e.g., "1234567890").
   * @returns Array of campaign objects.
   */
  async getCampaigns(accessToken: string, customerId: string): Promise<GoogleCampaign[]> {
    this.logger.info({ customerId }, 'Fetching Google Ads campaigns');

    // TODO: Implement actual API call using GAQL
    // POST {BASE_URL}/customers/{customerId}/googleAds:searchStream
    //   Headers:
    //     Authorization: Bearer {accessToken}
    //     developer-token: {GOOGLE_ADS_DEVELOPER_TOKEN}
    //   Body: {
    //     "query": "SELECT campaign.id, campaign.name, campaign.status,
    //               campaign.advertising_channel_type,
    //               campaign_budget.amount_micros,
    //               campaign.start_date, campaign.end_date
    //               FROM campaign
    //               WHERE campaign.status != 'REMOVED'
    //               ORDER BY campaign.id"
    //   }

    this.logger.debug(
      { customerId, accessToken: accessToken.slice(0, 8) + '...' },
      'Google Ads campaigns API call stubbed'
    );
    return [];
  }

  /**
   * Fetch all ad groups for a given campaign.
   *
   * @param accessToken - Valid Google OAuth access token.
   * @param customerId - The Google Ads customer ID.
   * @param campaignId - The Google Ads campaign resource name.
   * @returns Array of ad group objects.
   */
  async getAdGroups(
    accessToken: string,
    customerId: string,
    campaignId: string
  ): Promise<GoogleAdGroup[]> {
    this.logger.info({ customerId, campaignId }, 'Fetching Google Ads ad groups');

    // TODO: Implement actual API call using GAQL
    // POST {BASE_URL}/customers/{customerId}/googleAds:searchStream
    //   Body: {
    //     "query": "SELECT ad_group.id, ad_group.name, ad_group.campaign,
    //               ad_group.status, ad_group.cpc_bid_micros
    //               FROM ad_group
    //               WHERE campaign.id = {campaignId}
    //               AND ad_group.status != 'REMOVED'"
    //   }

    this.logger.debug(
      { customerId, campaignId, accessToken: accessToken.slice(0, 8) + '...' },
      'Google Ads ad groups API call stubbed'
    );
    return [];
  }

  /**
   * Fetch all ads for a given ad group.
   *
   * @param accessToken - Valid Google OAuth access token.
   * @param customerId - The Google Ads customer ID.
   * @param adGroupId - The Google Ads ad group ID.
   * @returns Array of ad objects.
   */
  async getAds(
    accessToken: string,
    customerId: string,
    adGroupId: string
  ): Promise<GoogleAd[]> {
    this.logger.info({ customerId, adGroupId }, 'Fetching Google Ads ads');

    // TODO: Implement actual API call using GAQL
    // POST {BASE_URL}/customers/{customerId}/googleAds:searchStream
    //   Body: {
    //     "query": "SELECT ad_group_ad.ad.id, ad_group_ad.ad.name,
    //               ad_group_ad.ad_group, ad_group_ad.status,
    //               ad_group_ad.ad.type, ad_group_ad.ad.final_urls
    //               FROM ad_group_ad
    //               WHERE ad_group.id = {adGroupId}
    //               AND ad_group_ad.status != 'REMOVED'"
    //   }

    this.logger.debug(
      { customerId, adGroupId, accessToken: accessToken.slice(0, 8) + '...' },
      'Google Ads ads API call stubbed'
    );
    return [];
  }

  /**
   * Fetch ad performance metrics for a date range.
   *
   * Returns data in the normalized ad_metrics_daily format suitable for
   * direct insertion into ClickHouse.
   *
   * @param accessToken - Valid Google OAuth access token.
   * @param customerId - The Google Ads customer ID.
   * @param dateRange - Object with `from` and `to` ISO date strings.
   * @returns Array of insight rows in ad_metrics_daily format.
   */
  async getInsights(
    accessToken: string,
    customerId: string,
    dateRange: { from: string; to: string }
  ): Promise<GoogleInsightRow[]> {
    this.logger.info(
      { customerId, dateFrom: dateRange.from, dateTo: dateRange.to },
      'Fetching Google Ads insights'
    );

    // TODO: Implement actual API call using GAQL
    // POST {BASE_URL}/customers/{customerId}/googleAds:searchStream
    //   Body: {
    //     "query": "SELECT segments.date, campaign.id, ad_group.id,
    //               ad_group_ad.ad.id,
    //               metrics.impressions, metrics.clicks, metrics.cost_micros,
    //               metrics.conversions, metrics.conversions_value,
    //               metrics.average_cpc, metrics.average_cpm, metrics.ctr
    //               FROM ad_group_ad
    //               WHERE segments.date BETWEEN '{dateRange.from}' AND '{dateRange.to}'
    //               AND ad_group_ad.status != 'REMOVED'"
    //   }
    //
    // Transform response:
    // - Convert cost_micros to decimal (divide by 1_000_000)
    // - Map campaign/ad_group/ad resource names to IDs
    // - Handle streaming response format (multiple result batches)
    // - Respect rate limits: HTTP 429 with exponential backoff

    this.logger.debug(
      { customerId, dateRange, accessToken: accessToken.slice(0, 8) + '...' },
      'Google Ads insights API call stubbed'
    );
    return [];
  }

  /**
   * Fetch creative assets (headlines, descriptions, images) for ad IDs.
   *
   * @param accessToken - Valid Google OAuth access token.
   * @param customerId - The Google Ads customer ID.
   * @param adIds - Array of Google Ads ad IDs to fetch creatives for.
   * @returns Array of creative asset objects.
   */
  async getCreatives(
    accessToken: string,
    customerId: string,
    adIds: string[]
  ): Promise<GoogleCreative[]> {
    this.logger.info(
      { customerId, adCount: adIds.length },
      'Fetching Google Ads creative assets'
    );

    // TODO: Implement actual API call using GAQL
    // POST {BASE_URL}/customers/{customerId}/googleAds:searchStream
    //   Body: {
    //     "query": "SELECT ad_group_ad.ad.id, ad_group_ad.ad.name,
    //               ad_group_ad.ad.type,
    //               ad_group_ad.ad.responsive_search_ad.headlines,
    //               ad_group_ad.ad.responsive_search_ad.descriptions,
    //               ad_group_ad.ad.image_ad.image_url,
    //               ad_group_ad.ad.video_ad.video.id
    //               FROM ad_group_ad
    //               WHERE ad_group_ad.ad.id IN ({adIds.join(',')})"
    //   }

    this.logger.debug(
      { customerId, adIds: adIds.length, accessToken: accessToken.slice(0, 8) + '...' },
      'Google Ads creatives API call stubbed'
    );
    return [];
  }
}

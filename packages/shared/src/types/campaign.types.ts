export type Platform = 'meta' | 'google_ads' | 'tiktok';

export type CampaignStatus = 'active' | 'paused' | 'archived' | 'deleted';

export type CreativeType = 'image' | 'video' | 'carousel' | 'text';

export interface Campaign {
  id: string;
  tenantId: string;
  integrationId: string;
  platform: Platform;
  externalId: string;
  name: string;
  status: CampaignStatus | null;
  objective: string | null;
  dailyBudget: string | null;
  lifetimeBudget: string | null;
  currency: string | null;
  startDate: Date | null;
  endDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdSet {
  id: string;
  tenantId: string;
  campaignId: string;
  platform: Platform;
  externalId: string;
  name: string;
  status: CampaignStatus | null;
  targeting: Record<string, unknown>;
  dailyBudget: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Ad {
  id: string;
  tenantId: string;
  adSetId: string;
  campaignId: string;
  platform: Platform;
  externalId: string;
  name: string;
  status: CampaignStatus | null;
  creativeId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Creative {
  id: string;
  tenantId: string;
  platform: Platform;
  externalId: string | null;
  type: CreativeType;
  title: string | null;
  body: string | null;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
  ctaType: string | null;
  createdAt: Date;
  updatedAt: Date;
}

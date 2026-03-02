import type { Platform } from '../types/campaign.types';

export const PLATFORMS: Record<Platform, { label: string; color: string; icon: string }> = {
  meta: { label: 'Meta Ads', color: '#1877F2', icon: 'meta' },
  google_ads: { label: 'Google Ads', color: '#4285F4', icon: 'google' },
  tiktok: { label: 'TikTok Ads', color: '#000000', icon: 'tiktok' },
};

export const PLATFORM_LIST: Platform[] = ['meta', 'google_ads', 'tiktok'];

import { z } from 'zod';
import type { Platform } from './campaign.types';

export type IntegrationStatus = 'active' | 'expired' | 'error' | 'disconnected';

export const connectIntegrationSchema = z.object({
  platform: z.enum(['meta', 'google_ads', 'tiktok']),
  authCode: z.string().min(1),
});

export type ConnectIntegrationInput = z.infer<typeof connectIntegrationSchema>;

export interface Integration {
  id: string;
  tenantId: string;
  platform: Platform;
  accountId: string | null;
  accountName: string | null;
  status: IntegrationStatus;
  lastSyncAt: Date | null;
  syncError: string | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

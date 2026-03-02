import { z } from 'zod';

export const ATTRIBUTION_MODELS = [
  'first_touch',
  'last_touch',
  'linear',
  'time_decay',
  'position_based',
  'data_driven',
] as const;

export type AttributionModelName = (typeof ATTRIBUTION_MODELS)[number];

export const dateRangeSchema = z.object({
  from: z.coerce.date(),
  to: z.coerce.date(),
});

export type DateRange = z.infer<typeof dateRangeSchema>;

export const attributionConfigSchema = z.object({
  defaultModel: z.enum(ATTRIBUTION_MODELS).default('last_touch'),
  lookbackWindowDays: z.number().min(1).max(90).default(30),
  conversionEvents: z.array(z.string()).default(['purchase', 'signup', 'lead']),
  excludedChannels: z.array(z.string()).default([]),
  positionBasedWeights: z
    .object({
      first: z.number().min(0).max(1),
      middle: z.number().min(0).max(1),
      last: z.number().min(0).max(1),
    })
    .default({ first: 0.4, middle: 0.2, last: 0.4 }),
  timeDecayHalfLifeHours: z.number().min(1).default(168),
});

export type AttributionConfig = z.infer<typeof attributionConfigSchema>;

export interface Touchpoint {
  eventId: string;
  timestamp: Date;
  platform: string;
  source: string;
  medium: string;
  campaignId?: string;
  adSetId?: string;
  adId?: string;
  creativeId?: string;
  channel: string;
}

export interface Conversion {
  conversionId: string;
  visitorId: string;
  timestamp: Date;
  type: string;
  revenue: number;
}

export interface Journey {
  visitorId: string;
  touchpoints: Touchpoint[];
  conversion: Conversion;
}

export interface AttributionResult {
  conversionId: string;
  touchpointEventId: string;
  credit: number;
  attributedRevenue: number;
  touchpointPosition: number;
  journeyLength: number;
}

export interface AttributionModel {
  name: string;
  compute(journey: Journey): AttributionResult[];
}

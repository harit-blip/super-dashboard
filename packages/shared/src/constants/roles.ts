import type { RoleName } from '../types/user.types';

export const ROLE_PERMISSIONS: Record<RoleName, string[]> = {
  agency_admin: [
    'dashboard:view',
    'attribution:view',
    'attribution:configure',
    'creative:view',
    'journeys:view',
    'insights:view',
    'budget:view',
    'budget:manage',
    'integrations:view',
    'integrations:manage',
    'tenant:create',
    'tenant:edit',
    'tenant:view_all',
    'tenant:switch_all',
    'team:view',
    'team:manage',
    'sync:trigger',
  ],
  account_manager: [
    'dashboard:view',
    'attribution:view',
    'attribution:configure',
    'creative:view',
    'journeys:view',
    'insights:view',
    'budget:view',
    'budget:manage',
    'integrations:view',
    'integrations:manage',
    'team:view',
    'team:manage',
    'sync:trigger',
  ],
  client_viewer: [
    'dashboard:view',
    'attribution:view',
    'creative:view',
    'journeys:view',
    'insights:view',
    'budget:view',
  ],
};

export const ROLE_LABELS: Record<RoleName, string> = {
  agency_admin: 'Agency Admin',
  account_manager: 'Account Manager',
  client_viewer: 'Client Viewer',
};

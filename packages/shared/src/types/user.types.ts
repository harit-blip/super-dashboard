import { z } from 'zod';

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  roleId: z.string().uuid(),
});

export const updateMemberRoleSchema = z.object({
  membershipId: z.string().uuid(),
  roleId: z.string().uuid(),
});

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;

export type SSOProvider = 'google' | 'azure-ad';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  ssoProvider: SSOProvider;
  ssoProviderId: string;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type RoleName = 'agency_admin' | 'account_manager' | 'client_viewer';

export interface Role {
  id: string;
  name: RoleName;
  permissions: string[];
  createdAt: Date;
}

export interface TenantMembership {
  id: string;
  tenantId: string;
  userId: string;
  roleId: string;
  isDefault: boolean;
  joinedAt: Date;
  role?: Role;
  user?: User;
  tenant?: {
    id: string;
    name: string;
    slug: string;
  };
}

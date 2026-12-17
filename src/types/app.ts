export type UserPlan = 'free' | 'plus';
export type UserStatus = 'active' | 'suspended';
export type ActiveView = 'home' | 'games' | 'breathe' | 'account' | 'admin';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  plan: UserPlan;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
  isDemo?: boolean;
}

export interface CalmCard {
  id: string;
  category: string;
  title: string;
  body: string;
  anchorTip: string;
  tier: UserPlan;
}

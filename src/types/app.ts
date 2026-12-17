export type UserPlan = 'free' | 'plus';
export type UserStatus = 'active' | 'suspended';
export type ActiveView = 'home' | 'walk' | 'games' | 'breathe' | 'tracker' | 'plus' | 'account' | 'admin';
export type CalmDeckId = 'esencial' | 'noche' | 'panico' | 'anclaje';
export type BreathAmbienceKind = 'wind' | 'rain' | 'water';
export type BreathRhythmId = 'calm' | 'long_sigh';
export type TrackerTab = 'meds' | 'bp' | 'glucose';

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
  deck?: CalmDeckId;
}

export type CuriositySvgTheme = 'lion' | 'ocean' | 'space' | 'body' | 'forest' | 'bird';

export interface CuriosityFact {
  id: string;
  category: string;
  title: string;
  fact: string;
  wonderNote: string;
  imageSrc?: string;
  imageAlt: string;
  svgTheme: CuriositySvgTheme;
  accent: 'teal' | 'lavender' | 'sand';
}

export type HealthLogKind = 'bp' | 'glucose';

export interface HealthLog {
  id: string;
  uid: string;
  kind: HealthLogKind;
  systolic?: number;
  diastolic?: number;
  pulse?: number;
  glucose?: number;
  context: string;
  note?: string;
  recordedAt: string;
  createdAt?: string;
  synced?: boolean;
}

export interface MedicationSchedule {
  id: string;
  uid: string;
  name: string;
  times: string[]; // HH:MM
  activeDays: number[]; // 0 (Dom) - 6 (Sáb)
  note?: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  synced?: boolean;
}

export type MedicationDoseStatus = 'taken' | 'missed' | 'pending';

export interface MedicationLog {
  id: string;
  uid: string;
  medId: string;
  medName: string;
  dateKey: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: MedicationDoseStatus;
  updatedAt: string;
  synced?: boolean;
}

export interface MedicationReminderAlert {
  id: string;
  medId: string;
  medName: string;
  time: string;
  dateKey: string;
  note?: string;
  message: string;
  triggeredAt: number;
}

export interface CalmNote {
  id: string;
  uid: string;
  text: string;
  createdAt: string;
  synced?: boolean;
}

export type WalkSourceKind = 'gps' | 'manual';

export interface WalkLog {
  id: string;
  uid: string;
  dateKey: string; // YYYY-MM-DD
  distanceKm: number;
  durationSeconds: number;
  cardioPoints: number;
  avgSpeedKmh: number;
  calmMinutes: number;
  briskMinutes: number;
  source: WalkSourceKind;
  note?: string;
  recordedAt: string;
  createdAt?: string;
  synced?: boolean;
}

export interface WalkDayProgress {
  dateKey: string;
  label: string;
  cardioPoints: number;
  distanceKm: number;
  minutes: number;
  isToday: boolean;
}

export interface WeeklyWalkSummary {
  weekStartKey: string;
  weekEndKey: string;
  totalCardioPoints: number;
  totalDistanceKm: number;
  totalMinutes: number;
  todayCardioPoints: number;
  todayDistanceKm: number;
  todayMinutes: number;
  activeDaysCount: number;
  days: WalkDayProgress[];
}

export type WalkMilestoneKind = 'daily_points' | 'weekly_cardio_150' | 'weekly_km_25';

export interface AuthErrorDetail {
  code?: string;
  message: string;
  hostname?: string;
}

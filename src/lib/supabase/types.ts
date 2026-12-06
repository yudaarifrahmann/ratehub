export type AdminRole = "super_admin" | "admin";

export interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: AdminRole;
}

export interface RatingRecord {
  id: string;
  name: string | null;
  class: string | null;
  rating: number;
  website_appearance_rating: number;
  website_performance_rating: number;
  comment: string | null;
  source: string;
  config_snapshot: Record<string, unknown> | null;
  created_at: string;
}

export interface RatingTrendPoint {
  date: string;
  label: string;
  fullDate: string;
  count: number;
  averageRating: number | null;
}

export interface DashboardStatistics {
  totalRatings: number;
  averageRating: number | null;
  averageAppearanceRating: number | null;
  averagePerformanceRating: number | null;
  todayRatings: number;
  recentRatings: RatingRecord[];
  trend: RatingTrendPoint[];
}

export type RatingCategoryFilter = "all" | "appearance" | "performance";

export interface RatingsQueryFilters {
  query: string;
  rating: string;
  category: RatingCategoryFilter;
  dateFrom: string;
  dateTo: string;
  page: number;
  pageSize: number;
}

export interface RatingsPageResult {
  items: RatingRecord[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  ratingOptions: number[];
}

export type RatingType = "stars" | "numeric";
export type RatingScale = 5 | 10;
export type PopupPosition = "center" | "bottom-right" | "bottom-left";
export type PopupDelay = 0 | 3 | 5 | 10;
export type PopupFrequency =
  | "every_visit"
  | "once_per_session"
  | "once_per_user";
export type AppearanceTheme = "system" | "light" | "dark";
export type AppearanceRadius = "normal" | "rounded";

export interface RatingConfigAppearance {
  theme: AppearanceTheme;
  accentColor: string;
  borderRadius: AppearanceRadius;
}

export interface RatingConfigFormValues {
  name: string;
  is_active: boolean;
  rating_type: RatingType;
  rating_scale: RatingScale;
  question_title: string;
  question_description: string | null;
  collect_name: boolean;
  collect_class: boolean;
  enable_comment: boolean;
  require_comment: boolean;
  require_rating: boolean;
  popup_enabled: boolean;
  popup_title: string;
  popup_description: string | null;
  popup_position: PopupPosition;
  popup_delay: PopupDelay;
  popup_frequency: PopupFrequency;
  submit_label: string;
  success_message: string;
  appearance: RatingConfigAppearance;
}

export interface RatingConfigRecord extends RatingConfigFormValues {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface RatingConfigSnapshot {
  snapshot_version: number;
  config_id: string;
  name: string;
  rating_type: RatingType;
  rating_scale: RatingScale;
  rating_categories: string[];
  question_title: string;
  question_description: string | null;
  collect_name: boolean;
  collect_class: boolean;
  enable_comment: boolean;
  require_comment: boolean;
  require_rating: boolean;
  config_updated_at: string;
  applied_at: string;
}

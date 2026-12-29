export interface NotificationItem {
  id: string;
  userId: string;
  schoolId: string;
  message: string;
  lien: string | null;
  lu: boolean;
  createdAt: string;
}

export interface NotificationFilters {
  lu?: boolean;
  page?: number;
  limit?: number;
}

export interface UnreadCountResponse {
  count: number;
}

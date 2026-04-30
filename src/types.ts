export type AlertCategory = 'Road' | 'Weather' | 'Protest' | 'General' | 'Emergency';
export type AlertSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

export interface Alert {
  id: string;
  title: string;
  content: string;
  category: AlertCategory;
  severity: AlertSeverity;
  location: string;
  videoUrl?: string;
  aiInsights?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  timestamp: any; // ServerTimestamp
  authorId: string;
  authorEmail?: string;
}

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName?: string;
  createdAt: any;
}

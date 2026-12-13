export type PageRoute =
  | 'home'
  | 'bible'
  | 'stewardship'
  | 'connect'
  | 'announcements'
  | 'departments'
  | 'reports'
  | 'events'
  | 'publications'
  | 'directory'
  | 'sermons';

export interface WorshipScheduleItem {
  day: string;
  time: string;
  title: string;
  description: string;
}

export interface Announcement {
  id: string;
  title: string;
  category: 'General' | 'Youth & AYM' | 'Dorcas & Community' | 'Women & Family' | 'Board Notice';
  date: string;
  expiresAt?: string;
  pinned?: boolean;
  body: string;
  contact?: string;
  imageUrl?: string;
}

export interface Department {
  id: string;
  name: string;
  shortName: string;
  supervisingElder?: string;
  meetingTimes: string;
  manualRole: string;
  activities: string[];
}

export interface ChurchReport {
  id: string;
  title: string;
  quarter: string;
  category: 'Clerk Statistical' | 'Stewardship & Treasury' | 'Evangelism & Outreach' | 'Board Review';
  restricted: boolean;
  summary: string;
  fileSize: string;
}

export interface ChurchEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: 'Worship & Ordinance' | 'Prayer & Revival' | 'Community Outreach' | 'Youth & AYM' | 'Business';
  description: string;
  imageUrl?: string;
}

export interface Publication {
  id: string;
  title: string;
  type: 'Newsletter' | 'History Booklet' | 'Sabbath Bulletin' | 'Study Guide';
  issueDate: string;
  summary: string;
  externalUrl?: string;
  fileUrl?: string;
  fileSize?: string;
  isFeaturedHistory?: boolean;
}

export interface ElderMember {
  name: string;
  role: string;
  portfolios?: string;
}

export interface Sermon {
  id: string;
  title: string;
  speaker: string;
  series: string;
  scripture: string;
  date: string;
  duration: string;
  youtubeId?: string;
  summary: string;

 // ...last property of the previous interface
}

export type SubmissionType =
  | 'stewardship'
  | 'donation_pledge'
  | 'prayer'
  | 'membership'
  | 'feedback';

export interface ChurchSubmission {
  id: string;
  submission_type: SubmissionType;
  full_name: string;
  phone: string | null;
  email: string | null;
  category: string;
  amount: number | null;
  payment_method: string | null;
  reference_code: string | null;
  details: string | null;
  is_confidential: boolean;
  status: string;
  created_at: string;
}
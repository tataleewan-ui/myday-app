export type Category = 'study' | 'google' | 'youtube' | 'news' | 'personal';
export type VideoChannel = 'google' | 'youtube' | 'news';
export type VideoStage = 'idea' | 'script' | 'shoot' | 'edit' | 'done';
export type VideoPlatform = 'tiktok' | 'ig' | 'yt_reel';
export type RepeatRule = 'none' | 'daily' | 'weekdays' | 'weekends' | 'weekly' | 'custom';
export type TodoRecurring = 'none' | 'daily' | 'weekly';

export interface TodoItem {
  id: string;
  title: string;
  category: Category;
  done: boolean;
  due_time?: string;
  recurring?: TodoRecurring;
  last_completed_date?: string;
  synced?: boolean;
}

export interface ScheduleEvent {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  title: string;
  room: string;
  category: Category;
  repeat?: RepeatRule;
  repeat_days?: number[];
  google_event_id?: string | null;
  synced: boolean;
}

export type NewsSlot = 'daily_macro' | 'evergreen';

export interface VideoItem {
  id: string;
  title: string;
  channel: VideoChannel;
  stage: VideoStage;
  due_date: string;
  notes: string;
  slot?: NewsSlot;
  steps?: Record<string, boolean>;
  platforms?: Partial<Record<VideoPlatform, boolean>>;
  google_event_id?: string | null;
  synced: boolean;
}

export interface AssignmentItem {
  id: string;
  subject: string;
  title: string;
  due_date: string;
  done: boolean;
  google_event_id?: string | null;
  synced: boolean;
}

export interface ExamItem {
  id: string;
  subject: string;
  exam_type: string;
  exam_date: string;
  exam_time: string;
  room: string;
  google_event_id?: string | null;
  synced: boolean;
}

export interface WeeklyHistoryItem {
  id?: string;
  week_label: string;
  google_done: number;
  yt_done: number;
  met_goal: boolean;
}

export interface SyncSettings {
  twoWay: boolean;
  pullClasses: boolean;
  pushDeadlines: boolean;
  pushExams: boolean;
}

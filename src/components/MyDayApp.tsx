'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ArrowRight, Bell, BellRing, BookOpen, CalendarDays, CalendarPlus, Check,
  CheckCircle2, ChevronRight, Clapperboard, Clock, Flame, ListPlus, LogIn,
  LogOut, MapPin, Moon, Pencil, Plus, RefreshCw, Repeat, ScanLine, ShieldAlert,
  Sun, Timer, Trash2, X, Zap
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { ParsedImportPayload } from '@/components/AiImageImportModal';

const AiImageImportModal = dynamic(() => import('@/components/AiImageImportModal'), {
  ssr: false,
  loading: () => <div className="py-12 text-center text-xs text-[#858994]">กำลังเปิดเครื่องมือสแกนรูป...</div>,
});
import type {
  AssignmentItem, Category, ExamItem, NewsSlot, RepeatRule, ScheduleEvent, TodoItem,
  TodoRecurring, VideoChannel, VideoItem, VideoPlatform, VideoStage, WeeklyHistoryItem
} from '@/lib/types';

const LOCAL_KEY = 'myday_prod_local_v2';

const STAGES: { id: VideoStage; label: string }[] = [
  { id: 'idea', label: 'ไอเดีย' },
  { id: 'script', label: 'สคริปต์' },
  { id: 'shoot', label: 'ถ่ายทำ' },
  { id: 'edit', label: 'ตัดต่อ' },
  { id: 'done', label: 'ส่ง/ลงแล้ว' },
];

const DAYS_TH = [
  { id: 1, short: 'จ.', full: 'จันทร์' },
  { id: 2, short: 'อ.', full: 'อังคาร' },
  { id: 3, short: 'พ.', full: 'พุธ' },
  { id: 4, short: 'พฤ.', full: 'พฤหัสบดี' },
  { id: 5, short: 'ศ.', full: 'ศุกร์' },
  { id: 6, short: 'ส.', full: 'เสาร์' },
  { id: 0, short: 'อา.', full: 'อาทิตย์' },
];

const CATEGORIES: Record<Category, { label: string; badge: string; dot: string }> = {
  study: { label: 'เรียน', badge: 'bg-[#F2F2F0] text-[#52555E] border-black/[0.08] dark:bg-[#1B1E24] dark:text-[#9CA0AB] dark:border-white/[0.08]', dot: 'bg-[#5B8DEF]' },
  google: { label: 'GSA', badge: 'bg-[#F2F2F0] text-[#52555E] border-black/[0.08] dark:bg-[#1B1E24] dark:text-[#9CA0AB] dark:border-white/[0.08]', dot: 'bg-[#E08A3E]' },
  youtube: { label: 'YouTube', badge: 'bg-[#F2F2F0] text-[#52555E] border-black/[0.08] dark:bg-[#1B1E24] dark:text-[#9CA0AB] dark:border-white/[0.08]', dot: 'bg-[#D95B66]' },
  news: { label: 'ข่าวหุ้น/ข่าวดัง', badge: 'bg-[#F2F2F0] text-[#52555E] border-black/[0.08] dark:bg-[#1B1E24] dark:text-[#9CA0AB] dark:border-white/[0.08]', dot: 'bg-[#34A874]' },
  personal: { label: 'ทั่วไป', badge: 'bg-[#F2F2F0] text-[#52555E] border-black/[0.08] dark:bg-[#1B1E24] dark:text-[#9CA0AB] dark:border-white/[0.08]', dot: 'bg-[#858994]' },
};

const CHANNEL_LABELS: Record<VideoChannel, string> = {
  google: 'GSA',
  youtube: 'YouTube',
  news: 'Gzzz.t ข่าวหุ้น',
};

const CHANNEL_PLATFORMS: Record<VideoChannel, { id: VideoPlatform; label: string }[]> = {
  google: [
    { id: 'tiktok', label: 'TikTok' },
    { id: 'ig', label: 'IG' },
  ],
  youtube: [
    { id: 'tiktok', label: 'TikTok' },
    { id: 'ig', label: 'IG' },
    { id: 'yt_reel', label: 'YouTube Reel' },
  ],
  news: [
    { id: 'tiktok', label: 'TikTok (@gzzzzz.t)' },
    { id: 'ig', label: 'IG (@gzzz.t1)' },
  ],
};

const CHANNEL_STEPS: Record<VideoChannel, { id: string; label: string }[]> = {
  news: [
    { id: 'news_research', label: 'หาข่าวและเช็กตัวเลขจริง' },
    { id: 'news_script_vo', label: 'สคริปต์ <55 วิ + เสียงพากย์' },
    { id: 'news_media', label: 'หาสื่อจริง & B-Roll (ไม่ซ้ำ)' },
    { id: 'news_render', label: 'เรนเดอร์ Remotion + ปก IG' },
    { id: 'news_caption', label: 'แคปชั่นสั้น + แฮชแท็ก' },
  ],
  google: [
    { id: 'idea', label: 'วางไอเดีย / Hook' },
    { id: 'script', label: 'เขียนสคริปต์' },
    { id: 'shoot', label: 'ถ่ายทำ / อัดเสียง' },
    { id: 'edit', label: 'ตัดต่อ + ปกคลิป' },
  ],
  youtube: [
    { id: 'idea', label: 'วางไอเดีย / Hook' },
    { id: 'script', label: 'เขียนสคริปต์' },
    { id: 'shoot', label: 'ถ่ายทำ / อัดเสียง' },
    { id: 'edit', label: 'ตัดต่อ + ปกคลิป' },
  ],
};

const NEWS_SLOT_LABELS: Record<NewsSlot, string> = {
  daily_macro: 'Slot 1 • ข่าวรายวันรอบโลก',
  evergreen: 'Slot 2 • หัวข้ออิสระ',
};

function addDaysISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function getUpcomingSundayISO() {
  const now = new Date();
  const diff = (7 - now.getDay()) % 7;
  const sun = new Date(now);
  sun.setDate(now.getDate() + diff);
  return sun.toISOString().slice(0, 10);
}

function daysUntil(iso: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(iso + 'T00:00:00');
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function formatThaiDate() {
  const days = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const d = new Date();
  return `วัน${days[d.getDay()]}ที่ ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear() + 543}`;
}

function getSundayCountdown() {
  const now = new Date();
  const diffDays = (7 - now.getDay()) % 7;
  const target = new Date(now);
  target.setDate(now.getDate() + diffDays);
  target.setHours(23, 59, 59, 999);
  let ms = target.getTime() - now.getTime();
  if (ms < 0) {
    target.setDate(target.getDate() + 7);
    ms = target.getTime() - now.getTime();
  }
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  return days > 0 ? `${days} วัน ${hours} ชม. ${mins} น.` : `${hours} ชม. ${mins} น.`;
}

function computeFreeSlots(events: ScheduleEvent[]) {
  const sorted = [...events].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const slots: { start: string; end: string }[] = [];
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  let cursor = '08:30';
  for (const ev of sorted) {
    if (toMin(ev.start_time) - toMin(cursor) >= 60) slots.push({ start: cursor, end: ev.start_time });
    if (toMin(ev.end_time) > toMin(cursor)) cursor = ev.end_time;
  }
  if (toMin('21:00') - toMin(cursor) >= 60) slots.push({ start: cursor, end: '21:00' });
  return slots.slice(0, 3);
}

function formatMMSS(sec: number) {
  const safe = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function uid() {
  return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2, 11);
}

function getTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekKey(iso: string) {
  const d = new Date(iso + 'T00:00:00');
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function resetRecurringTodos(list: TodoItem[]): TodoItem[] {
  const today = getTodayISO();
  const thisWeek = getWeekKey(today);
  return list
    .filter((t) => {
      // Auto-remove completed one-time todos from previous days
      if (t.done && (!t.recurring || t.recurring === 'none') && t.last_completed_date && t.last_completed_date < today) {
        return false;
      }
      return true;
    })
    .map((t) => {
      if (!t.done || !t.recurring || t.recurring === 'none' || !t.last_completed_date) return t;
      if (t.recurring === 'daily' && t.last_completed_date < today) {
        return { ...t, done: false };
      }
      if (t.recurring === 'weekly' && getWeekKey(t.last_completed_date) < thisWeek) {
        return { ...t, done: false };
      }
      return t;
    });
}

function createDailyNewsSlots(todayISO: string): VideoItem[] {
  return [
    {
      id: uid(),
      title: `ข่าวรายวันรอบโลก (${todayISO})`,
      channel: 'news',
      slot: 'daily_macro',
      stage: 'idea',
      due_date: todayISO,
      notes: '',
      steps: {},
      platforms: {},
      synced: true,
    },
    {
      id: uid(),
      title: `หัวข้ออิสระ (${todayISO})`,
      channel: 'news',
      slot: 'evergreen',
      stage: 'idea',
      due_date: todayISO,
      notes: '',
      steps: {},
      platforms: {},
      synced: true,
    },
  ];
}

function pruneOldDoneVideos(list: VideoItem[]): VideoItem[] {
  const today = getTodayISO();
  const thisWeek = getWeekKey(today);

  // 1. Gzzz.t (news): reset every day (drop any news clip from before today)
  // 2. GSA (google) & YouTube (youtube): reset every week (drop clips from previous weeks)
  const kept = list.filter((v) => {
    if (v.channel === 'news') {
      return !v.due_date || v.due_date >= today;
    }
    if (v.due_date && getWeekKey(v.due_date) < thisWeek) {
      return false;
    }
    return true;
  });

  // Auto-seed today's 2 fresh Gzzz.t slots if none exist for today
  const hasTodayNews = kept.some((v) => v.channel === 'news' && v.due_date === today);
  return hasTodayNews ? kept : [...createDailyNewsSlots(today), ...kept];
}

function todoOccursOnDay(t: TodoItem, day: number, todayDay: number): boolean {
  if (t.done) return false;
  if (t.recurring === 'daily') return true;
  return day === todayDay;
}

function eventOccursOnDay(ev: ScheduleEvent, day: number): boolean {
  if (ev.repeat === 'daily') return true;
  if (ev.repeat === 'weekdays') return day >= 1 && day <= 5;
  if (ev.repeat === 'weekends') return day === 0 || day === 6;
  if (ev.repeat === 'custom' && Array.isArray(ev.repeat_days) && ev.repeat_days.length > 0) {
    return ev.repeat_days.includes(day);
  }
  return ev.day_of_week === day;
}

function getRepeatLabel(ev: ScheduleEvent): string | null {
  if (!ev.repeat || ev.repeat === 'none') return null;
  if (ev.repeat === 'daily') return 'ทุกวัน';
  if (ev.repeat === 'weekdays') return 'จ.–ศ.';
  if (ev.repeat === 'weekends') return 'ส.–อา.';
  if (ev.repeat === 'weekly') return 'ทุกสัปดาห์';
  if (ev.repeat === 'custom' && Array.isArray(ev.repeat_days) && ev.repeat_days.length > 0) {
    return DAYS_TH.filter((d) => ev.repeat_days!.includes(d.id)).map((d) => d.short).join(' ');
  }
  return null;
}

export default function MyDayApp() {
  const supabase = useMemo(() => createClient(), []);
  const todayDay = new Date().getDay();
  const sundayISO = getUpcomingSundayISO();

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [providerToken, setProviderToken] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'today' | 'schedule' | 'content' | 'study'>('today');
  const [darkMode, setDarkMode] = useState(true);
  const [selectedDay, setSelectedDay] = useState(todayDay);
  const [scheduleView, setScheduleView] = useState<'day' | 'week'>('day');
  const [contentFilter, setContentFilter] = useState<'all' | 'google' | 'youtube' | 'news'>('all');
  const [studyFilter, setStudyFilter] = useState<'pending' | 'done' | 'all'>('pending');
  const [showDoneTodos, setShowDoneTodos] = useState(false);
  const [showDoneVideos, setShowDoneVideos] = useState(false);
  const [confirmClear, setConfirmClear] = useState<null | 'schedule' | 'exams'>(null);
  const [rescueDismissed, setRescueDismissed] = useState(false);

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEvent[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [weeklyStreak, setWeeklyStreak] = useState(0);
  const [weeklyHistory, setWeeklyHistory] = useState<WeeklyHistoryItem[]>([]);

  const [countdownText, setCountdownText] = useState(getSundayCountdown());
  const [toast, setToast] = useState<string | null>(null);
  const [quickTodoText, setQuickTodoText] = useState('');
  const [quickTodoCat, setQuickTodoCat] = useState<Category>('study');
  const [quickTodoRepeat, setQuickTodoRepeat] = useState<TodoRecurring>('none');
  const [quickTodoTime, setQuickTodoTime] = useState('');
  const [scheduleRepeat, setScheduleRepeat] = useState<RepeatRule>('none');
  const [scheduleRepeatDays, setScheduleRepeatDays] = useState<number[]>([todayDay]);
  const [syncing, setSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState('พร้อมซิงค์');

  // Modals
  const [modal, setModal] = useState<null | 'quick' | 'schedule' | 'video' | 'hw' | 'exam' | 'streak' | 'focus' | 'sync' | 'ai-import' | 'notify'>(null);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushDeviceCount, setPushDeviceCount] = useState(0);
  const [pushBusy, setPushBusy] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleEvent | null>(null);
  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null);
  const [schedulePrefill, setSchedulePrefill] = useState<{ day: number; start: string; end: string; category: Category }>({
    day: todayDay, start: '10:00', end: '12:00', category: 'study',
  });

  // Focus Timer
  const [focusTask, setFocusTask] = useState('โฟกัสทำงาน');
  const [focusMode, setFocusMode] = useState<25 | 50 | 5>(25);
  const [focusRemaining, setFocusRemaining] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const focusRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  // Register PWA Service Worker & check push status
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').then(async (reg) => {
        try {
          const existing = await reg.pushManager.getSubscription();
          if (existing) setPushEnabled(true);
        } catch {}
      }).catch(() => {});
    }
    fetch('/api/push/subscribe')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.deviceCount === 'number') setPushDeviceCount(d.deviceCount);
      })
      .catch(() => {});
  }, []);

  // Countdown tick
  useEffect(() => {
    const id = setInterval(() => setCountdownText(getSundayCountdown()), 30000);
    return () => clearInterval(id);
  }, []);

  // Dark mode sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Sync schedule repeat controls when opening schedule modal
  useEffect(() => {
    if (modal !== 'schedule') return;
    if (editingSchedule) {
      setScheduleRepeat(editingSchedule.repeat || 'none');
      setScheduleRepeatDays(
        editingSchedule.repeat_days?.length ? editingSchedule.repeat_days : [editingSchedule.day_of_week]
      );
    } else {
      setScheduleRepeat('none');
      setScheduleRepeatDays([schedulePrefill.day]);
    }
  }, [modal, editingSchedule, schedulePrefill.day]);

  // Focus timer tick
  useEffect(() => {
    if (focusRunning) {
      focusRef.current = setInterval(() => {
        setFocusRemaining((prev) => {
          if (prev <= 1) {
            setFocusRunning(false);
            notify(`ครบเวลาโฟกัส "${focusTask}"`);
            return focusMode * 60;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (focusRef.current) {
      clearInterval(focusRef.current);
    }
    return () => {
      if (focusRef.current) clearInterval(focusRef.current);
    };
  }, [focusRunning, focusMode, focusTask]);

  const serverReadyRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load local cache first, then hydrate from Railway server (/api/state) or Supabase
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_KEY);
      if (saved) {
        const p = JSON.parse(saved);
        if (Array.isArray(p.todos)) setTodos(resetRecurringTodos(p.todos));
        if (Array.isArray(p.schedule)) setSchedule(p.schedule);
        if (Array.isArray(p.videos)) setVideos(pruneOldDoneVideos(p.videos));
        if (Array.isArray(p.assignments)) setAssignments(p.assignments);
        if (Array.isArray(p.exams)) setExams(p.exams);
        if (typeof p.weeklyStreak === 'number') setWeeklyStreak(p.weeklyStreak);
        if (Array.isArray(p.weeklyHistory)) setWeeklyHistory(p.weeklyHistory);
      }
    } catch {}

    if (!supabase) {
      fetch('/api/state', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((res) => {
          if (res?.exists && res.data) {
            const p = res.data;
            if (Array.isArray(p.todos)) setTodos(resetRecurringTodos(p.todos));
            if (Array.isArray(p.schedule)) setSchedule(p.schedule);
            if (Array.isArray(p.videos)) setVideos(pruneOldDoneVideos(p.videos));
            if (Array.isArray(p.assignments)) setAssignments(p.assignments);
            if (Array.isArray(p.exams)) setExams(p.exams);
            if (typeof p.weeklyStreak === 'number') setWeeklyStreak(p.weeklyStreak);
            if (Array.isArray(p.weeklyHistory)) setWeeklyHistory(p.weeklyHistory);
            setLastSynced('ซิงค์คลาวด์แล้ว');
          }
        })
        .catch(() => {})
        .finally(() => {
          setTimeout(() => {
            serverReadyRef.current = true;
          }, 0);
        });
    }
  }, [supabase]);

  useEffect(() => {
    const snapshot = { todos, schedule, videos, assignments, exams, weeklyStreak, weeklyHistory };
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
    } catch {}

    if (!supabase && serverReadyRef.current) {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snapshot),
        })
          .then((res) => {
            if (res.ok) {
              const now = new Date();
              setLastSynced(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} น.`);
            }
          })
          .catch(() => {});
      }, 450);
    }
  }, [todos, schedule, videos, assignments, exams, weeklyStreak, weeklyHistory, supabase]);

  // Supabase Auth + Data Fetch
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) return;
      setUserEmail(session.user.email || null);
      setUserId(session.user.id);
      if (session.provider_token) setProviderToken(session.provider_token);

      const [tRes, sRes, vRes, aRes, eRes, stRes, hRes] = await Promise.all([
        supabase.from('todos').select('*').order('created_at', { ascending: false }),
        supabase.from('schedule_events').select('*').order('start_time', { ascending: true }),
        supabase.from('videos').select('*').order('created_at', { ascending: false }),
        supabase.from('assignments').select('*').order('due_date', { ascending: true }),
        supabase.from('exams').select('*').order('exam_date', { ascending: true }),
        supabase.from('user_stats').select('*').eq('user_id', session.user.id).maybeSingle(),
        supabase.from('weekly_history').select('*').order('created_at', { ascending: false }).limit(6),
      ]);
      if (tRes.data?.length) setTodos(tRes.data as TodoItem[]);
      if (sRes.data?.length) setSchedule(sRes.data as ScheduleEvent[]);
      if (vRes.data?.length) setVideos(vRes.data as VideoItem[]);
      if (aRes.data?.length) setAssignments(aRes.data as AssignmentItem[]);
      if (eRes.data?.length) setExams(eRes.data as ExamItem[]);
      if (stRes.data) setWeeklyStreak(stRes.data.weekly_streak || 0);
      if (hRes.data?.length) setWeeklyHistory(hRes.data as WeeklyHistoryItem[]);
    });
  }, [supabase]);

  // Auth Actions
  async function handleGoogleLogin() {
    if (!supabase) {
      notify('กรุณาใส่ค่า Supabase ในไฟล์ .env.local ก่อนใช้งานล็อกอิน');
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: 'https://www.googleapis.com/auth/calendar.events',
        queryParams: { access_type: 'offline', prompt: 'consent' },
      },
    });
  }

  async function handleLogout() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setUserId(null);
    setProviderToken(null);
    notify('ออกจากระบบแล้ว');
  }

  async function handleCloudSync() {
    setSyncing(true);
    try {
      const snapshot = { todos, schedule, videos, assignments, exams, weeklyStreak, weeklyHistory };
      const postRes = await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot),
      });
      if (!postRes.ok) throw new Error('save failed');
      const now = new Date();
      setLastSynced(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} น.`);
      notify('ซิงค์ข้อมูลขึ้นคลาวด์เรียบร้อยแล้ว');
    } catch {
      notify('ไม่สามารถเชื่อมต่อคลาวด์ได้ชั่วคราว (ข้อมูลยังเก็บในเครื่องไว้แล้ว)');
    } finally {
      setSyncing(false);
    }
  }

  async function handleCalendarSync() {
    if (!userId) {
      notify('ล็อกอินด้วยบัญชี Google เพื่อซิงค์ Google Calendar 2 ทาง');
      return;
    }
    setSyncing(true);
    try {
      const res = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'ซิงค์ไม่สำเร็จ');
      } else {
        setLastSynced(data.syncedAt + ' น.');
        notify(`ซิงค์สำเร็จ: ดึงเข้า ${data.pulledCount} • ส่งออก ${data.pushedCount} รายการ`);
      }
    } catch {
      notify('ไม่สามารถเชื่อมต่อ Google Calendar ได้');
    } finally {
      setSyncing(false);
    }
  }

  async function handleEnablePush() {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      notify('บน iPhone/iPad ต้องกด Share → Add to Home Screen แล้วเปิดจากหน้าจอโฮมก่อนครับ');
      return;
    }
    setPushBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        notify('ยังไม่ได้รับอนุญาตแจ้งเตือน (เปิดได้ที่การตั้งค่าเบราว์เซอร์)');
        return;
      }
      const cfgRes = await fetch('/api/push/subscribe');
      const cfg = await cfgRes.json();
      const vapidKey = cfg?.publicKey || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        notify('เปิดแจ้งเตือนเบราว์เซอร์แล้ว (รอตั้งค่า VAPID key บนเซิร์ฟเวอร์)');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        }));
      const saveRes = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveData.error || 'save failed');
      setPushEnabled(true);
      if (typeof saveData.deviceCount === 'number') setPushDeviceCount(saveData.deviceCount);
      notify('เปิดรับการแจ้งเตือนเรียบร้อยแล้ว');
    } catch {
      notify('ไม่สามารถเปิดแจ้งเตือนได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setPushBusy(false);
    }
  }

  async function handleTestPush() {
    setPushBusy(true);
    try {
      const res = await fetch('/api/push/test', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'ส่งแจ้งเตือนทดสอบไม่สำเร็จ');
      } else {
        notify(`ส่งแจ้งเตือนทดสอบแล้ว (${data.sent} อุปกรณ์)`);
      }
    } catch {
      notify('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ');
    } finally {
      setPushBusy(false);
    }
  }

  // CRUD helpers (Local state + Supabase sync)
  async function addTodo(title: string, category: Category, recurring: TodoRecurring = 'none', dueTime = '') {
    const item: TodoItem = { id: uid(), title, category, done: false, recurring, ...(dueTime ? { due_time: dueTime } : {}) };
    setTodos((prev) => [item, ...prev]);
    if (supabase && userId) {
      await supabase.from('todos').insert({ ...item, user_id: userId });
    }
  }

  async function toggleTodo(id: string) {
    const cur = todos.find((t) => t.id === id);
    if (!cur) return;
    const nextDone = !cur.done;
    const lastCompleted = nextDone ? getTodayISO() : cur.last_completed_date;
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: nextDone, last_completed_date: lastCompleted } : t)));
    if (supabase && userId) {
      await supabase.from('todos').update({ done: nextDone }).eq('id', id);
    }
  }

  async function deleteTodo(id: string) {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    if (supabase && userId) await supabase.from('todos').delete().eq('id', id);
  }

  async function saveScheduleEvent(ev: ScheduleEvent, isEdit: boolean) {
    if (isEdit) {
      setSchedule((prev) => prev.map((s) => (s.id === ev.id ? ev : s)));
      if (supabase && userId) await supabase.from('schedule_events').update(ev).eq('id', ev.id);
      notify('แก้ไขรายการในตารางแล้ว');
    } else {
      setSchedule((prev) => [...prev, ev]);
      if (supabase && userId) await supabase.from('schedule_events').insert({ ...ev, user_id: userId });
      notify('เพิ่มลงตารางเรียบร้อย');
    }
    setSelectedDay(ev.day_of_week);
    setEditingSchedule(null);
    setModal(null);
  }

  async function deleteScheduleEvent(id: string) {
    setSchedule((prev) => prev.filter((s) => s.id !== id));
    if (supabase && userId) await supabase.from('schedule_events').delete().eq('id', id);
    notify('ลบรายการออกจากตารางแล้ว');
  }

  async function saveVideo(v: VideoItem, isEdit: boolean) {
    if (isEdit) {
      setVideos((prev) => prev.map((x) => (x.id === v.id ? v : x)));
      if (supabase && userId) await supabase.from('videos').update(v).eq('id', v.id);
      notify('แก้ไขข้อมูลคลิปแล้ว');
    } else {
      setVideos((prev) => [v, ...prev]);
      if (supabase && userId) await supabase.from('videos').insert({ ...v, user_id: userId });
      notify('เพิ่มคลิปเข้ากระดานแล้ว');
    }
    setEditingVideo(null);
    setModal(null);
  }

  async function setVideoStage(id: string, stage: VideoStage) {
    setVideos((prev) => prev.map((v) => (v.id === id ? { ...v, stage } : v)));
    if (supabase && userId) await supabase.from('videos').update({ stage }).eq('id', id);
  }

  function toggleVideoStep(id: string, stepId: string) {
    setVideos((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const nextSteps = { ...(v.steps || {}), [stepId]: !v.steps?.[stepId] };
        const stepList = CHANNEL_STEPS[v.channel] || CHANNEL_STEPS.google;
        const doneSteps = stepList.filter((s) => Boolean(nextSteps[s.id])).length;
        let nextStage: VideoStage = v.stage;
        if (v.stage !== 'done') {
          if (doneSteps === 0) nextStage = 'idea';
          else if (doneSteps === 1) nextStage = 'script';
          else if (doneSteps === 2) nextStage = 'shoot';
          else nextStage = 'edit';
        }
        return { ...v, steps: nextSteps, stage: nextStage };
      })
    );
  }

  function addDailyNewsSlots() {
    const today = getTodayISO();
    const slot1: VideoItem = {
      id: uid(),
      title: `ข่าวรายวันรอบโลก (${today})`,
      channel: 'news',
      slot: 'daily_macro',
      stage: 'idea',
      due_date: today,
      notes: '',
      steps: {},
      platforms: {},
      synced: true,
    };
    const slot2: VideoItem = {
      id: uid(),
      title: `หัวข้ออิสระ (${today})`,
      channel: 'news',
      slot: 'evergreen',
      stage: 'idea',
      due_date: today,
      notes: '',
      steps: {},
      platforms: {},
      synced: true,
    };
    setVideos((prev) => [slot1, slot2, ...prev]);
    setContentFilter('news');
    notify('สร้าง 2 คลิปข่าวหุ้นวันนี้แล้ว');
  }

  function toggleVideoPlatform(id: string, platform: VideoPlatform) {
    setVideos((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const nextPlatforms = { ...(v.platforms || {}), [platform]: !v.platforms?.[platform] };
        const required = CHANNEL_PLATFORMS[v.channel] || CHANNEL_PLATFORMS.google;
        const allPosted = required.every((p) => Boolean(nextPlatforms[p.id]));
        if (allPosted && v.stage !== 'done') {
          notify(`ลงครบทุกแพลตฟอร์มแล้ว (${v.title})`);
        }
        return {
          ...v,
          platforms: nextPlatforms,
          stage: allPosted ? 'done' : v.stage,
        };
      })
    );
  }

  async function deleteVideo(id: string) {
    setVideos((prev) => prev.filter((v) => v.id !== id));
    if (supabase && userId) await supabase.from('videos').delete().eq('id', id);
    notify('ลบคลิปแล้ว');
  }

  async function toggleAssignment(id: string) {
    const cur = assignments.find((a) => a.id === id);
    if (!cur) return;
    setAssignments((prev) => prev.map((a) => (a.id === id ? { ...a, done: !a.done } : a)));
    if (supabase && userId) await supabase.from('assignments').update({ done: !cur.done }).eq('id', id);
  }

  async function deleteAssignment(id: string) {
    setAssignments((prev) => prev.filter((a) => a.id !== id));
    if (supabase && userId) await supabase.from('assignments').delete().eq('id', id);
  }

  function handleAiImport(data: ParsedImportPayload) {
    let total = 0;
    if (data.schedule.length) {
      const items: ScheduleEvent[] = data.schedule.map((s) => ({ ...s, id: uid(), synced: true }));
      setSchedule((prev) => [...prev, ...items]);
      total += items.length;
    }
    if (data.assignments.length) {
      const items: AssignmentItem[] = data.assignments.map((a) => ({ ...a, id: uid(), done: false, synced: true }));
      setAssignments((prev) => [...prev, ...items]);
      total += items.length;
    }
    if (data.exams.length) {
      const items: ExamItem[] = data.exams.map((e) => ({ ...e, id: uid(), synced: true }));
      setExams((prev) => [...prev, ...items]);
      total += items.length;
    }
    if (data.todos.length) {
      const items: TodoItem[] = data.todos.map((t) => ({ ...t, id: uid(), done: false }));
      setTodos((prev) => [...items, ...prev]);
      total += items.length;
    }
    if (data.videos.length) {
      const items: VideoItem[] = data.videos.map((v) => ({ ...v, id: uid(), synced: true }));
      setVideos((prev) => [...items, ...prev]);
      total += items.length;
    }
    if (total > 0) {
      notify(`นำเข้าจากรูปสำเร็จ ${total} รายการ`);
    }
  }

  async function deleteExam(id: string) {
    setExams((prev) => prev.filter((e) => e.id !== id));
    if (supabase && userId) await supabase.from('exams').delete().eq('id', id);
  }

  // Memoized derived data (Vercel React Best Practices: avoid repeated filter/sort per render)
  const { googleDone, ytDone, newsDone, newsTotal, needGoogleMin } = useMemo(() => {
    let g = 0, y = 0, nDone = 0, nTotal = 0;
    for (const v of videos) {
      if (v.channel === 'google' && v.stage === 'done') g++;
      else if (v.channel === 'youtube' && v.stage === 'done') y++;
      else if (v.channel === 'news') {
        nTotal++;
        if (v.stage === 'done') nDone++;
      }
    }
    return { googleDone: g, ytDone: y, newsDone: nDone, newsTotal: nTotal, needGoogleMin: Math.max(0, 2 - g) };
  }, [videos]);

  const todayEvents = useMemo(
    () => schedule.filter((s) => eventOccursOnDay(s, todayDay)).sort((a, b) => a.start_time.localeCompare(b.start_time)),
    [schedule, todayDay]
  );
  const todayFreeSlots = useMemo(() => computeFreeSlots(todayEvents), [todayEvents]);
  const satFree = useMemo(
    () => computeFreeSlots(schedule.filter((s) => eventOccursOnDay(s, 6)))[0] || { start: '10:00', end: '12:00' },
    [schedule]
  );
  const sunFree = useMemo(
    () => computeFreeSlots(schedule.filter((s) => eventOccursOnDay(s, 0)))[0] || { start: '13:00', end: '15:00' },
    [schedule]
  );
  const upcomingExams = useMemo(
    () => exams.filter((ex) => daysUntil(ex.exam_date) >= 0).sort((a, b) => a.exam_date.localeCompare(b.exam_date)),
    [exams]
  );
  const visibleAssignments = useMemo(
    () => assignments.filter((a) => (studyFilter === 'all' ? true : studyFilter === 'done' ? a.done : !a.done)),
    [assignments, studyFilter]
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col md:flex-row">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-50 bg-[#14161A] dark:bg-[#F2F3F5] text-[#F2F3F5] dark:text-[#0D0E11] text-xs font-medium px-4 py-2 rounded-lg border border-black/[0.08] dark:border-white/[0.12] flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#34A874]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Desktop / iPad Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 shrink-0 bg-white dark:bg-[#111317] border-r border-black/[0.08] dark:border-white/[0.08] p-4 sticky top-0 h-screen justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 pt-2">
            <img src="/icon-192.png?v=2" alt="MyDay" className="w-8 h-8 rounded-lg object-cover border border-black/[0.08] dark:border-white/[0.1]" />
            <div>
              <h1 className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5]">MyDay</h1>
              <p className="text-xs text-[#858994] dark:text-[#666B76]">เรียน • คลิป • งาน</p>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              { id: 'today', label: 'วันนี้', icon: Sun, badge: todos.filter((t) => !t.done).length || undefined },
              { id: 'schedule', label: 'ตารางเรียนและงาน', icon: CalendarDays },
              { id: 'content', label: 'ติดตามคลิป', icon: Clapperboard, badge: `${googleDone}/3` },
              { id: 'study', label: 'การบ้านและสอบ', icon: BookOpen, badge: assignments.filter((a) => !a.done).length || undefined },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as typeof activeTab)}
                  className={`w-full flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-normal transition-colors ${
                    active
                      ? 'bg-[#F2F2F0] dark:bg-[#1B1E24] text-[#141518] dark:text-[#F2F3F5] font-medium'
                      : 'text-[#52555E] dark:text-[#9CA0AB] hover:bg-[#F5F5F4] dark:hover:bg-[#16191F]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-[#858994] dark:text-[#666B76]" strokeWidth={1.5} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="ml-auto text-xs tabular-nums text-[#858994] dark:text-[#666B76]">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="rounded-xl bg-[#F5F5F4] dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#858994] dark:text-[#9CA0AB]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E08A3E]" />
              <span>เส้นตาย GSA อาทิตย์ 23:59</span>
            </div>
            <div className="text-lg font-medium text-[#141518] dark:text-[#F2F3F5] tabular-nums">{countdownText}</div>
            <div className="text-xs text-[#52555E] dark:text-[#666B76] tabular-nums">
              {needGoogleMin === 0 ? `ครบขั้นต่ำแล้ว (${googleDone}/3)` : `เสร็จแล้ว ${googleDone}/3 คลิป (ขาด ${needGoogleMin})`}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.08]">
          {!supabase ? (
            <button type="button" onClick={handleCloudSync} disabled={syncing} className="w-full flex items-center justify-between px-3 h-9 rounded-lg text-xs font-medium bg-[#F5F5F4] dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] text-[#52555E] dark:text-[#9CA0AB] hover:text-[#141518] dark:hover:text-[#F2F3F5] transition-colors">
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34A874]" />
                ซิงค์คลาวด์อัตโนมัติ
              </span>
              <RefreshCw className={`w-4 h-4 shrink-0 ${syncing ? 'animate-spin' : ''}`} strokeWidth={1.5} />
            </button>
          ) : userEmail ? (
            <button type="button" onClick={handleLogout} className="w-full flex items-center justify-between px-3 h-9 rounded-lg text-xs bg-[#F5F5F4] dark:bg-[#14161A] text-[#52555E] dark:text-[#9CA0AB]">
              <span className="truncate max-w-[150px]">{userEmail}</span>
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            </button>
          ) : (
            <button type="button" onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-2 px-3 h-9 rounded-lg text-xs font-medium bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11]">
              <LogIn className="w-4 h-4" strokeWidth={1.5} /> ล็อกอินด้วย Google
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 w-full flex flex-col">
        <header className="sticky top-0 z-30 pt-safe bg-[#F5F5F4]/90 dark:bg-[#0D0E11]/90 backdrop-blur-md border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-medium text-[#141518] dark:text-[#F2F3F5] truncate">
                {activeTab === 'today' ? 'วันนี้' : activeTab === 'schedule' ? 'ตารางเรียนและงาน' : activeTab === 'content' ? 'ติดตามคลิป' : 'การบ้านและสอบ'}
              </h2>
              <p className="text-xs text-[#858994] dark:text-[#666B76] truncate tabular-nums">{formatThaiDate()}</p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button type="button" onClick={() => setModal('ai-import')} className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-lg text-xs font-medium bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] transition-colors" title="นำเข้าตารางจากรูปภาพ">
                <ScanLine className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span className="sm:hidden">สแกน</span>
                <span className="hidden sm:inline">สแกนตาราง</span>
              </button>

              <button type="button" onClick={() => setModal('focus')} className={`inline-flex items-center gap-1.5 px-2 h-8 rounded-lg text-xs font-medium border transition-colors ${focusRunning ? 'border-[#E08A3E]/60 bg-[#E08A3E]/10 text-[#E08A3E]' : 'bg-white dark:bg-[#14161A] border-black/[0.08] dark:border-white/[0.08] text-[#52555E] dark:text-[#9CA0AB]'}`} title="จับเวลาโฟกัส">
                <Timer className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                <span className={`tabular-nums ${focusRunning ? 'inline' : 'hidden sm:inline'}`}>{focusRunning ? formatMMSS(focusRemaining) : 'โฟกัส'}</span>
              </button>

              <button type="button" onClick={() => setModal('notify')} className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors ${pushEnabled ? 'border-[#34A874]/40 bg-[#34A874]/10 text-[#34A874]' : 'bg-white dark:bg-[#14161A] border-black/[0.08] dark:border-white/[0.08] text-[#52555E] dark:text-[#9CA0AB]'}`} title="การแจ้งเตือน">
                {pushEnabled ? <BellRing className="w-4 h-4" strokeWidth={1.5} /> : <Bell className="w-4 h-4" strokeWidth={1.5} />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-10">
          {/* TODAY TAB */}
          {activeTab === 'today' && (
            <div className="space-y-4 sm:space-y-6">
              {/* Compact Weekly & Daily Quotas */}
              <section className="grid grid-cols-3 gap-2 sm:gap-4">
                <div onClick={() => { setContentFilter('google'); setActiveTab('content'); }} className="cursor-pointer rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/[0.16] dark:hover:border-white/[0.16] p-3 sm:p-4 transition-colors">
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#52555E] dark:text-[#9CA0AB]"><span className="w-1.5 h-1.5 rounded-full bg-[#E08A3E]" />GSA</span>
                    {needGoogleMin > 0 && <span className="hidden sm:inline text-[11px] text-[#E08A3E] tabular-nums">ขาด {needGoogleMin}</span>}
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-medium text-[#141518] dark:text-[#F2F3F5] tabular-nums">{googleDone}/3</span>
                    <span className="hidden sm:inline text-xs text-[#858994] dark:text-[#666B76]">อา. 23:59</span>
                  </div>
                  <div className="mt-2.5 h-1 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full bg-[#E08A3E] transition-colors" style={{ width: `${Math.min(100, (googleDone / 3) * 100)}%` }} />
                  </div>
                </div>

                <div onClick={() => { setContentFilter('youtube'); setActiveTab('content'); }} className="cursor-pointer rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/[0.16] dark:hover:border-white/[0.16] p-3 sm:p-4 transition-colors">
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#52555E] dark:text-[#9CA0AB]"><span className="w-1.5 h-1.5 rounded-full bg-[#D95B66]" />YouTube</span>
                    <ChevronRight className="hidden sm:block w-4 h-4 text-[#858994] dark:text-[#666B76]" strokeWidth={1.5} />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-medium text-[#141518] dark:text-[#F2F3F5] tabular-nums">{ytDone}/3</span>
                    <span className="hidden sm:inline text-xs text-[#858994] dark:text-[#666B76]">สัปดาห์นี้</span>
                  </div>
                  <div className="mt-2.5 h-1 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full bg-[#D95B66] transition-colors" style={{ width: `${Math.min(100, (ytDone / 3) * 100)}%` }} />
                  </div>
                </div>

                <div onClick={() => { setContentFilter('news'); setActiveTab('content'); }} className="cursor-pointer rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/[0.16] dark:hover:border-white/[0.16] p-3 sm:p-4 transition-colors">
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#52555E] dark:text-[#9CA0AB] truncate"><span className="w-1.5 h-1.5 rounded-full bg-[#34A874] shrink-0" />ข่าวหุ้น</span>
                    <ChevronRight className="hidden sm:block w-4 h-4 text-[#858994] dark:text-[#666B76]" strokeWidth={1.5} />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-xl sm:text-2xl font-medium text-[#141518] dark:text-[#F2F3F5] tabular-nums">{newsDone}/{Math.max(2, newsTotal)}</span>
                    <span className="hidden sm:inline text-xs text-[#858994] dark:text-[#666B76]">2 คลิป/วัน</span>
                  </div>
                  <div className="mt-2.5 h-1 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full bg-[#34A874] transition-colors" style={{ width: `${Math.min(100, (newsDone / Math.max(2, newsTotal)) * 100)}%` }} />
                  </div>
                </div>
              </section>

              {/* Today Schedule + To-Do */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <section className="lg:col-span-6 rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-4 sm:p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5]">ตารางวันนี้</h3>
                    <button type="button" onClick={() => { setEditingSchedule(null); setSchedulePrefill({ day: todayDay, start: '10:00', end: '12:00', category: 'study' }); setModal('schedule'); }} className="inline-flex items-center gap-1 text-xs font-medium text-[#E08A3E]">
                      <Plus className="w-4 h-4" strokeWidth={1.5} /> เพิ่มนัด
                    </button>
                  </div>
                  <div className="space-y-2 flex-1">
                    {todayEvents.length === 0 && !todos.some((t) => !t.done && t.due_time) && (
                      <div className="py-8 text-center text-xs text-[#858994] dark:text-[#666B76]">ไม่มีรายการในตารางวันนี้</div>
                    )}
                    {[
                      ...todayEvents.map((ev) => ({ kind: 'event' as const, sortTime: ev.start_time, ev })),
                      ...todos.filter((t) => !t.done && t.due_time).map((todo) => ({ kind: 'todo' as const, sortTime: todo.due_time!, todo })),
                    ]
                      .sort((a, b) => a.sortTime.localeCompare(b.sortTime))
                      .map((entry) =>
                        entry.kind === 'event' ? (
                          <div key={entry.ev.id} className="flex items-stretch gap-3 p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                            <div className={`w-1 rounded-full ${CATEGORIES[entry.ev.category].dot}`} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-[#858994] dark:text-[#9CA0AB] tabular-nums">{entry.ev.start_time} – {entry.ev.end_time}</span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {getRepeatLabel(entry.ev) && (
                                    <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.06] text-[#52555E] dark:text-[#9CA0AB]">
                                      <Repeat className="w-3 h-3" strokeWidth={1.5} /> {getRepeatLabel(entry.ev)}
                                    </span>
                                  )}
                                  <span className={`text-[11px] px-1.5 py-0.5 rounded-md border ${CATEGORIES[entry.ev.category].badge}`}>{CATEGORIES[entry.ev.category].label}</span>
                                </div>
                              </div>
                              <div className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5] mt-1 truncate">{entry.ev.title}</div>
                              {entry.ev.room && <div className="text-xs text-[#858994] dark:text-[#666B76] mt-0.5 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />{entry.ev.room}</div>}
                            </div>
                            <button type="button" onClick={() => { setEditingSchedule(entry.ev); setModal('schedule'); }} className="p-1 text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5]" title="แก้ไข"><Pencil className="w-4 h-4" strokeWidth={1.5} /></button>
                          </div>
                        ) : (
                          <div key={`td-${entry.todo.id}`} className="flex items-center gap-3 p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-dashed border-black/[0.1] dark:border-white/[0.1]">
                            <button type="button" onClick={() => toggleTodo(entry.todo.id)} className="w-4 h-4 rounded border border-black/[0.25] dark:border-white/[0.25] hover:border-[#34A874] flex items-center justify-center shrink-0 transition-colors" title="ติ๊กเสร็จ" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-[#E08A3E] tabular-nums">{entry.todo.due_time} น. • To-Do</span>
                                <span className={`text-[11px] px-1.5 py-0.5 rounded-md border ${CATEGORIES[entry.todo.category].badge}`}>{CATEGORIES[entry.todo.category].label}</span>
                              </div>
                              <div className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5] mt-0.5 truncate">{entry.todo.title}</div>
                            </div>
                          </div>
                        )
                      )}
                  </div>
                  {todayFreeSlots.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.06]">
                      <div className="text-xs text-[#858994] dark:text-[#666B76] mb-2">เวลาว่างวันนี้</div>
                      <div className="flex flex-wrap gap-2">
                        {todayFreeSlots.map((slot) => (
                          <button key={slot.start} type="button" onClick={() => { setEditingSchedule(null); setSchedulePrefill({ day: todayDay, start: slot.start, end: slot.end, category: 'google' }); setModal('schedule'); }} className="inline-flex items-center gap-1 text-xs font-medium px-2.5 h-7 rounded-lg border border-dashed border-black/[0.16] dark:border-white/[0.16] text-[#52555E] dark:text-[#9CA0AB] hover:border-[#E08A3E] hover:text-[#E08A3E] tabular-nums transition-colors">
                            <Plus className="w-3 h-3" strokeWidth={1.5} /> {slot.start}–{slot.end}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                <section className="lg:col-span-6 rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-4 sm:p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5] tabular-nums">
                      To-Do วันนี้ ({todos.filter((t) => !t.done).length} ค้าง)
                    </h3>
                    {todos.some((t) => t.done) && (
                      <button
                        type="button"
                        onClick={() => setShowDoneTodos((v) => !v)}
                        className="text-xs text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5] tabular-nums transition-colors"
                      >
                        {showDoneTodos ? 'ซ่อนที่เสร็จแล้ว' : `เสร็จแล้ว (${todos.filter((t) => t.done).length})`}
                      </button>
                    )}
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); if (!quickTodoText.trim()) return; addTodo(quickTodoText.trim(), quickTodoCat, quickTodoRepeat, quickTodoTime); setQuickTodoText(''); setQuickTodoRepeat('none'); setQuickTodoTime(''); }} className="space-y-2 mb-4">
                    <div className="flex items-center gap-2">
                      <input value={quickTodoText} onChange={(e) => setQuickTodoText(e.target.value)} placeholder="เพิ่มงานวันนี้" className="flex-1 min-w-0 text-sm px-3 h-9 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                      <select value={quickTodoCat} onChange={(e) => setQuickTodoCat(e.target.value as Category)} className="text-xs px-2 h-9 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] shrink-0">
                        <option value="study">เรียน</option>
                        <option value="google">GSA</option>
                        <option value="youtube">YouTube</option>
                        <option value="news">ข่าวหุ้น/ข่าวดัง</option>
                        <option value="personal">ทั่วไป</option>
                      </select>
                      <button type="submit" className="px-3 h-9 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-xs font-medium shrink-0">เพิ่ม</button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-[#858994] inline-flex items-center gap-1"><Repeat className="w-3.5 h-3.5" strokeWidth={1.5} /> ประจำ:</span>
                        {([
                          { id: 'none', label: 'ครั้งเดียว' },
                          { id: 'daily', label: 'ทุกวัน' },
                          { id: 'weekly', label: 'ทุกสัปดาห์' },
                        ] as const).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setQuickTodoRepeat(opt.id)}
                            className={`px-2 h-6 rounded-md text-xs font-medium border transition-colors ${
                              quickTodoRepeat === opt.id
                                ? 'bg-[#141518] dark:bg-[#F2F3F5] border-transparent text-white dark:text-[#0D0E11]'
                                : 'bg-transparent border-black/[0.08] dark:border-white/[0.08] text-[#858994]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#858994]">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <input
                          type="time"
                          value={quickTodoTime}
                          onChange={(e) => setQuickTodoTime(e.target.value)}
                          aria-label="กำหนดเวลา"
                          className="text-xs px-2 h-6 rounded-md bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] text-[#141518] dark:text-[#F2F3F5] tabular-nums"
                        />
                      </label>
                    </div>
                  </form>
                  <div className="space-y-1 flex-1">
                    {todos.filter((t) => (showDoneTodos ? true : !t.done)).length === 0 && (
                      <div className="py-8 text-center text-xs text-[#858994] dark:text-[#666B76]">
                        {todos.some((t) => t.done) ? 'เคลียร์งานวันนี้ครบแล้ว' : 'ยังไม่มีรายการ To-Do วันนี้'}
                      </div>
                    )}
                    {todos.filter((t) => (showDoneTodos ? true : !t.done)).map((t) => {
                      const nowHHMM = `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`;
                      const isOverdue = Boolean(t.due_time && !t.done && t.due_time < nowHHMM);
                      return (
                        <div key={t.id} className="group flex items-center gap-2 p-2 rounded-lg hover:bg-[#F5F5F4] dark:hover:bg-[#1B1E24] transition-colors">
                          <button type="button" onClick={() => toggleTodo(t.id)} className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${t.done ? 'bg-[#34A874] border-[#34A874] text-white' : 'border-black/[0.2] dark:border-white/[0.2]'}`}>
                            {t.done && <Check className="w-3 h-3" strokeWidth={2} />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <span className={`block text-sm truncate ${t.done ? 'line-through text-[#858994]' : 'text-[#141518] dark:text-[#F2F3F5]'}`}>{t.title}</span>
                            {t.due_time && (
                              <span className={`inline-flex items-center gap-1 text-[11px] tabular-nums mt-0.5 ${isOverdue ? 'text-[#D95B66]' : 'text-[#E08A3E]'}`}>
                                <Clock className="w-3 h-3" strokeWidth={1.5} /> {t.due_time} น.{isOverdue ? ' • เลยเวลา' : ''}
                              </span>
                            )}
                          </div>
                          {t.recurring && t.recurring !== 'none' && (
                            <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.06] text-[#52555E] dark:text-[#9CA0AB] shrink-0">
                              <Repeat className="w-3 h-3" strokeWidth={1.5} /> {t.recurring === 'daily' ? 'ทุกวัน' : 'ทุกสัปดาห์'}
                            </span>
                          )}
                          <span className={`inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md border shrink-0 ${CATEGORIES[t.category].badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${CATEGORIES[t.category].dot}`} />
                            {CATEGORIES[t.category].label}
                          </span>
                          <button type="button" onClick={() => { setFocusTask(t.title); setModal('focus'); }} className="p-1 text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5]" title="โฟกัส"><Timer className="w-4 h-4" strokeWidth={1.5} /></button>
                          <button type="button" onClick={() => deleteTodo(t.id)} className="p-1 text-[#858994] hover:text-[#D95B66]" title="ลบ"><Trash2 className="w-4 h-4" strokeWidth={1.5} /></button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* SCHEDULE TAB */}
          {activeTab === 'schedule' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex p-1 rounded-lg bg-[#EAEAE6] dark:bg-[#14161A] border border-black/[0.06] dark:border-white/[0.06]">
                  <button type="button" onClick={() => setScheduleView('day')} className={`px-3 h-8 rounded-md text-xs font-medium transition-colors ${scheduleView === 'day' ? 'bg-white dark:bg-[#1B1E24] text-[#141518] dark:text-[#F2F3F5]' : 'text-[#858994]'}`}>รายวัน</button>
                  <button type="button" onClick={() => setScheduleView('week')} className={`px-3 h-8 rounded-md text-xs font-medium transition-colors ${scheduleView === 'week' ? 'bg-white dark:bg-[#1B1E24] text-[#141518] dark:text-[#F2F3F5]' : 'text-[#858994]'}`}>ภาพรวมสัปดาห์</button>
                </div>
                <div className="flex items-center gap-2">
                  {schedule.length > 0 && (
                    confirmClear === 'schedule' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => { setSchedule([]); setConfirmClear(null); notify('ล้างตารางเรียนทั้งหมดแล้ว'); }} className="px-2.5 h-9 rounded-lg bg-[#D95B66] text-white text-xs font-medium active:scale-[0.97] transition-transform">
                          ยืนยันลบ ({schedule.length})
                        </button>
                        <button type="button" onClick={() => setConfirmClear(null)} className="px-2 h-9 rounded-lg text-xs text-[#858994]">ยกเลิก</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setConfirmClear('schedule')} className="px-2.5 h-9 rounded-lg bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#858994] hover:text-[#D95B66] transition-colors">
                        ล้างตาราง
                      </button>
                    )
                  )}
                  <button type="button" onClick={() => { setEditingSchedule(null); setSchedulePrefill({ day: selectedDay, start: '10:00', end: '12:00', category: 'study' }); setModal('schedule'); }} className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-xs font-medium active:scale-[0.97] transition-transform">
                    <Plus className="w-4 h-4" strokeWidth={1.5} /> เพิ่มตาราง
                  </button>
                </div>
              </div>

              {scheduleView === 'day' ? (
                <>
                  <div className="grid grid-cols-7 gap-1.5">
                    {DAYS_TH.map((d) => {
                      const count =
                        schedule.filter((s) => eventOccursOnDay(s, d.id)).length +
                        todos.filter((t) => todoOccursOnDay(t, d.id, todayDay)).length;
                      return (
                        <button key={d.id} type="button" onClick={() => setSelectedDay(d.id)} className={`flex flex-col items-center py-2 rounded-xl border transition-colors ${selectedDay === d.id ? 'bg-[#141518] dark:bg-[#F2F3F5] border-transparent text-white dark:text-[#0D0E11]' : 'bg-white dark:bg-[#14161A] border-black/[0.08] dark:border-white/[0.08]'}`}>
                          <span className="text-xs font-medium">{d.short}</span>
                          <span className="text-[10px] opacity-75 tabular-nums">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const dayEvs = schedule.filter((s) => eventOccursOnDay(s, selectedDay));
                    const dayTimedTodos = todos.filter((t) => todoOccursOnDay(t, selectedDay, todayDay) && t.due_time);
                    const dayUntimedTodos = todos.filter((t) => todoOccursOnDay(t, selectedDay, todayDay) && !t.due_time);
                    const timeline = [
                      ...dayEvs.map((ev) => ({ kind: 'event' as const, sortTime: ev.start_time, ev })),
                      ...dayTimedTodos.map((todo) => ({ kind: 'todo' as const, sortTime: todo.due_time!, todo })),
                    ].sort((a, b) => a.sortTime.localeCompare(b.sortTime));

                    return (
                      <div className="rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-4 sm:p-5 space-y-2.5">
                        {timeline.length === 0 && dayUntimedTodos.length === 0 && (
                          <div className="py-8 text-center text-xs text-[#858994] dark:text-[#666B76]">ไม่มีตารางหรืองานในวันนี้</div>
                        )}
                        {timeline.map((entry) =>
                          entry.kind === 'event' ? (
                            <div key={entry.ev.id} className="flex items-start gap-3 p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                              <div className={`w-1 self-stretch rounded-full ${CATEGORIES[entry.ev.category].dot}`} />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center flex-wrap gap-1.5">
                                  <span className="text-xs font-medium tabular-nums text-[#858994] dark:text-[#9CA0AB]">{entry.ev.start_time} – {entry.ev.end_time}</span>
                                  <span className={`text-[11px] px-1.5 py-0.5 rounded-md border ${CATEGORIES[entry.ev.category].badge}`}>{CATEGORIES[entry.ev.category].label}</span>
                                  {getRepeatLabel(entry.ev) && (
                                    <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.06] text-[#52555E] dark:text-[#9CA0AB]">
                                      <Repeat className="w-3 h-3" strokeWidth={1.5} /> {getRepeatLabel(entry.ev)}
                                    </span>
                                  )}
                                </div>
                                <div className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5] mt-1">{entry.ev.title}</div>
                                {entry.ev.room && <div className="text-xs text-[#858994] mt-0.5">{entry.ev.room}</div>}
                              </div>
                              <button type="button" onClick={() => { setEditingSchedule(entry.ev); setModal('schedule'); }} className="p-1 text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5]"><Pencil className="w-4 h-4" strokeWidth={1.5} /></button>
                              <button type="button" onClick={() => deleteScheduleEvent(entry.ev.id)} className="p-1 text-[#858994] hover:text-[#D95B66]"><Trash2 className="w-4 h-4" strokeWidth={1.5} /></button>
                            </div>
                          ) : (
                            <div key={`td-${entry.todo.id}`} className="flex items-center gap-3 p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-dashed border-black/[0.1] dark:border-white/[0.1]">
                              <button type="button" onClick={() => toggleTodo(entry.todo.id)} className="w-4 h-4 rounded border border-black/[0.25] dark:border-white/[0.25] hover:border-[#34A874] flex items-center justify-center shrink-0 transition-colors" title="ติ๊กเสร็จ" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center flex-wrap gap-1.5">
                                  <span className="text-xs font-medium tabular-nums text-[#E08A3E]">{entry.todo.due_time} น. • To-Do</span>
                                  <span className={`text-[11px] px-1.5 py-0.5 rounded-md border ${CATEGORIES[entry.todo.category].badge}`}>{CATEGORIES[entry.todo.category].label}</span>
                                  {entry.todo.recurring && entry.todo.recurring !== 'none' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.06] text-[#52555E] dark:text-[#9CA0AB]">
                                      <Repeat className="w-3 h-3" strokeWidth={1.5} /> {entry.todo.recurring === 'daily' ? 'ทุกวัน' : 'ทุกสัปดาห์'}
                                    </span>
                                  )}
                                </div>
                                <div className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5] mt-1">{entry.todo.title}</div>
                              </div>
                              <button type="button" onClick={() => deleteTodo(entry.todo.id)} className="p-1 text-[#858994] hover:text-[#D95B66]"><Trash2 className="w-4 h-4" strokeWidth={1.5} /></button>
                            </div>
                          )
                        )}
                        {dayUntimedTodos.length > 0 && (
                          <div className="pt-3 mt-2 border-t border-black/[0.06] dark:border-white/[0.06] space-y-1.5">
                            <div className="text-xs text-[#858994] dark:text-[#666B76]">To-Do วันนี้ (ไม่ระบุเวลา)</div>
                            {dayUntimedTodos.map((t) => (
                              <div key={`utd-${t.id}`} className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                                <button type="button" onClick={() => toggleTodo(t.id)} className="w-4 h-4 rounded border border-black/[0.25] dark:border-white/[0.25] hover:border-[#34A874] shrink-0 transition-colors" title="ติ๊กเสร็จ" />
                                <span className="flex-1 min-w-0 text-sm text-[#141518] dark:text-[#F2F3F5] truncate">{t.title}</span>
                                <span className={`text-[11px] px-1.5 py-0.5 rounded-md border shrink-0 ${CATEGORIES[t.category].badge}`}>{CATEGORIES[t.category].label}</span>
                                <button type="button" onClick={() => deleteTodo(t.id)} className="p-1 text-[#858994] hover:text-[#D95B66]"><Trash2 className="w-4 h-4" strokeWidth={1.5} /></button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {DAYS_TH.map((d) => {
                    const dayItems = [
                      ...schedule.filter((s) => eventOccursOnDay(s, d.id)).map((ev) => ({
                        id: ev.id,
                        time: `${ev.start_time}–${ev.end_time}`,
                        sortTime: ev.start_time,
                        title: ev.title,
                        repeat: Boolean(getRepeatLabel(ev)),
                        isTodo: false,
                      })),
                      ...todos.filter((t) => todoOccursOnDay(t, d.id, todayDay)).map((t) => ({
                        id: `td-${t.id}`,
                        time: t.due_time ? `${t.due_time} น. • To-Do` : 'To-Do',
                        sortTime: t.due_time || '99:99',
                        title: t.title,
                        repeat: Boolean(t.recurring && t.recurring !== 'none'),
                        isTodo: true,
                      })),
                    ].sort((a, b) => a.sortTime.localeCompare(b.sortTime));

                    return (
                      <div key={d.id} className="rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-3.5">
                        <div className="font-medium text-sm mb-2">วัน{d.full}</div>
                        <div className="space-y-1.5">
                          {dayItems.length === 0 && <div className="text-xs text-[#858994] dark:text-[#666B76] py-2">ว่าง</div>}
                          {dayItems.map((it) => (
                            <div key={it.id} className={`p-2 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] text-xs ${it.isTodo ? 'border border-dashed border-black/[0.1] dark:border-white/[0.1]' : ''}`}>
                              <div className={`flex items-center justify-between gap-1 tabular-nums ${it.isTodo ? 'text-[#E08A3E]' : 'text-[#858994]'}`}>
                                <span>{it.time}</span>
                                {it.repeat && <Repeat className="w-3 h-3 shrink-0" strokeWidth={1.5} />}
                              </div>
                              <div className="font-medium truncate mt-0.5">{it.title}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CONTENT TAB */}
          {activeTab === 'content' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#EAEAE6] dark:bg-[#14161A] border border-black/[0.06] dark:border-white/[0.06] gap-1">
                  {(['all', 'google', 'youtube', 'news'] as const).map((f) => (
                    <button key={f} type="button" onClick={() => setContentFilter(f)} className={`px-3 h-8 rounded-md text-xs font-medium transition-colors ${contentFilter === f ? 'bg-white dark:bg-[#1B1E24] text-[#141518] dark:text-[#F2F3F5]' : 'text-[#858994] dark:text-[#666B76]'}`}>
                      {f === 'all' ? 'ทั้งหมด' : f === 'google' ? `GSA (${googleDone}/3)` : f === 'youtube' ? `YouTube (${ytDone}/3)` : `Gzzz.t (${newsDone})`}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {videos.some((v) => (contentFilter === 'all' || v.channel === contentFilter) && v.stage === 'done') && (
                    <button
                      type="button"
                      onClick={() => setShowDoneVideos((s) => !s)}
                      className="px-2.5 h-9 rounded-lg text-xs text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#14161A] tabular-nums transition-colors"
                    >
                      {showDoneVideos ? 'ซ่อนที่ลงแล้ว' : `ลงแล้ว (${videos.filter((v) => (contentFilter === 'all' || v.channel === contentFilter) && v.stage === 'done').length})`}
                    </button>
                  )}
                  {(contentFilter === 'news' || contentFilter === 'all') && (
                    <button type="button" onClick={addDailyNewsSlots} className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] text-[#141518] dark:text-[#F2F3F5] text-xs font-medium transition-colors">
                      <Plus className="w-4 h-4 text-[#34A874]" strokeWidth={1.5} /> 2 คลิป Gzzz.t วันนี้
                    </button>
                  )}
                  <button type="button" onClick={() => { setEditingVideo(null); setModal('video'); }} className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-xs font-medium transition-colors">
                    <Plus className="w-4 h-4" strokeWidth={1.5} /> เพิ่มคลิป
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#858994] dark:text-[#666B76]">
                Gzzz.t รีเซ็ตทุกวัน (2 คลิป/วัน) • GSA และ YouTube รีเซ็ตทุกวันจันทร์
              </p>

              {videos.filter((v) => (contentFilter === 'all' || v.channel === contentFilter) && (showDoneVideos ? true : v.stage !== 'done')).length === 0 && (
                <div className="rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-8 text-center space-y-2">
                  <p className="text-sm text-[#52555E] dark:text-[#9CA0AB]">
                    {videos.some((v) => (contentFilter === 'all' || v.channel === contentFilter) && v.stage === 'done')
                      ? 'ลงคลิปในหมวดนี้ครบแล้ว'
                      : 'ยังไม่มีคลิปในหมวดนี้'}
                  </p>
                  <p className="text-xs text-[#858994] dark:text-[#666B76]">กด "เพิ่มคลิป" หรือ "2 คลิปข่าวหุ้นวันนี้" เพื่อเริ่มเช็กลิสต์</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {videos.filter((v) => (contentFilter === 'all' || v.channel === contentFilter) && (showDoneVideos ? true : v.stage !== 'done')).map((v) => {
                  const stepList = CHANNEL_STEPS[v.channel] || CHANNEL_STEPS.google;
                  const doneSteps = stepList.filter((s) => Boolean(v.steps?.[s.id])).length;
                  const platformList = CHANNEL_PLATFORMS[v.channel] || CHANNEL_PLATFORMS.google;
                  const postedCount = platformList.filter((p) => Boolean(v.platforms?.[p.id])).length;
                  return (
                    <div key={v.id} className="rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-4 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-md border ${CATEGORIES[v.channel].badge}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${CATEGORIES[v.channel].dot}`} />
                              {CHANNEL_LABELS[v.channel]}
                            </span>
                            {v.channel === 'news' && v.slot && (
                              <span className="text-[11px] text-[#858994] dark:text-[#9CA0AB]">
                                {NEWS_SLOT_LABELS[v.slot]}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[11px] text-[#858994] dark:text-[#666B76] tabular-nums mr-1">{v.due_date}</span>
                            <button type="button" onClick={() => { setEditingVideo(v); setModal('video'); }} className="p-1 text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5]"><Pencil className="w-4 h-4" strokeWidth={1.5} /></button>
                            <button type="button" onClick={() => deleteVideo(v.id)} className="p-1 text-[#858994] hover:text-[#D95B66]"><Trash2 className="w-4 h-4" strokeWidth={1.5} /></button>
                          </div>
                        </div>

                        <h4 className="font-medium text-sm sm:text-base text-[#141518] dark:text-[#F2F3F5] mt-2.5">{v.title}</h4>
                        {v.notes && <p className="text-xs text-[#858994] dark:text-[#9CA0AB] mt-1">{v.notes}</p>}

                        {/* Production Steps Checklist */}
                        <div className="mt-3 p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                          <div className="flex items-center justify-between text-xs mb-2">
                            <span className="text-[#52555E] dark:text-[#9CA0AB]">ขั้นตอนทำคลิป</span>
                            <span className={`tabular-nums ${doneSteps === stepList.length ? 'text-[#34A874]' : 'text-[#858994]'}`}>
                              {doneSteps}/{stepList.length}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {stepList.map((st) => {
                              const checked = Boolean(v.steps?.[st.id]);
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() => toggleVideoStep(v.id, st.id)}
                                  className="w-full flex items-center gap-2 text-left py-0.5 text-xs transition-colors"
                                >
                                  <span className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${checked ? 'bg-[#E08A3E] border-[#E08A3E] text-[#0D0E11]' : 'border-black/[0.2] dark:border-white/[0.2]'}`}>
                                    {checked && <Check className="w-2.5 h-2.5" strokeWidth={2.5} />}
                                  </span>
                                  <span className={checked ? 'line-through text-[#858994]' : 'text-[#141518] dark:text-[#F2F3F5]'}>
                                    {st.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Platform Publish Checklist */}
                        <div className="mt-2.5 p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                          <div className="flex items-center justify-between text-xs mb-2">
                            <span className="text-[#52555E] dark:text-[#9CA0AB]">ลงแพลตฟอร์ม</span>
                            <span className={`tabular-nums ${postedCount === platformList.length ? 'text-[#34A874]' : 'text-[#858994]'}`}>
                              {postedCount}/{platformList.length}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {platformList.map((p) => {
                              const checked = Boolean(v.platforms?.[p.id]);
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => toggleVideoPlatform(v.id, p.id)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-xs font-medium border transition-colors ${
                                    checked
                                      ? 'bg-[#34A874]/12 border-[#34A874]/40 text-[#34A874]'
                                      : 'bg-white dark:bg-[#14161A] border-black/[0.08] dark:border-white/[0.08] text-[#52555E] dark:text-[#9CA0AB]'
                                  }`}
                                >
                                  <span className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${checked ? 'bg-[#34A874] border-[#34A874] text-white' : 'border-black/[0.2] dark:border-white/[0.2]'}`}>
                                    {checked && <Check className="w-2.5 h-2.5" strokeWidth={2} />}
                                  </span>
                                  <span>{p.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-black/[0.06] dark:border-white/[0.06]">
                        <div className="flex items-center gap-3">
                          <button type="button" onClick={() => { addTodo(`ทำคลิป: ${v.title}`, v.channel); notify('เพิ่มเข้า To-Do วันนี้แล้ว'); }} className="inline-flex items-center gap-1 text-xs text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5]"><ListPlus className="w-4 h-4" strokeWidth={1.5} /> ใส่ To-Do</button>
                          <button type="button" onClick={() => { setFocusTask(v.title); setModal('focus'); }} className="inline-flex items-center gap-1 text-xs text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5]"><Timer className="w-4 h-4" strokeWidth={1.5} /> โฟกัส</button>
                        </div>
                        {postedCount === platformList.length || v.stage === 'done' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#34A874]"><CheckCircle2 className="w-4 h-4" strokeWidth={1.5} /> ลงครบแล้ว</span>
                        ) : (
                          <span className="text-xs text-[#858994] tabular-nums">ทำแล้ว {doneSteps}/{stepList.length} ขั้น</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STUDY TAB */}
          {activeTab === 'study' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <section className="lg:col-span-7 rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5]">การบ้านและงานส่ง</h3>
                  <button type="button" onClick={() => setModal('hw')} className="inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-xs font-medium active:scale-[0.97] transition-transform">
                    <Plus className="w-4 h-4" strokeWidth={1.5} /> เพิ่มการบ้าน
                  </button>
                </div>
                <div className="inline-flex p-1 rounded-lg bg-[#EAEAE6] dark:bg-[#1B1E24] gap-1">
                  {(['pending', 'done', 'all'] as const).map((f) => (
                    <button key={f} type="button" onClick={() => setStudyFilter(f)} className={`px-3 h-7 rounded-md text-xs font-medium transition-colors ${studyFilter === f ? 'bg-white dark:bg-[#14161A] text-[#141518] dark:text-[#F2F3F5]' : 'text-[#858994]'}`}>
                      {f === 'pending' ? 'ค้างส่ง' : f === 'done' ? 'ส่งแล้ว' : 'ทั้งหมด'}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  {visibleAssignments.length === 0 && (
                    <div className="py-8 text-center text-xs text-[#858994] dark:text-[#666B76]">
                      {studyFilter === 'pending' ? 'ไม่มีการบ้านค้างส่ง' : 'ยังไม่มีรายการการบ้าน'}
                    </div>
                  )}
                  {visibleAssignments.map((hw) => (
                    <div key={hw.id} className="flex items-start gap-3 p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                      <button type="button" onClick={() => toggleAssignment(hw.id)} className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${hw.done ? 'bg-[#34A874] border-[#34A874] text-white' : 'border-black/[0.2] dark:border-white/[0.2]'}`}>
                        {hw.done && <Check className="w-3 h-3" strokeWidth={2} />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-medium px-1.5 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.06] text-[#52555E] dark:text-[#9CA0AB]">{hw.subject}</span>
                          <span className="text-[#858994] tabular-nums">ส่ง {hw.due_date}</span>
                        </div>
                        <div className={`text-sm font-medium mt-1 ${hw.done ? 'line-through text-[#858994]' : 'text-[#141518] dark:text-[#F2F3F5]'}`}>{hw.title}</div>
                      </div>
                      <button type="button" onClick={() => deleteAssignment(hw.id)} className="p-1 text-[#858994] hover:text-[#D95B66]"><Trash2 className="w-4 h-4" strokeWidth={1.5} /></button>
                    </div>
                  ))}
                </div>
              </section>

              <section className="lg:col-span-5 rounded-xl bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium text-sm text-[#141518] dark:text-[#F2F3F5]">ตารางสอบ</h3>
                  <div className="flex items-center gap-1.5">
                    {exams.length > 0 && (
                      confirmClear === 'exams' ? (
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => { setExams([]); setConfirmClear(null); notify('ล้างตารางสอบทั้งหมดแล้ว'); }} className="px-2 h-8 rounded-lg bg-[#D95B66] text-white text-xs font-medium">
                            ยืนยันลบ
                          </button>
                          <button type="button" onClick={() => setConfirmClear(null)} className="px-1.5 h-8 text-xs text-[#858994]">ยกเลิก</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setConfirmClear('exams')} className="px-2 h-8 rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#858994] hover:text-[#D95B66] transition-colors">
                          ล้าง
                        </button>
                      )
                    )}
                    <button type="button" onClick={() => setModal('exam')} className="inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-xs font-medium active:scale-[0.97] transition-transform">
                      <Plus className="w-4 h-4" strokeWidth={1.5} /> เพิ่มวันสอบ
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  {upcomingExams.length === 0 && (
                    <div className="py-8 text-center text-xs text-[#858994] dark:text-[#666B76]">ยังไม่มีตารางสอบที่กำลังจะถึง</div>
                  )}
                  {upcomingExams.map((ex) => {
                    const diff = daysUntil(ex.exam_date);
                    return (
                      <div key={ex.id} className="p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-[#858994] dark:text-[#9CA0AB]">{ex.exam_type}</div>
                          <div className="text-sm font-medium text-[#141518] dark:text-[#F2F3F5] truncate mt-0.5">{ex.subject}</div>
                          <div className="text-xs text-[#858994] dark:text-[#666B76] mt-0.5 tabular-nums">{ex.exam_date} • {ex.exam_time}</div>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className={`px-2 py-0.5 rounded-md text-xs font-medium tabular-nums ${diff <= 3 ? 'bg-[#E08A3E]/15 text-[#E08A3E]' : 'bg-black/[0.05] dark:bg-white/[0.06] text-[#52555E] dark:text-[#9CA0AB]'}`}>
                            {diff === 0 ? 'วันนี้' : `อีก ${diff} วัน`}
                          </span>
                          <button type="button" onClick={() => deleteExam(ex.id)} className="text-[#858994] hover:text-[#D95B66]"><Trash2 className="w-4 h-4" strokeWidth={1.5} /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Quick Capture FAB */}
      <button type="button" onClick={() => setModal('quick')} className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 h-11 px-3.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] border border-black/[0.08] dark:border-white/[0.1] flex items-center gap-2 font-medium text-sm transition-colors">
        <Plus className="w-4 h-4" strokeWidth={1.75} />
        <span className="hidden sm:inline">เพิ่มด่วน</span>
      </button>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F5F5F4]/95 dark:bg-[#0D0E11]/95 backdrop-blur-md border-t border-black/[0.08] dark:border-white/[0.08] px-2 pt-2 pb-safe">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {[
            { id: 'today', label: 'วันนี้', icon: Sun },
            { id: 'schedule', label: 'ตาราง', icon: CalendarDays },
            { id: 'content', label: 'คลิป', icon: Clapperboard },
            { id: 'study', label: 'เรียน', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button key={item.id} type="button" onClick={() => setActiveTab(item.id as typeof activeTab)} className={`flex flex-col items-center py-1 rounded-lg text-[11px] font-medium gap-1 transition-colors ${active ? 'text-[#141518] dark:text-[#F2F3F5]' : 'text-[#858994] dark:text-[#666B76]'}`}>
                <Icon className="w-4 h-4" strokeWidth={active ? 1.8 : 1.5} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      {modal && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }} className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="animate-modal-in bg-white dark:bg-[#14161A] w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-black/[0.08] dark:border-white/[0.08] max-h-[88vh] overflow-y-auto p-5 sm:p-6">
            {modal === 'notify' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${pushEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-sky-500/15 text-sky-400'}`}>
                      {pushEnabled ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                    </div>
                    <div>
                      <h3 className="font-medium text-base">ระบบแจ้งเตือนอัตโนมัติ</h3>
                      <p className="text-[11px] text-slate-400">
                        {pushEnabled ? `เปิดใช้งานบนเครื่องนี้แล้ว • เชื่อมต่อทั้งหมด ${pushDeviceCount} เครื่อง` : 'ยังไม่ได้เปิดแจ้งเตือนบนเครื่องนี้'}
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-[#1B1E24] border border-slate-200/70 dark:border-slate-700/70 p-3.5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="font-medium text-slate-900 dark:text-white">สิ่งที่จะแจ้งเตือนให้อัตโนมัติ (เวลาไทย):</div>
                  <ul className="space-y-1.5 list-disc list-inside text-[12px]">
                    <li>ก่อนเข้าเรียน / กิจกรรมในตาราง <strong>10 นาที</strong></li>
                    <li>เมื่อถึงเวลาของงาน <strong>To-Do</strong> ที่คุณกำหนดเวลาไว้</li>
                    <li>สรุปการบ้านและวันสอบใกล้ถึง ทุกเช้า <strong>08:00 น.</strong></li>
                    <li>Smart Rescue เตือนโควต้าคลิป GSA (ศุกร์ 19:00 น. / เสาร์ 10:00 น.)</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleEnablePush}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <BellRing className="w-4 h-4" />
                    {pushBusy ? 'กำลังดำเนินการ...' : pushEnabled ? 'อัปเดตสิทธิ์แจ้งเตือนเครื่องนี้' : 'เปิดรับการแจ้งเตือนบนเครื่องนี้'}
                  </button>

                  {pushEnabled && (
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={handleTestPush}
                      className="w-full py-2.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/40 text-emerald-400 text-xs font-medium"
                    >
                      ส่งแจ้งเตือนทดสอบเดี๋ยวนี้
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  * สำหรับ <strong>iPhone / iPad</strong>: ต้องกด <strong>Share → Add to Home Screen</strong> ใน Safari แล้วเปิดแอปจากไอคอนบนหน้าจอโฮมก่อนกดปุ่มเปิดแจ้งเตือนครับ
                </p>
              </div>
            )}

            {modal === 'ai-import' && (
              <AiImageImportModal onClose={() => setModal(null)} onImport={handleAiImport} />
            )}

            {modal === 'sync' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-base">{supabase ? 'Google Calendar Sync (2 ทาง)' : 'ซิงค์ข้อมูลคลาวด์ (Railway)'}</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <p className="text-xs text-slate-500">สถานะล่าสุด: {lastSynced}</p>
                {!supabase ? (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      ข้อมูลทั้งหมดจะบันทึกและซิงค์อัตโนมัติข้ามเครื่อง (Windows, iPhone, iPad) ผ่านคลาวด์ Railway โดยไม่ต้องล็อกอิน
                    </p>
                    <button type="button" onClick={handleCloudSync} disabled={syncing} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium flex items-center justify-center gap-2">
                      <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'กำลังซิงค์...' : 'ซิงค์ข้อมูลขึ้นคลาวด์เดี๋ยวนี้'}
                    </button>
                  </div>
                ) : !userEmail ? (
                  <button type="button" onClick={handleGoogleLogin} className="w-full py-2.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium flex items-center justify-center gap-2">
                    <LogIn className="w-4 h-4" /> ล็อกอินด้วย Google เพื่อเริ่มซิงค์
                  </button>
                ) : (
                  <button type="button" onClick={handleCalendarSync} disabled={syncing} className="w-full py-2.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium flex items-center justify-center gap-2">
                    <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} /> {syncing ? 'กำลังซิงค์...' : 'ซิงค์กับ Google Calendar เดี๋ยวนี้'}
                  </button>
                )}
              </div>
            )}

            {modal === 'focus' && (
              <div className="space-y-4 text-center">
                <div className="flex items-center justify-between text-left">
                  <h3 className="font-medium text-base">โหมดโฟกัส (Focus Timer)</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#1B1E24] space-y-2">
                  <img src="/images/sticker-study.jpg" alt="โฟกัส" className="w-14 h-14 mx-auto rounded-2xl bg-white p-1" />
                  <div className="text-sm font-medium">{focusTask}</div>
                  <div className="text-5xl font-medium text-sky-600 dark:text-sky-400 tabular-nums">{formatMMSS(focusRemaining)}</div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([25, 50, 5] as const).map((m) => (
                    <button key={m} type="button" onClick={() => { setFocusRunning(false); setFocusMode(m); setFocusRemaining(m * 60); }} className={`py-2 rounded-xl text-xs font-medium border ${focusMode === m ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700' : 'border-black/[0.08] dark:border-white/[0.08]'}`}>
                      {m} น.
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setFocusRunning(false); setFocusRemaining(focusMode * 60); }} className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1E24] text-xs font-medium">รีเซ็ต</button>
                  <button type="button" onClick={() => setFocusRunning((r) => !r)} className="flex-1 py-2.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium">{focusRunning ? 'หยุดชั่วคราว' : 'เริ่มโฟกัส'}</button>
                </div>
              </div>
            )}

            {modal === 'streak' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-base">สถิติต่อเนื่อง ({weeklyStreak} สัปดาห์ติด)</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <div className="space-y-2">
                  {weeklyHistory.map((h, i) => (
                    <div key={i} className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#1B1E24] text-xs">
                      <span>{h.week_label}</span>
                      <span className="font-medium">Google {h.google_done}/3 • YT {h.yt_done}/3</span>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => {
                  const met = googleDone >= 2;
                  setWeeklyHistory((prev) => [{ week_label: 'สัปดาห์ล่าสุด', google_done: googleDone, yt_done: ytDone, met_goal: met }, ...prev].slice(0, 6));
                  setWeeklyStreak((s) => (met ? s + 1 : 0));
                  setVideos((prev) => prev.filter((v) => v.stage !== 'done'));
                  setRescueDismissed(false);
                  notify('รีเซ็ตโควต้าขึ้นสัปดาห์ใหม่แล้ว');
                }} className="w-full py-2.5 rounded-xl bg-amber-500 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5">
                  <CalendarPlus className="w-4 h-4" /> รีเซ็ตโควต้าขึ้นสัปดาห์ใหม่
                </button>
              </div>
            )}

            {modal === 'quick' && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const type = String(fd.get('type'));
                const title = String(fd.get('title')).trim();
                const cat = String(fd.get('cat')) as Category;
                const recurring = String(fd.get('recurring') || 'none') as TodoRecurring;
                const dueTime = String(fd.get('dueTime') || '').trim();
                if (!title) return;
                if (type === 'todo') addTodo(title, cat, recurring, dueTime);
                else if (type === 'video') saveVideo({ id: uid(), title, channel: cat === 'youtube' ? 'youtube' : cat === 'news' ? 'news' : 'google', stage: 'idea', due_date: sundayISO, notes: '', platforms: {}, synced: true }, false);
                else {
                  const hw: AssignmentItem = { id: uid(), subject: 'การบ้าน', title, due_date: addDaysISO(2), done: false, synced: true };
                  setAssignments((prev) => [...prev, hw]);
                  if (supabase && userId) supabase.from('assignments').insert({ ...hw, user_id: userId });
                }
                setModal(null);
                notify('จดด่วนเรียบร้อย');
              }} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-base flex items-center gap-2"><Zap className="w-4 h-4 text-sky-600" /> จดด่วนใน 3 วินาที</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <select name="type" className="w-full text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                  <option value="todo">To-Do วันนี้</option>
                  <option value="video">ไอเดียคลิป</option>
                  <option value="hw">การบ้านใหม่</option>
                </select>
                <input name="title" required autoFocus placeholder="พิมพ์สั้น ๆ ได้เลย..." className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <div className="grid grid-cols-2 gap-2">
                  <select name="cat" className="w-full text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                    <option value="google">GSA (Google Ambassador)</option>
                    <option value="youtube">YouTube</option>
                    <option value="news">ข่าวหุ้น & ข่าวดัง</option>
                    <option value="study">เรียน</option>
                    <option value="personal">ทั่วไป</option>
                  </select>
                  <select name="recurring" defaultValue="none" className="w-full text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                    <option value="none">ทำครั้งเดียว</option>
                    <option value="daily">ทำประจำทุกวัน</option>
                    <option value="weekly">ทำประจำทุกสัปดาห์</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                  <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-sky-400" /> กำหนดเวลา (ไม่จำเป็น)</span>
                  <input name="dueTime" type="time" className="text-sm bg-transparent text-slate-800 dark:text-slate-100 tabular-nums" />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium">บันทึกทันที</button>
              </form>
            )}

            {modal === 'schedule' && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const selectedSingleDay = Number(fd.get('day'));
                const finalDays = scheduleRepeat === 'custom'
                  ? (scheduleRepeatDays.length ? scheduleRepeatDays : [selectedSingleDay])
                  : undefined;
                saveScheduleEvent({
                  id: editingSchedule?.id || uid(),
                  day_of_week: scheduleRepeat === 'custom' && finalDays ? finalDays[0] : selectedSingleDay,
                  start_time: String(fd.get('start')),
                  end_time: String(fd.get('end')),
                  title: String(fd.get('title')).trim(),
                  room: String(fd.get('room') || '').trim(),
                  category: String(fd.get('category')) as Category,
                  repeat: scheduleRepeat,
                  repeat_days: finalDays,
                  synced: true,
                }, Boolean(editingSchedule));
              }} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-base">{editingSchedule ? 'แก้ไขตารางเรียน / งาน' : 'เพิ่มตารางเรียน / งาน'}</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <input name="title" required defaultValue={editingSchedule?.title || ''} placeholder="ชื่อวิชาหรืองาน" className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <div className="grid grid-cols-2 gap-2">
                  <select name="day" defaultValue={editingSchedule?.day_of_week ?? schedulePrefill.day} className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                    {DAYS_TH.map((d) => <option key={d.id} value={d.id}>วัน{d.full}</option>)}
                  </select>
                  <select name="category" defaultValue={editingSchedule?.category || schedulePrefill.category} className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                    <option value="study">เรียน</option>
                    <option value="google">GSA (Google Ambassador)</option>
                    <option value="youtube">YouTube</option>
                    <option value="news">ข่าวหุ้น & ข่าวดัง</option>
                    <option value="personal">ทั่วไป</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Repeat className="w-3.5 h-3.5 text-violet-400" /> ทำประจำ (ทำซ้ำ)
                  </label>
                  <select
                    value={scheduleRepeat}
                    onChange={(e) => setScheduleRepeat(e.target.value as RepeatRule)}
                    className="w-full text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]"
                  >
                    <option value="none">เฉพาะวันที่เลือก</option>
                    <option value="daily">ทำประจำทุกวัน (จ.–อา.)</option>
                    <option value="weekdays">ทำประจำวันธรรมดา (จ.–ศ.)</option>
                    <option value="weekends">ทำประจำเสาร์–อาทิตย์ (ส.–อา.)</option>
                    <option value="weekly">ทำประจำทุกสัปดาห์ (วันเดิม)</option>
                    <option value="custom">เลือกหลายวันเอง...</option>
                  </select>
                  {scheduleRepeat === 'custom' && (
                    <div className="grid grid-cols-7 gap-1 pt-1">
                      {DAYS_TH.map((d) => {
                        const active = scheduleRepeatDays.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() =>
                              setScheduleRepeatDays((prev) =>
                                prev.includes(d.id)
                                  ? prev.length > 1
                                    ? prev.filter((x) => x !== d.id)
                                    : prev
                                  : [...prev, d.id]
                              )
                            }
                            className={`py-2 rounded-xl text-xs font-medium border transition-colors ${
                              active
                                ? 'bg-[#E08A3E] border-[#E08A3E] text-[#0D0E11]'
                                : 'bg-slate-50 dark:bg-[#1B1E24] border-black/[0.08] dark:border-white/[0.08] text-slate-400'
                            }`}
                          >
                            {d.short}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input name="start" type="time" required defaultValue={editingSchedule?.start_time || schedulePrefill.start} className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                  <input name="end" type="time" required defaultValue={editingSchedule?.end_time || schedulePrefill.end} className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                </div>
                <input name="room" defaultValue={editingSchedule?.room || ''} placeholder="ห้องเรียน / สถานที่" className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium">บันทึก</button>
              </form>
            )}

            {modal === 'video' && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const ch = String(fd.get('channel')) as VideoChannel;
                const slotVal = String(fd.get('slot') || '') as NewsSlot;
                saveVideo({
                  id: editingVideo?.id || uid(),
                  title: String(fd.get('title')).trim(),
                  channel: ch,
                  slot: ch === 'news' && (slotVal === 'daily_macro' || slotVal === 'evergreen') ? slotVal : undefined,
                  stage: editingVideo?.stage || 'idea',
                  due_date: String(fd.get('due')),
                  notes: String(fd.get('notes') || '').trim(),
                  steps: editingVideo?.steps || {},
                  platforms: editingVideo?.platforms || {},
                  synced: true,
                }, Boolean(editingVideo));
              }} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-base">{editingVideo ? 'แก้ไขข้อมูลคลิป' : 'เพิ่มคลิปใหม่'}</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <input name="title" required defaultValue={editingVideo?.title || ''} placeholder="ชื่อคลิปหรือหัวข้อข่าว" className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <div className="grid grid-cols-2 gap-2">
                  <select name="channel" defaultValue={editingVideo?.channel || (contentFilter !== 'all' ? contentFilter : 'google')} className="text-sm px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                    <option value="google">GSA (TikTok • IG)</option>
                    <option value="youtube">YouTube (TT • IG • Reel)</option>
                    <option value="news">ข่าวหุ้น Gz (TT • IG)</option>
                  </select>
                  <select name="slot" defaultValue={editingVideo?.slot || 'daily_macro'} className="text-sm px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]">
                    <option value="daily_macro">Slot 1: ข่าวรายวัน</option>
                    <option value="evergreen">Slot 2: หัวข้ออิสระ</option>
                  </select>
                </div>
                <input name="due" type="date" required defaultValue={editingVideo?.due_date || getTodayISO()} className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <textarea name="notes" rows={2} defaultValue={editingVideo?.notes || ''} placeholder="โน้ตสั้น ๆ (เช่น ลิงก์ข่าวหรือตัวเลขสำคัญ)" className="w-full text-sm px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <button type="submit" className="w-full py-2.5 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium">บันทึกคลิป</button>
              </form>
            )}

            {modal === 'hw' && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const hw: AssignmentItem = { id: uid(), subject: String(fd.get('subject')).trim(), title: String(fd.get('title')).trim(), due_date: String(fd.get('due')), done: false, synced: true };
                setAssignments((prev) => [...prev, hw]);
                if (supabase && userId) supabase.from('assignments').insert({ ...hw, user_id: userId });
                setModal(null);
                notify('เพิ่มการบ้านเรียบร้อย');
              }} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-base">เพิ่มการบ้าน</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <input name="subject" required placeholder="รหัสวิชา เช่น CS101" className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <input name="title" required placeholder="รายละเอียดงาน" className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <input name="due" type="date" required defaultValue={addDaysISO(2)} className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium">บันทึกการบ้าน</button>
              </form>
            )}

            {modal === 'exam' && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const ex: ExamItem = { id: uid(), subject: String(fd.get('subject')).trim(), exam_type: String(fd.get('type')).trim(), exam_date: String(fd.get('date')), exam_time: String(fd.get('time')).trim(), room: String(fd.get('room') || '').trim(), synced: true };
                setExams((prev) => [...prev, ex]);
                if (supabase && userId) supabase.from('exams').insert({ ...ex, user_id: userId });
                setModal(null);
                notify('เพิ่มวันสอบแล้ว');
              }} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-base">เพิ่มวันสอบ</h3>
                  <button type="button" onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-400" /></button>
                </div>
                <input name="subject" required placeholder="ชื่อวิชา" className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                <div className="grid grid-cols-2 gap-2">
                  <input name="type" required defaultValue="สอบกลางภาค" className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                  <input name="date" type="date" required defaultValue={addDaysISO(10)} className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input name="time" required defaultValue="09:00 - 11:00" className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                  <input name="room" placeholder="ห้องสอบ" className="text-sm px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08]" />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] text-sm font-medium">บันทึกวันสอบ</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

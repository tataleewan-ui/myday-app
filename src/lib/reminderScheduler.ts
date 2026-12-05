import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { getDataDir, getVapidConfig, sendPushToAll } from '@/lib/pushStore';
import type { AssignmentItem, ExamItem, ScheduleEvent, TodoItem, VideoItem } from '@/lib/types';

interface SavedState {
  todos?: TodoItem[];
  schedule?: ScheduleEvent[];
  videos?: VideoItem[];
  assignments?: AssignmentItem[];
  exams?: ExamItem[];
}

function getBangkokNow() {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utcMs + 7 * 3600000);
}

function formatHHMM(d: Date) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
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

function getWeekKey(iso: string) {
  const d = new Date(iso + 'T00:00:00');
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function runAutomaticVideoRollover(statePath: string, state: SavedState & { weeklyStreak?: number; weeklyHistory?: Array<{ week_label: string; google_done: number; yt_done: number; met_goal: boolean }>; lastDailyRollover?: string; lastWeeklyRollover?: string }, todayISO: string) {
  const thisWeek = getWeekKey(todayISO);
  let changed = false;
  let videos = Array.isArray(state.videos) ? [...state.videos] : [];

  // 1. Daily rollover for Gzzz.t (news): drop previous days & ensure 2 fresh slots for today
  if (state.lastDailyRollover !== todayISO) {
    const before = videos.length;
    videos = videos.filter((v) => v.channel !== 'news' || !v.due_date || v.due_date >= todayISO);
    const hasTodayNews = videos.some((v) => v.channel === 'news' && v.due_date === todayISO);
    if (!hasTodayNews) {
      videos = [
        {
          id: `gz-macro-${todayISO}`,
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
          id: `gz-ever-${todayISO}`,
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
        ...videos,
      ];
    }
    if (videos.length !== before || !hasTodayNews || state.lastDailyRollover !== todayISO) {
      state.lastDailyRollover = todayISO;
      changed = true;
    }
  }

  // 2. Weekly rollover for GSA (google) & YouTube (youtube): every new week (Monday)
  if (state.lastWeeklyRollover && state.lastWeeklyRollover < thisWeek) {
    const gDone = videos.filter((v) => v.channel === 'google' && v.stage === 'done').length;
    const yDone = videos.filter((v) => v.channel === 'youtube' && v.stage === 'done').length;
    const met = gDone >= 2;
    const hist = Array.isArray(state.weeklyHistory) ? state.weeklyHistory : [];
    state.weeklyHistory = [{ week_label: `สัปดาห์ ${state.lastWeeklyRollover}`, google_done: gDone, yt_done: yDone, met_goal: met }, ...hist].slice(0, 6);
    state.weeklyStreak = met ? (state.weeklyStreak || 0) + 1 : 0;
    videos = videos.filter((v) => v.channel === 'news' || (v.due_date && getWeekKey(v.due_date) >= thisWeek));
    state.lastWeeklyRollover = thisWeek;
    changed = true;
  } else if (!state.lastWeeklyRollover) {
    state.lastWeeklyRollover = thisWeek;
    changed = true;
  }

  if (changed) {
    state.videos = videos;
    const tmpPath = `${statePath}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }, null, 2), 'utf-8');
    await fs.rename(tmpPath, statePath);
  }
}

const sentKeys = new Set<string>();
let lastPruneDate = '';

async function checkAndSendReminders() {
  const statePath = path.join(getDataDir(), 'myday-state.json');
  if (!existsSync(statePath)) return;

  let state: SavedState & { weeklyStreak?: number; weeklyHistory?: Array<{ week_label: string; google_done: number; yt_done: number; met_goal: boolean }>; lastDailyRollover?: string; lastWeeklyRollover?: string };
  try {
    state = JSON.parse(await fs.readFile(statePath, 'utf-8'));
  } catch {
    return;
  }

  const bkk = getBangkokNow();
  const todayISO = formatISO(bkk);
  const nowHHMM = formatHHMM(bkk);
  const nowMin = bkk.getHours() * 60 + bkk.getMinutes();
  const todayDay = bkk.getDay();

  // Always run automatic daily (Gzzz.t) & weekly (GSA/YouTube) video rollover
  await runAutomaticVideoRollover(statePath, state, todayISO);

  if (!getVapidConfig().configured) return;

  // Clear dedup keys daily
  if (lastPruneDate !== todayISO) {
    sentKeys.clear();
    lastPruneDate = todayISO;
  }

  // 1. Schedule events: notify 10 minutes before start_time
  for (const ev of state.schedule || []) {
    if (!eventOccursOnDay(ev, todayDay)) continue;
    const startMin = toMinutes(ev.start_time);
    if (startMin < 0) continue;
    const diff = startMin - nowMin;
    if (diff === 10) {
      const key = `${todayISO}:sched:${ev.id}`;
      if (!sentKeys.has(key)) {
        sentKeys.add(key);
        await sendPushToAll({
          title: `MyDay • อีก 10 นาที: ${ev.title}`,
          body: `${ev.start_time}–${ev.end_time}${ev.room ? ` • ${ev.room}` : ''}`,
          url: '/',
        });
      }
    }
  }

  // 2. To-Do items with due_time: notify right at due_time
  for (const t of state.todos || []) {
    if (t.done || !t.due_time) continue;
    if (t.due_time === nowHHMM) {
      const key = `${todayISO}:todo:${t.id}`;
      if (!sentKeys.has(key)) {
        sentKeys.add(key);
        await sendPushToAll({
          title: `MyDay • ถึงเวลาแล้ว (${t.due_time} น.)`,
          body: t.title,
          url: '/',
        });
      }
    }
  }

  // 3. Morning 08:00 summary for assignments & exams due today or tomorrow
  if (nowHHMM === '08:00') {
    const key = `${todayISO}:morning`;
    if (!sentKeys.has(key)) {
      sentKeys.add(key);
      const tomorrow = new Date(bkk);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowISO = formatISO(tomorrow);

      const dueHw = (state.assignments || []).filter((a) => !a.done && (a.due_date === todayISO || a.due_date === tomorrowISO));
      const dueExams = (state.exams || []).filter((e) => e.exam_date === todayISO || e.exam_date === tomorrowISO);

      if (dueHw.length > 0 || dueExams.length > 0) {
        const parts: string[] = [];
        if (dueHw.length) parts.push(`การบ้านใกล้ส่ง ${dueHw.length} งาน`);
        if (dueExams.length) parts.push(`สอบใกล้ถึง ${dueExams.length} วิชา`);
        await sendPushToAll({
          title: 'MyDay • สรุปกำหนดการวันนี้',
          body: parts.join(' • '),
          url: '/',
        });
      }
    }
  }

  // 4. Smart Rescue for GSA videos (Fri 19:00 & Sat 10:00)
  if ((todayDay === 5 && nowHHMM === '19:00') || (todayDay === 6 && nowHHMM === '10:00')) {
    const key = `${todayISO}:rescue:${nowHHMM}`;
    if (!sentKeys.has(key)) {
      sentKeys.add(key);
      const gsaDone = (state.videos || []).filter((v) => v.channel === 'google' && v.stage === 'done').length;
      if (gsaDone < 2) {
        await sendPushToAll({
          title: 'MyDay • Smart Rescue คลิป GSA',
          body: `สัปดาห์นี้ส่งคลิป GSA แล้ว ${gsaDone}/3 คลิป (ขาดอีก ${2 - gsaDone} คลิปก่อนวันอาทิตย์ 23:59)`,
          url: '/',
        });
      }
    }
  }
}

let started = false;

export function startReminderScheduler() {
  if (started) return;
  started = true;
  setInterval(() => {
    checkAndSendReminders().catch((err) => console.error('Reminder scheduler error:', err));
  }, 60 * 1000);
}

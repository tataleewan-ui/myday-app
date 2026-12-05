'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen, CalendarDays, Check, Clapperboard, KeyRound,
  Loader2, ScanLine, Upload, X
} from 'lucide-react';
import type {
  AssignmentItem, Category, ExamItem, ScheduleEvent,
  TodoItem, VideoChannel, VideoItem, VideoStage
} from '@/lib/types';

export interface ParsedImportPayload {
  summary: string;
  schedule: Omit<ScheduleEvent, 'id' | 'synced' | 'google_event_id'>[];
  assignments: Omit<AssignmentItem, 'id' | 'done' | 'synced' | 'google_event_id'>[];
  exams: Omit<ExamItem, 'id' | 'synced' | 'google_event_id'>[];
  todos: Omit<TodoItem, 'id' | 'done' | 'synced'>[];
  videos: Omit<VideoItem, 'id' | 'synced' | 'google_event_id'>[];
}

interface Props {
  onClose: () => void;
  onImport: (data: ParsedImportPayload) => void;
}

const DAY_LABELS: Record<number, string> = {
  0: 'อา.',
  1: 'จ.',
  2: 'อ.',
  3: 'พ.',
  4: 'พฤ.',
  5: 'ศ.',
  6: 'ส.',
};

const KEY_STORAGE = 'myday_gemini_api_key';

async function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปได้'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => {
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType: file.type || 'image/jpeg', previewUrl: dataUrl });
      };
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const base64 = dataUrl.split(',')[1] || '';
          resolve({ base64, mimeType: file.type || 'image/jpeg', previewUrl: dataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.86);
        resolve({
          base64: compressedUrl.split(',')[1] || '',
          mimeType: 'image/jpeg',
          previewUrl: compressedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function AiImageImportModal({ onClose, onImport }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [hint, setHint] = useState('');
  const [serverHasKey, setServerHasKey] = useState<boolean | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [showKeyBox, setShowKeyBox] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ParsedImportPayload | null>(null);

  const [selSchedule, setSelSchedule] = useState<boolean[]>([]);
  const [selAssignments, setSelAssignments] = useState<boolean[]>([]);
  const [selExams, setSelExams] = useState<boolean[]>([]);
  const [selTodos, setSelTodos] = useState<boolean[]>([]);
  const [selVideos, setSelVideos] = useState<boolean[]>([]);

  useEffect(() => {
    try {
      const savedKey = localStorage.getItem(KEY_STORAGE);
      if (savedKey) setApiKey(savedKey);
    } catch {}
    fetch('/api/ai/import-image')
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((d) => {
        setServerHasKey(Boolean(d.configured));
        if (!d.configured) setShowKeyBox(true);
      })
      .catch(() => setServerHasKey(false));
  }, []);

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    setError(null);
    setResult(null);
    try {
      const { base64, mimeType: mt, previewUrl: url } = await compressImageToBase64(file);
      setImageBase64(base64);
      setMimeType(mt);
      setPreviewUrl(url);
    } catch {
      setError('ไม่สามารถอ่านไฟล์รูปภาพได้ ลองเลือกไฟล์ JPG หรือ PNG');
    }
  }

  async function handleAnalyze() {
    if (!imageBase64) return;
    setLoading(true);
    setError(null);
    try {
      if (apiKey.trim()) {
        try {
          localStorage.setItem(KEY_STORAGE, apiKey.trim());
        } catch {}
      }
      const res = await fetch('/api/ai/import-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          hint: hint.trim(),
          apiKey: apiKey.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'MISSING_API_KEY') setShowKeyBox(true);
        setError(data.error || 'ไม่สามารถวิเคราะห์รูปได้');
        return;
      }

      const payload: ParsedImportPayload = {
        summary: data.summary || 'อ่านข้อมูลจากรูปภาพเรียบร้อย',
        schedule: (data.schedule || []).map((s: Record<string, unknown>) => ({
          day_of_week: Math.min(6, Math.max(0, Number(s.day_of_week) || 1)),
          start_time: String(s.start_time || '09:00'),
          end_time: String(s.end_time || '10:00'),
          title: String(s.title || 'กิจกรรม'),
          room: String(s.room || ''),
          category: (['study', 'google', 'youtube', 'news', 'personal'].includes(String(s.category))
            ? String(s.category)
            : 'study') as Category,
        })),
        assignments: (data.assignments || []).map((a: Record<string, unknown>) => ({
          subject: String(a.subject || 'ทั่วไป'),
          title: String(a.title || 'การบ้าน'),
          due_date: String(a.due_date || new Date().toISOString().slice(0, 10)),
        })),
        exams: (data.exams || []).map((e: Record<string, unknown>) => ({
          subject: String(e.subject || 'วิชาสอบ'),
          exam_type: String(e.exam_type || 'สอบ'),
          exam_date: String(e.exam_date || new Date().toISOString().slice(0, 10)),
          exam_time: String(e.exam_time || '09:00 - 11:00'),
          room: String(e.room || ''),
        })),
        todos: (data.todos || []).map((t: Record<string, unknown>) => ({
          title: String(t.title || 'งาน'),
          category: (['study', 'google', 'youtube', 'news', 'personal'].includes(String(t.category))
            ? String(t.category)
            : 'personal') as Category,
        })),
        videos: (data.videos || []).map((v: Record<string, unknown>) => ({
          title: String(v.title || 'คลิปใหม่'),
          channel: (v.channel === 'youtube' ? 'youtube' : v.channel === 'news' ? 'news' : 'google') as VideoChannel,
          stage: (['idea', 'script', 'shoot', 'edit', 'done'].includes(String(v.stage))
            ? String(v.stage)
            : 'idea') as VideoStage,
          due_date: String(v.due_date || new Date().toISOString().slice(0, 10)),
          notes: String(v.notes || ''),
        })),
      };

      setResult(payload);
      setSelSchedule(payload.schedule.map(() => true));
      setSelAssignments(payload.assignments.map(() => true));
      setSelExams(payload.exams.map(() => true));
      setSelTodos(payload.todos.map(() => true));
      setSelVideos(payload.videos.map(() => true));
    } catch {
      setError('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  }

  const totalSelected =
    selSchedule.filter(Boolean).length +
    selAssignments.filter(Boolean).length +
    selExams.filter(Boolean).length +
    selTodos.filter(Boolean).length +
    selVideos.filter(Boolean).length;

  function handleConfirmImport() {
    if (!result || totalSelected === 0) return;
    onImport({
      summary: result.summary,
      schedule: result.schedule.filter((_, i) => selSchedule[i]),
      assignments: result.assignments.filter((_, i) => selAssignments[i]),
      exams: result.exams.filter((_, i) => selExams[i]),
      todos: result.todos.filter((_, i) => selTodos[i]),
      videos: result.videos.filter((_, i) => selVideos[i]),
    });
    onClose();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#F2F2F0] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center text-[#52555E] dark:text-[#9CA0AB]">
            <ScanLine className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-medium text-base text-[#141518] dark:text-[#F2F3F5]">นำเข้าจากรูปภาพ</h3>
            <p className="text-xs text-[#858994] dark:text-[#666B76]">ตารางเรียน ตารางสอบ หรือกำหนดการ</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="p-1 text-[#858994] hover:text-[#141518] dark:hover:text-[#F2F3F5] transition-colors">
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileSelect(e.target.files?.[0])}
      />

      {!previewUrl ? (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full py-10 px-4 rounded-xl border border-dashed border-black/[0.16] dark:border-white/[0.16] hover:border-[#E08A3E] bg-[#F5F5F4] dark:bg-[#1B1E24]/60 transition-colors flex flex-col items-center justify-center gap-2 text-center"
        >
          <Upload className="w-5 h-5 text-[#858994] dark:text-[#9CA0AB]" strokeWidth={1.5} />
          <div className="text-sm font-medium text-[#141518] dark:text-[#F2F3F5]">เลือกรูปภาพหรือถ่ายรูปตาราง</div>
          <div className="text-xs text-[#858994] dark:text-[#666B76]">รองรับ JPG และ PNG</div>
        </button>
      ) : (
        <div className="relative rounded-xl overflow-hidden border border-black/[0.08] dark:border-white/[0.08] bg-[#0D0E11]">
          <img src={previewUrl} alt="รูปที่อัปโหลด" className="w-full max-h-56 object-contain mx-auto" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute top-2 right-2 px-3 py-1 rounded-lg text-xs font-medium bg-[#14161A]/90 text-[#F2F3F5] border border-white/[0.1]"
          >
            เปลี่ยนรูป
          </button>
        </div>
      )}

      {!result && (
        <input
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          placeholder="หมายเหตุเพิ่มเติม (ไม่จำเป็น)"
          className="w-full px-3 py-2 rounded-lg text-sm bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] text-[#141518] dark:text-[#F2F3F5] placeholder:text-[#858994]"
        />
      )}

      {serverHasKey === false && (
        <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[#F5F5F4] dark:bg-[#1B1E24] p-3 space-y-2">
          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-medium text-[#52555E] dark:text-[#9CA0AB]"
          >
            <span className="flex items-center gap-2">
              <KeyRound className="w-4 h-4" strokeWidth={1.5} />
              {apiKey ? 'บันทึก Gemini API Key แล้ว' : 'ตั้งค่า Gemini API Key'}
            </span>
            <span>{showKeyBox ? 'ซ่อน' : 'แก้ไข'}</span>
          </button>
          {showKeyBox && (
            <div className="space-y-2 pt-1">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="วาง Gemini API Key"
                className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#14161A] border border-black/[0.08] dark:border-white/[0.08]"
              />
              <p className="text-xs text-[#858994]">
                สร้างคีย์ได้ที่{' '}
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="underline text-[#E08A3E]">
                  aistudio.google.com/apikey
                </a>
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-[#D95B66]/10 border border-[#D95B66]/30 text-xs text-[#D95B66]">
          {error}
        </div>
      )}

      {!result && (
        <button
          type="button"
          disabled={!imageBase64 || loading}
          onClick={handleAnalyze}
          className="w-full py-2.5 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] disabled:opacity-40 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              กำลังอ่านข้อมูลจากรูป
            </>
          ) : (
            <>
              <ScanLine className="w-4 h-4" strokeWidth={1.5} />
              อ่านรูปและแยกรายการ
            </>
          )}
        </button>
      )}

      {result && (
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] text-xs text-[#52555E] dark:text-[#9CA0AB]">
            {result.summary}
          </div>

          <div className="max-h-72 overflow-y-auto space-y-4 pr-1">
            {result.schedule.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#9CA0AB]">
                  <CalendarDays className="w-4 h-4" strokeWidth={1.5} /> ตารางเรียนและกิจกรรม ({result.schedule.length})
                </div>
                {result.schedule.map((ev, i) => (
                  <label
                    key={`sc-${i}`}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06] cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selSchedule[i])}
                      onChange={(e) => setSelSchedule((prev) => prev.map((v, idx) => (idx === i ? e.target.checked : v)))}
                      className="rounded accent-[#E08A3E]"
                    />
                    <span className="px-1.5 py-0.5 rounded bg-black/[0.06] dark:bg-white/[0.08] text-[#141518] dark:text-[#F2F3F5] font-medium shrink-0">
                      {DAY_LABELS[ev.day_of_week] ?? 'จ.'}
                    </span>
                    <span className="tabular-nums text-[#858994] shrink-0">
                      {ev.start_time}–{ev.end_time}
                    </span>
                    <span className="font-medium truncate flex-1">{ev.title}</span>
                    {ev.room && <span className="text-[#858994] truncate max-w-[90px]">{ev.room}</span>}
                  </label>
                ))}
              </div>
            )}

            {result.assignments.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#9CA0AB]">
                  <BookOpen className="w-4 h-4" strokeWidth={1.5} /> การบ้าน ({result.assignments.length})
                </div>
                {result.assignments.map((a, i) => (
                  <label
                    key={`as-${i}`}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06] cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selAssignments[i])}
                      onChange={(e) => setSelAssignments((prev) => prev.map((v, idx) => (idx === i ? e.target.checked : v)))}
                      className="rounded accent-[#E08A3E]"
                    />
                    <span className="text-[#858994] shrink-0">{a.subject}</span>
                    <span className="font-medium truncate flex-1">{a.title}</span>
                    <span className="tabular-nums text-[#858994] shrink-0">{a.due_date}</span>
                  </label>
                ))}
              </div>
            )}

            {result.exams.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#9CA0AB]">
                  <BookOpen className="w-4 h-4" strokeWidth={1.5} /> ตารางสอบ ({result.exams.length})
                </div>
                {result.exams.map((ex, i) => (
                  <label
                    key={`ex-${i}`}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06] cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selExams[i])}
                      onChange={(e) => setSelExams((prev) => prev.map((v, idx) => (idx === i ? e.target.checked : v)))}
                      className="rounded accent-[#E08A3E]"
                    />
                    <span className="font-medium truncate flex-1">
                      {ex.subject} ({ex.exam_type})
                    </span>
                    <span className="tabular-nums text-[#858994] shrink-0">{ex.exam_date}</span>
                  </label>
                ))}
              </div>
            )}

            {result.todos.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#9CA0AB]">
                  <Check className="w-4 h-4" strokeWidth={1.5} /> สิ่งที่ต้องทำ ({result.todos.length})
                </div>
                {result.todos.map((t, i) => (
                  <label
                    key={`td-${i}`}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06] cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selTodos[i])}
                      onChange={(e) => setSelTodos((prev) => prev.map((v, idx) => (idx === i ? e.target.checked : v)))}
                      className="rounded accent-[#E08A3E]"
                    />
                    <span className="font-medium truncate flex-1">{t.title}</span>
                  </label>
                ))}
              </div>
            )}

            {result.videos.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#9CA0AB]">
                  <Clapperboard className="w-4 h-4" strokeWidth={1.5} /> คลิป ({result.videos.length})
                </div>
                {result.videos.map((v, i) => (
                  <label
                    key={`vd-${i}`}
                    className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F5F5F4] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06] cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(selVideos[i])}
                      onChange={(e) => setSelVideos((prev) => prev.map((val, idx) => (idx === i ? e.target.checked : val)))}
                      className="rounded accent-[#E08A3E]"
                    />
                    <span className="font-medium truncate flex-1">{v.title}</span>
                    <span className="tabular-nums text-[#858994] shrink-0">{v.due_date}</span>
                  </label>
                ))}
              </div>
            )}

            {totalSelected === 0 && (
              <p className="text-center text-xs text-[#858994] py-4">ไม่พบรายการที่เลือก</p>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setResult(null)}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#F2F2F0] dark:bg-[#1B1E24] text-[#52555E] dark:text-[#9CA0AB] border border-black/[0.08] dark:border-white/[0.08]"
            >
              เลือกใหม่
            </button>
            <button
              type="button"
              disabled={totalSelected === 0}
              onClick={handleConfirmImport}
              className="flex-1 py-2 rounded-lg bg-[#141518] dark:bg-[#F2F3F5] text-white dark:text-[#0D0E11] disabled:opacity-40 text-sm font-medium flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" strokeWidth={1.5} />
              นำเข้า {totalSelected} รายการ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

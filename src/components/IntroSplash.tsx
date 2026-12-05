'use client';

import React, { useEffect, useState } from 'react';

function getThaiDateShort() {
  const days = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const d = new Date();
  return `วัน${days[d.getDay()]}ที่ ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear() + 543}`;
}

export default function IntroSplash() {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>('visible');
  const [dateLabel, setDateLabel] = useState('');

  useEffect(() => {
    setDateLabel(getThaiDateShort());

    const exitTimer = setTimeout(() => setPhase('exiting'), 1450);
    const doneTimer = setTimeout(() => setPhase('done'), 1850);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setPhase('exiting');
        setTimeout(() => setPhase('done'), 350);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  if (phase === 'done') return null;

  const skipIntro = () => {
    if (phase === 'exiting') return;
    setPhase('exiting');
    setTimeout(() => setPhase('done'), 350);
  };

  return (
    <div
      onClick={skipIntro}
      role="button"
      tabIndex={0}
      aria-label="ข้ามหน้าอินโทร"
      className={`fixed inset-0 z-[100] pt-safe pb-safe flex flex-col items-center justify-center bg-[#0D0E11] text-[#F2F3F5] select-none cursor-pointer transition-opacity duration-300 ease-out ${
        phase === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <div className="animate-intro-enter mb-6 w-16 h-16 rounded-2xl overflow-hidden border border-white/[0.1]">
          <img src="/icon-512.png?v=2" alt="MyDay" className="w-full h-full object-cover" />
        </div>

        <h1 className="animate-intro-enter text-3xl sm:text-4xl font-medium tracking-tight text-[#F2F3F5]">
          MyDay
        </h1>

        {dateLabel && (
          <p className="animate-intro-enter-delay mt-2 text-sm text-[#9CA0AB] tabular-nums">
            {dateLabel}
          </p>
        )}

        <div className="animate-intro-enter-delay mt-8 w-40">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div className="h-full w-full bg-[#E08A3E] animate-intro-bar" />
          </div>
        </div>
      </div>

      <div className="animate-intro-enter-delay absolute bottom-8 text-xs text-[#666B76]">
        แตะเพื่อเข้าแอป
      </div>
    </div>
  );
}

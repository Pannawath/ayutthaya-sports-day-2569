'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  Loader2,
  Mail,
  Plus,
  QrCode,
  RefreshCw,
  Ruler,
  Search,
  Shuffle,
  Trash2,
  Upload,
} from 'lucide-react';
import { ErrorState, SuccessBanner } from '@/components/ui/States';
import { ALL_ROOMS } from '@/lib/constants';

type ViewSide = 'both' | 'front' | 'back';

const VIEW_TABS: Array<{ id: ViewSide; label: string }> = [
  { id: 'both', label: 'คู่หน้า-หลัง' },
  { id: 'front', label: 'ด้านหน้า' },
  { id: 'back', label: 'ด้านหลัง' },
];

const FORM_SECTIONS = [
  { id: 0, short: '1. อีเมล', title: 'อีเมล & เช็กสถานะ' },
  { id: 1, short: '2. ห้อง/เลขที่', title: 'ห้องเรียนและเลขที่' },
  { id: 2, short: '3. สกรีน/ไซส์', title: 'สกรีนหลังเสื้อและไซส์' },
  { id: 3, short: '4. จ่าย/สลิป', title: 'ชำระเงินและแนบสลิป' },
] as const;

const SIZE_SPECS = [
  { size: 'SS', chest: '34"', length: '25"' },
  { size: 'S', chest: '36"', length: '26"' },
  { size: 'M', chest: '38"', length: '27"' },
  { size: 'L', chest: '40"', length: '28"' },
  { size: 'XL', chest: '42"', length: '29"' },
  { size: '2XL', chest: '44"', length: '30"' },
  { size: '3XL', chest: '46"', length: '31"' },
  { size: '4XL', chest: '48"', length: '32"' },
  { size: '5XL', chest: '50"', length: '33"' },
] as const;

type JerseySize = (typeof SIZE_SPECS)[number]['size'];

interface StudioOrderRecord {
  email: string;
  classroom: string;
  studentNumber: string;
  name: string;
  number: string;
  size: JerseySize;
  status: string;
  slipUrl?: string | null;
  slipFileName?: string | null;
}

const STUDENT_NUMBER_REGEX = /^\d{1,2}[กข]$/;

function sanitizeStudentNumberInput(raw: string): string {
  // Allow only 1-2 ASCII digits followed by optional Thai ก or ข (no English letters)
  let digits = '';
  let suffix = '';
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (!suffix && digits.length < 2) digits += ch;
    } else if ((ch === 'ก' || ch === 'ข') && digits.length > 0 && !suffix) {
      suffix = ch;
    }
  }
  return `${digits}${suffix}`;
}

function normalizeRawOrder(raw: Record<string, unknown>, fallbackEmail: string): StudioOrderRecord {
  const rawSize = String(raw.size || 'L').toUpperCase();
  const validSize = SIZE_SPECS.some((s) => s.size === rawSize)
    ? (rawSize as JerseySize)
    : 'L';
  const rawNum = String(raw.number || raw.screenNumber || '69').replace(/[^0-9]/g, '').slice(0, 2);
  return {
    email: String(raw.email || fallbackEmail),
    classroom: String(raw.classroom || raw.classRoom || ALL_ROOMS[0]),
    studentNumber: sanitizeStudentNumberInput(String(raw.studentNumber || raw.numberLabel || '')),
    name: String(raw.name || raw.screenName || 'AYUTTHAYA').toUpperCase(),
    number: rawNum || '69',
    size: validSize,
    status: String(raw.status || 'รอชำระเงิน'),
    slipUrl: raw.slipUrl ? String(raw.slipUrl) : null,
    slipFileName: raw.slipFileName ? String(raw.slipFileName) : null,
  };
}

function recommendJerseySize(
  heightCm: number,
  weightKg: number,
  fit: 'slim' | 'regular' | 'oversize'
): JerseySize {
  let idx = 3;
  if (weightKg < 44 && heightCm < 156) idx = 0;
  else if (weightKg < 52 && heightCm < 164) idx = 1;
  else if (weightKg < 60 && heightCm < 170) idx = 2;
  else if (weightKg < 68 && heightCm < 176) idx = 3;
  else if (weightKg < 78 && heightCm < 182) idx = 4;
  else if (weightKg < 88) idx = 5;
  else if (weightKg < 98) idx = 6;
  else if (weightKg < 110) idx = 7;
  else idx = 8;

  if (fit === 'slim' && idx > 0) idx -= 1;
  if (fit === 'oversize' && idx < SIZE_SPECS.length - 1) idx += 1;
  return SIZE_SPECS[idx].size;
}

function firePinkConfetti(canvas: HTMLCanvasElement | null) {
  if (!canvas || typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ['#FFAFCA', '#E91E63', '#B32151', '#FFFFFF', '#FDE047', '#F472B6'];
  const particles = Array.from({ length: 85 }, (_, i) => {
    const fromLeft = i % 2 === 0;
    const angle = fromLeft
      ? -Math.PI / 4 + (Math.random() - 0.5) * 0.7
      : (-3 * Math.PI) / 4 + (Math.random() - 0.5) * 0.7;
    const speed = 9 + Math.random() * 11;
    return {
      x: fromLeft ? w * 0.12 : w * 0.88,
      y: h * 0.72,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      color: colors[i % colors.length],
      life: 1,
    };
  });

  let frameId = 0;
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.34;
      p.vx *= 0.99;
      p.rot += p.vRot;
      p.life -= 0.012;
      if (p.life > 0 && p.y < h + 40) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }
    }
    if (alive) {
      frameId = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
  };
  frameId = requestAnimationFrame(tick);
  setTimeout(() => {
    cancelAnimationFrame(frameId);
    ctx.clearRect(0, 0, w, h);
  }, 2800);
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
      img.onload = () => {
        const maxDim = 1280;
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
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function BackJerseySvg({
  screenName,
  screenNumber,
  uid,
}: {
  screenName: string;
  screenNumber: string;
  uid: string;
}) {
  const displayName = (screenName.trim() || 'AYUTTHAYA').toUpperCase();
  const displayNumber = screenNumber.trim() || '69';
  const nameFontSize = displayName.length > 13 ? 52 : displayName.length > 9 ? 60 : 70;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      viewBox="0 0 780 1019"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <path id={`arc-${uid}`} d="M 160 310 Q 390 235 620 310" fill="none" />
      </defs>
      <text
        fontFamily="'Computer Modern Serif', 'CMU Serif', Georgia, serif"
        fontWeight="normal"
        fontSize={nameFontSize}
        fill="#5C3C2B"
        letterSpacing="4"
      >
        <textPath href={`#arc-${uid}`} startOffset="50%" textAnchor="middle">
          {displayName}
        </textPath>
      </text>
      <text
        x="390"
        y="505"
        fontFamily="var(--font-lobster), 'Lobster', cursive"
        fontWeight="normal"
        fontSize={380}
        fill="#5C3C2B"
        letterSpacing="0.02em"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {displayNumber}
      </text>
    </svg>
  );
}

export function JerseyShopWorkspace() {
  const [viewSide, setViewSide] = useState<ViewSide>('both');
  const [activeSection, setActiveSection] = useState(0);

  // Email & existing order lookup
  const [email, setEmail] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailChecked, setEmailChecked] = useState(false);
  const [existingOrders, setExistingOrders] = useState<StudioOrderRecord[]>([]);
  const [selectedOrderIdx, setSelectedOrderIdx] = useState<number | null>(null);
  const [mode, setMode] = useState<'new' | 'edit'>('new');

  // Form fields
  const [classroomType, setClassroomType] = useState<string>(ALL_ROOMS[0]);
  const [customClassroom, setCustomClassroom] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [screenName, setScreenName] = useState('AYUTTHAYA');
  const [screenNumber, setScreenNumber] = useState('69');
  const [size, setSize] = useState<JerseySize>('L');

  // Smart Size Helper
  const [showSizeHelper, setShowSizeHelper] = useState(false);
  const [helperHeight, setHelperHeight] = useState('165');
  const [helperWeight, setHelperWeight] = useState('55');
  const [helperFit, setHelperFit] = useState<'slim' | 'regular' | 'oversize'>('regular');

  // Slip upload & payment
  const [slipDataUrl, setSlipDataUrl] = useState<string | null>(null);
  const [slipFileName, setSlipFileName] = useState<string | null>(null);
  const [existingSlipUrl, setExistingSlipUrl] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const selectedSpec = useMemo(
    () => SIZE_SPECS.find((s) => s.size === size) ?? SIZE_SPECS[3],
    [size]
  );

  const recommendedSize = useMemo(() => {
    const h = Number(helperHeight) || 165;
    const w = Number(helperWeight) || 55;
    return recommendJerseySize(h, w, helperFit);
  }, [helperHeight, helperWeight, helperFit]);

  const viewIndex = VIEW_TABS.findIndex((t) => t.id === viewSide);

  const resolvedClassroom =
    classroomType === 'OTHER_STUDENT'
      ? customClassroom.trim() || 'ห้องอื่นๆ'
      : classroomType;

  const needsStudentNumber =
    classroomType !== 'คุณครู / บุคลากร' && classroomType !== 'บุคคลภายนอก';

  function applyOrderToForm(order: StudioOrderRecord, idx: number) {
    setSelectedOrderIdx(idx);
    setMode('edit');
    if (
      ALL_ROOMS.includes(order.classroom) ||
      order.classroom === 'คุณครู / บุคลากร' ||
      order.classroom === 'บุคคลภายนอก'
    ) {
      setClassroomType(order.classroom);
      setCustomClassroom('');
    } else {
      setClassroomType('OTHER_STUDENT');
      setCustomClassroom(order.classroom);
    }
    setStudentNumber(order.studentNumber);
    setScreenName(order.name);
    setScreenNumber(order.number);
    setSize(order.size);
    setExistingSlipUrl(order.slipUrl || null);
    setSlipDataUrl(null);
    setSlipFileName(order.slipFileName || null);
  }

  function startNewOrderWithSameEmail() {
    setSelectedOrderIdx(null);
    setMode('new');
    setScreenName('AYUTTHAYA');
    setScreenNumber('69');
    setSize('L');
    setSlipDataUrl(null);
    setSlipFileName(null);
    setExistingSlipUrl(null);
    setFeedback(null);
  }

  async function handleLookupEmail(targetEmail?: string) {
    const clean = (targetEmail ?? email).trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;
    setCheckingEmail(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/shop/studio?email=${encodeURIComponent(clean)}`);
      const json = await res.json();
      setEmailChecked(true);
      if (json.found) {
        const rawList = Array.isArray(json.orders)
          ? json.orders
          : json.data
            ? [json.data]
            : [];
        const mapped = rawList.map((r: Record<string, unknown>) => normalizeRawOrder(r, clean));
        setExistingOrders(mapped);
        if (mapped.length > 0) {
          applyOrderToForm(mapped[0], 0);
        }
      } else {
        setExistingOrders([]);
        setSelectedOrderIdx(null);
        setMode('new');
      }
    } catch {
      // ignore transient lookup failure
    } finally {
      setCheckingEmail(false);
    }
  }

  async function handleSlipChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setSlipDataUrl(compressed);
      setSlipFileName(file.name);
      setFeedback(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์สลิปได้',
      });
    }
  }

  function validateStep(step: number): string | null {
    if (step === 0) {
      if (!email.trim() || !email.includes('@')) return 'กรุณากรอกอีเมลให้ถูกต้อง';
    }
    if (step === 1) {
      if (classroomType === 'OTHER_STUDENT' && !customClassroom.trim()) {
        return 'กรุณาระบุห้องเรียนของนักเรียน';
      }
      if (needsStudentNumber && !STUDENT_NUMBER_REGEX.test(studentNumber.trim())) {
        return 'เลขที่ต้องเป็นตัวเลข 1-2 หลัก ตามด้วย ก หรือ ข ภาษาไทยเท่านั้น (เช่น 1ก, 15ข)';
      }
    }
    if (step === 2) {
      if (!screenName.trim()) return 'กรุณากรอกชื่อสกรีนหลังเสื้อ';
      if (!/^\d{1,2}$/.test(screenNumber.trim())) {
        return 'เบอร์สกรีนต้องเป็นตัวเลข 1-2 หลัก (00-99)';
      }
    }
    return null;
  }

  function handleNextSection() {
    const err = validateStep(activeSection);
    if (err) {
      setFeedback({ type: 'error', message: err });
      return;
    }
    setFeedback(null);
    setActiveSection((s) => Math.min(FORM_SECTIONS.length - 1, s + 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFeedback(null);

    for (let step = 0; step <= 2; step++) {
      const err = validateStep(step);
      if (err) {
        setActiveSection(step);
        setFeedback({ type: 'error', message: err });
        return;
      }
    }

    if (mode === 'new' && !slipDataUrl) {
      setActiveSection(3);
      setFeedback({ type: 'error', message: 'กรุณาแนบสลิปการโอนเงินก่อนกดยืนยัน' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/shop/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          classroom: resolvedClassroom,
          studentNumber: needsStudentNumber ? studentNumber.trim() : '',
          name: screenName.trim().toUpperCase(),
          number: screenNumber.trim(),
          size,
          action: mode === 'edit' ? 'update' : 'create',
          mode,
          status:
            mode === 'edit' && selectedOrderIdx !== null
              ? existingOrders[selectedOrderIdx]?.status
              : undefined,
          slipImage: slipDataUrl,
          slipUrl: !slipDataUrl ? existingSlipUrl : null,
          slipFileName,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: json.error || 'สั่งจองไม่สำเร็จ' });
        return;
      }

      setFeedback({
        type: 'success',
        message: json.message || 'บันทึกการสั่งจองเสื้อเรียบร้อยแล้ว',
      });
      firePinkConfetti(confettiCanvasRef.current);
      await handleLookupEmail(email);
    } catch {
      setFeedback({ type: 'error', message: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSubmitting(false);
    }
  }

  const activeExisting =
    selectedOrderIdx !== null ? existingOrders[selectedOrderIdx] ?? null : null;

  const previewCard = (
    <div className="figma-charcoal-surface rounded-2xl sm:rounded-3xl p-3 sm:p-5 lg:p-6 relative overflow-hidden shadow-[0_12px_28px_rgba(31,18,22,0.34)] border border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 sm:mb-4">
        <div className="relative grid grid-cols-3 rounded-xl bg-black/40 p-1 border border-white/10 w-full sm:w-auto sm:min-w-[260px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-pinkteam-magenta shadow transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: `translate3d(${viewIndex * 100}%, 0, 0)` }}
          />
          {VIEW_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewSide(tab.id)}
              className={`relative z-10 py-1 sm:py-1.5 px-2 sm:px-3 rounded-lg text-xs sm:text-sm font-display font-medium transition-colors duration-200 cursor-pointer text-center ${
                viewSide === tab.id ? 'text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="hidden sm:inline-flex items-center text-xs text-white/80 font-mono tabular-nums">
          {size} · {(screenName || 'AYUTTHAYA').toUpperCase()} #{screenNumber || '69'}
        </span>
      </div>

      {/* Hardware-Accelerated Horizontal Slide Track */}
      <div className="overflow-hidden w-full">
        <div
          className="flex w-[300%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{ transform: `translate3d(-${viewIndex * 33.333333}%, 0, 0)` }}
        >
          {/* Slide 0: Both Front & Back */}
          <div className="w-1/3 shrink-0 grid grid-cols-2 gap-2 sm:gap-5 items-center px-1">
            <div className="relative aspect-[780/1019] w-full max-w-[125px] min-[390px]:max-w-[140px] md:max-w-[180px] lg:max-w-[210px] mx-auto">
              <img
                src="/assets/images/jersey_clean_front_preview.webp"
                alt="ตัวอย่างเสื้อด้านหน้า"
                loading="eager"
                decoding="async"
                className="w-full h-full object-contain"
              />
              <span className="hidden sm:inline-block absolute bottom-1 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/55 text-[10px] text-white/90">
                ด้านหน้า
              </span>
            </div>
            <div className="relative aspect-[780/1019] w-full max-w-[125px] min-[390px]:max-w-[140px] md:max-w-[180px] lg:max-w-[210px] mx-auto">
              <img
                src="/assets/images/jersey_clean_back_preview.webp"
                alt="ตัวอย่างเสื้อด้านหลัง"
                loading="eager"
                decoding="async"
                className="w-full h-full object-contain"
              />
              <BackJerseySvg screenName={screenName} screenNumber={screenNumber} uid="both" />
              <span className="hidden sm:inline-block absolute bottom-1 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/55 text-[10px] text-white/90">
                ด้านหลัง
              </span>
            </div>
          </div>

          {/* Slide 1: Front Only */}
          <div className="w-1/3 shrink-0 flex items-center justify-center px-1">
            <div className="relative aspect-[780/1019] w-full max-w-[145px] sm:max-w-[220px] lg:max-w-[280px]">
              <img
                src="/assets/images/jersey_clean_front_preview.webp"
                alt="ตัวอย่างเสื้อด้านหน้า"
                loading="eager"
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Slide 2: Back Only */}
          <div className="w-1/3 shrink-0 flex items-center justify-center px-1">
            <div className="relative aspect-[780/1019] w-full max-w-[145px] sm:max-w-[220px] lg:max-w-[280px]">
              <img
                src="/assets/images/jersey_clean_back_preview.webp"
                alt="ตัวอย่างเสื้อด้านหลัง"
                loading="eager"
                decoding="async"
                className="w-full h-full object-contain"
              />
              <BackJerseySvg screenName={screenName} screenNumber={screenNumber} uid="single" />
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Live Summary Footer */}
      <div className="hidden lg:flex mt-4 pt-3.5 border-t border-white/10 items-center justify-between text-xs text-white/85">
        <span>
          ไซส์ <strong className="text-white">{selectedSpec.size}</strong> (อก {selectedSpec.chest} · ยาว {selectedSpec.length})
        </span>
        <span className="font-mono font-bold text-pink-300 text-sm">฿285</span>
      </div>
    </div>
  );

  return (
    <div className="h-dvh overflow-hidden figma-pink-backdrop flex flex-col relative">
      <canvas
        ref={confettiCanvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-50 pointer-events-none w-full h-full"
      />

      {/* ================= LOCKED TORN-STONE TOP HEADER ================= */}
      <header className="shrink-0 relative w-full overflow-hidden pt-2.5 pb-5 sm:pt-3.5 sm:pb-7">
        <img
          src="/images/figma/torn-stone.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="absolute inset-x-0 bottom-0 w-full h-full object-cover object-bottom pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/15 to-transparent pointer-events-none"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-full bg-black/45 hover:bg-black/60 text-white border border-white/15 text-xs font-medium transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>หน้าหลัก</span>
          </Link>

          <Link
            href="/"
            className="flex items-center justify-center gap-2 sm:gap-3 text-center group min-w-0"
          >
            <img
              src="/images/figma/calligraphy-ayutthaya.webp"
              alt="คณะ อยุธยา"
              loading="eager"
              decoding="async"
              className="h-7 sm:h-10 w-auto object-contain transition-opacity duration-150 group-hover:opacity-90 shrink-0"
            />
            <h1 className="font-display font-bold text-sm sm:text-lg lg:text-xl text-white figma-text-shadow truncate">
              สั่งจองเสื้อสีชมพู 2569
            </h1>
          </Link>

          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-zinc-900/90 text-pink-200 font-display font-semibold text-xs sm:text-sm shadow border border-white/20 shrink-0">
            ปิดรับออเดอร์แล้ว
          </span>
        </div>
      </header>

      {/* ================= LOCKED PREVIEW + ORDER CLOSED & STATUS LOOKUP ================= */}
      <main className="flex-1 min-h-0 w-full max-w-7xl mx-auto px-2.5 sm:px-6 pb-2.5 sm:pb-5 flex flex-col lg:grid lg:grid-cols-12 lg:gap-6">
        {/* LOCKED JERSEY PREVIEW */}
        <div className="shrink-0 mb-2.5 lg:mb-0 lg:col-span-5">{previewCard}</div>

        {/* ORDER CLOSED SHEET (WITH EMAIL STATUS LOOKUP) */}
        <div className="flex-1 min-h-0 lg:col-span-7 bg-pinkteam-paper rounded-2xl sm:rounded-3xl shadow-[0_-10px_30px_rgba(31,18,22,0.22)] flex flex-col overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="rounded-2xl bg-red-50 border border-red-200/80 p-4 sm:p-5 space-y-1.5">
            <div className="inline-flex items-center gap-2 text-red-900 font-display font-semibold text-base sm:text-lg">
              <span>ปิดรับออเดอร์สั่งจองเสื้อคณะสีชมพู 2569 แล้ว</span>
            </div>
            <p className="text-xs sm:text-sm text-red-800/90">
              ขณะนี้ระบบปิดรับคำสั่งจองใหม่เรียบร้อยแล้ว สำหรับผู้ที่สั่งจองไว้แล้วสามารถกรอกอีเมลด้านล่างเพื่อตรวจสอบสถานะคำสั่งซื้อได้
            </p>
          </div>

          <div className="editorial-panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-semibold text-base text-pinkteam-charcoal flex items-center gap-2">
                <Mail className="w-4 h-4 text-pinkteam-magenta" />
                <span>ตรวจสอบสถานะคำสั่งซื้อเดิม</span>
              </h2>
              {activeExisting && (
                <span className="px-2.5 py-1 rounded-full bg-pinkteam-blush text-pinkteam-magenta text-xs font-semibold">
                  {activeExisting.status}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailChecked(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookupEmail();
                  }
                }}
                placeholder="กรอกอีเมลที่ใช้สั่งจอง เช่น student@spk.ac.th"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-white text-sm"
              />
              <button
                type="button"
                onClick={() => handleLookupEmail()}
                disabled={checkingEmail || !email.includes('@')}
                className="btn-animated min-h-[44px] px-4 py-2 rounded-xl bg-pinkteam-magenta hover:bg-pinkteam-deep text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {checkingEmail ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>เช็กสถานะ</span>
              </button>
            </div>

            {emailChecked && existingOrders.length === 0 && (
              <p className="text-xs text-pinkteam-secondary">
                ไม่พบประวัติการสั่งจองสำหรับอีเมลนี้
              </p>
            )}

            {existingOrders.length > 0 && (
              <div className="pt-2 border-t border-black/5 space-y-2.5 motion-enter">
                <div className="text-xs text-pinkteam-secondary font-medium">
                  พบคำสั่งซื้อ {existingOrders.length} รายการ (แตะเพื่อดูตัวอย่างบนเสื้อ)
                </div>
                <div className="space-y-2">
                  {existingOrders.map((ord, idx) => (
                    <button
                      key={`${ord.name}-${ord.number}-${idx}`}
                      type="button"
                      onClick={() => applyOrderToForm(ord, idx)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        selectedOrderIdx === idx
                          ? 'bg-pinkteam-blush/50 border-pinkteam-magenta'
                          : 'bg-white border-black/10 hover:border-pinkteam-magenta/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-pinkteam-charcoal truncate">
                          ตัวที่ {idx + 1}: ไซส์ {ord.size} · {ord.name} #{ord.number}
                        </div>
                        <div className="text-xs text-pinkteam-secondary truncate">
                          {ord.classroom}
                          {ord.studentNumber ? ` · เลขที่ ${ord.studentNumber}` : ''}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-pinkteam-magenta/10 text-pinkteam-magenta text-xs font-semibold shrink-0">
                        {ord.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pt-1">
            <Link
              href="/"
              className="btn-animated inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl editorial-raised hover:bg-black/5 text-pinkteam-charcoal text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>กลับหน้าหลักคณะสีชมพู</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

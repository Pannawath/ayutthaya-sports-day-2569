import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getClientIp, requireSupabaseAdmin } from '@/lib/api-helpers';
import { requireRole, writeAuditLog } from '@/lib/auth';
import { ALL_ROOMS, NUMBERS } from '@/lib/constants';
import { createLiveStoreClient, type LiveJerseyOrderRow } from '@/lib/live-store';
import { checkRateLimit } from '@/lib/rate-limit';

const SIZES = ['SS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] as const;

const createOrderSchema = z.object({
  studentCode: z.string().trim().max(20).optional().nullable(),
  fullName: z.string().trim().min(2, 'กรุณากรอกชื่อ-นามสกุล').max(120),
  email: z.string().trim().email('กรุณากรอกอีเมลที่ถูกต้อง'),
  classRoom: z.string().refine((v) => ALL_ROOMS.includes(v), 'กรุณาเลือกห้องเรียนที่ถูกต้อง'),
  numberLabel: z.string().refine((v) => NUMBERS.includes(v), 'กรุณาเลือกเลขที่ที่ถูกต้อง'),
  screenName: z
    .string()
    .trim()
    .min(1, 'กรุณากรอกชื่อสกรีนหลังเสื้อ')
    .max(20, 'ชื่อสกรีนไม่เกิน 20 ตัวอักษร'),
  screenNumber: z
    .string()
    .trim()
    .min(1, 'กรุณากรอกเบอร์สกรีน')
    .max(4, 'เบอร์สกรีนไม่เกิน 4 หลัก'),
  size: z.enum(SIZES),
  quantity: z.number().int().min(1).max(10).default(1),
});

export async function GET(req: NextRequest) {
  const auth = await requireRole(['ADMIN', 'STAFF']);
  if ('errorResponse' in auth) return auth.errorResponse;

  const q = (req.nextUrl.searchParams.get('query') || '').trim().toLowerCase();
  const db = createLiveStoreClient();
  const { data } = await db
    .from('jersey_orders')
    .select('*')
    .order('created_at', { ascending: false });

  const orders = ((data as LiveJerseyOrderRow[]) || []).filter((o) => {
    if (!q) return true;
    return (
      o.full_name.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q) ||
      o.class_room.toLowerCase().includes(q) ||
      o.screen_name.toLowerCase().includes(q) ||
      (o.student_code || '').toLowerCase().includes(q)
    );
  });

  return NextResponse.json({ orders });
}

export async function POST() {
  return NextResponse.json(
    { error: 'ปิดรับออเดอร์สั่งจองเสื้อคณะสีชมพู 2569 แล้ว' },
    { status: 403 }
  );
}

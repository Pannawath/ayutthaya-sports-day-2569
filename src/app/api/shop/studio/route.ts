import { NextResponse, type NextRequest } from 'next/server';
import { getClientIp } from '@/lib/api-helpers';
import { checkRateLimit } from '@/lib/rate-limit';

const DEFAULT_JERSEY_GAS_URL =
  'https://script.google.com/macros/s/AKfycbwjttRpZPfi9ljLegbufqFciF04efGeI2vgm-oUwLHYxmpY_RHvS1X9U2oNh8O4IoHZ/exec';

function getJerseyGasUrl(): string {
  return process.env.JERSEY_GAS_API_URL || DEFAULT_JERSEY_GAS_URL;
}

function sanitizeOrderForPublic(raw: Record<string, unknown>) {
  return {
    classroom: String(raw.classroom || raw.classRoom || ''),
    studentNumber: String(raw.studentNumber || raw.numberLabel || ''),
    name: String(raw.name || raw.screenName || '').toUpperCase(),
    number: String(raw.number || raw.screenNumber || ''),
    size: String(raw.size || ''),
    status: String(raw.status || 'รอชำระเงิน'),
  };
}

export async function GET(req: NextRequest) {
  const limit = checkRateLimit(`shop-studio-get:${getClientIp(req)}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `ส่งคำขอเร็วเกินไป กรุณารอ ${limit.retryAfterSec} วินาที` },
      { status: 429 }
    );
  }

  const email = (req.nextUrl.searchParams.get('email') || '').trim();
  if (!email || !email.includes('@')) {
    return NextResponse.json({ found: false, orders: [] });
  }

  try {
    const resp = await fetch(
      `${getJerseyGasUrl()}?action=search&email=${encodeURIComponent(email)}`,
      { cache: 'no-store', signal: AbortSignal.timeout(15000) }
    );
    const text = await resp.text();
    try {
      const json = JSON.parse(text) as {
        found?: boolean;
        orders?: Record<string, unknown>[];
        data?: Record<string, unknown>;
      };
      if (!json?.found) {
        return NextResponse.json({ found: false, orders: [] });
      }
      const list = Array.isArray(json.orders)
        ? json.orders
        : json.data
          ? [json.data]
          : [];
      return NextResponse.json({
        found: list.length > 0,
        orders: list.map(sanitizeOrderForPublic),
      });
    } catch {
      return NextResponse.json({ found: false, orders: [] });
    }
  } catch {
    return NextResponse.json({ found: false, orders: [] }, { status: 200 });
  }
}

export async function POST() {
  return NextResponse.json(
    { error: 'ปิดรับออเดอร์สั่งจองเสื้อคณะสีชมพู 2569 แล้ว' },
    { status: 403 }
  );
}

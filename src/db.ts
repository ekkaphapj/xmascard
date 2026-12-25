import type { CardInput, CardRecord } from "./types";

const MAX_OG_BYTES = 600 * 1024;

export function isValidCardId(id: string): boolean {
  return /^\d{4,12}$/.test(id);
}

function decodeBase64Image(raw: unknown): { ok: true; bytes: Uint8Array | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, bytes: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "รูปแบบภาพตัวอย่างไม่ถูกต้อง" };
  }
  const stripped = raw.replace(/^data:image\/(?:jpeg|jpg|png);base64,/i, "").trim();
  if (!stripped || stripped.length > Math.ceil((MAX_OG_BYTES * 4) / 3) + 16) {
    return { ok: false, error: "ไฟล์ภาพตัวอย่างใหญ่เกินกำหนด" };
  }
  try {
    const binary = atob(stripped);
    if (binary.length > MAX_OG_BYTES) {
      return { ok: false, error: "ไฟล์ภาพตัวอย่างใหญ่เกินกำหนด" };
    }
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { ok: true, bytes };
  } catch {
    return { ok: false, error: "ถอดรหัสภาพตัวอย่างไม่สำเร็จ" };
  }
}

export function normalizeCardInput(raw: unknown): { ok: true; data: CardInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  }
  const obj = raw as Record<string, unknown>;
  const recipient_name = typeof obj.recipient_name === "string" ? obj.recipient_name.trim() : "";
  const wish = typeof obj.wish === "string" ? obj.wish.replace(/\r\n/g, "\n").trim() : "";
  const sender_name = typeof obj.sender_name === "string" ? obj.sender_name.trim() : "";
  const id = typeof obj.id === "string" ? obj.id.trim() : "";

  if (!recipient_name || recipient_name.length > 40) {
    return { ok: false, error: "กรุณาระบุชื่อผู้รับ (ไม่เกิน 40 ตัวอักษร)" };
  }
  if (!wish || wish.length > 220) {
    return { ok: false, error: "กรุณาระบุคำอวยพร (ไม่เกิน 220 ตัวอักษร)" };
  }
  if (sender_name.length > 40) {
    return { ok: false, error: "ชื่อผู้ส่งต้องไม่เกิน 40 ตัวอักษร" };
  }
  if (id && !isValidCardId(id)) {
    return { ok: false, error: "รหัสการ์ดต้องเป็นตัวเลข 4–12 หลัก" };
  }

  const decodedImage = decodeBase64Image(obj.og_image_base64);
  if (!decodedImage.ok) {
    return decodedImage;
  }

  return {
    ok: true,
    data: {
      id: id || undefined,
      recipient_name,
      wish,
      sender_name,
      og_image: decodedImage.bytes,
    },
  };
}

function randomSixDigitId(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

export async function getCardById(db: D1Database, id: string): Promise<CardRecord | null> {
  if (!isValidCardId(id)) return null;
  const row = await db
    .prepare("SELECT id, recipient_name, wish, sender_name, created_at, updated_at FROM cards WHERE id = ?")
    .bind(id)
    .first<CardRecord>();
  return row ?? null;
}

export async function getCardOgImage(db: D1Database, id: string): Promise<Uint8Array | null> {
  if (!isValidCardId(id)) return null;
  const row = await db
    .prepare("SELECT og_image FROM cards WHERE id = ?")
    .bind(id)
    .first<{ og_image: unknown }>();
  if (!row || !row.og_image) return null;
  const val = row.og_image;
  if (val instanceof Uint8Array) return val;
  if (val instanceof ArrayBuffer) return new Uint8Array(val);
  if (Array.isArray(val)) return new Uint8Array(val as number[]);
  return null;
}

export async function listCards(db: D1Database, limit = 200): Promise<CardRecord[]> {
  const { results } = await db
    .prepare("SELECT id, recipient_name, wish, sender_name, created_at, updated_at FROM cards ORDER BY created_at DESC LIMIT ?")
    .bind(limit)
    .all<CardRecord>();
  return results ?? [];
}

export async function createCard(db: D1Database, input: CardInput): Promise<CardRecord> {
  const now = Math.floor(Date.now() / 1000);
  const sender = input.sender_name ?? "";
  const ogBlob = input.og_image ?? null;

  if (input.id) {
    const existing = await getCardById(db, input.id);
    if (existing) {
      throw new Error("DUPLICATE_ID");
    }
    await db
      .prepare(
        "INSERT INTO cards (id, recipient_name, wish, sender_name, og_image, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(input.id, input.recipient_name, input.wish, sender, ogBlob, now, now)
      .run();
    return {
      id: input.id,
      recipient_name: input.recipient_name,
      wish: input.wish,
      sender_name: sender,
      created_at: now,
      updated_at: now,
    };
  }

  for (let attempt = 0; attempt < 15; attempt++) {
    const candidate = randomSixDigitId();
    try {
      await db
        .prepare(
          "INSERT INTO cards (id, recipient_name, wish, sender_name, og_image, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(candidate, input.recipient_name, input.wish, sender, ogBlob, now, now)
        .run();
      return {
        id: candidate,
        recipient_name: input.recipient_name,
        wish: input.wish,
        sender_name: sender,
        created_at: now,
        updated_at: now,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("UNIQUE")) continue;
      throw err;
    }
  }

  throw new Error("ไม่สามารถสุ่มรหัสการ์ดที่ไม่ซ้ำได้ กรุณาลองอีกครั้ง");
}

export async function updateCard(
  db: D1Database,
  id: string,
  input: Omit<CardInput, "id">
): Promise<CardRecord | null> {
  if (!isValidCardId(id)) return null;
  const now = Math.floor(Date.now() / 1000);
  const sender = input.sender_name ?? "";

  const res = input.og_image
    ? await db
        .prepare(
          "UPDATE cards SET recipient_name = ?, wish = ?, sender_name = ?, og_image = ?, updated_at = ? WHERE id = ?"
        )
        .bind(input.recipient_name, input.wish, sender, input.og_image, now, id)
        .run()
    : await db
        .prepare(
          "UPDATE cards SET recipient_name = ?, wish = ?, sender_name = ?, updated_at = ? WHERE id = ?"
        )
        .bind(input.recipient_name, input.wish, sender, now, id)
        .run();

  if (!res.meta.changes) return null;
  return getCardById(db, id);
}

export async function deleteCard(db: D1Database, id: string): Promise<boolean> {
  if (!isValidCardId(id)) return false;
  const res = await db.prepare("DELETE FROM cards WHERE id = ?").bind(id).run();
  return (res.meta.changes ?? 0) > 0;
}

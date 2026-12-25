export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSWORD?: string;
}

export interface CardRecord {
  id: string;
  recipient_name: string;
  wish: string;
  sender_name: string;
  created_at: number;
  updated_at: number;
}

export interface CardInput {
  id?: string;
  recipient_name: string;
  wish: string;
  sender_name?: string;
  og_image?: Uint8Array | null;
}

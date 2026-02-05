import { openDB, type DBSchema } from "idb";
import { nanoid } from "nanoid";
import type { Customer, Reminder, TagId, ListOptions } from "../domain/models";
import type { CustomerRepo, ReminderRepo } from "./repos";

type DBTag = { id: TagId; label: string };

interface AppDB extends DBSchema {
  customers: {
    key: string;
    value: Customer;
    indexes: { "by_phone": string; "by_updatedAt": string };
  };
  reminders: {
    key: string;
    value: Reminder;
    indexes: { "by_customer": string; "by_remindAt": string };
  };
  tags: {
    key: TagId;
    value: DBTag;
  };
  meta: {
    key: string;
    value: { key: string; value: string };
  };
}

const DB_NAME = "customer_memo_db";
const DB_VERSION = 1;

export const TAGS: DBTag[] = [
  { id: "price", label: "가격" },
  { id: "fuel", label: "연비" },
  { id: "design", label: "디자인" },
  { id: "family", label: "가족 반대" },
  { id: "timing", label: "타이밍" },
  { id: "other", label: "기타" },
];

function nowIso() {
  return new Date().toISOString();
}

export function normalizePhone(input: string) {
  // keep digits only
  return (input || "").replace(/\D/g, "");
}

export async function getDb() {
  const db = await openDB<AppDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const c = db.createObjectStore("customers", { keyPath: "id" });
      c.createIndex("by_phone", "phone");
      c.createIndex("by_updatedAt", "updatedAt");

      const r = db.createObjectStore("reminders", { keyPath: "id" });
      r.createIndex("by_customer", "customerId");
      r.createIndex("by_remindAt", "remindAt");


      const t = db.createObjectStore("tags", { keyPath: "id" });
      for (const tag of TAGS) t.put(tag);

      db.createObjectStore("meta", { keyPath: "key" });
    },
  });

  return db;
}

function matchesQuery(c: Customer, q: string) {
  const hay = [
    c.name ?? "",
    c.phone ?? "",
    c.oneLine ?? "",
    c.memo ?? "",
    c.carInterest ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(q.toLowerCase());
}

export function createIndexedDbRepos(): { customers: CustomerRepo; reminders: ReminderRepo } {
  const customers: CustomerRepo = {
    async list(opts?: ListOptions) {
      const db = await getDb();
      const all = await db.getAll("customers");
      const live = all.filter((c) => !c.deletedAt);

      let res = live;

      if (opts?.tagId) res = res.filter((c) => c.tagIds.includes(opts.tagId!));
      if (opts?.query && opts.query.trim()) res = res.filter((c) => matchesQuery(c, opts.query!.trim()));

      // default sort: updated desc
      res.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
      return res;
    },

    async get(id: string) {
      const db = await getDb();
      const c = await db.get("customers", id);
      if (!c || c.deletedAt) return null;
      return c;
    },

    async create(input) {
      const db = await getDb();
      const phone = normalizePhone(input.phone);
      if (!phone) throw new Error("전화번호가 필요합니다.");
      if (!input.oneLine?.trim()) throw new Error("한 줄 요약이 필요합니다.");

      const ts = nowIso();
      const c: Customer = {
        id: nanoid(),
        phone,
        oneLine: input.oneLine.trim(),
        name: input.name?.trim() || undefined,
        carInterest: input.carInterest?.trim() || undefined,
        memo: input.memo?.trim() || undefined,
        tagIds: input.tagIds ?? [],
        createdAt: ts,
        updatedAt: ts,
      };

      await db.put("customers", c);
      return c;
    },

    async update(id, patch) {
      const db = await getDb();
      const cur = await db.get("customers", id);
      if (!cur || cur.deletedAt) throw new Error("고객을 찾을 수 없습니다.");

      const next: Customer = {
        ...cur,
        ...patch,
        phone: patch.phone ? normalizePhone(patch.phone) : cur.phone,
        oneLine: patch.oneLine !== undefined ? (patch.oneLine || "").trim() : cur.oneLine,
        updatedAt: nowIso(),
      };

      if (!next.phone) throw new Error("전화번호가 비어있습니다.");
      if (!next.oneLine?.trim()) throw new Error("한 줄 요약이 비어있습니다.");

      await db.put("customers", next);
      return next;
    },

    async softDelete(id) {
      const db = await getDb();
      const cur = await db.get("customers", id);
      if (!cur || cur.deletedAt) return;
      cur.deletedAt = nowIso();
      cur.updatedAt = nowIso();
      await db.put("customers", cur);
    },
  };

  const reminders: ReminderRepo = {
    async listUpcoming(daysAhead: number) {
      const db = await getDb();
      const all = await db.getAll("reminders");
      const live = all.filter((r) => !r.deletedAt);

      const now = new Date();
      const end = new Date();
      end.setDate(end.getDate() + daysAhead);

      const res = live.filter((r) => {
        if (r.isDone) return false;
        const t = new Date(r.remindAt);
        return t >= now && t <= end;
      });

      res.sort((a, b) => (a.remindAt > b.remindAt ? 1 : -1));
      return res;
    },

    async listByCustomer(customerId: string) {
      const db = await getDb();
      const all = await db.getAll("reminders");
      const res = all
        .filter((r) => r.customerId === customerId && !r.deletedAt)
        .sort((a, b) => (a.remindAt > b.remindAt ? 1 : -1));
      return res;
    },

    async create(input) {
      const db = await getDb();
      const ts = nowIso();
      const r: Reminder = {
        id: nanoid(),
        customerId: input.customerId,
        remindAt: input.remindAt,
        note: input.note?.trim() || undefined,
        isDone: false,
        createdAt: ts,
        updatedAt: ts,
      };
      await db.put("reminders", r);
      return r;
    },

    async markDone(id: string, done: boolean) {
      const db = await getDb();
      const cur = await db.get("reminders", id);
      if (!cur || cur.deletedAt) throw new Error("리마인더를 찾을 수 없습니다.");
      cur.isDone = done;
      cur.updatedAt = nowIso();
      await db.put("reminders", cur);
      return cur;
    },

    async softDelete(id: string) {
      const db = await getDb();
      const cur = await db.get("reminders", id);
      if (!cur || cur.deletedAt) return;
      cur.deletedAt = nowIso();
      cur.updatedAt = nowIso();
      await db.put("reminders", cur);
    },
  };

  return { customers, reminders };
}

import { getDb } from "./indexeddb";
import type { Customer, Reminder } from "../domain/models";

type BackupPayload = {
  version: 1;
  exportedAt: string;
  customers: Customer[];
  reminders: Reminder[];
};

export async function exportBackup(): Promise<BackupPayload> {
  const db = await getDb();
  const customers = await db.getAll("customers");
  const reminders = await db.getAll("reminders");

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    customers,
    reminders,
  };
}

export async function importBackup(payload: BackupPayload) {
  if (!payload || payload.version !== 1) throw new Error("지원하지 않는 백업 포맷입니다.");

  const db = await getDb();

  // overwrite 방식(간단/확실)
  const tx = db.transaction(["customers", "reminders"], "readwrite");
  await Promise.all([
    tx.objectStore("customers").clear(),
    tx.objectStore("reminders").clear(),
  ]);

  for (const c of payload.customers || []) {
    await tx.objectStore("customers").put(c);
  }
  for (const r of payload.reminders || []) {
    await tx.objectStore("reminders").put(r);
  }

  await tx.done;
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

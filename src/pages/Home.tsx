import { useEffect, useState } from "react";
import type { Reminder, Customer } from "../domain/models";
import { createIndexedDbRepos } from "../data/indexeddb";

const repos = createIndexedDbRepos();

export default function Home({ goCustomer }: { goCustomer: (id: string) => void }) {
  const [items, setItems] = useState<Array<Reminder & { customer?: Customer | null }>>([]);

  async function refresh() {
    const rs = await repos.reminders.listUpcoming(7);
    const enriched = await Promise.all(
      rs.map(async (r) => ({ ...r, customer: await repos.customers.get(r.customerId) }))
    );
    setItems(enriched);
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div className="container">
      <div className="h1">오늘/7일 리마인더</div>

      {items.length === 0 ? (
        <div className="card card-pad">
          <div className="muted">예정된 리마인더가 없습니다.</div>
        </div>
      ) : (
        <div className="card-grid">
          {items.map((r) => (
            <div key={r.id} className="card card-pad item">
              <div className="item-title">
                <div className="small">{new Date(r.remindAt).toLocaleString()}</div>
                <span className="badge">DUE</span>
              </div>

              <div style={{ fontWeight: 900, fontSize: 18, letterSpacing: "-0.2px" }}>
                {r.customer?.name || r.customer?.phone || "고객"}
              </div>

              <div style={{ color: "rgba(255,255,255,0.85)" }}>{r.note || "리마인더"}</div>

              <div className="row" style={{ marginTop: 8 }}>
                <button
                  className="btn primary"
                  onClick={async () => {
                    await repos.reminders.markDone(r.id, true);
                    await refresh();
                  }}
                >
                  완료
                </button>
                <button className="btn" onClick={() => goCustomer(r.customerId)}>
                  고객 보기
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

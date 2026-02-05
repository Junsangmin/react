import { useEffect, useMemo, useState, useRef } from "react";
import { createIndexedDbRepos } from "../data/indexeddb";
import type { Customer, TagId } from "../domain/models";
import { ALL_TAGS, TAG_LABEL } from "../ui/tags";
import { ContactsPlugin } from "../plugins/contacts";

const repos = createIndexedDbRepos();

export default function Customers({
  goCustomer,
  goNew,
}: {
  goCustomer: (id: string) => void;
  goNew: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<TagId | "">("");
  const [rows, setRows] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  async function refresh() {
    const data = await repos.customers.list({ query, tagId: tag || undefined });
    setRows(data);
  }

  async function importPhoneContacts() {
    setImporting(true);
    try {
      const result = await ContactsPlugin.readPhoneContacts();
      console.log(`Read ${result.count} phone contacts from device`);

      // Get existing customers
      const existingCustomers = await repos.customers.list();
      const existingPhones = new Set(existingCustomers.map(c => c.phone.replace(/\D/g, "")));

      // Import ALL new contacts (not already in IndexedDB)
      let imported = 0;
      const allContacts = result.contacts;

      console.log(`Processing ${allContacts.length} contacts...`);

      for (const contact of allContacts) {
        const normalizedPhone = contact.phone.replace(/\D/g, "");
        if (normalizedPhone && !existingPhones.has(normalizedPhone)) {
          const customer: Customer = {
            id: `contact-${contact.id}-${Date.now()}-${imported}`,
            name: contact.name || "이름 없음",
            phone: contact.phone,
            oneLine: "(메모 없음)",
            memo: "",
            carInterest: "",
            tagIds: [],
            lastContactAt: undefined,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await repos.customers.create(customer);
          imported++;
        }
      }

      console.log(`Imported ${imported} contacts out of ${allContacts.length} total`);
      alert(`✓ ${imported}개의 새 연락처를 가져왔습니다!`);

      // Refresh data first
      await refresh();

      // Scroll to top after data is loaded
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (containerRef.current) {
          containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch (error) {
      console.error("Failed to import phone contacts:", error);
      alert("연락처 가져오기에 실패했습니다: " + (error as Error).message);
    } finally {
      setImporting(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    refresh().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, tag]);

  const tagChips = useMemo(() => ALL_TAGS, []);

  return (
    <div className="container" ref={containerRef}>
      <div className="h1">고객</div>

      <div className="card card-pad" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button
            className="btn wide"
            onClick={importPhoneContacts}
            disabled={importing}
          >
            {importing ? "가져오는 중..." : "📱 연락처 가져오기"}
          </button>
          <button className="btn primary wide" onClick={goNew}>+ 추가</button>
        </div>

        <div className="divider" />
        <div className="field">
          <div className="label">검색</div>
          <input
            className="input"
            placeholder="이름/번호/요약/메모"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="divider" />

        <div className="label">태그 필터</div>
        <div className="chips" style={{ marginTop: 8 }}>
          <button className={`chip ${tag === "" ? "active" : ""}`} onClick={() => setTag("")}>
            전체
          </button>
          {tagChips.map((t) => (
            <button
              key={t}
              className={`chip ${tag === t ? "active" : ""}`}
              onClick={() => setTag(t)}
            >
              {TAG_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card card-pad">
          <div className="muted">로딩 중...</div>
        </div>
      ) : rows.length === 0 ? (
        <div className="card card-pad">
          <div className="muted">
            연락처가 없습니다. "연락처 가져오기" 버튼으로 핸드폰 연락처를 가져오거나 "+ 추가"로 직접 등록하세요.
          </div>
        </div>
      ) : (
        <div className="card-grid">
          {rows.map((c) => (
            <div key={c.id} className="card card-pad item" onClick={() => goCustomer(c.id)}>
              <div className="item-title">
                <div style={{ fontWeight: 900, fontSize: 18 }}>
                  {c.name || c.phone}
                </div>
                <span className="badge">최근 수정</span>
              </div>

              <div style={{ color: "rgba(255,255,255,0.88)", fontWeight: 800 }}>
                {c.oneLine}
              </div>

              {c.tagIds.length > 0 && (
                <div className="chips">
                  {c.tagIds.map((t) => (
                    <span key={t} className="badge">{TAG_LABEL[t]}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

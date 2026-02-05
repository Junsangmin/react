import { useState } from "react";
import { createIndexedDbRepos, normalizePhone } from "../data/indexeddb";
import type { TagId } from "../domain/models";
import { ALL_TAGS, TAG_LABEL } from "../ui/tags";

const repos = createIndexedDbRepos();

export default function CustomerNew({ onCreated, onCancel }: { onCreated: (id: string) => void; onCancel: () => void }) {
  const [phone, setPhone] = useState("");
  const [oneLine, setOneLine] = useState("");
  const [name, setName] = useState("");
  const [carInterest, setCarInterest] = useState("");
  const [memo, setMemo] = useState("");
  const [tagIds, setTagIds] = useState<TagId[]>([]);
  const [err, setErr] = useState<string>("");

  function toggleTag(t: TagId) {
    setTagIds((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  return (
    <div className="container">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="h1" style={{ marginBottom: 0 }}>고객 추가</div>
        <button className="btn ghost" onClick={onCancel} type="button">닫기</button>
      </div>

      {err && (
        <div className="card card-pad" style={{ borderColor: "rgba(239,68,68,0.35)", background: "rgba(239,68,68,0.10)" }}>
          <div style={{ fontWeight: 900 }}>저장 실패</div>
          <div className="muted" style={{ marginTop: 6 }}>{err}</div>
        </div>
      )}

      <div style={{ height: 12 }} />

      <div className="card card-pad card-grid">
        <div className="field">
          <div className="label">전화번호 (필수)</div>
          <input
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => setPhone(normalizePhone(phone))}
            placeholder="01012345678"
          />
        </div>

        <div className="field">
          <div className="label">한 줄 요약 (필수)</div>
          <input
            className="input"
            value={oneLine}
            onChange={(e) => setOneLine(e.target.value)}
            placeholder="연비 얘기부터 하면 반응 좋음"
          />
        </div>

        <details>
          <summary>추가 정보(선택)</summary>
          <div className="card-grid" style={{ marginTop: 12 }}>
            <div className="field">
              <div className="label">이름</div>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="field">
              <div className="label">관심차종</div>
              <input className="input" value={carInterest} onChange={(e) => setCarInterest(e.target.value)} />
            </div>

            <div className="field">
              <div className="label">메모</div>
              <textarea className="textarea" value={memo} onChange={(e) => setMemo(e.target.value)} />
            </div>

            <div className="field">
              <div className="label">태그</div>
              <div className="chips">
                {ALL_TAGS.map((t) => (
                  <button key={t} className={`chip ${tagIds.includes(t) ? "active" : ""}`} onClick={() => toggleTag(t)} type="button">
                    {TAG_LABEL[t]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </details>

        <button
          className="btn primary wide"
          onClick={async () => {
            try {
              setErr("");
              const c = await repos.customers.create({
                phone,
                oneLine,
                name,
                carInterest,
                memo,
                tagIds,
              });
              onCreated(c.id);
            } catch (e: any) {
              setErr(e?.message || "저장 실패");
            }
          }}
          type="button"
        >
          저장하고 상세로
        </button>
      </div>
    </div>
  );
}

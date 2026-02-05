import { useEffect, useMemo, useState } from "react";
import { createIndexedDbRepos, normalizePhone } from "../data/indexeddb";
import type { Customer, Reminder, TagId } from "../domain/models";
import { ALL_TAGS, TAG_LABEL } from "../ui/tags";

const repos = createIndexedDbRepos();

function toLocalDateTimeInputValue(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  // datetime-local expects "YYYY-MM-DDTHH:mm"
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export default function CustomerDetail({
  id,
  goBack,
}: {
  id: string;
  goBack: () => void;
}) {
  const [c, setC] = useState<Customer | null>(null);
  const [rs, setRs] = useState<Reminder[]>([]);
  const [err, setErr] = useState<string>("");

  // reminder create
  const [newDate, setNewDate] = useState("");
  const [newNote, setNewNote] = useState("");

  const telHref = useMemo(() => (c ? `tel:${c.phone}` : "#"), [c]);
  const smsHref = useMemo(() => (c ? `sms:${c.phone}` : "#"), [c]);

  async function refresh() {
    const customer = await repos.customers.get(id);
    setC(customer);
    const reminders = await repos.reminders.listByCustomer(id);
    setRs(reminders);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function toggleTag(t: TagId) {
    if (!c) return;
    const next = c.tagIds.includes(t)
      ? c.tagIds.filter((x) => x !== t)
      : [...c.tagIds, t];
    setC({ ...c, tagIds: next });
  }

  if (!c) {
    return (
      <div className="container">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <button className="btn" onClick={goBack}>←</button>
          <div className="h1" style={{ marginBottom: 0 }}>고객 상세</div>
          <div style={{ width: 54 }} />
        </div>
        <div style={{ height: 12 }} />
        <div className="card card-pad">
          <div className="muted">불러오는 중…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Header row */}
      <div className="row" style={{ justifyContent: "space-between" }}>
        <button className="btn" onClick={goBack}>←</button>
        <div className="h1" style={{ marginBottom: 0 }}>고객 상세</div>
        <button
          className="btn danger"
          type="button"
          onClick={async () => {
            const ok = confirm("이 고객을 삭제할까요? (복구 불가)");
            if (!ok) return;
            await repos.customers.softDelete(c.id);
            goBack();
          }}
        >
          삭제
        </button>
      </div>

      {err && (
        <div style={{ height: 12 }} />
      )}

      {err && (
        <div
          className="card card-pad"
          style={{
            borderColor: "rgba(239,68,68,0.35)",
            background: "rgba(239,68,68,0.10)",
          }}
        >
          <div style={{ fontWeight: 900 }}>에러</div>
          <div className="muted" style={{ marginTop: 6 }}>{err}</div>
        </div>
      )}

      <div style={{ height: 12 }} />

      {/* 핵심 카드: 한 줄 요약 + 연락 */}
      <div className="card card-pad card-grid">
        <div className="small">
          {c.name ? `${c.name} · ${c.phone}` : c.phone}
        </div>

        <div className="field">
          <div className="label">이 고객에게 통하는 포인트 (한 줄 요약)</div>
          <input
            className="input"
            value={c.oneLine}
            onChange={(e) => setC({ ...c, oneLine: e.target.value })}
            placeholder="연비 얘기부터 하면 반응 좋음"
          />
        </div>

        <div className="row">
          <a href={telHref} style={{ flex: 1 }}>
            <button className="btn primary wide" type="button">📞 전화</button>
          </a>
          <a href={smsHref} style={{ flex: 1 }}>
            <button className="btn wide" type="button">💬 문자</button>
          </a>
        </div>

        <div className="row">
          <button
            className="btn primary"
            type="button"
            onClick={async () => {
              try {
                setErr("");
                await repos.customers.update(c.id, {
                  ...c,
                  phone: normalizePhone(c.phone),
                });
                await refresh();
              } catch (e: any) {
                setErr(e?.message || "저장 실패");
              }
            }}
          >
            저장
          </button>

          <button
            className="btn"
            type="button"
            onClick={() => {
              // quick normalize
              setC({ ...c, phone: normalizePhone(c.phone) });
            }}
          >
            번호 정리
          </button>
        </div>
      </div>

      <div style={{ height: 12 }} />

      {/* 상세 정보 카드 */}
      <div className="card card-pad card-grid">
        <div className="h2">상세 메모</div>

        <div className="field">
          <div className="label">전화번호</div>
          <input
            className="input"
            value={c.phone}
            onChange={(e) => setC({ ...c, phone: e.target.value })}
            onBlur={() => setC({ ...c, phone: normalizePhone(c.phone) })}
            placeholder="01012345678"
          />
        </div>

        <div className="field">
          <div className="label">이름</div>
          <input
            className="input"
            value={c.name || ""}
            onChange={(e) => setC({ ...c, name: e.target.value || undefined })}
            placeholder="홍길동"
          />
        </div>

        <div className="field">
          <div className="label">관심차종</div>
          <input
            className="input"
            value={c.carInterest || ""}
            onChange={(e) => setC({ ...c, carInterest: e.target.value || undefined })}
            placeholder="토레스 / 렉스턴 / …"
          />
        </div>

        <div className="field">
          <div className="label">자유 메모</div>
          <textarea
            className="textarea"
            value={c.memo || ""}
            onChange={(e) => setC({ ...c, memo: e.target.value || undefined })}
            placeholder="아들이 군대 가기 전 차 필요 / 와이프가 디자인 싫어함 / …"
          />
        </div>

        <div className="field">
          <div className="label">결정 지연 이유(태그)</div>
          <div className="chips">
            {ALL_TAGS.map((t) => (
              <button
                key={t}
                className={`chip ${c.tagIds.includes(t) ? "active" : ""}`}
                type="button"
                onClick={() => toggleTag(t)}
              >
                {TAG_LABEL[t]}
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <button
            className="btn primary wide"
            type="button"
            onClick={async () => {
              try {
                setErr("");
                await repos.customers.update(c.id, {
                  ...c,
                  phone: normalizePhone(c.phone),
                });
                await refresh();
              } catch (e: any) {
                setErr(e?.message || "저장 실패");
              }
            }}
          >
            변경사항 저장
          </button>
        </div>
      </div>

      <div style={{ height: 12 }} />

      {/* 리마인더 카드 */}
      <div className="card card-pad card-grid">
        <div className="h2">리마인더</div>

        <div className="field">
          <div className="label">날짜/시간</div>
          <input
            className="input"
            type="datetime-local"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
          />
        </div>

        <div className="field">
          <div className="label">메모</div>
          <input
            className="input"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="2주 뒤 연락 / 프로모션 바뀌면 안내"
          />
        </div>

        <div className="row">
          <button
            className="btn primary wide"
            type="button"
            onClick={async () => {
              try {
                setErr("");
                if (!newDate) throw new Error("리마인더 날짜/시간이 필요합니다.");
                const iso = new Date(newDate).toISOString();
                await repos.reminders.create({
                  customerId: c.id,
                  remindAt: iso,
                  note: newNote,
                });
                setNewDate("");
                setNewNote("");
                await refresh();
              } catch (e: any) {
                setErr(e?.message || "리마인더 추가 실패");
              }
            }}
          >
            + 리마인더 추가
          </button>

          <button
            className="btn"
            type="button"
            onClick={() => {
              // quick presets
              const d = new Date();
              d.setDate(d.getDate() + 14);
              setNewDate(toLocalDateTimeInputValue(d.toISOString()));
              setNewNote("2주 뒤 연락");
            }}
          >
            2주 뒤 프리셋
          </button>
        </div>

        <div className="divider" />

        {rs.length === 0 ? (
          <div className="muted">리마인더가 없습니다.</div>
        ) : (
          <div className="card-grid">
            {rs.map((r) => (
              <div key={r.id} className="card card-pad" style={{ boxShadow: "none" }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <div className="small">{new Date(r.remindAt).toLocaleString()}</div>
                  <span className="badge">{r.isDone ? "DONE" : "TODO"}</span>
                </div>

                <div style={{ marginTop: 8, fontWeight: 900 }}>
                  {r.note || "리마인더"}
                </div>

                <div className="row" style={{ marginTop: 10 }}>
                  <button
                    className={`btn ${r.isDone ? "" : "primary"}`}
                    type="button"
                    onClick={async () => {
                      await repos.reminders.markDone(r.id, !r.isDone);
                      await refresh();
                    }}
                  >
                    {r.isDone ? "미완료로" : "완료"}
                  </button>

                  <button
                    className="btn danger"
                    type="button"
                    onClick={async () => {
                      const ok = confirm("이 리마인더를 삭제할까요?");
                      if (!ok) return;
                      await repos.reminders.softDelete(r.id);
                      await refresh();
                    }}
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

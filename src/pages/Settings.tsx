import { useRef, useState } from "react";
import { downloadJson, exportBackup, importBackup } from "../data/backup";

export default function Settings({ goPermissions }: { goPermissions?: () => void }) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [msg, setMsg] = useState<string>("");

  async function onExport() {
    setMsg("");
    const payload = await exportBackup();
    const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadJson(`customer-memo-backup-${ts}.json`, payload);
    setMsg("백업 파일을 저장했습니다. (다운로드)");
  }

  async function onImport(file: File) {
    setMsg("");
    const text = await file.text();
    const payload = JSON.parse(text);
    await importBackup(payload);
    setMsg("복원이 완료되었습니다. (앱을 계속 사용하면 됩니다)");
  }

  return (
    <div className="container">
      <div className="h1">설정</div>

      {msg && (
        <div className="card card-pad" style={{ borderColor: "rgba(34,197,94,0.35)", background: "rgba(34,197,94,0.10)" }}>
          <div style={{ fontWeight: 900 }}>완료</div>
          <div className="muted" style={{ marginTop: 6 }}>{msg}</div>
        </div>
      )}

      <div style={{ height: 12 }} />

      <div className="card card-pad card-grid">
        <div className="h2">백업 / 복구</div>
        <div className="muted">
          폰을 바꾸거나, 실수로 앱을 삭제하는 상황에 대비해서
          주기적으로 백업 파일을 저장해두는 걸 추천합니다.
        </div>

        <div className="row">
          <button className="btn primary" type="button" onClick={onExport}>
            ⬇️ 백업 파일 내보내기
          </button>

          <button
            className="btn"
            type="button"
            onClick={() => fileRef.current?.click()}
          >
            ⬆️ 백업 파일로 복구
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await onImport(f);
              } catch (err: any) {
                setMsg(err?.message || "복구 실패: 파일 포맷을 확인하세요.");
              } finally {
                e.currentTarget.value = "";
              }
            }}
          />
        </div>
      </div>

      <div style={{ height: 12 }} />

      <div className="card card-pad card-grid">
        <div className="h2">전화 오버레이 권한</div>
        <div className="muted">
          전화가 올 때 고객 정보를 전화앱 위에 표시하려면 권한 설정이 필요합니다.
        </div>

        {goPermissions && (
          <button className="btn primary" type="button" onClick={goPermissions}>
            🔐 권한 설정 마법사
          </button>
        )}
      </div>

      <div style={{ height: 12 }} />

      <div className="card card-pad card-grid">
        <div className="h2">앱 정보</div>
        <div className="muted">
          고객별 “상황/감정/타이밍” 메모를 빠르게 누적하고,
          리마인더로 다음 액션을 놓치지 않게 돕는 개인용 영업 도구입니다.
        </div>

        <div className="row">
          <span className="badge">Local-first</span>
          <span className="badge">No server</span>
          <span className="badge">IndexedDB</span>
          <span className="badge">Capacitor</span>
        </div>
      </div>
    </div>
  );
}

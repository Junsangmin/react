import { useState, useEffect } from "react";
import { ContactsPlugin, PermissionsPlugin } from "../plugins/contacts";
import { createIndexedDbRepos } from "../data/indexeddb";

const repos = createIndexedDbRepos();

export default function PermissionsWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(1);
  const [permissions, setPermissions] = useState({
    contacts: false,
    overlay: false,
    callScreening: false,
    batteryOptimization: false,
    allGranted: false,
  });
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ success: boolean; count: number } | null>(null);

  useEffect(() => {
    checkPermissions();
  }, []);

  async function checkPermissions() {
    try {
      const status = await PermissionsPlugin.checkPermissions();
      setPermissions(status);
      console.log("Permission status:", status);
    } catch (error) {
      console.error("Failed to check permissions:", error);
    }
  }

  async function requestContacts() {
    try {
      await PermissionsPlugin.requestContactsPermission();
      await checkPermissions();
      setStep(2);
    } catch (error) {
      console.error("Failed to request contacts permission:", error);
      alert("연락처 권한 설정에 실패했습니다. 설정에서 수동으로 허용해주세요.");
    }
  }

  async function requestOverlay() {
    try {
      await PermissionsPlugin.requestOverlayPermission();
      await checkPermissions();
      setStep(3);
    } catch (error) {
      console.error("Failed to request overlay permission:", error);
      alert("오버레이 권한 설정에 실패했습니다. 설정에서 수동으로 허용해주세요.");
    }
  }

  async function requestCallScreening() {
    try {
      await PermissionsPlugin.requestCallScreeningRole();
      await checkPermissions();
      setStep(4);
    } catch (error) {
      console.error("Failed to request call screening role:", error);
      alert("통화 스크리닝 역할 설정에 실패했습니다. 설정에서 수동으로 허용해주세요.");
    }
  }

  async function requestBattery() {
    try {
      await PermissionsPlugin.requestBatteryOptimization();
      await checkPermissions();
      setStep(5);
    } catch (error) {
      console.error("Failed to request battery optimization:", error);
      // Not critical, so just proceed
      setStep(5);
    }
  }

  async function syncContacts() {
    setSyncing(true);
    try {
      const customers = await repos.customers.list();
      console.log(`Syncing ${customers.length} customers to native DB...`);

      const result = await ContactsPlugin.syncContacts({ customers });
      setSyncResult(result);

      console.log("Sync result:", result);
      alert(`✓ ${result.count}명의 고객 정보가 동기화되었습니다!`);

      // Check if all done
      await checkPermissions();
    } catch (error) {
      console.error("Failed to sync contacts:", error);
      alert("연락처 동기화에 실패했습니다: " + (error as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 600, margin: "0 auto" }}>
      <div className="h1">권한 설정 마법사</div>

      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <p style={{ fontSize: 14, color: "rgba(255,255,255,0.8)", marginBottom: 0 }}>
          전화 수신 시 고객 정보를 표시하려면 다음 권한이 필요합니다.
        </p>
      </div>

      {/* Step 1: Read Contacts Permission */}
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: step >= 1 ? "#10B981" : "#6B7280",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "bold",
            }}
          >
            {permissions.contacts ? "✓" : "1"}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>연락처 접근</div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
              핸드폰에 저장된 연락처를 가져옵니다
            </div>
          </div>
        </div>
        {!permissions.contacts && step === 1 && (
          <button
            className="btn primary"
            onClick={requestContacts}
            style={{ marginTop: 12, width: "100%" }}
          >
            권한 요청
          </button>
        )}
        {permissions.contacts && (
          <div style={{ marginTop: 8, color: "#10B981", fontSize: 13 }}>✓ 허용됨</div>
        )}
      </div>

      {/* Step 2: Overlay Permission */}
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: step >= 2 ? "#10B981" : "#6B7280",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "bold",
            }}
          >
            {permissions.overlay ? "✓" : "2"}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>다른 앱 위에 표시</div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
              전화앱 위에 고객 정보 카드를 표시합니다
            </div>
          </div>
        </div>
        {!permissions.overlay && step === 2 && (
          <button
            className="btn primary"
            onClick={requestOverlay}
            style={{ marginTop: 12, width: "100%" }}
          >
            설정 열기
          </button>
        )}
        {permissions.overlay && (
          <div style={{ marginTop: 8, color: "#10B981", fontSize: 13 }}>✓ 허용됨</div>
        )}
      </div>

      {/* Step 3: Call Screening Role */}
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: step >= 3 ? "#10B981" : "#6B7280",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "bold",
            }}
          >
            {permissions.callScreening ? "✓" : "3"}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>통화 스크리닝 앱</div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
              수신 전화를 감지하여 고객 정보를 조회합니다
            </div>
          </div>
        </div>
        {!permissions.callScreening && step === 3 && (
          <button
            className="btn primary"
            onClick={requestCallScreening}
            style={{ marginTop: 12, width: "100%" }}
          >
            역할 요청
          </button>
        )}
        {permissions.callScreening && (
          <div style={{ marginTop: 8, color: "#10B981", fontSize: 13 }}>✓ 허용됨</div>
        )}
      </div>

      {/* Step 4: Battery Optimization (optional) */}
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: step >= 4 ? "#10B981" : "#6B7280",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "bold",
            }}
          >
            {permissions.batteryOptimization ? "✓" : "4"}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>
              배터리 최적화 제외 (권장)
            </div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
              백그라운드에서 안정적으로 동작합니다
            </div>
          </div>
        </div>
        {!permissions.batteryOptimization && step === 4 && (
          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <button className="btn primary" onClick={requestBattery} style={{ flex: 1 }}>
              설정 열기
            </button>
            <button className="btn" onClick={() => setStep(5)} style={{ flex: 1 }}>
              건너뛰기
            </button>
          </div>
        )}
        {permissions.batteryOptimization && (
          <div style={{ marginTop: 8, color: "#10B981", fontSize: 13 }}>✓ 제외됨</div>
        )}
      </div>

      {/* Step 5: Sync Contacts */}
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: step >= 5 ? "#10B981" : "#6B7280",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "bold",
            }}
          >
            {syncResult ? "✓" : "5"}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>연락처 동기화</div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
              고객 정보를 네이티브 DB에 저장합니다
            </div>
          </div>
        </div>
        {step === 5 && !syncResult && (
          <button
            className="btn primary"
            onClick={syncContacts}
            disabled={syncing}
            style={{ marginTop: 12, width: "100%" }}
          >
            {syncing ? "동기화 중..." : "지금 동기화"}
          </button>
        )}
        {syncResult && (
          <div style={{ marginTop: 8, color: "#10B981", fontSize: 13 }}>
            ✓ {syncResult.count}명 동기화됨
          </div>
        )}
      </div>

      {/* Summary and Complete */}
      {permissions.allGranted && syncResult && (
        <div className="card card-pad" style={{ background: "#10B981" }}>
          <div style={{ fontSize: 16, fontWeight: "bold", marginBottom: 8 }}>
            ✓ 모든 설정이 완료되었습니다!
          </div>
          <div style={{ fontSize: 13, marginBottom: 12, opacity: 0.9 }}>
            이제 전화가 오면 고객 정보가 자동으로 표시됩니다.
          </div>
          <button className="btn" onClick={onComplete} style={{ width: "100%" }}>
            시작하기
          </button>
        </div>
      )}

      {/* Manual permission check button */}
      <button
        className="btn"
        onClick={checkPermissions}
        style={{ width: "100%", marginTop: 8, opacity: 0.7 }}
      >
        🔄 권한 상태 새로고침
      </button>
    </div>
  );
}

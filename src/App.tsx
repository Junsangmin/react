import { useState, useEffect } from "react";
import { App as CapApp } from "@capacitor/app";
import Home from "./pages/Home";
import Customers from "./pages/Customers";
import CustomerDetail from "./pages/CustomerDetail";
import CustomerNew from "./pages/CustomerNew";
import Settings from "./pages/Settings";
import PermissionsWizard from "./pages/PermissionsWizard";

type Page =
  | { name: "home" }
  | { name: "customers" }
  | { name: "new" }
  | { name: "detail"; id: string }
  | { name: "settings" }
  | { name: "permissions" };

export default function App() {
  const [page, setPage] = useState<Page>({ name: "home" });

  // Handle Android back button
  useEffect(() => {
    let backListener: any;

    CapApp.addListener("backButton", () => {
      // Handle back navigation
      if (page.name === "detail" || page.name === "new") {
        setPage({ name: "customers" });
      } else if (page.name === "permissions") {
        setPage({ name: "settings" });
      } else if (page.name === "customers" || page.name === "settings") {
        setPage({ name: "home" });
      } else if (page.name === "home") {
        // On home page, exit app
        CapApp.exitApp();
      }
    }).then((listener) => {
      backListener = listener;
    });

    return () => {
      if (backListener) {
        backListener.remove();
      }
    };
  }, [page]);

  const tab =
    page.name === "home" ? "home" :
    page.name === "settings" ? "settings" :
    "customers";

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header className="appbar">
        <div className="appbar-inner">
          <div className="brand" onClick={() => setPage({ name: "home" })} style={{ cursor: "pointer" }}>
            <div className="logo" />
            <div className="brand-title">
              <div className="t">고객 맥락 메모</div>
              <div className="s">아빠 전용 영업 브레인</div>
            </div>
          </div>

          {/* Right actions */}
          <div className="row" style={{ gap: 10 }}>
            {page.name === "detail" && (
              <button className="btn" onClick={() => setPage({ name: "customers" })}>
                목록
              </button>
            )}

            {/* Settings shortcut */}
            {page.name !== "settings" && (
              <button className="btn" onClick={() => setPage({ name: "settings" })} title="설정">
                ⚙️
              </button>
            )}
          </div>
        </div>
      </header>

      {/* pages */}
      {page.name === "home" && (
        <Home goCustomer={(id) => setPage({ name: "detail", id })} />
      )}

      {page.name === "customers" && (
        <Customers
          goCustomer={(id) => setPage({ name: "detail", id })}
          goNew={() => setPage({ name: "new" })}
        />
      )}

      {page.name === "new" && (
        <CustomerNew
          onCreated={(id) => setPage({ name: "detail", id })}
          onCancel={() => setPage({ name: "customers" })}
        />
      )}

      {page.name === "detail" && (
        <CustomerDetail id={page.id} goBack={() => setPage({ name: "customers" })} />
      )}

      {page.name === "settings" && (
        <Settings goPermissions={() => setPage({ name: "permissions" })} />
      )}

      {page.name === "permissions" && (
        <PermissionsWizard onComplete={() => setPage({ name: "home" })} />
      )}

      {/* bottom tabs */}
      <nav className="tabbar">
        <div className="tabbar-inner" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
          <button className={`tab ${tab === "home" ? "active" : ""}`} onClick={() => setPage({ name: "home" })}>
            ⏰ 리마인더
          </button>
          <button className={`tab ${tab === "customers" ? "active" : ""}`} onClick={() => setPage({ name: "customers" })}>
            👤 고객
          </button>
          <button className={`tab ${tab === "settings" ? "active" : ""}`} onClick={() => setPage({ name: "settings" })}>
            ⚙️ 설정
          </button>
        </div>
      </nav>
    </div>
  );
}

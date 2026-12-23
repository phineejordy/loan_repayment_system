import { useEffect, useMemo, useState } from "react";
import EditableLoanTable from "../components/EditableLoanTable";

const STORAGE_KEY_RECORDS = "salcra_shared_loan_records_v1";
const STORAGE_KEY_REDIRECT = "salcra_pending_redirect";

function decodeSharedRecords() {
  try {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get("data");
    if (!encoded) return null;

    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const jsonStr = decodeURIComponent(escape(atob(padded)));
    const parsed = JSON.parse(jsonStr);

    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    return parsed.map((item, idx) => {
      if (item.code || item.title) return item;
      const statusMap = { P: "Paid", O: "Overdue", U: "Unpaid" };
      return {
        id: item.id || `shared_${idx + 1}`,
        code: item.c || `SALCRA/2026/00${idx + 1}`,
        title: item.t || "Shared Project",
        year: String(item.y || "2026"),
        unit: item.u === "S" ? "State Government" : "Federal Government",
        budget: Number(item.b) || 0,
        repaid: Number(item.p) || 0,
        status: statusMap[item.s] || item.s || "Unpaid",
        yearCompleted: item.d || "31/12/2028",
        treasuryBillNo: item.tb || "207030622000015",
        notes: item.nt || "",
      };
    });
  } catch {
    return null;
  }
}

function getAuthenticatedSession() {
  try {
    const savedProfile = JSON.parse(localStorage.getItem("salcra_staff_profile") || "null");
    const demoUser = (localStorage.getItem("salcra_demo_user") || "").trim();

    const hasProfile = Boolean(savedProfile && (savedProfile.email || savedProfile.fullName));
    const hasDemoUser = Boolean(demoUser);

    if (!hasProfile && !hasDemoUser) {
      return { isAuthenticated: false, user: null, role: "Data Viewer" };
    }

    const displayName =
      savedProfile?.fullName?.trim() ||
      (demoUser ? demoUser.split("@")[0] : "Data Viewer");
    const email = savedProfile?.email?.trim() || demoUser || "viewer@salcra.my";
    const agency = savedProfile?.agency?.trim() || "SALCRA";

    return {
      isAuthenticated: true,
      user: {
        displayName,
        email,
        agency,
      },
      role: "Data Viewer",
    };
  } catch {
    return { isAuthenticated: false, user: null, role: "Data Viewer" };
  }
}

export default function SharedViewPage() {
  const sharedRows = useMemo(() => decodeSharedRecords(), []);
  const [session, setSession] = useState(() => getAuthenticatedSession());

  useEffect(() => {
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl.startsWith("/view")) {
      try {
        localStorage.setItem(STORAGE_KEY_REDIRECT, currentUrl);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    const syncSession = () => setSession(getAuthenticatedSession());
    window.addEventListener("storage", syncSession);
    window.addEventListener("focus", syncSession);
    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("focus", syncSession);
    };
  }, []);

  useEffect(() => {
    if (!session.isAuthenticated) return;
    if (Array.isArray(sharedRows) && sharedRows.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(sharedRows));
      } catch {
        // ignore
      }
    }
  }, [session.isAuthenticated, sharedRows]);

  const goToAuth = (path) => {
    try {
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      localStorage.setItem(STORAGE_KEY_REDIRECT, currentUrl);
    } catch {
      // ignore
    }
    window.location.assign(path);
  };

  if (!session.isAuthenticated) {
    return (
      <div
        style={{
          maxWidth: 410,
          margin: "24px auto",
          padding: 22,
          background: "#ffffff",
          borderRadius: 20,
          border: "1px solid #e5e7eb",
          boxShadow: "0 12px 30px rgba(0,0,0,0.08)",
          fontFamily: "Inter, system-ui, sans-serif",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            margin: "0 auto 12px",
            borderRadius: 14,
            background: "#dcfce7",
            color: "#15803d",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          🔒
        </div>

        <h2 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 800, color: "#111827" }}>
          Login or Register Required
        </h2>
        <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "#4b5563", lineHeight: 1.55 }}>
          Please sign in or register an account first to view this shared SALCRA loan dashboard in{" "}
          <b>Data Viewer (Read-Only)</b> mode.
        </p>

        <div style={{ display: "grid", gap: 10 }}>
          <button
            type="button"
            onClick={() => goToAuth("/login")}
            style={{
              width: "100%",
              padding: "11px 14px",
              borderRadius: 10,
              border: "none",
              background: "#169c24",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Login to Continue
          </button>

          <button
            type="button"
            onClick={() => goToAuth("/register")}
            style={{
              width: "100%",
              padding: "11px 14px",
              borderRadius: 10,
              border: "1px solid #169c24",
              background: "#ffffff",
              color: "#15803d",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Register New Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <EditableLoanTable
      user={session.user}
      role="Data Viewer"
      forceReadOnly={true}
    />
  );
}

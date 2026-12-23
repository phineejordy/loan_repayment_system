import { useState, useRef, useMemo, useEffect } from "react";
import { Bell, CalendarDays, FileText, AlertTriangle, Layers, DollarSign, CircleCheck, TrendingUp, Home, ClipboardList, BellRing, UserRound, FileOutput } from "lucide-react";

const STORAGE_KEY_RECORDS = "salcra_shared_loan_records_v1";
const STORAGE_KEY_AVATAR = "salcra_profile_avatar";
const SALCRA_LOGO_URL =
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT_TEaVdD6R9LTQnxW39PzcBBAiS6thmkVX8DzAo3aauw&s=10";
const SALCRA_FULL_NAME = "Sarawak Land Consolidation and Rehabilitation Authority";

const DEFAULT_RECORDS = [
  {
    id: "rec_1",
    code: "104/BL/2018/001",
    yearCompleted: "09/05/2026",
    title: "Development of Community Resource Centre Kampung Seraya",
    year: "2026",
    unit: "State Government",
    treasuryBillNo: "207030622000022",
    budget: 3882072.4,
    repaid: 0,
    status: "Unpaid",
    notes: "Upcoming annual repayment schedule; verification in progress.",
  },
  {
    id: "rec_2",
    code: "02-01-104-043-5",
    yearCompleted: "14/01/2027",
    title: "Upgrade of Rural Access Road Kampung Indah",
    year: "2025",
    unit: "Federal Government",
    treasuryBillNo: "207030622000018",
    budget: 1238615.38,
    repaid: 0,
    status: "Overdue",
    notes: "Overdue by 2 months; reminder notice issued to finance unit.",
  },
  {
    id: "rec_3",
    code: "SALCRA/2002/02",
    yearCompleted: "04/01/2031",
    title: "Construction of Staff Quarters Kampung Murni",
    year: "2024",
    unit: "Federal Government",
    treasuryBillNo: "207030622000015",
    budget: 514035.02,
    repaid: 0,
    status: "Unpaid",
    notes: "Scheduled installment due within upcoming cycle.",
  },
  {
    id: "rec_4",
    code: "SALCRA/2002/03",
    yearCompleted: "01/03/2028",
    title: "Procurement of Office Equipment",
    year: "2023",
    unit: "Federal Government",
    treasuryBillNo: "207030622000011",
    budget: 2488641.5,
    repaid: 2488641.5,
    status: "Paid",
    notes: "Paid in full and verified.",
  },
  {
    id: "rec_5",
    code: "02-01-104-038-6",
    yearCompleted: "07/01/2031",
    title: "Renovation of Community Hall Kampung Jaya",
    year: "2022",
    unit: "Federal Government",
    treasuryBillNo: "207030622000009",
    budget: 2110028.35,
    repaid: 2110028.35,
    status: "Paid",
    notes: "Repayment completed.",
  },
];

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function toNumber(val) {
  const cleaned = String(val ?? "").replace(/[^0-9.-]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatRM(num) {
  return num.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getBadgeStyle(status) {
  if (status === "Paid") return { bg: "#dcfce7", fg: "#15803d" };
  if (status === "Overdue") return { bg: "#fee2e2", fg: "#b91c1c" };
  return { bg: "#fef9c3", fg: "#a16207" };
}

function SalcraBrandLogo({ size = 40, label = "" }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        marginBottom: 10,
      }}
    >
      {!imgError ? (
        <img
          src={SALCRA_LOGO_URL}
          alt={SALCRA_FULL_NAME}
          onError={() => setImgError(true)}
          style={{
            width: size,
            height: size,
            objectFit: "contain",
            borderRadius: 10,
            background: "#ffffff",
            padding: 3,
            border: "1px solid #bbf7d0",
            boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
          }}
        />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: 10,
            background: "linear-gradient(135deg, #169c24 0%, #14532d 100%)",
            border: "1.5px solid #eab308",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 900,
            fontSize: 14,
          }}
        >
          <span style={{ color: "#fde047" }}>S</span>
        </div>
      )}
      {label && (
        <div
          style={{
            fontSize: 9.5,
            fontWeight: 800,
            color: "#14532d",
            letterSpacing: 0.2,
            marginTop: 4,
            maxWidth: 320,
            lineHeight: 1.25,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
}

export default function EditableLoanTable({ user, role, onLogout, forceReadOnly = false }) {
  const savedProfile = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("salcra_staff_profile") || "null");
    } catch {
      return null;
    }
  }, []);

  const displayName =
    user?.displayName ||
    savedProfile?.fullName ||
    localStorage.getItem("salcra_demo_user")?.split("@")[0] ||
    "Bella Lee";

  const activeRole = forceReadOnly
    ? "Data Viewer"
    : savedProfile?.role || (role === "Data Viewer" ? "Data Viewer" : "Data Entry");
  const isDataViewer = forceReadOnly || activeRole === "Data Viewer";

  const [rows, setRows] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RECORDS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_RECORDS;
  });

  useEffect(() => {
    if (isDataViewer) return;
    try {
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(rows));
    } catch {
      // ignore
    }
  }, [rows, isDataViewer]);

  useEffect(() => {
    if (!isDataViewer) return;

    const syncFromStorage = () => {
      try {
        const latest = localStorage.getItem(STORAGE_KEY_RECORDS);
        if (!latest) return;
        const parsed = JSON.parse(latest);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRows((prev) => {
            const prevStr = JSON.stringify(prev);
            const nextStr = JSON.stringify(parsed);
            return prevStr === nextStr ? prev : parsed;
          });
        }
      } catch {
        // ignore
      }
    };

    const handleStorageEvent = (e) => {
      if (e.key === STORAGE_KEY_RECORDS) {
        syncFromStorage();
      }
    };

    window.addEventListener("storage", handleStorageEvent);
    window.addEventListener("focus", syncFromStorage);
    const intervalId = setInterval(syncFromStorage, 2000);

    return () => {
      window.removeEventListener("storage", handleStorageEvent);
      window.removeEventListener("focus", syncFromStorage);
      clearInterval(intervalId);
    };
  }, [isDataViewer]);

  const [profileAvatar, setProfileAvatar] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_AVATAR) || "";
    } catch {
      return "";
    }
  });

  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const [activeNav, setActiveNav] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [activeProfileSection, setActiveProfileSection] = useState(null);

  const [detailRecord, setDetailRecord] = useState(null);
  const [isEditingDetail, setIsEditingDetail] = useState(false);
  const [draftDetail, setDraftDetail] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [newForm, setNewForm] = useState({
    code: "",
    title: "",
    year: "2026",
    unit: "Federal Government",
    treasuryBillNo: "",
    budget: "",
    repaid: "0",
    status: "Unpaid",
    yearCompleted: "31/12/2028",
    notes: "",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [fundFilter, setFundFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");

  const [reminderTab, setReminderTab] = useState("All");

  const [selectedNoteId, setSelectedNoteId] = useState(DEFAULT_RECORDS[3].id);
  const [selectedBillIds, setSelectedBillIds] = useState(() => DEFAULT_RECORDS.filter((r) => r.status === "Paid").slice(0, 1).map((r) => r.id));
  const [showNotePreview, setShowNotePreview] = useState(false);
  const [showExportReport, setShowExportReport] = useState(false);
  const [reportType, setReportType] = useState("Dashboard Summary");

  const fileInputRef = useRef(null);
  const avatarInputRef = useRef(null);

  const totals = useMemo(() => {
    const totalApproved = rows.reduce((s, r) => s + toNumber(r.budget), 0);
    const totalPaid = rows.reduce((s, r) => s + toNumber(r.repaid), 0);
    const totalOutstanding = Math.max(0, totalApproved - totalPaid);

    const federalTotal = rows
      .filter((r) => String(r.unit).toLowerCase().includes("federal"))
      .reduce((s, r) => s + toNumber(r.budget), 0);
    const stateTotal = Math.max(0, totalApproved - federalTotal);

    const overdueCount = rows.filter((r) => r.status === "Overdue").length;
    const dueSoonCount = rows.filter((r) => r.status === "Unpaid").length;
    const paidCount = rows.filter((r) => r.status === "Paid").length;

    return {
      totalApproved,
      totalRepayment: totalPaid,
      totalPaid,
      totalOutstanding,
      federalTotal,
      stateTotal,
      overdueCount,
      dueSoonCount,
      paidCount,
    };
  }, [rows]);

  const yearlyBars = useMemo(() => {
    const years = ["2022", "2023", "2024", "2025", "2026"];
    const colors = ["#facc15", "#16a34a", "#10b981", "#dc2626", "#2563eb"];
    return years.map((yr, i) => ({
      year: yr,
      value: rows
        .filter((r) => String(r.year) === yr)
        .reduce((s, r) => s + toNumber(r.budget), 0),
      color: colors[i],
    }));
  }, [rows]);

  const maxYearVal = Math.max(1, ...yearlyBars.map((b) => b.value));

  const filteredRecords = useMemo(() => {
    return rows.filter((r) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        String(r.code).toLowerCase().includes(q) ||
        String(r.title).toLowerCase().includes(q);
      const matchFund = fundFilter === "All" || r.unit === fundFilter;
      const matchStatus = statusFilter === "All" || r.status === statusFilter;
      const matchYear = yearFilter === "All" || String(r.year) === yearFilter;
      return matchSearch && matchFund && matchStatus && matchYear;
    });
  }, [rows, searchQuery, fundFilter, statusFilter, yearFilter]);

  const filteredReminders = useMemo(() => {
    if (reminderTab === "Overdue") {
      return rows.filter((r) => r.status === "Overdue");
    }
    if (reminderTab === "Upcoming") {
      return rows.filter((r) => r.status === "Unpaid");
    }
    return rows;
  }, [rows, reminderTab]);

  const paidNoteRecords = useMemo(
    () => rows.filter((r) => String(r.status).toLowerCase() === "paid"),
    [rows]
  );

  const selectedNoteRecords = useMemo(
    () => paidNoteRecords.filter((r) => selectedBillIds.includes(r.id)),
    [paidNoteRecords, selectedBillIds]
  );

  const selectedNotesTotal = useMemo(
    () => selectedNoteRecords.reduce((sum, r) => sum + toNumber(r.budget), 0),
    [selectedNoteRecords]
  );

  const activeNoteRecord = useMemo(() => {
    return rows.find((r) => r.id === selectedNoteId) || rows[0] || DEFAULT_RECORDS[0];
  }, [rows, selectedNoteId]);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setStatusMsg("Image size must be under 2MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = String(ev.target?.result || "");
      setProfileAvatar(dataUrl);
      try {
        localStorage.setItem(STORAGE_KEY_AVATAR, dataUrl);
        setStatusMsg("Profile photo updated.");
      } catch {
        setStatusMsg("Profile photo preview updated.");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemoveAvatar = () => {
    setProfileAvatar("");
    try {
      localStorage.removeItem(STORAGE_KEY_AVATAR);
    } catch {
      // ignore
    }
    setStatusMsg("Profile photo removed.");
  };

  const handleLogoutClick = async () => {
    try {
      if (typeof onLogout === "function") {
        await onLogout();
      }
    } catch {
      // ignore
    } finally {
      try {
        localStorage.removeItem("salcra_demo_user");
        localStorage.removeItem("salcra_staff_profile");
      } catch {
        // ignore
      }
      window.location.assign("/login");
    }
  };

  const handleShareViewLink = async () => {
    try {
      const compactRows = rows.map((r) => ({
        id: r.id,
        c: r.code,
        t: r.title,
        y: r.year,
        u: r.unit === "Federal Government" ? "F" : "S",
        b: toNumber(r.budget),
        p: toNumber(r.repaid),
        s: r.status === "Paid" ? "P" : r.status === "Overdue" ? "O" : "U",
        d: r.yearCompleted,
        tb: r.treasuryBillNo || "",
        nt: r.notes || "",
      }));

      const jsonStr = JSON.stringify(compactRows);
      const base64 = btoa(unescape(encodeURIComponent(jsonStr)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
      const shareUrl = `${window.location.origin}/view?data=${base64}`;

      setShareLink(shareUrl);

      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }

      if (navigator.share) {
        await navigator.share({
          title: `${SALCRA_FULL_NAME} Shared Loan View`,
          text: `${SALCRA_FULL_NAME} Loan View (Read-Only):`,
          url: shareUrl,
        });
        setStatusMsg("Short share link ready & copied.");
      } else {
        setStatusMsg("Short share link ready below.");
      }

      setMenuOpen(false);
    } catch (err) {
      if (err?.name !== "AbortError") {
        setStatusMsg("Short link generated below.");
        setMenuOpen(false);
      }
    }
  };

  const openDetailScreen = (rec) => {
    setDetailRecord(rec);
    setDraftDetail({ ...rec });
    setIsEditingDetail(false);
    setConfirmModal(null);
  };

  const applySavedDraft = () => {
    if (isDataViewer || !draftDetail) return;
    const updated = {
      ...draftDetail,
      budget: toNumber(draftDetail.budget),
      repaid: toNumber(draftDetail.repaid),
    };
    setRows((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setDetailRecord(updated);
    setIsEditingDetail(false);
    setConfirmModal("saved");
  };

  const requestDeleteRecord = (id) => {
    if (isDataViewer) return;
    setPendingDeleteId(id);
    setConfirmModal("delete");
  };

  const handleDeleteRecord = () => {
    if (isDataViewer || !pendingDeleteId) return;
    setRows((prev) => prev.filter((item) => item.id !== pendingDeleteId));
    setDetailRecord(null);
    setDraftDetail(null);
    setIsEditingDetail(false);
    setPendingDeleteId(null);
    setConfirmModal(null);
    setStatusMsg("Loan record deleted.");
  };

  const handleSaveNewRecord = (e) => {
    e.preventDefault();
    if (isDataViewer || !newForm.title.trim()) return;
    const item = {
      id: `rec_${Date.now()}`,
      code: newForm.code.trim() || `SALCRA/2026/00${rows.length + 1}`,
      title: newForm.title.trim(),
      year: newForm.year,
      unit: newForm.unit,
      treasuryBillNo: newForm.treasuryBillNo.trim() || "207030622000099",
      budget: toNumber(newForm.budget),
      repaid: toNumber(newForm.repaid),
      status: newForm.status,
      yearCompleted: newForm.yearCompleted.trim() || "31/12/2028",
      notes: newForm.notes.trim(),
    };
    setRows((prev) => [item, ...prev]);
    setIsAddModalOpen(false);
    setStatusMsg("New loan record added.");
  };

  const handleFileUpload = (e) => {
    if (isDataViewer) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || "");
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length <= 1) {
        setStatusMsg("CSV file has no data rows.");
        setMenuOpen(false);
        return;
      }

      const parsed = lines.slice(1).map((line, idx) => {
        const cols = parseCSVLine(line);
        const rawStatus = (cols[6] || "Unpaid").toLowerCase();
        let status = "Unpaid";
        if (rawStatus.includes("paid") || rawStatus.includes("comp")) status = "Paid";
        else if (rawStatus.includes("over") || rawStatus.includes("pend")) status = "Overdue";

        return {
          id: `csv_${Date.now()}_${idx}`,
          code: cols[0] || `SALCRA/2026/00${idx + 1}`,
          title: cols[1] || `Project Record ${idx + 1}`,
          year: cols[2] || "2026",
          unit: cols[3] || "Federal Government",
          budget: toNumber(cols[4]),
          repaid: toNumber(cols[5]),
          status,
          yearCompleted: cols[7] || "31/12/2028",
          treasuryBillNo: cols[8] || "207030622000050",
          notes: cols[9] || "Imported via CSV.",
        };
      });

      setRows(parsed);
      setStatusMsg(`Loaded ${parsed.length} records from ${file.name}`);
      setMenuOpen(false);
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  const handleAutoPrintNote = () => {
    setShowNotePreview(true);
    setStatusMsg("Opening print dialog for Payment Note...");
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleDownloadNote = () => {
    if (!selectedNoteRecords.length) return;
    const content = [
      SALCRA_FULL_NAME.toUpperCase(),
      "PAYMENT NOTE",
      "------------------------------------------------------------",
      ...selectedNoteRecords.flatMap((record, index) => [
        `Bill ${index + 1}`,
        `Loan Code: ${record.code}`,
        `Project Name: ${record.title}`,
        `Source of Fund: ${record.unit}`,
        `State Treasury Bill No: ${record.treasuryBillNo || "-"}`,
        `Amount: RM ${formatRM(toNumber(record.budget))}`,
        `Status: ${record.status}`,
        "",
      ]),
      `Total Selected: ${selectedNoteRecords.length}`,
      `Total Amount: RM ${formatRM(selectedNotesTotal)}`,
      `Generated By: ${displayName} (${activeRole})`,
    ].join("\\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Payment-Note-${selectedNoteRecords.length}-Bills.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Payment Note downloaded.");
  };


  const handleExportReport = () => {
    let content = `${SALCRA_FULL_NAME.toUpperCase()}\\n${reportType.toUpperCase()}\\n`;
    content += "------------------------------------------------------------\\n";

    if (reportType === "Dashboard Summary") {
      content += [
        `Total Approved Loans: RM ${formatRM(totals.totalApproved)}`,
        `Total Paid: RM ${formatRM(totals.totalPaid)}`,
        `Total Outstanding: RM ${formatRM(totals.totalOutstanding)}`,
        `Total Bills: ${rows.length}`,
      ].join("\\n");
    } else if (reportType === "Loan Records") {
      content += rows.map((record) =>
        `${record.code} | ${record.title} | ${record.unit} | ${record.status} | RM ${formatRM(toNumber(record.budget))}`
      ).join("\\n");
    } else {
      content += rows.map((record) =>
        `${record.code} | ${record.status} | RM ${formatRM(toNumber(record.budget))}`
      ).join("\\n");
    }

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `SALCRA-${reportType.toLowerCase().replace(/\\s+/g, "-")}-report.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusMsg(`${reportType} report downloaded.`);
  };

  const handleInstallApp = async (targetDevice) => {
    setMenuOpen(false);

    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult.outcome === "accepted") {
          setStatusMsg(`${SALCRA_FULL_NAME} App installed on ${targetDevice}.`);
        } else {
          setStatusMsg("App installation cancelled.");
        }
        setDeferredPrompt(null);
        return;
      } catch {
        // fallback ke panduan di bawah
      }
    }

    if (targetDevice === "mobile") {
      setStatusMsg(
        "Install on Mobile: Tap browser menu (⋮ or Share) -> 'Add to Home Screen' / 'Install App'."
      );
    } else {
      setStatusMsg(
        "Install on Desktop: Click the Install icon in the Chrome/Edge address bar (or menu -> Install page as app)."
      );
    }
  };

  const renderDonut = (title, leftLabel, leftVal, rightLabel, rightVal, leftColor, rightColor) => {
    const sum = Math.max(1, leftVal + rightVal);
    const p1 = (leftVal / sum) * 100;
    const p2 = Math.max(0, 100 - p1);
    const r = 28;
    const circ = 2 * Math.PI * r;
    const d1 = (p1 / 100) * circ;
    const d2 = (p2 / 100) * circ;

    return (
      <div style={{ background: "#ffffff", borderRadius: 11, padding: 8, border: "1px solid #e5e7eb" }}>
        <div style={{ fontSize: 9.5, fontWeight: 700, color: "#111827", marginBottom: 4 }}>
          {title}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <svg width="66" height="66" viewBox="0 0 74 74">
            <circle cx="37" cy="37" r={r} fill="transparent" stroke="#f3f4f6" strokeWidth="10" />
            <circle
              cx="37"
              cy="37"
              r={r}
              fill="transparent"
              stroke={leftColor}
              strokeWidth="10"
              strokeDasharray={`${d1} ${circ}`}
              transform="rotate(-90 37 37)"
            />
            <circle
              cx="37"
              cy="37"
              r={r}
              fill="transparent"
              stroke={rightColor}
              strokeWidth="10"
              strokeDasharray={`${d2} ${circ}`}
              strokeDashoffset={-d1}
              transform="rotate(-90 37 37)"
            />
          </svg>
          <div style={{ width: "100%", fontSize: 10, display: "grid", gap: 2 }}>
            <div>
              <span style={{ color: leftColor, fontWeight: 700 }}>■ {leftLabel}</span>
              <div style={{ color: "#374151", paddingLeft: 10 }}>RM {formatRM(leftVal)}</div>
            </div>
            <div>
              <span style={{ color: rightColor, fontWeight: 700 }}>■ {rightLabel}</span>
              <div style={{ color: "#374151", paddingLeft: 10 }}>RM {formatRM(rightVal)}</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        maxWidth: 410,
        margin: "12px auto",
        minHeight: "94vh",
        background: "#ffffff",
        borderRadius: 24,
        boxShadow: "0 12px 35px rgba(0,0,0,0.1)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        overflow: "hidden",
        fontFamily: "Inter, system-ui, sans-serif",
        border: "1px solid #e5e7eb",
        position: "relative",
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileUpload}
        style={{ display: "none" }}
      />
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarUpload}
        style={{ display: "none" }}
      />

      <div style={{ flex: 1, overflowY: "auto" }}>
        {/* LOGO HANYA DI DASHBOARD (DENGAN NAMA PENUH AGENSI) */}
        {activeNav === "home" && (
          <div style={{ padding: "8px 10px 12px", background: "#c8e8d8", minHeight: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#ffffff", borderRadius: 13, padding: "6px 9px", marginBottom: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              <button type="button" onClick={() => setMenuOpen((p) => !p)} title="Account menu" style={{ display: "flex", alignItems: "center", gap: 9, border: "none", background: "transparent", padding: 0, textAlign: "left", cursor: "pointer", minWidth: 0 }}>
                {profileAvatar ? (
                  <img
                    src={profileAvatar}
                    alt={displayName}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      objectFit: "cover",
                      border: "1.5px solid #16a34a",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      background: "#16a34a",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                      fontSize: 14,
                    }}
                  >
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#111827", lineHeight: 1.2 }}>{displayName}</div>
                  <div style={{ fontSize: 9.5, color: "#374151", lineHeight: 1.25 }}>{activeRole}</div>
                </div>
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setActiveNav("reminders")}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #bbf7d0",
                    borderRadius: 10,
                    width: 32,
                    height: 32,
                    fontSize: 15,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  title="Notifications / Reminders"
                >
                  <Bell size={16} strokeWidth={1.8} />
                </button>

              </div>
            </div>

            {menuOpen && (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #86efac",
                  borderRadius: 12,
                  padding: 10,
                  marginBottom: 12,
                  display: "grid",
                  gap: 6,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              >
                {!isDataViewer ? (
                  <>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{ padding: "8px 10px", borderRadius: 8, border: "none", background: "#169c24", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", textAlign: "left" }}
                    >
                      📤 Upload CSV &amp; Auto-Calc
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setIsAddModalOpen(true);
                      }}
                      style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #169c24", background: "#fff", color: "#14532d", fontWeight: 700, fontSize: 12, cursor: "pointer", textAlign: "left" }}
                    >
                      ➕ Add New Loan Record
                    </button>
                    <button
                      type="button"
                      onClick={handleShareViewLink}
                      style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #169c24", background: "#fff", color: "#14532d", fontWeight: 700, fontSize: 12, cursor: "pointer", textAlign: "left" }}
                    >
                      🔗 Share View Link (For Data Viewer)
                    </button>
                  </>
                ) : (
                  <div style={{ fontSize: 11.5, color: "#92400e", background: "#fffbeb", padding: "7px 9px", borderRadius: 8, border: "1px solid #fde68a" }}>
                    🔒 <b>Data Viewer:</b> Read-only mode. Updates come from Finance Staff (<b>Data Entry</b>).
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleInstallApp("mobile")}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #169c24", background: "#fff", color: "#14532d", fontWeight: 700, fontSize: 12, cursor: "pointer", textAlign: "left" }}
                >
                  📱 Install Mobile App (Phone)
                </button>
                <button
                  type="button"
                  onClick={() => handleInstallApp("desktop")}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #169c24", background: "#fff", color: "#14532d", fontWeight: 700, fontSize: 12, cursor: "pointer", textAlign: "left" }}
                >
                  💻 Install Desktop App (Laptop)
                </button>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #fecaca", background: "#fef2f2", color: "#b91c1c", fontWeight: 700, fontSize: 12, cursor: "pointer", textAlign: "left" }}
                >
                  🚪 Logout
                </button>
              </div>
            )}

            {statusMsg && (
              <div style={{ background: "#ffffff", border: "1px solid #86efac", color: "#166534", borderRadius: 8, padding: "6px 10px", fontSize: 11, marginBottom: 10, display: "flex", justifyContent: "space-between" }}>
                <span>{statusMsg}</span>
                <button type="button" onClick={() => setStatusMsg("")} style={{ background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>✕</button>
              </div>
            )}

            {shareLink && (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: 12,
                  padding: 9,
                  marginBottom: 10,
                  fontSize: 11,
                }}
              >
                <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>
                  🔗 Data Viewer Share Link:
                </div>
                <input
                  type="text"
                  readOnly
                  value={shareLink}
                  onFocus={(e) => e.target.select()}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 10.5,
                    background: "#f8fafc",
                    boxSizing: "border-box",
                    marginBottom: 6,
                  }}
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(shareLink);
                      setStatusMsg("Share link copied to clipboard.");
                    }}
                    style={{
                      padding: "6px 6px",
                      borderRadius: 6,
                      border: "1px solid #169c24",
                      background: "#ffffff",
                      color: "#169c24",
                      fontWeight: 700,
                      fontSize: 10.5,
                      cursor: "pointer",
                    }}
                  >
                    📋 Copy
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `${SALCRA_FULL_NAME} Loan View (Read-Only)\n${shareLink}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "6px 6px",
                      borderRadius: 6,
                      border: "none",
                      background: "#15803d",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: 10.5,
                      textDecoration: "none",
                      textAlign: "center",
                    }}
                  >
                    💬 WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => window.open(shareLink, "_blank", "noopener,noreferrer")}
                    style={{
                      padding: "6px 6px",
                      borderRadius: 6,
                      border: "none",
                      background: "#169c24",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: 10.5,
                      cursor: "pointer",
                    }}
                  >
                    ↗ Open View
                  </button>
                </div>
              </div>
            )}

            <h1 style={{ fontSize: 18, fontWeight: 800, color: "#111827", margin: 0 }}>Financial Summary</h1>

            {/* White container behind Current Year Overview and its four status cards */}
            <div style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 13, padding: 8, marginTop: 4, marginBottom: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.035)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, marginTop: 0 }}>
              <span style={{ fontSize: 11.5, color: "#111827", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}><CalendarDays size={14} strokeWidth={2} /> Current Year Overview</span>
              <span
                style={{
                  background: "#ffffff",
                  border: "1px solid #d1d5db",
                  borderRadius: 8,
                  padding: "2px 8px",
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: "#111827",
                }}
              >
                2026 ▾
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 0 }}>
              {[
                {
                  label: "TOTAL BILLS",
                  val: rows.length,
                  color: "#1e3a8a",
                  iconBg: "#dbeafe",
                  icon: <Layers size={16} strokeWidth={2.1} />,
                },
                {
                  label: "OVERDUE",
                  val: totals.overdueCount,
                  color: "#dc2626",
                  iconBg: "#fee2e2",
                  icon: <CalendarDays size={16} strokeWidth={2.1} />,
                },
                {
                  label: "DUE SOON",
                  val: totals.dueSoonCount,
                  color: "#d97706",
                  iconBg: "#fef3c7",
                  icon: <AlertTriangle size={16} strokeWidth={2.1} />,
                },
                {
                  label: "PAID",
                  val: totals.paidCount,
                  color: "#16a34a",
                  iconBg: "#dcfce7",
                  icon: <FileText size={16} strokeWidth={2.1} />,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  onClick={() => setActiveNav("records")}
                  style={{
                    background: item.iconBg,
                    borderRadius: 12,
                    padding: "8px 4px",
                    textAlign: "center",
                    cursor: "pointer",
                    border: "1px solid rgba(255,255,255,0.75)",
                    boxShadow: "0 2px 5px rgba(0,0,0,0.03)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 7,
                      background: "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: item.color,
                      marginBottom: 4,
                    }}
                  >
                    {item.icon}
                  </div>
                  <div style={{ fontSize: 7.5, fontWeight: 800, color: "#4b5563", letterSpacing: 0.2 }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: item.color, marginTop: 2, lineHeight: 1.1 }}>
                    {item.val}
                  </div>
                  <div style={{ fontSize: 8, color: "#6b7280", fontWeight: 600, marginTop: 2 }}>
                    Records
                  </div>
                </div>
              ))}
            </div>
            </div>

            {/* White container behind the four financial metric cards */}
            <div style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 13, padding: 8, marginBottom: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.035)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 0 }}>
              <div
                style={{
                  background: "#bbf7d0",
                  borderRadius: 12,
                  padding: "9px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border: "1px solid #86efac",
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "#16a34a",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    flexShrink: 0,
                  }}
                >
                  <FileText size={16} strokeWidth={2} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 7.8, fontWeight: 800, color: "#065f46", lineHeight: 1.2 }}>
                    TOTAL APPROVED LOANS AMOUNT
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#111827", marginTop: 3 }}>
                    RM {formatRM(totals.totalApproved)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#dbeafe",
                  borderRadius: 12,
                  padding: "9px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border: "1px solid #bfdbfe",
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "#2563eb",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  <DollarSign size={16} strokeWidth={2} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 7.8, fontWeight: 800, color: "#1e40af", lineHeight: 1.2 }}>
                    TOTAL LOAN REPAYMENT
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#111827", marginTop: 3 }}>
                    RM {formatRM(totals.totalRepayment)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#dcfce7",
                  borderRadius: 12,
                  padding: "9px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border: "1px solid #bbf7d0",
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "#15803d",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  <CircleCheck size={16} strokeWidth={2} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 7.8, fontWeight: 800, color: "#166534", lineHeight: 1.2 }}>
                    TOTAL PAID
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#111827", marginTop: 3 }}>
                    RM {formatRM(totals.totalPaid)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "#fee2e2",
                  borderRadius: 12,
                  padding: "9px 8px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border: "1px solid #fecaca",
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: "#dc2626",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  <TrendingUp size={16} strokeWidth={2} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 7.8, fontWeight: 800, color: "#9f1239", lineHeight: 1.2 }}>
                    TOTAL OUTSTANDING
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#111827", marginTop: 3 }}>
                    RM {formatRM(totals.totalOutstanding)}
                  </div>
                </div>
              </div>
            </div>
            </div>

            <div style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 9, marginBottom: 8 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: "#111827", marginBottom: 4, display: "flex", alignItems: "center", gap: 5 }}><TrendingUp size={14} strokeWidth={2} /> Total Loan by Year</div>
              <svg width="100%" height="116" viewBox="0 0 340 116" role="img" aria-label="Total loan by year bar chart">
                {[0, 1, 2, 3, 4].map((tick) => {
                  const y = 94 - tick * 20;
                  const value = (maxYearVal * tick) / 4;
                  return (
                    <g key={tick}>
                      <line x1="48" y1={y} x2="330" y2={y} stroke="#e5e7eb" strokeWidth="1" />
                      <text x="43" y={y + 3} textAnchor="end" fontSize="7.5" fill="#6b7280">
                        {Math.round(value).toLocaleString("en-MY")}
                      </text>
                    </g>
                  );
                })}
                {yearlyBars.map((b, idx) => {
                  const h = (b.value / Math.max(1, maxYearVal)) * 80;
                  const x = 65 + idx * 53;
                  return (
                    <g key={b.year}>
                      <rect x={x} y={94 - h} width={27} height={Math.max(3, h)} rx={4} fill={b.color} />
                      <text x={x + 13.5} y="109" textAnchor="middle" fontSize="9" fontWeight="600" fill="#374151">
                        {b.year}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {renderDonut("Paid vs Outstanding", "Paid", totals.totalPaid, "Outstanding", totals.totalOutstanding, "#169b45", "#c4e58b")}
              {renderDonut("Federal vs State Government", "Federal", totals.federalTotal, "State", totals.stateTotal, "#7bc9e8", "#ed334e")}
            </div>
          </div>
        )}

        {/* LOAN & BILL RECORDS — Figma reference styling */}
        {activeNav === "records" && !detailRecord && (
          <div style={{ background: "#c8e8d8", minHeight: "100%", display: "flex", flexDirection: "column" }}>
            <div style={{ background: "#169c24", color: "#ffffff", padding: "12px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <button type="button" onClick={() => setActiveNav("home")} style={{ background: "none", border: "none", color: "#fff", fontSize: 20, fontWeight: 700, cursor: "pointer", padding: 0, lineHeight: 1 }}>
                ‹
              </button>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Loan &amp; Bill Records</div>
              {!isDataViewer ? (
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  style={{ background: "#fff", color: "#169c24", border: "none", borderRadius: 9, padding: "5px 10px", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
                >
                  + Add
                </button>
              ) : (
                <span style={{ fontSize: 10, background: "rgba(255,255,255,0.2)", padding: "4px 7px", borderRadius: 6 }}>View Only</span>
              )}
            </div>

            <div style={{ padding: "9px 8px 14px", flex: 1, background: "#c8e8d8" }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍  Search loan code or project name"
                style={{ width: "100%", minHeight: 31, padding: "7px 11px", borderRadius: 9, border: "1px solid #374151", background: "#ffffff", fontSize: 10.5, marginBottom: 6, boxSizing: "border-box", boxShadow: "0 1px 2px rgba(0,0,0,0.08)" }}
              />

              <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 0.9fr", gap: 5, marginBottom: 7 }}>
                <select value={fundFilter} onChange={(e) => setFundFilter(e.target.value)} style={{ minWidth: 0, height: 21, padding: "2px 5px", borderRadius: 6, border: "1px solid #374151", background: "#ffffff", fontSize: 9, color: "#111827" }}>
                  <option value="All">Source of Fund</option>
                  <option value="Federal Government">Federal Government</option>
                  <option value="State Government">State Government</option>
                </select>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ minWidth: 0, height: 21, padding: "2px 5px", borderRadius: 6, border: "1px solid #374151", background: "#ffffff", fontSize: 9, color: "#111827" }}>
                  <option value="All">Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Overdue">Overdue</option>
                </select>
                <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} style={{ minWidth: 0, height: 21, padding: "2px 5px", borderRadius: 6, border: "1px solid #374151", background: "#ffffff", fontSize: 9, color: "#111827" }}>
                  <option value="All">Year</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                  <option value="2023">2023</option>
                  <option value="2022">2022</option>
                </select>
              </div>

              <div style={{ display: "grid", gap: 6 }}>
                {filteredRecords.map((r) => {
                  const badge = getBadgeStyle(r.status);
                  return (
                    <div
                      key={r.id}
                      onClick={() => openDetailScreen(r)}
                      style={{ border: "1px solid #374151", borderRadius: 9, padding: "7px 9px", background: "#ffffff", boxShadow: "0 2px 4px rgba(0,0,0,0.16)", cursor: "pointer" }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 9.5, fontWeight: 800, color: "#111827" }}>{r.code}</span>
                        <span style={{ background: badge.bg, color: badge.fg, fontSize: 8, fontWeight: 700, padding: "2px 7px", borderRadius: 999, whiteSpace: "nowrap" }}>
                          {r.status}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 2, gap: 5 }}>
                        <div style={{ minWidth: 0, fontSize: 8.2, color: "#374151", lineHeight: 1.22 }}>
                          <div>Year Repayment Completed: {r.yearCompleted}</div>
                          <div style={{ fontWeight: 600, color: "#111827" }}>{r.title}</div>
                          <div>{r.unit}</div>
                          <div style={{ fontWeight: 700, color: "#111827", marginTop: 1 }}>RM {formatRM(toNumber(r.budget))}</div>
                        </div>
                        <span style={{ color: "#111827", fontSize: 16, fontWeight: 700, flexShrink: 0 }}>›</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* LOAN DETAILS — FIGMA LAYOUT WITH DELETE ACTION RETAINED */}
        {activeNav === "records" && detailRecord && (
          <div style={{ background: "#c8e8d8", minHeight: "100%", display: "flex", flexDirection: "column" }}>
            <div style={{ background: "#169c24", color: "#ffffff", padding: "12px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <button type="button" aria-label="Back to loan records" onClick={() => { setDetailRecord(null); setIsEditingDetail(false); setConfirmModal(null); }} style={{ background: "none", border: "none", color: "#fff", fontSize: 20, fontWeight: 700, cursor: "pointer", padding: 0, lineHeight: 1 }}>‹</button>
              <div style={{ fontSize: 14, fontWeight: 800 }}>{isEditingDetail ? "Edit Loan Information" : "Loan Details"}</div>
              <span style={{ width: 18 }} />
            </div>

            <div style={{ padding: "10px 9px 16px", display: "grid", gap: 8, fontSize: 11, flex: 1 }}>
              {!isEditingDetail ? (
                <>
                  <div style={{ border: "1px solid #d1d5db", borderRadius: 11, padding: "10px 11px", background: "#ffffff" }}>
                    <div style={{ fontWeight: 800, color: "#111827", fontSize: 11.5 }}>{detailRecord.code}</div>
                    <div style={{ fontWeight: 500, color: "#111827", marginTop: 4, lineHeight: 1.35 }}>{detailRecord.title}</div>
                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
                      <span style={{ background: getBadgeStyle(detailRecord.status).bg, color: getBadgeStyle(detailRecord.status).fg, padding: "3px 10px", borderRadius: 999, fontWeight: 800, fontSize: 9 }}>{detailRecord.status}</span>
                    </div>
                  </div>

                  <div style={{ border: "1px solid #d1d5db", borderRadius: 10, padding: "8px 10px", background: "#ffffff", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ color: "#374151", fontWeight: 500 }}>Days Remaining / Status</span>
                    <span style={{ background: getBadgeStyle(detailRecord.status).bg, color: getBadgeStyle(detailRecord.status).fg, padding: "3px 9px", borderRadius: 999, fontWeight: 800, fontSize: 9, whiteSpace: "nowrap" }}>{detailRecord.status}</span>
                  </div>

                  <div style={{ border: "1px solid #d1d5db", borderRadius: 10, padding: "9px 10px", background: "#ffffff", display: "grid", gap: 8 }}>
                    <div style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>Record Information</div>
                    {[
                      ["State Treasury Bill No:", detailRecord.treasuryBillNo || "-"],
                      ["Source of Fund:", detailRecord.unit || "-"],
                      ["Year Repayment Completed:", detailRecord.yearCompleted || "-"],
                      ["Bill/Total Amount (RM):", formatRM(toNumber(detailRecord.budget))],
                    ].map(([label, value]) => (
                      <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, borderTop: "1px solid #f1f5f9", paddingTop: 6 }}>
                        <span style={{ color: "#4b5563" }}>{label}</span>
                        <b style={{ color: "#111827", textAlign: "right", maxWidth: "55%", overflowWrap: "anywhere" }}>{value}</b>
                      </div>
                    ))}
                    {detailRecord.notes && <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 7, color: "#4b5563", lineHeight: 1.4 }}><b style={{ color: "#111827" }}>Notes:</b> {detailRecord.notes}</div>}
                  </div>

                  {!isDataViewer && (
                    <button type="button" onClick={() => {
                      const nextStatus = detailRecord.status === "Paid" ? "Unpaid" : "Paid";
                      const updated = { ...detailRecord, status: nextStatus, repaid: nextStatus === "Paid" ? toNumber(detailRecord.budget) : 0 };
                      setRows((prev) => prev.map((item) => item.id === updated.id ? updated : item));
                      setDetailRecord(updated);
                      setDraftDetail({ ...updated });
                      setStatusMsg(nextStatus === "Paid" ? "Payment status marked as paid." : "Payment status changed to unpaid.");
                    }} style={{ width: "100%", minHeight: 42, border: "1px solid #d1d5db", borderRadius: 9, background: "#ffffff", color: "#111827", padding: "8px 10px", textAlign: "left", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                      <span style={{ width: 16, height: 16, border: "1.5px solid #6b7280", borderRadius: 4, display: "inline-flex", alignItems: "center", justifyContent: "center", background: detailRecord.status === "Paid" ? "#169c24" : "#ffffff", color: "#ffffff", fontSize: 11, flexShrink: 0 }}>{detailRecord.status === "Paid" ? "✓" : ""}</span>
                      <span><b style={{ display: "block", fontSize: 10.5 }}>Mark as Paid</b><span style={{ display: "block", fontSize: 9, color: "#4b5563", marginTop: 2 }}>{detailRecord.status === "Paid" ? "This record is marked as paid." : "Select to update the payment status."}</span></span>
                    </button>
                  )}

                  <div style={{ display: "grid", gap: 7 }}>
                    {!isDataViewer && <button type="button" onClick={() => { setDraftDetail({ ...detailRecord }); setIsEditingDetail(true); }} style={{ width: "100%", minHeight: 36, padding: "8px 10px", borderRadius: 8, border: "1px solid #169c24", background: "#ffffff", color: "#15803d", fontWeight: 800, fontSize: 10.5, cursor: "pointer" }}>✎ &nbsp; Edit Loan Information</button>}
                    <button type="button" onClick={() => { setSelectedNoteId(detailRecord.id); setSelectedBillIds(detailRecord.status === "Paid" ? [detailRecord.id] : []); setShowNotePreview(false); setActiveNav("generate"); }} style={{ width: "100%", minHeight: 36, padding: "8px 10px", borderRadius: 8, border: "1px solid #d1d5db", background: "#ffffff", color: "#111827", fontWeight: 800, fontSize: 10.5, cursor: "pointer" }}>▤ &nbsp; Generate Payment Note</button>
                    {!isDataViewer ? (
                      <button type="button" onClick={() => requestDeleteRecord(detailRecord.id)} style={{ width: "100%", minHeight: 36, padding: "8px 10px", borderRadius: 8, border: "1px solid #fecaca", background: "#fee2e2", color: "#b91c1c", fontWeight: 800, fontSize: 10.5, cursor: "pointer" }}>Delete Record</button>
                    ) : (
                      <div style={{ background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", padding: 9, borderRadius: 9, fontSize: 10, textAlign: "center" }}>🔒 <b>Data Viewer:</b> View &amp; payment note only (editing and deletion disabled).</div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: "grid", gap: 5 }}>
                    <label style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>Loan Code</label>
                    <input
                      type="text"
                      value={draftDetail.code || ""}
                      onChange={(e) => setDraftDetail({ ...draftDetail, code: e.target.value })}
                      placeholder="Enter Code Loan"
                      style={{ width: "100%", minHeight: 34, padding: "8px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ display: "grid", gap: 5 }}>
                    <label style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>Project Name</label>
                    <input
                      type="text"
                      value={draftDetail.title || ""}
                      onChange={(e) => setDraftDetail({ ...draftDetail, title: e.target.value })}
                      placeholder="Enter Project Name"
                      style={{ width: "100%", minHeight: 34, padding: "8px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ display: "grid", gap: 5 }}>
                    <label style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>Source of Fund</label>
                    <select
                      value={draftDetail.unit || ""}
                      onChange={(e) => setDraftDetail({ ...draftDetail, unit: e.target.value })}
                      style={{ width: "100%", minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, boxSizing: "border-box" }}
                    >
                      <option value="Federal Government">Federal Government</option>
                      <option value="State Government">State Government</option>
                    </select>
                  </div>

                  <div style={{ display: "grid", gap: 5 }}>
                    <label style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>State Treasury Bill No:</label>
                    <input
                      type="text"
                      value={draftDetail.treasuryBillNo || ""}
                      onChange={(e) => setDraftDetail({ ...draftDetail, treasuryBillNo: e.target.value })}
                      placeholder="Enter State Treasury Bill No:"
                      style={{ width: "100%", minHeight: 34, padding: "8px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
                      <label style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>Loan Amount (RM)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draftDetail.budget ?? ""}
                        onChange={(e) => setDraftDetail({ ...draftDetail, budget: e.target.value })}
                        placeholder="Enter Loan Amount"
                        style={{ width: "100%", minHeight: 34, padding: "8px 9px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, boxSizing: "border-box" }}
                      />
                    </div>
                    <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
                      <label style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>Payment Status</label>
                      <select
                        value={draftDetail.status || "Unpaid"}
                        onChange={(e) => setDraftDetail({ ...draftDetail, status: e.target.value })}
                        style={{ width: "100%", minHeight: 34, padding: "7px 8px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, boxSizing: "border-box" }}
                      >
                        <option value="Unpaid">Unpaid</option>
                        <option value="Paid">Paid</option>
                        <option value="Overdue">Overdue</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: 5 }}>
                    <label style={{ fontWeight: 700, color: "#111827", fontSize: 10.5 }}>Notes</label>
                    <textarea
                      value={draftDetail.notes || ""}
                      onChange={(e) => setDraftDetail({ ...draftDetail, notes: e.target.value })}
                      placeholder="Enter notes"
                      rows={3}
                      style={{ width: "100%", minHeight: 64, padding: "8px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, lineHeight: 1.4, resize: "vertical", boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 2 }}>
                    <button
                      type="button"
                      onClick={() => setConfirmModal("discard")}
                      style={{ minHeight: 38, padding: "9px 10px", borderRadius: 8, border: "1px solid #d1d5db", background: "#ffffff", color: "#111827", fontWeight: 700, fontSize: 11, cursor: "pointer" }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmModal("save")}
                      style={{ minHeight: 38, padding: "9px 10px", borderRadius: 8, border: "none", background: "#169c24", color: "#ffffff", fontWeight: 700, fontSize: 11, cursor: "pointer" }}
                    >
                      Save
                    </button>
                  </div>
                </>

              )}
            </div>
          </div>
        )}

        {activeNav === "reminders" && (
          <div style={{ minHeight: "100%", background: "#c8e8d8", display: "flex", flexDirection: "column" }}>
            <div style={{ background: "#169c24", color: "#ffffff", padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
              <button
                type="button"
                onClick={() => setActiveNav("home")}
                aria-label="Back"
                style={{ background: "none", border: "none", color: "#ffffff", fontSize: 18, fontWeight: 700, cursor: "pointer", padding: 0, lineHeight: 1 }}
              >
                &lt;
              </button>
              <div style={{ fontSize: 14, fontWeight: 800, flex: 1, textAlign: "center", marginRight: 18 }}>
                Payment Reminders
              </div>
            </div>

            <div style={{ padding: "10px 9px 14px", display: "flex", flexDirection: "column", gap: 9, flex: 1 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                {["All", "Upcoming", "Overdue"].map((tab) => {
                  const active = reminderTab === tab;
                  const selectedStyle = {
                    All: { background: "#169c24", color: "#ffffff", border: "#169c24" },
                    Upcoming: { background: "#facc15", color: "#422006", border: "#eab308" },
                    Overdue: { background: "#ef4444", color: "#ffffff", border: "#ef4444" },
                  }[tab];
                  const colors = active
                    ? selectedStyle
                    : { background: "#ffffff", color: "#374151", border: "#d1d5db" };

                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setReminderTab(tab)}
                      aria-pressed={active}
                      style={{
                        minHeight: 34,
                        padding: "7px 5px",
                        borderRadius: 999,
                        border: `1px solid ${colors.border}`,
                        background: colors.background,
                        color: colors.color,
                        fontWeight: 800,
                        fontSize: 10.5,
                        cursor: "pointer",
                      }}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: "grid", gap: 7 }}>
                {filteredReminders.length === 0 ? (
                  <div style={{ background: "#ffffff", border: "1px solid #d1d5db", borderRadius: 11, padding: 16, color: "#6b7280", fontSize: 10.5, textAlign: "center" }}>
                    No {reminderTab.toLowerCase()} payment reminders.
                  </div>
                ) : filteredReminders.map((record) => {
                  const reminderBadge = record.status === "Overdue"
                    ? { background: "#fee2e2", color: "#b91c1c", label: "Overdue" }
                    : record.status === "Paid"
                      ? { background: "#dcfce7", color: "#15803d", label: "Paid" }
                      : { background: "#fef9c3", color: "#a16207", label: "Upcoming" };

                  return (
                    <button
                      key={record.id}
                      type="button"
                      onClick={() => {
                        setActiveNav("records");
                        openDetailScreen(record);
                      }}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        border: "1px solid #d1d5db",
                        borderRadius: 11,
                        padding: "8px 9px",
                        background: "#ffffff",
                        cursor: "pointer",
                        display: "block",
                        color: "#111827",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 3 }}>
                        <span style={{ fontSize: 9.8, fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{record.code}</span>
                        <span style={{ background: reminderBadge.background, color: reminderBadge.color, fontSize: 7.2, fontWeight: 800, padding: "3px 6px", borderRadius: 999, whiteSpace: "nowrap", flexShrink: 0 }}>
                          {reminderBadge.label}
                        </span>
                      </div>
                      <div style={{ fontSize: 8.1, color: "#4b5563", lineHeight: 1.25 }}>
                        <div>Year Repayment Completed: {record.yearCompleted}</div>
                        <div style={{ color: "#111827", fontWeight: 600 }}>{record.title}</div>
                        <div>{record.unit}</div>
                        <div style={{ color: "#111827", fontWeight: 800, marginTop: 2 }}>RM {formatRM(toNumber(record.budget))}</div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: -7, color: "#6b7280", fontSize: 13, lineHeight: 1 }}>
                        ›
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* PAYMENT NOTE GENERATOR — FIGMA LAYOUT */}
        {activeNav === "generate" && (
          <div style={{ minHeight: "100%", background: "#c8e8d8", display: "flex", flexDirection: "column" }}>
            <div style={{ background: "#169c24", color: "#ffffff", padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
              <button
                type="button"
                onClick={() => {
                  if (showExportReport) setShowExportReport(false);
                  else if (showNotePreview) setShowNotePreview(false);
                  else setActiveNav("home");
                }}
                aria-label="Back"
                style={{ background: "none", border: "none", color: "#fff", fontSize: 18, fontWeight: 700, cursor: "pointer", padding: 0 }}
              >
                &lt;
              </button>
              <div style={{ fontSize: 14, fontWeight: 800, flex: 1, textAlign: "center", marginRight: 18 }}>
                {showExportReport ? "Export Report" : showNotePreview ? "Payment Note Preview" : "Payment Note Generator"}
              </div>
            </div>

            {!showNotePreview && !showExportReport ? (
              <>
                <div style={{ padding: "10px 10px 8px", display: "grid", gap: 9, flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#374151" }}>
                    Select paid bills to include
                  </div>

                  {paidNoteRecords.length === 0 ? (
                    <div style={{ background: "#ffffff", border: "1px solid #d1d5db", borderRadius: 10, padding: 14, color: "#6b7280", fontSize: 11, textAlign: "center" }}>
                      No paid bills are currently available to generate a payment note.
                    </div>
                  ) : (
                    paidNoteRecords.map((r) => {
                      const checked = selectedBillIds.includes(r.id);
                      return (
                        <label
                          key={r.id}
                          style={{
                            border: checked ? "1.5px solid #169c24" : "1px solid #d1d5db",
                            background: checked ? "#f0fdf4" : "#ffffff",
                            borderRadius: 11,
                            padding: "10px 9px",
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 8,
                            cursor: "pointer",
                            fontSize: 10.5,
                            minHeight: 67,
                            boxSizing: "border-box",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => setSelectedBillIds((prev) =>
                              checked ? prev.filter((id) => id !== r.id) : [...prev, r.id]
                            )}
                            style={{ marginTop: 2, accentColor: "#169c24", width: 14, height: 14, flexShrink: 0 }}
                          />
                          <span style={{ flex: 1, minWidth: 0, display: "grid", gap: 2 }}>
                            <b style={{ color: "#111827", fontSize: 10.5 }}>
                              {r.treasuryBillNo ? `Bill No: ${r.treasuryBillNo}` : r.code}
                            </b>
                            <span style={{ color: "#111827", fontWeight: 700 }}>{r.code}</span>
                            <span style={{ color: "#374151", lineHeight: 1.3 }}>{r.title}</span>
                            <span style={{ color: "#6b7280" }}>{r.unit}</span>
                            <b style={{ color: "#111827", marginTop: 1 }}>RM {formatRM(toNumber(r.budget))}</b>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>

                <div style={{ background: "#ffffff", borderTop: "1px solid #d1d5db", padding: "9px 10px 12px", display: "grid", gap: 9 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10.5, color: "#111827", padding: "2px 3px" }}>
                    <b>Total Selected ({selectedNoteRecords.length})</b>
                    <b>RM {formatRM(selectedNotesTotal)}</b>
                  </div>
                  <button
                    type="button"
                    disabled={!selectedNoteRecords.length}
                    onClick={() => setShowNotePreview(true)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #169c24",
                      background: selectedNoteRecords.length ? "#ffffff" : "#f3f4f6",
                      color: selectedNoteRecords.length ? "#111827" : "#9ca3af",
                      fontWeight: 700,
                      fontSize: 11.5,
                      cursor: selectedNoteRecords.length ? "pointer" : "not-allowed",
                    }}
                  >
                    ▤ &nbsp; Generate Payment Note
                  </button>
                </div>
              </>
            ) : showExportReport ? (
              <div style={{ background: "#c8e8d8", minHeight: 0, flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "10px 10px 8px", flex: 1 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: "#1f2937", marginBottom: 8 }}>
                    Report Type
                  </div>
                  <div style={{ background: "#ffffff", borderRadius: 11, padding: "10px 11px", display: "grid", gap: 9 }}>
                    {[
                      { value: "Dashboard Summary", description: "Overall loan and repayment summary" },
                      { value: "Loan Records", description: "Detailed loan and bill information" },
                      { value: "Payment Status", description: "Paid and unpaid records" },
                    ].map((option) => (
                      <label key={option.value} style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", color: "#111827" }}>
                        <input
                          type="radio"
                          name="salcra-report-type"
                          value={option.value}
                          checked={reportType === option.value}
                          onChange={() => setReportType(option.value)}
                          style={{ marginTop: 2, accentColor: "#169c24" }}
                        />
                        <span style={{ display: "grid", gap: 2 }}>
                          <b style={{ fontSize: 10.5 }}>{option.value}</b>
                          <span style={{ fontSize: 9.5, color: "#4b5563" }}>{option.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <div style={{ padding: "9px 12px 12px", background: "#c8e8d8" }}>
                  <button
                    type="button"
                    onClick={handleExportReport}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #6b7280", background: "#ffffff", color: "#111827", fontWeight: 600, fontSize: 11.5, cursor: "pointer" }}
                  >
                    ↓ &nbsp; Download Payment Note
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ background: "#c8e8d8", minHeight: 0, flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ background: "#ffffff", padding: "9px 12px 8px", textAlign: "center", borderBottom: "1px solid #e5e7eb" }}>
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: 5 }}>
                    <SalcraBrandLogo size={42} label="" />
                  </div>
                  <div style={{ color: "#14532d", fontSize: 8.5, fontWeight: 800, letterSpacing: 0.1, lineHeight: 1.3 }}>
                    {SALCRA_FULL_NAME.toUpperCase()}
                  </div>
                </div>

                <div style={{ background: "#c8e8d8", textAlign: "center", padding: "7px 10px 6px" }}>
                  <div style={{ color: "#111827", fontSize: 14, fontWeight: 900 }}>
                    PAYMENT NOTE
                  </div>
                </div>

                <div style={{ padding: "9px 10px 12px", display: "grid", gap: 9, flex: 1, alignContent: "start" }}>
                  <div style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 12, padding: "13px 14px", fontSize: 10.5, color: "#111827", display: "grid", gap: 7 }}>
                    {selectedNoteRecords.map((record, index) => (
                      <div key={record.id} style={{ display: "grid", gap: 5, lineHeight: 1.35, paddingBottom: index < selectedNoteRecords.length - 1 ? 9 : 0, borderBottom: index < selectedNoteRecords.length - 1 ? "1px solid #e5e7eb" : "none" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "62px 1fr", gap: 5 }}>
                          <span style={{ color: "#374151" }}>Loan Code:</span>
                          <b style={{ overflowWrap: "anywhere" }}>{record.code}</b>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "62px 1fr", gap: 5 }}>
                          <span style={{ color: "#374151" }}>Project Name:</span>
                          <b style={{ overflowWrap: "anywhere" }}>{record.title}</b>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "62px 1fr", gap: 5 }}>
                          <span style={{ color: "#374151" }}>State Treasury Bill No:</span>
                          <b style={{ overflowWrap: "anywhere" }}>{record.treasuryBillNo || "-"}</b>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "62px 1fr", gap: 5 }}>
                          <span style={{ color: "#374151" }}>Amount:</span>
                          <b>RM {formatRM(toNumber(record.budget))}</b>
                        </div>
                      </div>
                    ))}
                    {selectedNoteRecords.length > 1 && (
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, borderTop: "1px solid #e5e7eb", paddingTop: 8, fontSize: 11 }}>
                        <b>Total ({selectedNoteRecords.length} bills)</b>
                        <b>RM {formatRM(selectedNotesTotal)}</b>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ padding: "9px 12px 12px", background: "#c8e8d8" }}>
                  <button
                    type="button"
                    onClick={() => setShowExportReport(true)}
                    disabled={!selectedNoteRecords.length}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #6b7280", background: "#ffffff", color: "#111827", fontWeight: 600, fontSize: 11.5, cursor: selectedNoteRecords.length ? "pointer" : "not-allowed", opacity: selectedNoteRecords.length ? 1 : 0.6 }}
                  >
                    ▤ &nbsp; Export Report
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PROFILE — FIGMA-INSPIRED LAYOUT */}
        {activeNav === "profile" && (
          <div style={{ minHeight: "100%", display: "flex", flexDirection: "column", background: "#c8e8d8" }}>
            <div style={{ background: "#169c24", color: "#ffffff", padding: "12px 14px", display: "flex", alignItems: "center", gap: 12 }}>
              <button
                type="button"
                onClick={() => {
                  setActiveNav("home");
                  setActiveProfileSection(null);
                }}
                aria-label="Back to dashboard"
                style={{ background: "none", border: "none", color: "#fff", fontSize: 19, fontWeight: 700, cursor: "pointer", padding: 0, lineHeight: 1 }}
              >
                ‹
              </button>
              <div style={{ fontSize: 13, fontWeight: 800, flex: 1, textAlign: "center", marginRight: 18 }}>
                My Profile
              </div>
            </div>

            {/* White profile identity panel */}
            <div style={{ background: "#ffffff", padding: "10px 12px 12px", textAlign: "center", borderRadius: "0 0 12px 12px" }}>
              <div
                onClick={() => avatarInputRef.current?.click()}
                title="Upload profile photo"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") avatarInputRef.current?.click(); }}
                style={{ position: "relative", width: 66, height: 66, margin: "0 auto 4px", cursor: "pointer" }}
              >
                {profileAvatar ? (
                  <img
                    src={profileAvatar}
                    alt={displayName}
                    style={{ width: 66, height: 66, borderRadius: "50%", objectFit: "cover", border: "2px solid #86efac" }}
                  />
                ) : (
                  <div style={{ width: 66, height: 66, borderRadius: "50%", background: "#dcfce7", color: "#166534", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, fontWeight: 800, border: "2px solid #86efac" }}>
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span style={{ position: "absolute", right: -1, bottom: 0, width: 20, height: 20, borderRadius: "50%", background: "#ffffff", border: "1px solid #d1d5db", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, boxShadow: "0 1px 4px rgba(0,0,0,0.14)" }}>
                  📷
                </span>
              </div>

              {profileAvatar && (
                <button type="button" onClick={handleRemoveAvatar} style={{ background: "none", border: "none", color: "#6b7280", fontSize: 9, textDecoration: "underline", cursor: "pointer", marginBottom: 2 }}>
                  Remove photo
                </button>
              )}
              <div style={{ fontSize: 12, fontWeight: 800, color: "#111827", lineHeight: 1.25 }}>{displayName}</div>
              <div style={{ fontSize: 9, color: "#374151", lineHeight: 1.3, marginTop: 1 }}>
                {savedProfile?.agency || "SALCRA"}<br />
                {activeRole}
              </div>
            </div>

            {/* Mint-green account and settings area */}
            <div style={{ background: "#c8e8d8", padding: "7px 10px 12px", flex: 1, display: "grid", alignContent: "start", gap: 5 }}>
              <div style={{ fontSize: 9.5, fontWeight: 800, color: "#14532d", padding: "1px 2px" }}>My Account</div>
              <button
                type="button"
                onClick={() => setActiveProfileSection(activeProfileSection === "personal" ? null : "personal")}
                style={{ width: "100%", padding: "7px 9px", border: "1px solid #e5e7eb", background: "#ffffff", borderRadius: 7, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", fontSize: 9.5, color: "#111827", minHeight: 29 }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <UserRound size={12} color="#4b5563" />
                  Personal Data
                </span>
                <span>{activeProfileSection === "personal" ? "⌄" : "›"}</span>
              </button>

              {activeProfileSection === "personal" && (
                <div style={{ background: "#ffffff", border: "1px solid #d1d5db", borderRadius: 7, padding: "8px 10px", lineHeight: 1.65, color: "#374151", fontSize: 9 }}>
                  <div><b>Full Name:</b> {displayName}</div>
                  <div><b>Email:</b> {savedProfile?.email || user?.email || "—"}</div>
                  <div><b>Agency:</b> {savedProfile?.agency || "SALCRA"}</div>
                  <div><b>Role:</b> {activeRole}</div>
                </div>
              )}

              <div style={{ fontSize: 9.5, fontWeight: 800, color: "#14532d", padding: "3px 2px 0" }}>App Settings</div>
              <div style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 7, overflow: "hidden" }}>
                {[
                  { key: "notifications", label: "Notifications & Alerts", icon: "♧", detail: `Overdue bills: ${totals.overdueCount} · Upcoming/unpaid bills: ${totals.dueSoonCount}. Repayment deadline alerts are active.` },
                  { key: "security", label: "Account & Security", icon: "♙", detail: `Authenticated session active. Current permission: ${isDataViewer ? "Read-Only (Data Viewer)" : "Full Edit Access (Data Entry)"}.` },
                  { key: "preferences", label: "Preferences", icon: "⚙", detail: `Currency: MYR (RM) · Date Format: DD/MM/YYYY · System: ${SALCRA_FULL_NAME} Monitoring & Loan Repayment.` },
                  { key: "support", label: "Support & Legal", icon: "ⓘ", detail: `${SALCRA_FULL_NAME} Loan Repayment & Monitoring System prototype. Contact system administrator for access updates.` },
                ].map((item, index) => {
                  const isOpen = activeProfileSection === item.key;
                  return (
                    <div key={item.key} style={{ borderBottom: index < 3 ? "1px solid #e5e7eb" : "none" }}>
                      <button
                        type="button"
                        onClick={() => setActiveProfileSection(isOpen ? null : item.key)}
                        style={{ width: "100%", padding: "6px 9px", minHeight: 27, border: "none", background: isOpen ? "#f0fdf4" : "#ffffff", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", fontSize: 9.2, color: "#111827" }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                          <span style={{ width: 13, color: "#4b5563", fontSize: 11, textAlign: "center" }}>{item.icon}</span>
                          {item.label}
                        </span>
                        <span>{isOpen ? "⌄" : "›"}</span>
                      </button>
                      {isOpen && (
                        <div style={{ background: "#f9fafb", padding: "7px 10px 8px 29px", fontSize: 8.7, lineHeight: 1.5, color: "#374151" }}>
                          {item.detail}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleLogoutClick}
                style={{ marginTop: 5, width: "100%", padding: "7px 9px", minHeight: 29, borderRadius: 7, border: "1px solid #e5e7eb", background: "#ffffff", color: "#dc2626", fontWeight: 700, fontSize: 9.5, cursor: "pointer", display: "flex", alignItems: "center", gap: 7, textAlign: "left" }}
              >
                <span style={{ fontSize: 11 }}>⇥</span> Logout
              </button>
            </div>
          </div>
        )}

      </div>

      {confirmModal && !isDataViewer && (
        <div
          role="presentation"
          style={{
            position: "absolute", inset: 0, background: "rgba(17, 24, 39, 0.48)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 22, zIndex: 60,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="loan-confirm-title"
            style={{
              width: "100%", maxWidth: 290, background: "#ffffff", borderRadius: 16,
              padding: "20px 18px 17px", textAlign: "center",
              boxShadow: "0 14px 40px rgba(0,0,0,0.22)",
            }}
          >
            {confirmModal === "save" && (
              <>
                <div style={{ width: 48, height: 48, margin: "0 auto 11px", borderRadius: "50%", border: "1px solid #e5e7eb", background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 23, color: "#374151" }}>▣</div>
                <div id="loan-confirm-title" style={{ fontSize: 14, fontWeight: 800, color: "#111827", marginBottom: 8 }}>Save Changes?</div>
                <div style={{ fontSize: 11, lineHeight: 1.5, color: "#4b5563", margin: "0 4px 17px" }}>
                  Are you sure you want to save the changes to this loan information?
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
                  <button type="button" onClick={() => setConfirmModal(null)} style={{ minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>No</button>
                  <button type="button" onClick={applySavedDraft} style={{ minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #16a34a", background: "#70d99a", color: "#064e3b", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Yes</button>
                </div>
              </>
            )}

            {confirmModal === "saved" && (
              <>
                <div style={{ width: 48, height: 48, margin: "0 auto 11px", borderRadius: "50%", background: "#45c978", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, fontWeight: 700 }}>✓</div>
                <div id="loan-confirm-title" style={{ fontSize: 14, fontWeight: 800, color: "#111827", marginBottom: 8 }}>Changes Saved Successfully!</div>
                <div style={{ fontSize: 11, lineHeight: 1.5, color: "#4b5563", margin: "0 4px 17px" }}>
                  The loan information has been updated successfully.
                </div>
                <button type="button" onClick={() => setConfirmModal(null)} style={{ width: "100%", minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #16a34a", background: "#70d99a", color: "#064e3b", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Confirm</button>
              </>
            )}

            {confirmModal === "discard" && (
              <>
                <div style={{ width: 48, height: 48, margin: "0 auto 11px", borderRadius: "50%", border: "1px solid #f3e8b2", background: "#fffdf2", color: "#d6a928", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, fontWeight: 700 }}>△</div>
                <div id="loan-confirm-title" style={{ fontSize: 14, fontWeight: 800, color: "#111827", marginBottom: 8 }}>Discard Changes?</div>
                <div style={{ fontSize: 11, lineHeight: 1.5, color: "#4b5563", margin: "0 4px 17px" }}>
                  Are you sure you want to cancel? Any unsaved changes will be discarded.
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
                  <button type="button" onClick={() => setConfirmModal(null)} style={{ minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", color: "#111827", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>No</button>
                  <button type="button" onClick={() => { setDraftDetail({ ...detailRecord }); setIsEditingDetail(false); setConfirmModal(null); }} style={{ minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #dc2626", background: "#ef6464", color: "#ffffff", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Discard</button>
                </div>
              </>
            )}

            {confirmModal === "delete" && (
              <>
                <div style={{ width: 48, height: 48, margin: "0 auto 11px", borderRadius: "50%", background: "#fee2e2", color: "#b91c1c", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 800 }}>!</div>
                <div id="loan-confirm-title" style={{ fontSize: 14, fontWeight: 800, color: "#991b1b", marginBottom: 8 }}>Delete Loan Record?</div>
                <div style={{ fontSize: 11, lineHeight: 1.5, color: "#4b5563", margin: "0 4px 17px" }}>Are you sure you want to delete this loan record? This action cannot be undone.</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
                  <button type="button" onClick={() => { setConfirmModal(null); setPendingDeleteId(null); }} style={{ minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #9ca3af", background: "#ffffff", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                  <button type="button" onClick={handleDeleteRecord} style={{ minHeight: 34, padding: "7px 10px", borderRadius: 8, border: "1px solid #dc2626", background: "#ef6464", color: "#ffffff", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Delete</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {isAddModalOpen && !isDataViewer && (
        <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14, zIndex: 35 }}>
          <div style={{ width: "100%", background: "#ffffff", borderRadius: 16, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Add Loan Record</h3>
              <button type="button" onClick={() => setIsAddModalOpen(false)} style={{ background: "none", border: "none", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveNewRecord} style={{ display: "grid", gap: 9, fontSize: 12 }}>
              <input type="text" placeholder="Loan Code" value={newForm.code} onChange={(e) => setNewForm({ ...newForm, code: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db", boxSizing: "border-box" }} />
              <input type="text" required placeholder="Project Title" value={newForm.title} onChange={(e) => setNewForm({ ...newForm, title: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db", boxSizing: "border-box" }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input type="number" step="0.01" required placeholder="Loan Amount (RM)" value={newForm.budget} onChange={(e) => setNewForm({ ...newForm, budget: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db", boxSizing: "border-box" }} />
                <input type="number" step="0.01" placeholder="Paid Amount (RM)" value={newForm.repaid} onChange={(e) => setNewForm({ ...newForm, repaid: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db", boxSizing: "border-box" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <select value={newForm.unit} onChange={(e) => setNewForm({ ...newForm, unit: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db" }}>
                  <option value="Federal Government">Federal Government</option>
                  <option value="State Government">State Government</option>
                </select>
                <select value={newForm.status} onChange={(e) => setNewForm({ ...newForm, status: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db" }}>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Paid">Paid</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
              <button type="submit" style={{ marginTop: 4, width: "100%", padding: 10, borderRadius: 8, border: "none", background: "#169c24", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                Save Record
              </button>
            </form>
          </div>
        </div>
      )}

      <div
        style={{
          borderTop: "1px solid #e5e7eb",
          background: "#ffffff",
          padding: "8px 6px",
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          textAlign: "center",
        }}
      >
        {[
          { id: "home", icon: <Home size={17} strokeWidth={1.8} />, label: "Home" },
          { id: "records", icon: <ClipboardList size={16} strokeWidth={1.8} />, label: "Records" },
          { id: "reminders", icon: <BellRing size={16} strokeWidth={1.8} />, label: "Reminders" },
          { id: "generate", icon: <FileOutput size={16} strokeWidth={1.8} />, label: "Payment Generator" },
          { id: "profile", icon: <UserRound size={16} strokeWidth={1.8} />, label: "Profile" },
        ].map((tab) => {
          const active = activeNav === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveNav(tab.id);
                setDetailRecord(null);
                setIsEditingDetail(false);
                setShowNotePreview(false);
                setShowExportReport(false);
              }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: active ? "#169c24" : "#6b7280",
                fontWeight: active ? 700 : 500,
                fontSize: 9.5,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

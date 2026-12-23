import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginEmail, registerEmail, user } = useAuth();

  // Mula terus pada skrin Login (latar hijau lembut Figma)
  const [isRegister, setIsRegister] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleChoice, setRoleChoice] = useState("");
  const [agency, setAgency] = useState("");

  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem("salcra_saved_email");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  // Jika user sudah berjaya log masuk, terus bawa ke /dashboard
  useEffect(() => {
    if (user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (!email.trim() || !password) {
      setErrorMsg("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      if (rememberMe) {
        localStorage.setItem("salcra_saved_email", email.trim());
      } else {
        localStorage.removeItem("salcra_saved_email");
      }

      await loginEmail(email.trim(), password);
      navigate("/dashboard");
    } catch (err) {
      const code = err?.code || "";
      if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
        setErrorMsg("Invalid email or password. If you haven't registered yet, click Register below.");
      } else if (code.includes("too-many-requests")) {
        setErrorMsg("Too many failed attempts. Please wait a moment and try again.");
      } else {
        setErrorMsg(err?.message || "Failed to log in. Please check your credentials.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (!fullName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Please enter your email.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must contain at least 8 characters.");
      return;
    }
    if (!roleChoice) {
      setErrorMsg("Please choose a role (Data Viewer or Data Entry).");
      return;
    }
    if (!agency.trim()) {
      setErrorMsg("Please enter your agency name.");
      return;
    }

    setSubmitting(true);
    try {
      localStorage.setItem(
        "salcra_staff_profile",
        JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          role: roleChoice,
          agency: agency.trim(),
        })
      );

      await registerEmail(email.trim(), password);
      navigate("/dashboard");
    } catch (err) {
      const code = err?.code || "";
      if (code.includes("email-already-in-use")) {
        setErrorMsg("This email is already registered. Please go back and Log In.");
      } else if (code.includes("weak-password")) {
        setErrorMsg("Password is too weak. Use at least 8 characters with letters and numbers.");
      } else {
        setErrorMsg(err?.message || "Registration failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    setErrorMsg("");
    setInfoMsg("");
    if (!email.trim()) {
      setErrorMsg("Enter your email first to reset password.");
      return;
    }
    setInfoMsg("Please contact your SALCRA system administrator or register a new staff email.");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: isRegister ? "#f3f4f6" : "#cce8d4",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      {!isRegister ? (
        /* PAGE 1: LOGIN (Latar Hijau Lembut Figma) */
        <div
          style={{
            width: "100%",
            maxWidth: 390,
            background: "#cce8d4",
            borderRadius: 22,
            padding: "32px 22px 28px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
          }}
        >
          <h1
            style={{
              textAlign: "center",
              fontSize: 18,
              fontWeight: 700,
              color: "#111827",
              lineHeight: 1.35,
              margin: "0 0 26px",
            }}
          >
            SALCRA Monitoring
            <br />
            and Loan System
          </h1>

          <div style={{ fontSize: 11.5, color: "#1f2937", marginBottom: 12 }}>
            Enter your email and password to log in
          </div>

          {errorMsg && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: 12,
                padding: "8px 10px",
                borderRadius: 8,
                marginBottom: 12,
              }}
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #86efac",
                color: "#166534",
                fontSize: 12,
                padding: "8px 10px",
                borderRadius: 8,
                marginBottom: 12,
              }}
            >
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} style={{ display: "grid", gap: 12 }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Email
              </label>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  background: "#ffffff",
                  fontSize: 12.5,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{
                    width: "100%",
                    padding: "10px 38px 10px 12px",
                    borderRadius: 8,
                    border: "1px solid #d1d5db",
                    background: "#ffffff",
                    fontSize: 12.5,
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "#9ca3af",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 11.5,
              }}
            >
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  color: "#374151",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me?
              </label>

              <button
                type="button"
                onClick={handleForgotPassword}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#2563eb",
                  fontSize: 11.5,
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                Forget password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 6,
                width: "100%",
                padding: "11px 16px",
                borderRadius: 8,
                border: "none",
                background: "#169c24",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: submitting ? "not-allowed" : "pointer",
                boxShadow: "0 4px 10px rgba(22, 156, 36, 0.25)",
              }}
            >
              {submitting ? "Logging in..." : "Log In"}
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                setInfoMsg("");
                setIsRegister(true);
              }}
              style={{
                width: "100%",
                padding: "11px 16px",
                borderRadius: 8,
                border: "none",
                background: "#169c24",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: "pointer",
                boxShadow: "0 4px 10px rgba(22, 156, 36, 0.25)",
              }}
            >
              Register
            </button>
          </form>
        </div>
      ) : (
        /* PAGE 1B: STAFF REGISTRATION (Bila Klik Butang Register) */
        <div
          style={{
            width: "100%",
            maxWidth: 390,
            background: "#ffffff",
            borderRadius: 22,
            padding: "20px 22px 26px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setErrorMsg("");
              setInfoMsg("");
              setIsRegister(false);
            }}
            aria-label="Back to Login"
            style={{
              background: "transparent",
              border: "none",
              fontSize: 18,
              fontWeight: 700,
              color: "#111827",
              cursor: "pointer",
              padding: 0,
              marginBottom: 4,
            }}
          >
            &lt;
          </button>

          <h1
            style={{
              textAlign: "center",
              fontSize: 18,
              fontWeight: 800,
              color: "#111827",
              margin: "0 0 18px",
            }}
          >
            Staff Registration
          </h1>

          {errorMsg && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: 12,
                padding: "8px 10px",
                borderRadius: 8,
                marginBottom: 12,
              }}
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleRegisterSubmit} style={{ display: "grid", gap: 12 }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 12.5,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Email
              </label>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 12.5,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{
                    width: "100%",
                    padding: "10px 38px 10px 12px",
                    borderRadius: 8,
                    border: "1px solid #d1d5db",
                    fontSize: 12.5,
                    boxSizing: "border-box",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "#6b7280",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div style={{ fontSize: 10.5, color: "#6b7280", marginTop: 4 }}>
                Password must contain at least 8 characters
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Role
              </label>
              <select
                value={roleChoice}
                onChange={(e) => setRoleChoice(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 12.5,
                  background: "#ffffff",
                  color: roleChoice ? "#111827" : "#9ca3af",
                  boxSizing: "border-box",
                }}
              >
                <option value="">Choose Role</option>
                <option value="Data Viewer">Data Viewer</option>
                <option value="Data Entry">Data Entry</option>
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#111827",
                  marginBottom: 4,
                }}
              >
                Agency
              </label>
              <input
                type="text"
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder="Enter your agency name"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 12.5,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: 10,
                width: "100%",
                padding: "11px 16px",
                borderRadius: 8,
                border: "none",
                background: "#169c24",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: submitting ? "not-allowed" : "pointer",
                opacity: submitting ? 0.75 : 1,
              }}
            >
              {submitting ? "Signing Up..." : "Sign Up"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

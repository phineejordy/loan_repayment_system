import { useState } from "react";
import "./LoginPage.css";

const SALCRA_LOGO_URL =
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT_TEaVdD6R9LTQnxW39PzcBBAiS6thmkVX8DzAo3aauw&s=10";
const STORAGE_KEY_REDIRECT = "salcra_pending_redirect";
const REMEMBERED_EMAIL_KEY = "salcra_remembered_email";

export default function LoginPage({ onLoginSuccess }) {
  const existingProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem("salcra_staff_profile") || "null");
    } catch {
      return null;
    }
  })();

  const rememberedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
  const [email, setEmail] = useState(
    existingProfile?.email || rememberedEmail || localStorage.getItem("salcra_demo_user") || ""
  );
  const [password, setPassword] = useState("");
  // Role remains part of the saved staff profile, but is not selected on the login screen.
  const [role] = useState(
    existingProfile?.role || localStorage.getItem("salcra_user_role") || "Data Entry"
  );
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (!password.trim()) {
      setErrorMsg("Please enter your password.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setInfoMsg("");

    const derivedName =
      existingProfile?.email === trimmedEmail && existingProfile?.fullName
        ? existingProfile.fullName
        : trimmedEmail.split("@")[0];

    const updatedProfile = {
      fullName: derivedName,
      email: trimmedEmail,
      agency: existingProfile?.agency || "SALCRA",
      role,
    };

    let targetUrl = "/dashboard";

    try {
      localStorage.setItem("salcra_demo_user", trimmedEmail);
      localStorage.setItem("salcra_user_role", role);
      localStorage.setItem("salcra_staff_profile", JSON.stringify(updatedProfile));

      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      const pendingRedirect = (localStorage.getItem(STORAGE_KEY_REDIRECT) || "").trim();
      if (pendingRedirect.startsWith("/view")) {
        targetUrl = pendingRedirect;
        localStorage.removeItem(STORAGE_KEY_REDIRECT);
      }
    } catch {
      // Continue with the current session if browser storage is unavailable.
    }

    if (typeof onLoginSuccess === "function") {
      onLoginSuccess(updatedProfile);
    }

    window.location.assign(targetUrl);
  };

  const handleForgotPassword = () => {
    setErrorMsg("");
    setInfoMsg("Please contact your SALCRA system administrator to reset your password.");
  };

  return (
    <main className="salcra-login-page">
      <section className="salcra-login-panel" aria-label="SALCRA staff login">
        <header className="salcra-login-header">
          <div className="salcra-logo-frame">
            <img src={SALCRA_LOGO_URL} alt="SALCRA logo" className="salcra-logo" />
          </div>
          <h1 className="salcra-login-title">SALCRA Monitoring<br />and Loan System</h1>
          <p className="salcra-login-intro">Enter your email and password to log in</p>
        </header>

        {errorMsg && <div className="salcra-login-message error" role="alert">{errorMsg}</div>}
        {infoMsg && <div className="salcra-login-message info" role="status">{infoMsg}</div>}

        <form className="salcra-login-form" onSubmit={handleLogin}>
          <div className="salcra-field">
            <label htmlFor="salcra-email">Email</label>
            <input
              id="salcra-email"
              type="email"
              autoComplete="email"
              required
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="salcra-field">
            <label htmlFor="salcra-password">Password</label>
            <div className="salcra-password-wrap">
              <input
                id="salcra-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                className="salcra-password-toggle"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="salcra-login-options">
            <label className="salcra-remember-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me?</span>
            </label>
            <button type="button" className="salcra-forgot-link" onClick={handleForgotPassword}>
              Forgot password?
            </button>
          </div>

          <div className="salcra-login-actions">
            <button className="salcra-primary-button" type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Log In"}
            </button>
            <button
              className="salcra-primary-button"
              type="button"
              onClick={() => window.location.assign("/register")}
            >
              Register
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

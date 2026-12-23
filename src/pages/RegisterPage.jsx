import { useState } from "react";
import "./RegisterPage.css";

const SALCRA_LOGO_URL =
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT_TEaVdD6R9LTQnxW39PzcBBAiS6thmkVX8DzAo3aauw&s=10";
const STORAGE_KEY_REDIRECT = "salcra_pending_redirect";

export default function RegisterPage({ onRegisterSuccess }) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "",
    agency: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successOpen, setSuccessOpen] = useState(false);
  const [successTarget, setSuccessTarget] = useState("/dashboard");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const agency = form.agency.trim();

    if (!fullName) return setErrorMsg("Please enter your full name.");
    if (!email || !email.includes("@")) return setErrorMsg("Please enter a valid email address.");
    if (form.password.length < 8) return setErrorMsg("Password must contain at least 8 characters.");
    if (!form.role) return setErrorMsg("Please choose a role.");
    if (!agency) return setErrorMsg("Please enter your agency name.");

    setSubmitting(true);

    const profileData = {
      fullName,
      email,
      agency,
      role: form.role,
      registeredAt: new Date().toISOString(),
    };

    let targetUrl = "/dashboard";
    try {
      localStorage.setItem("salcra_staff_profile", JSON.stringify(profileData));
      localStorage.setItem("salcra_demo_user", email);
      localStorage.setItem("salcra_user_role", form.role);

      const pendingRedirect = (localStorage.getItem(STORAGE_KEY_REDIRECT) || "").trim();
      if (pendingRedirect.startsWith("/view")) {
        targetUrl = pendingRedirect;
        localStorage.removeItem(STORAGE_KEY_REDIRECT);
      }
    } catch {
      // Continue with the in-memory registration flow if storage is unavailable.
    }

    setSuccessTarget(targetUrl);
    setSuccessOpen(true);
    setSubmitting(false);

    if (typeof onRegisterSuccess === "function") {
      onRegisterSuccess(profileData);
    }
  };

  const confirmSuccess = () => {
    window.location.assign(successTarget);
  };

  return (
    <main className="register-page">
      <div className="register-device">
        <header className="register-topbar">
          <button
            className="register-back"
            type="button"
            aria-label="Back to sign in"
            onClick={() => window.location.assign("/login")}
          >
            ‹
          </button>
          <span>Staff Registration</span>
          <span className="register-topbar-spacer" aria-hidden="true" />
        </header>

        <section className="register-content">
          <div className="register-brand">
            <div className="register-logo-frame">
              <img src={SALCRA_LOGO_URL} alt="SALCRA logo" />
            </div>
            <p className="register-authority">
              SARAWAK LAND CONSOLIDATION AND REHABILITATION AUTHORITY
            </p>
            <h1>Create Staff Account</h1>
            <p className="register-subtitle">SALCRA Loan Repayment &amp; Monitoring System</p>
          </div>

          {errorMsg && <div className="register-error" role="alert">{errorMsg}</div>}

          <form className="register-form" onSubmit={handleSubmit}>
            <div className="register-field">
              <label htmlFor="register-full-name">Full Name</label>
              <input
                id="register-full-name"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                value={form.fullName}
                onChange={(event) => handleChange("fullName", event.target.value)}
                required
              />
            </div>

            <div className="register-field">
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={form.email}
                onChange={(event) => handleChange("email", event.target.value)}
                required
              />
            </div>

            <div className="register-field">
              <label htmlFor="register-password">Password</label>
              <div className="register-password-wrap">
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(event) => handleChange("password", event.target.value)}
                  required
                />
                <button
                  className="register-password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <small className="register-hint">Password must contain at least 8 characters.</small>
            </div>

            <div className="register-field register-role-field">
              <label id="register-role-label">Role</label>
              <button
                className={`register-role-select ${roleOpen ? "is-open" : ""}`}
                type="button"
                aria-labelledby="register-role-label"
                aria-expanded={roleOpen}
                onClick={() => setRoleOpen((open) => !open)}
              >
                <span className={form.role ? "has-value" : "placeholder"}>
                  {form.role || "Choose Role"}
                </span>
                <span className="register-chevron">⌄</span>
              </button>
              {roleOpen && (
                <div className="register-role-options">
                  {["Data Viewer", "Data Entry"].map((role) => (
                    <button
                      type="button"
                      key={role}
                      onClick={() => {
                        handleChange("role", role);
                        setRoleOpen(false);
                      }}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="register-field">
              <label htmlFor="register-agency">Agency</label>
              <input
                id="register-agency"
                type="text"
                placeholder="Enter your agency name"
                value={form.agency}
                onChange={(event) => handleChange("agency", event.target.value)}
                required
              />
            </div>

            <button className="register-submit" type="submit" disabled={submitting}>
              {submitting ? "Signing Up..." : "Sign Up"}
            </button>
          </form>

          <p className="register-login-link">
            Already have an account?{" "}
            <button type="button" onClick={() => window.location.assign("/login")}>Login</button>
          </p>
        </section>
      </div>

      {successOpen && (
        <div className="register-modal-backdrop" role="presentation">
          <section className="register-success-modal" role="dialog" aria-modal="true" aria-labelledby="register-success-title">
            <div className="register-success-icon" aria-hidden="true">✓</div>
            <h2 id="register-success-title">Your account has been registered successfully</h2>
            <button type="button" onClick={confirmSuccess}>Confirm</button>
          </section>
        </div>
      )}
    </main>
  );
}

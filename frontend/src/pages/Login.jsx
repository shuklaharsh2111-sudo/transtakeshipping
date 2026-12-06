
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole, Mail, Eye, EyeOff, ArrowRight, Ship } from "lucide-react";
import { api } from "../services/api";
import { validateLoginForm } from "../utils/validators";
import '../styles/Login.css';
const roleRoutes = {
  admin: "/admin/dashboard",
  telecaller: "/telecaller/dashboard",
  finance: "/finance/dashboard",
  customer_service: "/customer-service/dashboard"
};

export default function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const validationErrors = validateLoginForm({ identifier, password });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }
    setFieldErrors({});

    try {
      setLoading(true);

      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier: identifier.trim(),
          password
        })
      });

      const role = data.user?.role;
      const destination = roleRoutes[role];

      if (!destination) {
        setError("Your account role is not recognized.");
        return;
      }

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-brand-panel">
        <div className="login-brand">
          <div className="brand-mark">T</div>
          <div>
            <strong>TRANSTAKE</strong>
            <span>SHIPPING SOLUTIONS</span>
          </div>
        </div>

        <div className="login-brand-content">
          <div className="login-icon">
            <Ship size={35} />
          </div>
          <p className="login-eyebrow">SHIPPING MANAGEMENT PLATFORM</p>
          <h1>Move your business forward.</h1>
          <p>
            One connected workspace to manage your operations,
            customers, shipments and finances.
          </p>
        </div>

        <div className="login-panel-footer">
          Customs Clearing &amp; Freight Forwarding
        </div>
      </div>

      <div className="login-form-panel">
        <div className="login-form-container">
          <div className="login-mobile-brand">
            <div className="brand-mark">T</div>
            <strong>TRANSTAKE</strong>
          </div>

          <p className="form-eyebrow">WELCOME BACK</p>
          <h2>Sign in to your account</h2>
          <p className="form-description">
            Enter your credentials to access your workspace.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label>Email address or contact number</label>
              <div className={`input-wrapper ${fieldErrors.identifier ? "input-error" : ""}`}>
                <Mail size={19} />
                <input
                  type="text"
                  placeholder="Enter email or contact number"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: "" }));
                    }
                  }}
                  autoComplete="username"
                />
              </div>
              {fieldErrors.identifier && (
                <span className="field-error-text">{fieldErrors.identifier}</span>
              )}
            </div>

            <div className="form-field">
              <label>Password</label>
              <div className={`input-wrapper ${fieldErrors.password ? "input-error" : ""}`}>
                <LockKeyhole size={19} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field-error-text">{fieldErrors.password}</span>
              )}
            </div>

            {error && <div className="login-error">{error}</div>}

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <ArrowRight size={19} />}
            </button>
          </form>

          <p className="login-security-note">
            Secure employee access · Authorized accounts only
          </p>
        </div>

        <div className="login-copyright">
          © {new Date().getFullYear()} TranStake Shipping Solutions
        </div>
      </div>
    </div>
  );
}

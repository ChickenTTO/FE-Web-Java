import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getDeviceName } from "../utils/deviceInfo";
import { useClinic } from "../contexts/ClinicContext";
import { DEMO_MODE, homeFor, uid, dateAfter } from "../services/clinicStore";
import {
  Cross,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  Laptop,
  CheckCircle2,
} from "lucide-react";

const DEMO_ROLES = [
  { id: "demo-admin", label: "Quản trị viên", role: "ADMIN" },
  { id: "demo-doctor", label: "Bác sĩ", role: "DOCTOR" },
  { id: "demo-staff", label: "Lễ tân / Kho", role: "STAFF" },
  { id: "demo-patient", label: "Bệnh nhân", role: "PATIENT" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginDemo } = useAuth();
  const { db, commit } = useClinic();

  const currentDeviceName = getDeviceName();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const demo = (profile, redirectBack = false) => {
    const sessionId = uid();
    commit(
      (n) => {
        n.sessions.unshift({
          id: sessionId,
          userId: profile.id,
          deviceName: currentDeviceName,
          lastUsedAt: new Date().toISOString(),
          expiresAt: dateAfter(7),
          isRevoked: false,
        });
        n.auditLogs.unshift({
          id: uid(),
          userName: profile.fullName || profile.name,
          action: "LOGIN_SUCCESS",
          at: new Date().toISOString(),
          reason: `Đăng nhập (${profile.role}) trên ${currentDeviceName}`,
        });
      },
      `Xin chào ${profile.fullName || profile.name}.`,
    );
    const u = loginDemo({ ...profile, sessionId });
    const target =
      redirectBack && location.state?.from?.pathname
        ? location.state.from.pathname
        : homeFor(u);
    navigate(target, { replace: true });
  };

  const handleQuickDemo = (demoId) => {
    setErrorMessage("");
    const profile = db.users.find((u) => u.id === demoId);
    if (!profile) {
      setErrorMessage("Không tìm thấy tài khoản mẫu. Hãy khôi phục dữ liệu mẫu.");
      return;
    }
    if (profile.isActive === false) {
      setErrorMessage("Tài khoản mẫu này đang bị khóa.");
      return;
    }
    demo(profile, false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!identifier.trim() || !password.trim()) {
      setErrorMessage("Vui lòng nhập đầy đủ tài khoản đăng nhập và mật khẩu.");
      return;
    }

    setIsLoading(true);
    try {
      if (DEMO_MODE) {
        const account = identifier.trim().toLowerCase();
        const profile = db.users.find((u) =>
          [u.username, u.email, u.phone, u.id?.replace("demo-", "")].some(
            (value) => value && String(value).toLowerCase() === account,
          ),
        );
        const expectedPassword = profile?.password || "123456";
        if (!profile || password !== expectedPassword) {
          throw new Error("Tài khoản hoặc mật khẩu không chính xác.");
        }
        if (profile.isActive === false) {
          throw new Error("Tài khoản đã bị vô hiệu hóa.");
        }
        demo(profile, true);
        return;
      }
      const result = await login(identifier.trim(), password);
      navigate(location.state?.from?.pathname || homeFor(result.user), {
        replace: true,
      });
    } catch (error) {
      const serverMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        (error.response?.status === 401
          ? "Tài khoản hoặc mật khẩu không chính xác."
          : "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại dịch vụ Backend.");
      setErrorMessage(serverMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="d-flex align-items-center justify-content-center min-vh-100"
      style={{
        background: "#e5e5e5",
        padding: "1.5rem",
      }}
    >
      <div
        className="card border-0"
        style={{
          maxWidth: "460px",
          width: "100%",
          borderRadius: "32px",
          boxShadow: "none",
          overflow: "hidden",
        }}
      >
        {/* Card Header with Brand */}
        <div
          className="text-white text-center py-4 px-4"
          style={{
            background: "var(--color-primary-blue)",
          }}
        >
          <div
            className="mx-auto mb-2 d-flex align-items-center justify-content-center"
            style={{
              width: 50,
              height: 50,
              borderRadius: 16,
              background: "#ffffff",
            }}
          >
            <Cross size={26} color="var(--color-primary-blue)" strokeWidth={2.5} />
          </div>
          <h3 className="heading-title mb-1" style={{ fontSize: 28, lineHeight: 1.1 }}>
            MediCare Portal
          </h3>
          <p
            className="mb-0"
            style={{ fontSize: "0.875rem", color: "rgba(255, 255, 255, 0.85)" }}
          >
            Hệ thống quản lý phòng khám, lịch hẹn & kho vật tư
          </p>
        </div>

        {/* Card Body */}
        <div className="card-body p-4">
          <div className="d-flex align-items-center justify-content-between mb-4">
            <h5
              className="heading-title mb-0"
              style={{ fontSize: 20, color: "var(--color-primary-blue)" }}
            >
              Đăng nhập tài khoản
            </h5>
            <Link
              to="/"
              className="text-decoration-none d-flex align-items-center gap-1"
              style={{ fontSize: "0.85rem", color: "#444444" }}
            >
              <ArrowLeft size={14} /> Trang chủ
            </Link>
          </div>

          {errorMessage && (
            <div
              className="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mb-3 border-0"
              role="alert"
              style={{ borderRadius: "16px", fontSize: "0.875rem" }}
            >
              <AlertCircle size={18} className="flex-shrink-0" />
              <div>{errorMessage}</div>
            </div>
          )}

          {location.state?.registered && (
            <div
              className="d-flex align-items-center gap-2 py-2 px-3 mb-3"
              role="status"
              style={{
                borderRadius: "16px",
                fontSize: "0.875rem",
                background: "#d1ffca",
                color: "#1355b0",
              }}
            >
              <CheckCircle2 size={18} className="flex-shrink-0" />
              <span>Đăng ký thành công. Vui lòng đăng nhập.</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Identifier Field (username/email/phone) */}
            <div className="mb-3">
              <label htmlFor="identifier" className="form-label text-secondary">
                Tên đăng nhập / Email / SĐT
              </label>
              <div className="input-group">
                <span
                  className="input-group-text border-end-0"
                  style={{
                    background: "#ffffff",
                    border: "1.5px solid #c6c6c6",
                    color: "#444444",
                  }}
                >
                  <User size={18} />
                </span>
                <input
                  type="text"
                  id="identifier"
                  name="identifier"
                  className="form-control border-start-0"
                  placeholder="VD: admin, doctor, staff, patient..."
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  disabled={isLoading}
                  autoFocus
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="mb-3">
              <label htmlFor="password" className="form-label text-secondary">
                Mật khẩu
              </label>
              <div className="input-group">
                <span
                  className="input-group-text border-end-0"
                  style={{
                    background: "#ffffff",
                    border: "1.5px solid #c6c6c6",
                    color: "#444444",
                  }}
                >
                  <Lock size={18} />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  className="form-control border-start-0 border-end-0"
                  placeholder="Nhập mật khẩu..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={isLoading}
                  required
                />
                <button
                  type="button"
                  className="btn btn-light border border-start-0"
                  style={{
                    background: "#ffffff",
                    border: "1.5px solid #c6c6c6",
                    color: "#444444",
                  }}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Device Info & Remember Me */}
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label
                  className="form-check-label text-muted"
                  htmlFor="rememberMe"
                  style={{ fontSize: "0.85rem" }}
                >
                  Ghi nhớ đăng nhập
                </label>
              </div>

              <span
                className="text-muted d-flex align-items-center gap-1"
                style={{ fontSize: "0.78rem" }}
                title={`Thiết bị: ${currentDeviceName}`}
              >
                <Laptop size={13} color="var(--color-primary-blue)" />
                <span className="text-truncate" style={{ maxWidth: "140px" }}>
                  {currentDeviceName}
                </span>
              </span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary w-100 py-2 fw-medium d-flex align-items-center justify-content-center gap-2"
              style={{
                borderRadius: "8px",
                boxShadow: "none",
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  <span>Đang đăng nhập...</span>
                </>
              ) : (
                <span>Đăng nhập</span>
              )}
            </button>
          </form>

          {DEMO_MODE && (
            <div className="clinic-demo-login">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="mono-label" style={{ color: "#1355b0" }}>
                  ĐĂNG NHẬP NHANH (XEM THỬ)
                </span>
                <span className="mint-tag" style={{ padding: "3px 10px" }}>
                  MK: 123456
                </span>
              </div>
              <div className="clinic-demo-grid">
                {DEMO_ROLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="btn btn-light"
                    onClick={() => handleQuickDemo(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p
                className="mb-0 mt-2"
                style={{ fontSize: "0.75rem", color: "#555", lineHeight: 1.5 }}
              >
                Hoặc nhập tài khoản: <code>admin</code>, <code>doctor</code>,{" "}
                <code>staff</code>, <code>patient</code> (mật khẩu <code>123456</code>).
              </p>
            </div>
          )}

          <p className="mt-3 mb-0 text-center" style={{ fontSize: "0.9rem", color: "#444" }}>
            Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
          </p>

          {/* Security Note */}
          <div
            className="mt-3 p-2 text-center text-muted d-flex align-items-center justify-content-center gap-1"
            style={{
              fontSize: "0.75rem",
              background: "#f3f3f3",
              borderRadius: "16px",
              border: 0,
            }}
          >
            <ShieldCheck size={14} color="var(--color-primary-blue)" />
            <span>
              {DEMO_MODE
                ? "Chế độ dữ liệu mẫu cục bộ · Dễ dàng chuyển sang API BE sau"
                : "Phiên làm việc bảo mật tự động bằng Token Cookies"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

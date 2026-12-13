import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Cross, ArrowLeft, AlertCircle } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useClinic } from "../contexts/ClinicContext";
import { Field } from "../components/ClinicUI";
import { uid, dateAfter, DEMO_MODE } from "../services/clinicStore";
import { clinicApi } from "../services/clinicApi";
import { getDeviceName } from "../utils/deviceInfo";

export default function RegisterPage() {
  const { commit } = useClinic();
  const { loginDemo } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const fullName = String(f.fullName || "").trim();
    const phone = String(f.phone || "").trim();
    const email = String(f.email || "").trim().toLowerCase();

    if (!/^0[35789]\d{8}$/.test(phone)) {
      setError("Số điện thoại Việt Nam không hợp lệ (10 chữ số, đầu 03/05/07/08/09).");
      return;
    }
    if (f.password !== f.confirm) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setLoading(true);
    try {
      if (DEMO_MODE) {
        const sessionId = uid();
        const deviceName = getDeviceName();
        const created = commit((n) => {
          const dupPhone = n.users.some((u) => u.phone === phone);
          const dupEmail = Boolean(email) && n.users.some((u) => u.email?.toLowerCase() === email);
          if (dupPhone || dupEmail) {
            throw new Error("Email hoặc số điện thoại đã được sử dụng.");
          }
          const newUser = {
            id: uid(),
            username: phone,
            name: fullName,
            fullName,
            email,
            phone,
            password: f.password,
            role: "PATIENT",
            isActive: true,
          };
          n.users.push(newUser);
          n.patients.push({
            id: uid(),
            userId: newUser.id,
            name: fullName,
            phone,
            gender: f.gender || "Khác",
            relationship: "Bản thân",
            medicalHistory: "",
          });
          n.sessions.unshift({
            id: sessionId,
            userId: newUser.id,
            deviceName,
            lastUsedAt: new Date().toISOString(),
            expiresAt: dateAfter(7),
            isRevoked: false,
          });
          n.auditLogs.unshift({
            id: uid(),
            userName: fullName,
            action: "REGISTER",
            at: new Date().toISOString(),
            reason: "Đăng ký tài khoản bệnh nhân mới",
          });
          return newUser;
        }, "Đăng ký tài khoản thành công.");
        loginDemo({ ...created, sessionId });
        navigate("/profiles", { replace: true });
      } else {
        await clinicApi.register({
          fullName,
          phone,
          ...(email ? { email } : {}),
          password: f.password,
        });
        navigate("/login", { state: { registered: true } });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="clinic-auth">
      <div
        className="card border-0"
        style={{
          width: "480px",
          maxWidth: "100%",
          borderRadius: "32px",
          overflow: "hidden",
        }}
      >
        <div
          className="text-white text-center py-4 px-4"
          style={{ background: "var(--color-primary-blue)" }}
        >
          <div
            className="mx-auto mb-2 d-flex align-items-center justify-content-center"
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              background: "#ffffff",
            }}
          >
            <Cross size={24} color="var(--color-primary-blue)" strokeWidth={2.5} />
          </div>
          <h1 className="heading-title mb-1" style={{ fontSize: 26, lineHeight: 1.1 }}>
            Tạo tài khoản MediCare
          </h1>
          <p className="mb-0" style={{ fontSize: "0.875rem", color: "rgba(255,255,255,0.85)" }}>
            Quản lý hồ sơ sức khỏe và đặt lịch khám cho bạn & gia đình
          </p>
        </div>

        <div className="card-body p-4">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <span className="mono-label" style={{ color: "#1355b0" }}>
              ĐĂNG KÝ BỆNH NHÂN
            </span>
            <Link
              to="/"
              className="text-decoration-none d-flex align-items-center gap-1"
              style={{ fontSize: "0.85rem", color: "#444" }}
            >
              <ArrowLeft size={14} /> Trang chủ
            </Link>
          </div>

          {DEMO_MODE && (
            <div className="clinic-callout mb-3" style={{ padding: "12px 14px", fontSize: 13 }}>
              Bản xem thử: tạo tài khoản bệnh nhân mẫu trên trình duyệt và tự động tạo hồ sơ cá nhân.
            </div>
          )}

          {error && (
            <div
              className="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mb-3 border-0"
              role="alert"
              style={{ borderRadius: "16px", fontSize: "0.875rem" }}
            >
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={submit}>
            <Field label="Họ và tên">
              <input
                className="form-control"
                name="fullName"
                placeholder="Nguyễn Văn An"
                autoComplete="name"
                required
                minLength={3}
                maxLength={100}
              />
            </Field>
            <div className="clinic-form-grid mb-3">
              <Field label="Số điện thoại">
                <input
                  className="form-control"
                  name="phone"
                  type="tel"
                  placeholder="0901234567"
                  autoComplete="tel"
                  required
                />
              </Field>
              <Field label="Giới tính">
                <select className="form-select" name="gender" defaultValue="Nam">
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </Field>
            </div>
            <Field label="Email (không bắt buộc)">
              <input
                className="form-control"
                name="email"
                type="email"
                placeholder="email@example.com"
                autoComplete="email"
              />
            </Field>
            <div className="clinic-form-grid">
              <Field label="Mật khẩu (tối thiểu 6 ký tự)">
                <input
                  className="form-control"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={50}
                  required
                />
              </Field>
              <Field label="Xác nhận mật khẩu">
                <input
                  className="form-control"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={50}
                  required
                />
              </Field>
            </div>
            <label className="d-flex gap-2 align-items-start my-3" style={{ fontSize: 13, color: "#444" }}>
              <input type="checkbox" className="form-check-input mt-1" required />
              <span>Tôi đồng ý sử dụng thông tin cá nhân để đặt lịch và quản lý hồ sơ khám bệnh tại MediCare.</span>
            </label>
            <button className="btn btn-primary w-100 py-2" disabled={loading}>
              {loading ? "Đang tạo tài khoản..." : "Đăng ký ngay"}
            </button>
          </form>

          <p className="mt-3 mb-0 text-center" style={{ fontSize: "0.9rem", color: "#444" }}>
            Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

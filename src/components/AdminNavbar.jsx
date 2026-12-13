import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  LogOut,
  Menu,
  CalendarDays,
  Package,
  Wrench,
  Receipt,
  Stethoscope,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { workspaceNav } from "../config/navigation";
import {
  roleOf,
  stock,
  today,
  dateAfter,
  dateVN,
  money,
} from "../services/clinicStore";
import { useAuth } from "../contexts/AuthContext";
import { useClinic } from "../contexts/ClinicContext";

const routeTitles = {
  "/booking": { title: "Đặt lịch khám", subtitle: "Quản lý lịch hẹn và đặt phòng khám" },
  "/admin": { title: "Dashboard Admin", subtitle: "Thống kê và báo cáo tổng quan" },
  "/equipment": { title: "Thiết bị y tế", subtitle: "Quản lý thiết bị và trạng thái bảo trì" },
};

const ROLE_LABELS = {
  ADMIN: "Quản trị viên",
  DOCTOR: "Bác sĩ chuyên khoa",
  STAFF: "Lễ tân / Quản lý kho",
  PATIENT: "Bệnh nhân",
};

export default function AdminNavbar({ onMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { db, isDemo } = useClinic();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    if (!notifOpen) return;
    const onPointer = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [notifOpen]);

  const role = roleOf(user);
  const navItem = workspaceNav.find((i) => i[2] === location.pathname);
  const meta = navItem
    ? { title: navItem[1], subtitle: `${navItem[0]} / MediCare` }
    : routeTitles[location.pathname] || routeTitles["/admin"];

  const displayName = user?.fullName || user?.name || user?.username || "Người dùng";
  const displayRole = ROLE_LABELS[role] || role;
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(-2)
      .toUpperCase() || "MC";

  const alerts = [];
  if (isDemo) {
    if (["ADMIN", "STAFF"].includes(role)) {
      const pendingApts = db.appointments.filter((a) => a.status === "pending");
      if (pendingApts.length) {
        alerts.push({
          id: "pending-apts",
          icon: CalendarDays,
          tone: "warn",
          title: `${pendingApts.length} lịch hẹn chờ xác nhận`,
          sub: "Kiểm tra và tiếp nhận tại mục Lịch hẹn",
          to: "/appointments",
        });
      }
      const lowSupplies = db.supplies.filter(
        (s) => stock(db, s.id) <= s.minStockLevel,
      );
      if (lowSupplies.length) {
        alerts.push({
          id: "low-stock",
          icon: Package,
          tone: "warn",
          title: `${lowSupplies.length} vật tư dưới ngưỡng tồn`,
          sub: lowSupplies
            .slice(0, 2)
            .map((s) => s.name)
            .join(", "),
          to: "/inventory",
        });
      }
      const expiringBatches = db.batches.filter(
        (b) =>
          b.status === "active" &&
          b.expirationDate > today() &&
          b.expirationDate <= dateAfter(30) &&
          b.remainingQuantity > 0,
      );
      if (expiringBatches.length) {
        alerts.push({
          id: "expiring-batches",
          icon: Package,
          tone: "warn",
          title: `${expiringBatches.length} lô vật tư sắp hết hạn`,
          sub: `Gần nhất: ${expiringBatches[0].batchNumber} (${dateVN(expiringBatches[0].expirationDate)})`,
          to: "/inventory/batches",
        });
      }
      const maintenanceEq = (db.equipment || []).filter(
        (eq) => eq.status === "Maintenance",
      );
      if (maintenanceEq.length) {
        alerts.push({
          id: "eq-maint",
          icon: Wrench,
          tone: "info",
          title: `${maintenanceEq.length} thiết bị đang bảo trì`,
          sub: maintenanceEq.map((e) => e.code).join(", "),
          to: "/equipment",
        });
      }
    } else if (role === "DOCTOR") {
      const doctor = db.doctors.find((d) => d.userId === user?.id);
      const waiting = db.appointments.filter(
        (a) =>
          a.status === "confirmed" &&
          db.schedules.some(
            (s) => s.id === a.scheduleId && s.doctorId === doctor?.id,
          ),
      );
      if (waiting.length) {
        alerts.push({
          id: "doc-waiting",
          icon: Stethoscope,
          tone: "ok",
          title: `${waiting.length} bệnh nhân đang chờ khám`,
          sub: "Mở danh sách tiếp nhận để khám & kê đơn",
          to: "/consultations",
        });
      }
    } else if (role === "PATIENT") {
      const myPatientIds = new Set(
        db.patients.filter((p) => p.userId === user?.id).map((p) => p.id),
      );
      const myApts = db.appointments.filter((a) =>
        myPatientIds.has(a.patientId),
      );
      const upcoming = myApts.filter((a) =>
        ["pending", "confirmed"].includes(a.status),
      );
      if (upcoming.length) {
        alerts.push({
          id: "pat-upcoming",
          icon: CalendarDays,
          tone: "ok",
          title: `Bạn có ${upcoming.length} lịch hẹn sắp tới`,
          sub: `Gần nhất: ${upcoming[0].appointmentCode} (STT ${upcoming[0].queueNumber})`,
          to: "/my-appointments",
        });
      }
      const unpaid = myApts.filter(
        (a) =>
          a.status !== "cancelled" &&
          !db.payments.some((p) => p.appointmentId === a.id && p.status === "paid"),
      );
      if (unpaid.length) {
        const total = unpaid.reduce(
          (sum, a) =>
            sum + (Number(db.services.find((s) => s.id === a.serviceId)?.price) || 0),
          0,
        );
        alerts.push({
          id: "pat-unpaid",
          icon: Receipt,
          tone: "warn",
          title: `${unpaid.length} lịch hẹn chưa thanh toán`,
          sub: `Tổng dự kiến ${money(total)}`,
          to: "/payments",
        });
      }
    }
  }

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (e) {
      console.error("Logout error:", e);
    }
  };

  return (
    <header className="app-navbar">
      <button
        type="button"
        className="btn btn-light clinic-mobile-menu"
        onClick={onMenu}
        aria-label="Mở menu"
      >
        <Menu size={22} />
      </button>
      <div>
        <div className="navbar-brand-text">{meta.title}</div>
        <div className="navbar-greeting">{meta.subtitle}</div>
      </div>

      <div className="d-flex align-items-center gap-3">
        <div className="clinic-notif-wrap" ref={notifRef}>
          <button
            type="button"
            id="admin-navbar-notifications-btn"
            className="btn-icon view"
            style={{ width: 40, height: 40, position: "relative" }}
            aria-label="Thông báo"
            aria-expanded={notifOpen}
            onClick={() => setNotifOpen((v) => !v)}
          >
            <Bell size={18} />
            {alerts.length > 0 && (
              <span className="clinic-notif-badge">{alerts.length}</span>
            )}
          </button>

          {notifOpen && (
            <div className="clinic-notif-popover" role="region" aria-label="Thông báo hệ thống">
              <div className="clinic-notif-head">
                <strong>Thông báo ({alerts.length})</strong>
                <span className="mono-label">{role}</span>
              </div>
              {alerts.length === 0 ? (
                <div className="clinic-notif-empty">
                  <CheckCircle2 size={24} />
                  <span>Không có cảnh báo mới cần xử lý.</span>
                </div>
              ) : (
                <div className="clinic-notif-list">
                  {alerts.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className="clinic-notif-item"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(item.to);
                        }}
                      >
                        <span className={`clinic-notif-icon tone-${item.tone}`}>
                          <Icon size={16} />
                        </span>
                        <span className="clinic-notif-body">
                          <strong>{item.title}</strong>
                          <small>{item.sub}</small>
                        </span>
                        <ArrowUpRight size={15} className="flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="d-flex align-items-center gap-2 border-0 bg-transparent text-start p-0"
          onClick={() => navigate("/settings")}
          title="Mở tài khoản & cài đặt"
        >
          <div className="navbar-avatar">{initials}</div>
          <div className="d-none d-md-block">
            <div
              style={{
                fontSize: 14,
                fontWeight: 500,
                color: "var(--color-carbon-black)",
                lineHeight: 1.2,
                letterSpacing: "-0.01em",
              }}
            >
              {displayName}
            </div>
            <div
              style={{
                fontFamily: "var(--font-suisseintlmono)",
                fontSize: 11,
                fontWeight: 400,
                letterSpacing: "-0.03em",
                color: "var(--color-slate)",
              }}
            >
              {displayRole}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1 ms-1"
          style={{
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 500,
            padding: "6px 12px",
            boxShadow: "none",
          }}
          title="Đăng xuất khỏi hệ thống"
        >
          <LogOut size={14} />
          <span className="d-none d-sm-inline">Đăng xuất</span>
        </button>
      </div>
    </header>
  );
}

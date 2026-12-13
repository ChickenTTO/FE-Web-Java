import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Package,
  ArrowUpRight,
  ShieldCheck,
  Download,
  Printer,
  Wrench,
  RotateCcw,
  LogOut,
  CheckCircle2,
} from "lucide-react";
import { useClinic } from "../contexts/ClinicContext";
import { useAuth } from "../contexts/AuthContext";
import authService from "../services/authService";
import LiveSettings from "./LiveSettings";
import {
  Heading,
  Metrics,
  DataTable,
  Badge,
  Field,
  Action,
  Modal,
} from "../components/ClinicUI";
import {
  money,
  today,
  dateVN,
  weekdayVN,
  roleOf,
  stock,
  dateAfter,
  clinicDate,
  uid,
} from "../services/clinicStore";

function RevenueBarChart({ db }) {
  const days = Array.from({ length: 7 }, (_, i) => dateAfter(i - 6));
  const series = days.map((d) => {
    const amount = db.payments
      .filter(
        (p) =>
          p.status === "paid" &&
          p.paidAt &&
          clinicDate(p.paidAt) === d,
      )
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return { date: d, label: `${d.slice(8, 10)}/${d.slice(5, 7)}`, day: weekdayVN(d), amount };
  });
  const maxVal = Math.max(500000, ...series.map((s) => s.amount));
  const total7Days = series.reduce((s, x) => s + x.amount, 0);

  return (
    <section className="clinic-panel p-4">
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
        <div>
          <div className="mono-label">DOANH THU 7 NGÀY GẦN NHẤT</div>
          <h2 className="h4 mb-0 mt-1">{money(total7Days)}</h2>
        </div>
        <span className="mint-tag">ĐÃ THANH TOÁN</span>
      </div>

      <div className="clinic-chart-bars" role="img" aria-label="Biểu đồ doanh thu 7 ngày gần nhất">
        {series.map((item) => {
          const pct = Math.max(6, Math.round((item.amount / maxVal) * 100));
          const isToday = item.date === today();
          return (
            <div className="clinic-bar-col" key={item.date}>
              <div className="clinic-bar-val">
                {item.amount > 0
                  ? `${Math.round(item.amount / 1000)}k`
                  : "0"}
              </div>
              <div className="clinic-bar-track">
                <div
                  className={`clinic-bar-fill${isToday ? " is-today" : ""}`}
                  style={{ height: `${item.amount > 0 ? pct : 4}%` }}
                  title={`${dateVN(item.date)}: ${money(item.amount)}`}
                />
              </div>
              <div className="clinic-bar-label">
                <strong>{item.day}</strong>
                <small>{item.label}</small>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SpecialtyBreakdownPanel({ db }) {
  const counts = db.specialties.map((sp) => {
    const count = db.appointments.filter((a) => {
      const sv = db.services.find((s) => s.id === a.serviceId);
      return sv?.specialtyId === sp.id;
    }).length;
    return { id: sp.id, name: sp.name, count };
  });
  const maxCount = Math.max(1, ...counts.map((c) => c.count));
  const equipment = db.equipment || [];
  const activeEq = equipment.filter((e) => e.status === "Active").length;
  const maintEq = equipment.filter((e) => e.status === "Maintenance").length;

  return (
    <section className="clinic-panel p-4 d-flex flex-column justify-content-between">
      <div>
        <div className="mono-label">PHÂN BỔ CHUYÊN KHOA</div>
        <h2 className="h4 mt-1 mb-3">Lượt khám theo khoa</h2>
        <div className="d-flex flex-column gap-3">
          {counts.map((c) => (
            <div key={c.id}>
              <div className="d-flex justify-content-between mb-1" style={{ fontSize: 13 }}>
                <span style={{ color: "#333", fontWeight: 500 }}>{c.name}</span>
                <strong style={{ fontFamily: "var(--font-suisseintlmono)" }}>
                  {c.count} lượt
                </strong>
              </div>
              <div className="clinic-hbar-track">
                <div
                  className="clinic-hbar-fill"
                  style={{ width: `${Math.round((c.count / maxCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        className="mt-4 pt-3 d-flex justify-content-between align-items-center flex-wrap gap-2"
        style={{ borderTop: "1px solid #f0f0f0", fontSize: 13 }}
      >
        <div>
          <span className="mono-label d-block">THIẾT BỊ Y TẾ</span>
          <strong>{activeEq}/{equipment.length} đang hoạt động</strong>
          {maintEq > 0 && (
            <span style={{ color: "#754700" }}> · {maintEq} bảo trì</span>
          )}
        </div>
        <Link to="/equipment" className="btn btn-light btn-sm">
          Quản lý thiết bị <ArrowUpRight size={14} />
        </Link>
      </div>
    </section>
  );
}

export function ClinicDashboard() {
  const { db, isDemo } = useClinic();
  if (!isDemo)
    return (
      <div className="clinic-page">
        <Heading
          title="Tổng quan phòng khám"
          description="Danh mục đang được quản lý trên máy chủ."
        />
        <Metrics
          items={[
            ["Chuyên khoa", db.specialties.length],
            ["Bác sĩ", db.doctors.length],
            ["Dịch vụ", db.services.length],
            ["Người dùng", db.users.length],
          ]}
        />
        <div className="clinic-quick-grid">
          {[
            ["specialties", "Chuyên khoa"],
            ["rooms", "Phòng khám"],
            ["doctors", "Bác sĩ"],
            ["services", "Dịch vụ"],
            ["timeSlots", "Khung giờ"],
          ].map(([key, label]) => (
            <Link key={key} to={`/catalog/${key}`}>
              <strong>{label}</strong>
              <span>{db[key].length}</span>
            </Link>
          ))}
        </div>
        <p className="clinic-callout">
          Thống kê lịch hẹn, doanh thu và kho đang chờ BE cung cấp API.
        </p>
      </div>
    );

  const daily = db.appointments.filter(
    (a) =>
      db.schedules.find((s) => s.id === a.scheduleId)?.workDate === today(),
  );
  const low = db.supplies.filter((s) => stock(db, s.id) <= s.minStockLevel);
  const exp = db.batches.filter(
    (b) =>
      b.status === "active" &&
      b.expirationDate > today() &&
      b.expirationDate <= dateAfter(30) &&
      b.remainingQuantity > 0,
  );
  const maintEq = (db.equipment || []).filter((e) => e.status === "Maintenance");

  return (
    <div className="clinic-page">
      <Heading
        title="Tổng quan phòng khám"
        description={`Hôm nay, ${weekdayVN(today())} ${dateVN(today())} · Theo dõi tiếp nhận, doanh thu, thiết bị y tế và kho vật tư.`}
        action={<Action to="/appointments">Quản lý lịch hẹn</Action>}
      />
      <Metrics
        items={[
          [
            "Lịch khám hôm nay",
            daily.length,
            `${daily.filter((a) => a.status === "pending").length} chờ xác nhận · ${daily.filter((a) => a.status === "confirmed").length} đã xác nhận`,
          ],
          [
            "Đã hoàn tất",
            daily.filter((a) => a.status === "completed").length,
            `${db.appointments.filter((a) => a.status === "completed").length} tổng ca hoàn tất`,
          ],
          [
            "Doanh thu hôm nay",
            money(
              db.payments
                .filter(
                  (p) =>
                    p.status === "paid" &&
                    p.paidAt &&
                    clinicDate(p.paidAt) === today(),
                )
                .reduce((s, p) => s + p.amount, 0),
            ),
            "Giao dịch đã thanh toán trong ngày",
          ],
          [
            "Cảnh báo vận hành",
            low.length + exp.length + maintEq.length,
            `${low.length} tồn thấp · ${exp.length} cận hạn · ${maintEq.length} bảo trì`,
          ],
        ]}
      />

      <div className="clinic-split mb-4">
        <RevenueBarChart db={db} />
        <SpecialtyBreakdownPanel db={db} />
      </div>

      <div className="clinic-quick-grid">
        {[
          ["/appointments", "Tiếp nhận lịch hẹn", CalendarDays],
          ["/schedules", "Xếp lịch bác sĩ", CalendarDays],
          ["/inventory", "Quản lý kho vật tư", Package],
          ["/reports", "Báo cáo doanh thu", ShieldCheck],
        ].map(([to, label, Icon]) => (
          <Link to={to} key={to}>
            <Icon size={24} />
            <strong>{label}</strong>
            <ArrowUpRight size={20} />
          </Link>
        ))}
      </div>

      <div className="clinic-split">
        <section>
          <h2 className="h4 mb-3">Lịch khám hôm nay</h2>
          <DataTable
            rows={daily.map((a) => ({
              ...a,
              name: db.patients.find((p) => p.id === a.patientId)?.name,
              serviceName: db.services.find((s) => s.id === a.serviceId)?.name,
            }))}
            columns={[
              { key: "appointmentCode", label: "Mã lịch hẹn" },
              { key: "name", label: "Bệnh nhân" },
              { key: "serviceName", label: "Dịch vụ" },
              {
                key: "status",
                label: "Trạng thái",
                render: (r) => <Badge value={r.status} />,
              },
            ]}
          />
        </section>

        <section className="clinic-panel p-4">
          <span className="mono-label">ƯU TIÊN XỬ LÝ</span>
          <h2 className="h4 my-3">Cảnh báo kho & thiết bị</h2>
          {low.map((s) => (
            <Link className="clinic-alert-row" key={s.id} to="/inventory">
              <Package size={20} />
              <div className="flex-grow-1">
                <strong>{s.name}</strong>
                <p>
                  Còn {stock(db, s.id)} {s.unit} · ngưỡng tối thiểu {s.minStockLevel}
                </p>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          ))}
          {exp.map((b) => (
            <Link
              className="clinic-alert-row"
              key={b.id}
              to="/inventory/batches"
            >
              <CalendarDays size={20} />
              <div className="flex-grow-1">
                <strong>
                  {b.batchNumber} · {db.supplies.find((s) => s.id === b.supplyId)?.name}
                </strong>
                <p>Hết hạn {dateVN(b.expirationDate)} · Còn {b.remainingQuantity}</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          ))}
          {maintEq.map((eq) => (
            <Link className="clinic-alert-row" key={eq.id} to="/equipment">
              <Wrench size={20} />
              <div className="flex-grow-1">
                <strong>
                  {eq.code} · {eq.name}
                </strong>
                <p>Đang bảo trì tại {eq.room}</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          ))}
          {!low.length && !exp.length && !maintEq.length && (
            <p className="mb-0" style={{ color: "#444" }}>
              Chưa có cảnh báo cần xử lý.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

export function ClinicReports() {
  const { db } = useClinic();
  const [from, setFrom] = useState(dateAfter(-30));
  const [to, setTo] = useState(today());

  const rows = db.payments
    .filter((p) => {
      const d = clinicDate(p.paidAt || p.createdAt);
      return (!from || d >= from) && (!to || d <= to);
    })
    .map((p) => {
      const apt = db.appointments.find((a) => a.id === p.appointmentId);
      const sv = db.services.find((s) => s.id === apt?.serviceId);
      const sp = db.specialties.find((x) => x.id === sv?.specialtyId);
      return {
        ...p,
        invoiceCode: p.invoiceCode || `HD-${p.id.slice(0, 6).toUpperCase()}`,
        appointmentCode: apt?.appointmentCode || "—",
        patient: db.patients.find((x) => x.id === apt?.patientId)?.name || "—",
        serviceName: sv?.name || "—",
        specialtyName: sp?.name || "Khác",
      };
    });

  const paidRows = rows.filter((r) => r.status === "paid");
  const netRevenue = paidRows.reduce((s, r) => s + r.amount, 0);
  const refundedTotal = rows
    .filter((r) => r.status === "refunded")
    .reduce((s, r) => s + r.amount, 0);
  const pendingTotal = rows
    .filter((r) => r.status === "pending")
    .reduce((s, r) => s + r.amount, 0);

  const byMethod = ["CASH", "VNPAY", "MOMO"].map((m) => {
    const sum = paidRows
      .filter((r) => r.method === m)
      .reduce((s, r) => s + r.amount, 0);
    return {
      method: m,
      label: m === "CASH" ? "Tiền mặt tại quầy" : m,
      sum,
      pct: netRevenue ? Math.round((sum / netRevenue) * 100) : 0,
    };
  });

  const bySpecialtyMap = new Map();
  paidRows.forEach((r) => {
    bySpecialtyMap.set(
      r.specialtyName,
      (bySpecialtyMap.get(r.specialtyName) || 0) + r.amount,
    );
  });
  const bySpecialty = [...bySpecialtyMap.entries()]
    .map(([name, sum]) => ({
      name,
      sum,
      pct: netRevenue ? Math.round((sum / netRevenue) * 100) : 0,
    }))
    .sort((a, b) => b.sum - a.sum);

  function download() {
    const data = [
      ["Mã hóa đơn", "Mã lịch hẹn", "Bệnh nhân", "Dịch vụ", "Số tiền", "Phương thức", "Trạng thái", "Thời gian"],
      ...rows.map((r) => [
        r.invoiceCode,
        r.appointmentCode,
        r.patient,
        r.serviceName,
        r.amount,
        r.method,
        r.status,
        r.paidAt || r.createdAt,
      ]),
    ];
    const csv =
      "\uFEFF" +
      data
        .map((r) =>
          r
            .map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"')
            .join(","),
        )
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `doanh-thu-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="clinic-page clinic-printable-doc">
      <Heading
        title="Báo cáo doanh thu"
        description="Tổng hợp doanh thu thuần, hoàn tiền, cơ cấu phương thức thanh toán và doanh thu theo chuyên khoa."
        action={
          <div className="d-flex gap-2 flex-wrap no-print">
            <Action secondary onClick={() => window.print()}>
              <Printer size={16} /> In báo cáo
            </Action>
            <Action onClick={download}>
              <Download size={16} /> Xuất CSV
            </Action>
          </div>
        }
      />

      <div className="clinic-toolbar mb-4 no-print" style={{ background: "#fff", borderRadius: 20 }}>
        <Field label="Từ ngày">
          <input
            className="form-control"
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Đến ngày">
          <input
            className="form-control"
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
      </div>

      <Metrics
        items={[
          ["Doanh thu thuần", money(netRevenue), `${paidRows.length} giao dịch đã thu`],
          ["Đã hoàn tiền", money(refundedTotal), "Tổng giá trị hoàn trả"],
          ["Đang chờ thu", money(pendingTotal), "Chờ xác nhận trực tuyến"],
          ["Tổng giao dịch", rows.length, `Từ ${dateVN(from)} đến ${dateVN(to)}`],
        ]}
      />

      <div className="clinic-split mb-4">
        <section className="clinic-panel p-4">
          <div className="mono-label">CƠ CẤU PHƯƠNG THỨC</div>
          <h2 className="h5 mt-1 mb-3">Thanh toán theo kênh</h2>
          <div className="d-flex flex-column gap-3">
            {byMethod.map((item) => (
              <div key={item.method}>
                <div className="d-flex justify-content-between mb-1" style={{ fontSize: 14 }}>
                  <span>{item.label}</span>
                  <strong>
                    {money(item.sum)} ({item.pct}%)
                  </strong>
                </div>
                <div className="clinic-hbar-track">
                  <div className="clinic-hbar-fill" style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="clinic-panel p-4">
          <div className="mono-label">DOANH THU THEO KHOA</div>
          <h2 className="h5 mt-1 mb-3">Đóng góp từng chuyên khoa</h2>
          {bySpecialty.length === 0 ? (
            <p style={{ color: "#555", fontSize: 14 }}>
              Chưa có giao dịch đã thanh toán trong kỳ.
            </p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {bySpecialty.map((item) => (
                <div key={item.name}>
                  <div className="d-flex justify-content-between mb-1" style={{ fontSize: 14 }}>
                    <span>{item.name}</span>
                    <strong>
                      {money(item.sum)} ({item.pct}%)
                    </strong>
                  </div>
                  <div className="clinic-hbar-track">
                    <div
                      className="clinic-hbar-fill is-mint"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <DataTable
        rows={rows}
        searchPlaceholder="Tìm mã hóa đơn, mã lịch hẹn, bệnh nhân..."
        columns={[
          { key: "invoiceCode", label: "Mã hóa đơn" },
          { key: "appointmentCode", label: "Mã lịch hẹn" },
          { key: "patient", label: "Bệnh nhân" },
          { key: "serviceName", label: "Dịch vụ" },
          { key: "amount", label: "Giá trị", render: (r) => <strong>{money(r.amount)}</strong> },
          { key: "method", label: "Phương thức" },
          {
            key: "status",
            label: "Trạng thái",
            render: (r) => <Badge value={r.status} />,
          },
        ]}
      />
    </div>
  );
}

export function ClinicSecurity({ audit = false }) {
  const { db, commit } = useClinic();
  const { user, logout } = useAuth();
  const [target, setTarget] = useState(null);
  const [actionFilter, setActionFilter] = useState("");

  const rawRows = audit
    ? db.auditLogs
    : db.sessions.filter((s) => s.userId === user.id);

  const rows = audit && actionFilter
    ? rawRows.filter((r) => r.action === actionFilter)
    : rawRows;

  const actions = audit ? [...new Set(db.auditLogs.map((l) => l.action))] : [];
  const otherActiveSessions = !audit
    ? rawRows.filter((s) => !s.isRevoked && s.id !== user.sessionId)
    : [];

  return (
    <div className="clinic-page">
      <Heading
        title={audit ? "Nhật ký bảo mật" : "Thiết bị đăng nhập"}
        description={
          audit
            ? "Lịch sử đăng nhập, thu hồi phiên, đặt lịch, thanh toán và biến động kho."
            : "Kiểm tra các phiên truy cập đang hoạt động và đăng xuất thiết bị từ xa."
        }
        action={
          !audit && otherActiveSessions.length > 0 && (
            <Action
              secondary
              onClick={() => {
                commit((n) => {
                  n.sessions.forEach((s) => {
                    if (s.userId === user.id && s.id !== user.sessionId) {
                      s.isRevoked = true;
                    }
                  });
                  n.auditLogs.unshift({
                    id: uid(),
                    userName: user.fullName || user.username,
                    action: "REVOKE_ALL_OTHER_SESSIONS",
                    at: new Date().toISOString(),
                    reason: `Thu hồi ${otherActiveSessions.length} thiết bị khác`,
                  });
                }, "Đã đăng xuất tất cả thiết bị khác.");
              }}
            >
              <LogOut size={16} /> Đăng xuất các thiết bị khác
            </Action>
          )
        }
      />

      <DataTable
        rows={rows}
        filters={
          audit ? (
            <select
              className="form-select"
              aria-label="Lọc hành động"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="">Tất cả hành động</option>
              {actions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          ) : null
        }
        columns={
          audit
            ? [
                {
                  key: "at",
                  label: "Thời gian",
                  render: (r) => new Date(r.at).toLocaleString("vi-VN"),
                },
                { key: "userName", label: "Tài khoản" },
                {
                  key: "action",
                  label: "Hành động",
                  render: (r) => <span className="clinic-badge">{r.action}</span>,
                },
                { key: "reason", label: "Chi tiết" },
              ]
            : [
                { key: "deviceName", label: "Thiết bị" },
                {
                  key: "lastUsedAt",
                  label: "Truy cập gần nhất",
                  render: (r) => new Date(r.lastUsedAt).toLocaleString("vi-VN"),
                },
                {
                  key: "expiresAt",
                  label: "Hết hạn",
                  render: (r) => dateVN(r.expiresAt),
                },
                {
                  key: "revoked",
                  label: "Trạng thái",
                  render: (r) => (
                    <Badge
                      value={
                        r.isRevoked
                          ? "Đã thu hồi"
                          : r.id === user.sessionId
                            ? "Thiết bị hiện tại"
                            : "active"
                      }
                    />
                  ),
                },
                {
                  key: "action",
                  label: "Thao tác",
                  render: (r) =>
                    !r.isRevoked && (
                      <button
                        type="button"
                        className="btn btn-light btn-sm"
                        onClick={() => setTarget(r.id)}
                      >
                        Đăng xuất thiết bị
                      </button>
                    ),
                },
              ]
        }
      />
      {target && (
        <Modal title="Thu hồi phiên đăng nhập" onClose={() => setTarget(null)}>
          <p>Thiết bị này sẽ cần đăng nhập lại để tiếp tục sử dụng.</p>
          <div className="clinic-form-actions">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setTarget(null)}
            >
              Hủy
            </button>
            <Action
              onClick={async () => {
                commit((n) => {
                  n.sessions.find((s) => s.id === target).isRevoked = true;
                  n.auditLogs.unshift({
                    id: uid(),
                    userName: user.fullName || user.username,
                    action: "REVOKE_SESSION",
                    at: new Date().toISOString(),
                    reason: "Thu hồi phiên thiết bị từ xa",
                  });
                });
                if (target === user.sessionId) await logout();
                setTarget(null);
              }}
            >
              Xác nhận đăng xuất
            </Action>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function ClinicSettings() {
  const { db, commit, resetDemo, isDemo } = useClinic();
  const { user, setUser } = useAuth();
  const role = roleOf(user);
  const doctor = db.doctors.find((d) => d.userId === user.id);
  const storedUser = db.users.find((u) => u.id === user.id) || user;
  const [error, setError] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [resetModal, setResetModal] = useState(false);

  if (!isDemo) return <LiveSettings />;

  function saveProfile(e) {
    e.preventDefault();
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const fullName = String(f.fullName || "").trim();
    const phone = String(f.phone || "").trim();
    if (!fullName || (phone && !/^0\d{9}$/.test(phone))) {
      setError("Vui lòng nhập họ tên hợp lệ và SĐT gồm 10 chữ số.");
      return;
    }
    commit((n) => {
      const target = n.users.find((u) => u.id === user.id);
      if (target) {
        Object.assign(target, {
          name: fullName,
          fullName,
          phone,
          email: String(f.email || "").trim(),
          gender: f.gender,
          dateOfBirth: f.dateOfBirth || "",
          address: String(f.address || "").trim(),
        });
      }
      n.auditLogs.unshift({
        id: uid(),
        userName: fullName,
        action: "UPDATE_PROFILE",
        at: new Date().toISOString(),
        reason: "Cập nhật thông tin tài khoản cá nhân",
      });
    }, "Đã cập nhật thông tin cá nhân.");
    const nextUser = {
      ...user,
      name: fullName,
      fullName,
      phone,
      email: String(f.email || "").trim(),
      gender: f.gender,
      dateOfBirth: f.dateOfBirth || "",
      address: String(f.address || "").trim(),
    };
    authService.setCurrentUser(nextUser);
    setUser(nextUser);
  }

  function savePassword(e) {
    e.preventDefault();
    setPwdError("");
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    const currentExpected = storedUser.password || "123456";
    if (f.currentPassword !== currentExpected) {
      setPwdError("Mật khẩu hiện tại không chính xác (mặc định demo là 123456).");
      return;
    }
    if (f.newPassword !== f.confirmPassword) {
      setPwdError("Mật khẩu mới và xác nhận không khớp.");
      return;
    }
    commit((n) => {
      const target = n.users.find((u) => u.id === user.id);
      if (target) target.password = f.newPassword;
      n.auditLogs.unshift({
        id: uid(),
        userName: user.fullName || user.name || user.username,
        action: "CHANGE_PASSWORD",
        at: new Date().toISOString(),
        reason: "Đổi mật khẩu tài khoản",
      });
    }, "Đã đổi mật khẩu thành công.");
    form.reset();
  }

  return (
    <div className="clinic-page">
      <Heading
        title="Tài khoản & cài đặt"
        description="Cập nhật hồ sơ cá nhân, mật khẩu, phiên thiết bị và tùy chọn dữ liệu mẫu."
      />

      <form className="clinic-panel p-4" onSubmit={saveProfile}>
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h2 className="h4 mb-0">Thông tin cá nhân</h2>
          <span className="mint-tag">{role}</span>
        </div>
        <div className="clinic-form-grid">
          <Field label="Họ và tên">
            <input
              className="form-control"
              name="fullName"
              defaultValue={storedUser.fullName || storedUser.name || ""}
              required
            />
          </Field>
          <Field label="Số điện thoại">
            <input
              className="form-control"
              name="phone"
              type="tel"
              maxLength={10}
              defaultValue={storedUser.phone || ""}
            />
          </Field>
          <Field label="Email">
            <input
              className="form-control"
              name="email"
              type="email"
              defaultValue={storedUser.email || ""}
            />
          </Field>
          <Field label="Giới tính">
            <select
              className="form-select"
              name="gender"
              defaultValue={storedUser.gender || "Nam"}
            >
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
              <option value="Khác">Khác</option>
            </select>
          </Field>
          <Field label="Ngày sinh">
            <input
              className="form-control"
              type="date"
              name="dateOfBirth"
              max={today()}
              defaultValue={storedUser.dateOfBirth || ""}
            />
          </Field>
          <Field label="Địa chỉ">
            <input
              className="form-control"
              name="address"
              defaultValue={storedUser.address || ""}
            />
          </Field>
        </div>
        {error && (
          <p className="clinic-error" role="alert">
            {error}
          </p>
        )}
        <div className="d-flex gap-2 flex-wrap mt-4">
          <button className="btn btn-primary">Lưu thông tin</button>
          <Link to="/sessions" className="btn btn-outline-primary">
            Quản lý thiết bị đăng nhập
          </Link>
        </div>
      </form>

      {role === "DOCTOR" && doctor && (
        <form
          className="clinic-panel p-4 mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            commit(
              (n) =>
                Object.assign(n.doctors.find((d) => d.id === doctor.id), {
                  qualification: f.qualification,
                  experience: Number(f.experience),
                  consultationFee: Number(f.consultationFee),
                  description: f.description,
                }),
              "Đã cập nhật hồ sơ chuyên môn bác sĩ.",
            );
          }}
        >
          <h2 className="h4 mb-3">Hồ sơ chuyên môn bác sĩ</h2>
          <div className="clinic-form-grid mb-3">
            <Field label="Học vị / Chức danh">
              <input
                className="form-control"
                name="qualification"
                defaultValue={doctor.qualification}
                required
              />
            </Field>
            <Field label="Số năm kinh nghiệm">
              <input
                className="form-control"
                type="number"
                min="0"
                name="experience"
                defaultValue={doctor.experience}
                required
              />
            </Field>
            <Field label="Phí khám tham khảo (VNĐ)">
              <input
                className="form-control"
                type="number"
                min="0"
                name="consultationFee"
                defaultValue={doctor.consultationFee || 250000}
              />
            </Field>
          </div>
          <Field label="Giới thiệu chuyên môn">
            <textarea
              className="form-control"
              name="description"
              rows={3}
              defaultValue={doctor.description}
            />
          </Field>
          <button className="btn btn-primary mt-3">Cập nhật hồ sơ chuyên môn</button>
        </form>
      )}

      <form className="clinic-panel p-4 mt-4" onSubmit={savePassword}>
        <h2 className="h4 mb-3">Đổi mật khẩu</h2>
        <div className="clinic-form-grid">
          <Field label="Mật khẩu hiện tại">
            <input
              className="form-control"
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              required
            />
          </Field>
          <Field label="Mật khẩu mới (tối thiểu 6 ký tự)">
            <input
              className="form-control"
              type="password"
              name="newPassword"
              minLength={6}
              maxLength={50}
              autoComplete="new-password"
              required
            />
          </Field>
          <Field label="Xác nhận mật khẩu mới">
            <input
              className="form-control"
              type="password"
              name="confirmPassword"
              minLength={6}
              maxLength={50}
              autoComplete="new-password"
              required
            />
          </Field>
        </div>
        {pwdError && (
          <p className="clinic-error" role="alert">
            {pwdError}
          </p>
        )}
        <button className="btn btn-primary mt-3">Cập nhật mật khẩu</button>
      </form>

      <section className="clinic-panel p-4 mt-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <div className="mono-label">CHẾ ĐỘ XEM THỬ GIAO DIỆN</div>
            <h2 className="h5 mt-1 mb-1">Khôi phục dữ liệu mẫu mặc định</h2>
            <p className="mb-0" style={{ fontSize: 14, color: "#444" }}>
              Đưa toàn bộ lịch hẹn, hóa đơn, kho vật tư và thiết bị về trạng thái ban đầu trước khi quay demo.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
            onClick={() => setResetModal(true)}
          >
            <RotateCcw size={16} /> Đặt lại dữ liệu mẫu
          </button>
        </div>
      </section>

      {resetModal && (
        <Modal
          title="Khôi phục dữ liệu mẫu?"
          onClose={() => setResetModal(false)}
        >
          <p>
            Toàn bộ thay đổi trên trình duyệt (lịch hẹn mới, giao dịch kho, thiết bị)
            sẽ được đặt lại về bộ dữ liệu mẫu chuẩn ban đầu.
          </p>
          <div className="clinic-form-actions">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setResetModal(false)}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                resetDemo();
                setResetModal(false);
              }}
            >
              Xác nhận khôi phục
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function ClinicHelp() {
  return (
    <div className="clinic-page">
      <Heading
        title="Hướng dẫn sử dụng"
        description="Các bước thao tác trong phòng khám và quy trình trải nghiệm đủ 4 vai trò."
      />

      <section className="clinic-panel p-4 mb-4">
        <div className="mono-label mb-2">QUY TRÌNH PHỐI HỢP 4 VAI TRÒ</div>
        <h2 className="h4 mb-3">Luồng nghiệp vụ khép kín trên MediCare</h2>
        <div className="clinic-metrics mb-0">
          {[
            [
              "01 · BỆNH NHÂN (patient)",
              "Đặt lịch & Thanh toán",
              "Tạo hồ sơ người thân, chọn bác sĩ/ca khám, thanh toán QR VNPay/MoMo và xem/in đơn thuốc.",
            ],
            [
              "02 · LỄ TÂN / KHO (staff)",
              "Tiếp nhận & Kho FEFO",
              "Xác nhận lịch hẹn, thu tiền mặt tại quầy, nhập/xuất kho theo lô FEFO và kiểm tra thiết bị.",
            ],
            [
              "03 · BÁC SĨ (doctor)",
              "Khám bệnh & Kê đơn",
              "Xem tiền sử dị ứng, nhập sinh hiệu, chẩn đoán, kê đơn thuốc và hoàn tất ca (tự động trừ vật tư FEFO).",
            ],
            [
              "04 · QUẢN TRỊ (admin)",
              "Báo cáo & Hệ thống",
              "Theo dõi biểu đồ doanh thu, hoàn tiền, xếp lịch tuần, quản lý thiết bị, người dùng và nhật ký bảo mật.",
            ],
          ].map(([step, heading, desc]) => (
            <div className="stat-card" key={step}>
              <div className="mono-label d-inline-flex align-items-center gap-1">
                <CheckCircle2 size={13} /> {step}
              </div>
              <strong style={{ fontSize: 18 }}>{heading}</strong>
              <span>{desc}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="clinic-panel p-4">
        {[
          [
            "Đặt lịch khám như thế nào?",
            "Tạo hồ sơ trong Hồ sơ của tôi (hoặc tạo nhanh ngay trên trang Đặt lịch), chọn dịch vụ, bác sĩ, ngày khám và ca còn chỗ. Sau khi đặt có thể thanh toán trực tuyến hoặc theo dõi tại Lịch hẹn của tôi.",
          ],
          [
            "Tiếp nhận, khám bệnh và xuất đơn thuốc",
            "Lễ tân xác nhận lịch hẹn và thu tiền tại quầy (hoặc bệnh nhân quét QR trực tuyến). Bác sĩ mở Tiếp nhận & khám bệnh, ghi sinh hiệu, chẩn đoán, kê đơn thuốc và bấm Hoàn tất khám — hệ thống tự động trừ định mức vật tư theo FEFO.",
          ],
          [
            "Kho xuất vật tư theo nguyên tắc nào?",
            "Vật tư được phân bổ từ lô khả dụng có hạn sử dụng gần nhất (FEFO). Không xuất lô đã hết hạn; giao dịch thiếu tồn sẽ bị chặn và hoàn tác toàn bộ.",
          ],
          [
            "Quản lý thiết bị y tế và bảo trì",
            "Quản trị viên và nhân viên có thể thêm/sửa/xóa thiết bị, chuyển nhanh trạng thái Hoạt động ↔ Bảo trì và ghi nhận nhật ký kiểm định định kỳ.",
          ],
          [
            "Chuyển sang kết nối API Backend thật",
            "Bản hiện tại dùng dữ liệu mẫu lưu trong localStorage để duyệt giao diện và quay video. Khi sẵn sàng kết nối BE Spring Boot, chỉ cần đặt VITE_DEMO_MODE=false trong .env.local.",
          ],
        ].map(([q, a]) => (
          <details className="clinic-faq" key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

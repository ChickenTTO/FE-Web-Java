import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { QrCode, Printer, Receipt, CheckCircle2 } from "lucide-react";
import { useClinic } from "../contexts/ClinicContext";
import { useAuth } from "../contexts/AuthContext";
import {
  Heading,
  DataTable,
  Badge,
  Modal,
  Field,
  AddButton,
  Metrics,
} from "../components/ClinicUI";
import { money, uid, code, roleOf, dateVN } from "../services/clinicStore";

function FakeQrSvg({ seed }) {
  // Deterministic visual QR matrix purely for payment gateway simulation
  const cells = [];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 999983;
  }
  const size = 15;
  const isFinder = (r, c) =>
    (r < 5 && c < 5) ||
    (r < 5 && c >= size - 5) ||
    (r >= size - 5 && c < 5);

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      let fill = false;
      if (isFinder(r, c)) {
        const lr = r >= size - 5 ? r - (size - 5) : r;
        const lc = c >= size - 5 ? c - (size - 5) : c;
        fill =
          lr === 0 ||
          lr === 4 ||
          lc === 0 ||
          lc === 4 ||
          (lr === 2 && lc === 2);
      } else {
        fill = ((hash + r * 37 + c * 17 + r * c * 13) % 7) < 3;
      }
      if (fill) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c * 10 + 10}
            y={r * 10 + 10}
            width="9"
            height="9"
            rx="1.5"
            fill="#1355b0"
          />,
        );
      }
    }
  }
  return (
    <svg
      width="170"
      height="170"
      viewBox="0 0 170 170"
      role="img"
      aria-label="Mã QR thanh toán mô phỏng"
      style={{
        background: "#fff",
        borderRadius: 16,
        border: "1.5px solid #dbeafe",
      }}
    >
      {cells}
    </svg>
  );
}

export default function ClinicPayments() {
  const { db, commit } = useClinic();
  const { user } = useAuth();
  const role = roleOf(user);
  const [params] = useSearchParams();
  const [modal, setModal] = useState(Boolean(params.get("appointment")));
  const [error, setError] = useState("");
  const [refund, setRefund] = useState(null);
  const [qrPaymentId, setQrPaymentId] = useState(null);
  const [invoiceId, setInvoiceId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [method, setMethod] = useState(role === "STAFF" ? "CASH" : "VNPAY");

  const allowed = db.appointments.filter(
    (a) =>
      role !== "PATIENT" ||
      db.patients.some((p) => p.id === a.patientId && p.userId === user.id),
  );
  const ids = new Set(allowed.map((a) => a.id));

  const scopedRows = db.payments
    .filter((p) => ids.has(p.appointmentId))
    .map((p) => {
      const apt = db.appointments.find((a) => a.id === p.appointmentId);
      const patient = db.patients.find((x) => x.id === apt?.patientId);
      const service = db.services.find((s) => s.id === apt?.serviceId);
      const schedule = db.schedules.find((s) => s.id === apt?.scheduleId);
      return {
        ...p,
        invoiceCode: p.invoiceCode || `HD-${p.id.slice(0, 6).toUpperCase()}`,
        appointmentCode: apt?.appointmentCode || "—",
        patient: patient?.name || "—",
        patientPhone: patient?.phone || "",
        serviceName: service?.name || "—",
        workDate: schedule?.workDate || "",
      };
    });

  const rows = scopedRows.filter(
    (r) =>
      (!statusFilter || r.status === statusFilter) &&
      (!methodFilter || r.method === methodFilter),
  );

  const qrPayment = scopedRows.find((r) => r.id === qrPaymentId);
  const invoice = scopedRows.find((r) => r.id === invoiceId);

  function save(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    try {
      commit(
        (n) => {
          const a = allowed.find((a) => a.id === f.appointmentId);
          if (!a || a.status === "cancelled")
            throw new Error("Lịch hẹn không hợp lệ.");
          if (n.payments.some((p) => p.appointmentId === a.id))
            throw new Error("Lịch hẹn đã có giao dịch thanh toán.");
          const cash = f.method === "CASH";
          if (cash && role === "PATIENT")
            throw new Error("Thu tiền mặt do lễ tân thực hiện.");
          const amount = Number(
            n.services.find((s) => s.id === a.serviceId)?.price || 0,
          );
          const created = {
            id: uid(),
            invoiceCode: code("HD"),
            appointmentId: a.id,
            amount,
            method: f.method,
            status: cash ? "paid" : "pending",
            paidAt: cash ? new Date().toISOString() : null,
            createdAt: new Date().toISOString(),
          };
          n.payments.unshift(created);
          n.auditLogs.unshift({
            id: uid(),
            userName: user.fullName || user.name || user.username,
            action: cash ? "PAYMENT_RECEIVED" : "PAYMENT_CREATED",
            at: new Date().toISOString(),
            reason: `${created.invoiceCode} · ${money(amount)} (${f.method}) cho ${a.appointmentCode}`,
          });
        },
        f.method === "CASH"
          ? "Đã ghi nhận thu tiền tại quầy."
          : "Đã tạo yêu cầu thanh toán trực tuyến.",
      );
      setModal(false);
    } catch (err) {
      setError(err.message);
    }
  }

  function simulate(id) {
    commit((n) => {
      const p = n.payments.find((p) => p.id === id);
      if (!p || p.status !== "pending")
        throw new Error("Giao dịch không còn chờ thanh toán.");
      p.status = "paid";
      p.paidAt = new Date().toISOString();
      n.auditLogs.unshift({
        id: uid(),
        userName: user.fullName || user.name || user.username,
        action: "PAYMENT_RECEIVED",
        at: new Date().toISOString(),
        reason: `Xác nhận thanh toán ${p.invoiceCode || p.id} · ${money(p.amount)} (${p.method})`,
      });
    }, "Đã mô phỏng kết quả thanh toán thành công.");
    setQrPaymentId(null);
  }

  return (
    <div className="clinic-page">
      <Heading
        title="Thanh toán & hóa đơn"
        description="Theo dõi phí khám, thu tiền tại quầy, quét QR cổng thanh toán mô phỏng và in biên lai."
        action={
          ["STAFF", "PATIENT", "ADMIN"].includes(role) && (
            <AddButton
              onClick={() => {
                setError("");
                setModal(true);
              }}
            >
              Tạo thanh toán
            </AddButton>
          )
        }
      />

      <Metrics
        items={[
          [
            "Đã thu",
            money(
              scopedRows
                .filter((p) => p.status === "paid")
                .reduce((s, p) => s + p.amount, 0),
            ),
            `${scopedRows.filter((p) => p.status === "paid").length} hóa đơn đã thu`,
          ],
          [
            "Đang chờ",
            scopedRows.filter((p) => p.status === "pending").length,
            "Chờ xác nhận cổng thanh toán",
          ],
          [
            "Hoàn tiền",
            scopedRows.filter((p) => p.status === "refunded").length,
            money(
              scopedRows
                .filter((p) => p.status === "refunded")
                .reduce((s, p) => s + p.amount, 0),
            ),
          ],
        ]}
      />

      <DataTable
        rows={rows}
        searchPlaceholder="Tìm theo mã hóa đơn, lịch hẹn, tên bệnh nhân..."
        filters={
          <>
            <select
              className="form-select"
              aria-label="Lọc trạng thái"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Mọi trạng thái</option>
              <option value="paid">Đã thanh toán</option>
              <option value="pending">Chờ thanh toán</option>
              <option value="refunded">Đã hoàn tiền</option>
            </select>
            <select
              className="form-select"
              aria-label="Lọc phương thức"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
            >
              <option value="">Mọi phương thức</option>
              <option value="CASH">Tiền mặt (CASH)</option>
              <option value="VNPAY">VNPay</option>
              <option value="MOMO">MoMo</option>
            </select>
          </>
        }
        columns={[
          { key: "invoiceCode", label: "Mã hóa đơn" },
          { key: "appointmentCode", label: "Lịch hẹn" },
          { key: "patient", label: "Bệnh nhân" },
          { key: "amount", label: "Số tiền", render: (r) => <strong>{money(r.amount)}</strong> },
          { key: "method", label: "Phương thức" },
          {
            key: "status",
            label: "Trạng thái",
            render: (r) => <Badge value={r.status} />,
          },
          {
            key: "paidAt",
            label: "Thời gian thu",
            render: (r) =>
              r.paidAt ? new Date(r.paidAt).toLocaleString("vi-VN") : "—",
          },
          {
            key: "action",
            label: "Thao tác",
            render: (r) => (
              <div className="d-flex gap-1 flex-wrap">
                {r.status === "pending" && user.isDemo && (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
                      onClick={() => setQrPaymentId(r.id)}
                    >
                      <QrCode size={14} /> Quét QR
                    </button>
                    <button
                      type="button"
                      className="btn btn-light btn-sm"
                      onClick={() => simulate(r.id)}
                    >
                      Mô phỏng đã thanh toán
                    </button>
                  </>
                )}
                {["paid", "refunded"].includes(r.status) && (
                  <button
                    type="button"
                    className="btn btn-light btn-sm d-inline-flex align-items-center gap-1"
                    onClick={() => setInvoiceId(r.id)}
                  >
                    <Receipt size={14} /> Hóa đơn
                  </button>
                )}
                {r.status === "paid" && role === "ADMIN" && (
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => {
                      setRefund(r.id);
                      setError("");
                    }}
                  >
                    Hoàn tiền
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />

      {modal && (
        <Modal title="Tạo giao dịch thanh toán" onClose={() => setModal(false)}>
          <form onSubmit={save}>
            <Field label="Lịch hẹn">
              <select
                className="form-select"
                name="appointmentId"
                required
                defaultValue={params.get("appointment") || ""}
              >
                <option value="">Chọn lịch hẹn</option>
                {allowed
                  .filter(
                    (a) =>
                      a.status !== "cancelled" &&
                      !db.payments.some((p) => p.appointmentId === a.id),
                  )
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.appointmentCode} ·{" "}
                      {db.patients.find((p) => p.id === a.patientId)?.name} ·{" "}
                      {money(
                        db.services.find((s) => s.id === a.serviceId)?.price,
                      )}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Phương thức">
              <select
                className="form-select"
                name="method"
                value={
                  role === "PATIENT" && method === "CASH" ? "VNPAY" : method
                }
                onChange={(e) => setMethod(e.target.value)}
              >
                {["STAFF", "ADMIN"].includes(role) && (
                  <option value="CASH">Tiền mặt tại quầy</option>
                )}
                <option value="VNPAY">VNPay</option>
                <option value="MOMO">MoMo</option>
              </select>
            </Field>
            <div className="clinic-callout mt-3">
              {["STAFF", "ADMIN"].includes(role) && method === "CASH"
                ? "Ghi nhận thu tiền mặt tại quầy và xuất hóa đơn ngay lập tức."
                : "Tạo yêu cầu thanh toán trực tuyến (có thể mở mã QR mô phỏng hoặc bấm Mô phỏng đã thanh toán)."}
            </div>
            {error && (
              <p className="clinic-error" role="alert">
                {error}
              </p>
            )}
            <div className="clinic-form-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setModal(false)}
              >
                Hủy
              </button>
              <button className="btn btn-primary">Xác nhận</button>
            </div>
          </form>
        </Modal>
      )}

      {qrPayment && (
        <Modal
          title={`Cổng thanh toán ${qrPayment.method}`}
          onClose={() => setQrPaymentId(null)}
        >
          <div className="text-center">
            <span className="mint-tag mb-3">MÔ PHỎNG THANH TOÁN TRỰC TUYẾN</span>
            <div className="my-2 d-flex justify-content-center">
              <FakeQrSvg seed={qrPayment.invoiceCode + qrPayment.appointmentCode} />
            </div>
            <div className="clinic-price mt-3">{money(qrPayment.amount)}</div>
            <p className="mb-1" style={{ fontSize: 14, color: "#444" }}>
              Nội dung chuyển khoản:{" "}
              <strong style={{ fontFamily: "var(--font-suisseintlmono)" }}>
                MEDICARE {qrPayment.appointmentCode}
              </strong>
            </p>
            <p className="mb-4" style={{ fontSize: 13, color: "#666" }}>
              Bệnh nhân: {qrPayment.patient} · {qrPayment.serviceName}
            </p>
            <div className="d-flex justify-content-center gap-2">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setQrPaymentId(null)}
              >
                Để sau
              </button>
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                onClick={() => simulate(qrPayment.id)}
              >
                <CheckCircle2 size={16} />
                Xác nhận đã thanh toán
              </button>
            </div>
          </div>
        </Modal>
      )}

      {invoice && (
        <Modal
          title={`Hóa đơn ${invoice.invoiceCode}`}
          onClose={() => setInvoiceId(null)}
        >
          <div className="clinic-printable-doc">
            <div className="d-flex justify-content-between align-items-start pb-3 mb-3" style={{ borderBottom: "1.5px dashed #c6c6c6" }}>
              <div>
                <strong style={{ fontSize: 18 }}>PHÒNG KHÁM ĐA KHOA MEDICARE</strong>
                <div style={{ fontSize: 12, color: "#555" }}>
                  268 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh · Hotline: 1900 6868
                </div>
              </div>
              <Badge value={invoice.status} />
            </div>

            <div className="clinic-detail-grid mb-3">
              <Field label="Mã hóa đơn">
                <strong style={{ fontFamily: "var(--font-suisseintlmono)" }}>
                  {invoice.invoiceCode}
                </strong>
              </Field>
              <Field label="Mã lịch hẹn">
                <strong style={{ fontFamily: "var(--font-suisseintlmono)" }}>
                  {invoice.appointmentCode}
                </strong>
              </Field>
              <Field label="Khách hàng / Bệnh nhân">
                <strong>{invoice.patient}</strong>
                {invoice.patientPhone && <small className="d-block">{invoice.patientPhone}</small>}
              </Field>
              <Field label="Ngày khám">{dateVN(invoice.workDate)}</Field>
              <Field label="Dịch vụ y tế">{invoice.serviceName}</Field>
              <Field label="Phương thức thanh toán">{invoice.method}</Field>
              <Field label="Thời gian thanh toán">
                {invoice.paidAt ? new Date(invoice.paidAt).toLocaleString("vi-VN") : "—"}
              </Field>
              <Field label="Tổng thanh toán">
                <strong className="clinic-price">{money(invoice.amount)}</strong>
              </Field>
            </div>

            {invoice.status === "refunded" && (
              <div className="clinic-error mb-3">
                <strong>Đã hoàn tiền</strong> lúc{" "}
                {invoice.refundedAt
                  ? new Date(invoice.refundedAt).toLocaleString("vi-VN")
                  : "—"}
                <br />
                Lý do: {invoice.refundReason}
              </div>
            )}

            <div className="clinic-form-actions no-print">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setInvoiceId(null)}
              >
                Đóng
              </button>
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                onClick={() => window.print()}
              >
                <Printer size={16} /> In hóa đơn
              </button>
            </div>
          </div>
        </Modal>
      )}

      {refund && (
        <Modal title="Xác nhận hoàn tiền" onClose={() => setRefund(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const note = new FormData(e.currentTarget).get("reason").trim();
              if (!note) {
                setError("Vui lòng nhập lý do.");
                return;
              }
              commit((n) => {
                const p = n.payments.find((p) => p.id === refund);
                p.status = "refunded";
                p.refundReason = note;
                p.refundedAt = new Date().toISOString();
                n.auditLogs.unshift({
                  id: uid(),
                  userName: user.fullName || user.name || user.username,
                  action: "PAYMENT_REFUND",
                  at: new Date().toISOString(),
                  reason: `Hoàn tiền ${money(p.amount)}: ${note}`,
                });
              }, "Đã ghi nhận hoàn tiền.");
              setRefund(null);
            }}
          >
            <p>
              Hoàn toàn bộ{" "}
              <strong>
                {money(db.payments.find((p) => p.id === refund)?.amount)}
              </strong>
              .
            </p>
            <Field label="Lý do hoàn tiền">
              <textarea className="form-control" name="reason" required />
            </Field>
            {error && (
              <p className="clinic-error" role="alert">
                {error}
              </p>
            )}
            <div className="clinic-form-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setRefund(null)}
              >
                Hủy
              </button>
              <button className="btn btn-primary">Xác nhận hoàn tiền</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

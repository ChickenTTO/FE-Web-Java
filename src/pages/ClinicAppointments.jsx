import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Printer,
  Plus,
  Trash2,
  FileText,
  Stethoscope,
  CalendarDays,
} from "lucide-react";
import { useClinic } from "../contexts/ClinicContext";
import { useAuth } from "../contexts/AuthContext";
import {
  Heading,
  Metrics,
  DataTable,
  Badge,
  Modal,
  Field,
  Action,
} from "../components/ClinicUI";
import {
  roleOf,
  money,
  dateVN,
  today,
  allocate,
  uid,
} from "../services/clinicStore";

const EMPTY_VITALS = {
  bloodPressure: "120/80 mmHg",
  heartRate: "75 bpm",
  temperature: "36.6 °C",
  weight: "",
};

export default function ClinicAppointments({ consultation = false }) {
  const { db, commit } = useClinic();
  const { user } = useAuth();
  const role = roleOf(user);
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [doctorId, setDoctor] = useState("");
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [extra, setExtra] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("");

  // Clinical consultation state for Doctor
  const [vitals, setVitals] = useState(EMPTY_VITALS);
  const [diagnosis, setDiagnosis] = useState("");
  const [advice, setAdvice] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [prescription, setPrescription] = useState([
    { name: "", dosage: "", quantity: "" },
  ]);

  const own = role === "PATIENT";
  const doctor = db.doctors.find((d) => d.userId === user.id);

  const all = db.appointments.filter((a) =>
    own
      ? db.patients.some((p) => p.id === a.patientId && p.userId === user.id)
      : role === "DOCTOR"
        ? db.schedules.some(
            (s) => s.id === a.scheduleId && s.doctorId === doctor?.id,
          )
        : true,
  );

  const enrichedAll = all.map((a) => {
    const sched = db.schedules.find((s) => s.id === a.scheduleId);
    const slot = db.timeSlots.find((t) => t.id === sched?.timeSlotId);
    const room = db.rooms.find((r) => r.id === sched?.roomId);
    return {
      ...a,
      patient: db.patients.find((p) => p.id === a.patientId)?.name || "—",
      doctor:
        db.doctors.find((d) => d.id === sched?.doctorId)?.name || "—",
      doctorId: sched?.doctorId || "",
      date: sched?.workDate || "",
      shiftLabel: slot ? `${slot.name} · ${room?.name || ""}` : room?.name || "—",
      serviceName: db.services.find((sv) => sv.id === a.serviceId)?.name || "—",
    };
  });

  const rows = enrichedAll.filter(
    (a) =>
      (!status || a.status === status) &&
      (!date || a.date === date) &&
      (!doctorId || a.doctorId === doctorId),
  );

  const current = db.appointments.find((a) => a.id === selected);
  const currentPatient = db.patients.find((p) => p.id === current?.patientId);
  const schedule = db.schedules.find((s) => s.id === current?.scheduleId);
  const currentSlot = db.timeSlots.find((t) => t.id === schedule?.timeSlotId);
  const currentDoctor = db.doctors.find((d) => d.id === schedule?.doctorId);
  const service = db.services.find((s) => s.id === current?.serviceId);
  const payment = db.payments.find((p) => p.appointmentId === current?.id);

  const todayRows = enrichedAll.filter((a) => a.date === today());
  const metricsItems = own
    ? [
        ["Tổng lịch hẹn", enrichedAll.length, "Tất cả hồ sơ của bạn"],
        [
          "Sắp tới / Đang chờ",
          enrichedAll.filter((a) => ["pending", "confirmed"].includes(a.status)).length,
          "Chờ xác nhận & đã xác nhận",
        ],
        [
          "Đã hoàn tất",
          enrichedAll.filter((a) => a.status === "completed").length,
          "Có thể xem kết quả & đơn thuốc",
        ],
        [
          "Chưa thanh toán",
          enrichedAll.filter(
            (a) =>
              a.status !== "cancelled" &&
              !db.payments.some((p) => p.appointmentId === a.id && p.status === "paid"),
          ).length,
          "Thanh toán trực tuyến hoặc tại quầy",
        ],
      ]
    : consultation
      ? [
          [
            "Chờ khám hôm nay",
            todayRows.filter((a) => a.status === "confirmed").length,
            "Bệnh nhân đã được tiếp nhận",
          ],
          [
            "Tổng chờ khám",
            enrichedAll.filter((a) => a.status === "confirmed").length,
            "Tất cả ca đã xác nhận",
          ],
          [
            "Đã hoàn tất",
            enrichedAll.filter((a) => a.status === "completed").length,
            "Đã lưu bệnh án & trừ kho FEFO",
          ],
          [
            "Lịch trực tuần tới",
            db.schedules.filter(
              (s) => s.doctorId === doctor?.id && s.workDate >= today() && s.status !== "off",
            ).length,
            "Ca khám đang mở",
          ],
        ]
      : [
          ["Lịch hôm nay", todayRows.length, `Ngày ${dateVN(today())}`],
          [
            "Chờ xác nhận",
            enrichedAll.filter((a) => a.status === "pending").length,
            "Cần lễ tân duyệt tiếp nhận",
          ],
          [
            "Đã xác nhận",
            enrichedAll.filter((a) => a.status === "confirmed").length,
            "Sẵn sàng vào phòng bác sĩ",
          ],
          [
            "Đã hoàn tất",
            enrichedAll.filter((a) => a.status === "completed").length,
            "Hoàn tất quy trình khám",
          ],
        ];

  function openDetail(id) {
    setSelected(id);
    setError("");
    setReason("");
    setExtra("");
    setQuantity(1);
    const apt = db.appointments.find((x) => x.id === id);
    if (apt?.medicalRecord) {
      setVitals(apt.medicalRecord.vitals || EMPTY_VITALS);
      setDiagnosis(apt.medicalRecord.diagnosis || "");
      setAdvice(apt.medicalRecord.advice || "");
      setFollowUpDate(apt.medicalRecord.followUpDate || "");
      setPrescription(
        apt.medicalRecord.prescription?.length
          ? apt.medicalRecord.prescription
          : [{ name: "", dosage: "", quantity: "" }],
      );
    } else {
      setVitals(EMPTY_VITALS);
      setDiagnosis("");
      setAdvice("");
      setFollowUpDate("");
      setPrescription([{ name: "", dosage: "", quantity: "" }]);
    }
  }

  function updatePrescriptionRow(index, field, value) {
    setPrescription((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
  }

  function change(nextStatus) {
    setError("");
    try {
      commit((n) => {
        const a = n.appointments.find((x) => x.id === selected);
        if (!a) throw new Error("Không tìm thấy lịch hẹn.");
        if (nextStatus === "completed") {
          if (role !== "DOCTOR" || a.status !== "confirmed")
            throw new Error("Chỉ bác sĩ được hoàn tất ca đã xác nhận.");
          const needs = n.norms
            .filter((x) => x.serviceId === a.serviceId)
            .map((x) => ({ ...x }));
          if (extra) {
            if (!(Number(quantity) > 0 && Number.isInteger(Number(quantity))))
              throw new Error("Số lượng bổ sung phải là số nguyên dương.");
            needs.push({ supplyId: extra, quantity: Number(quantity) });
          }
          needs.forEach((x) =>
            allocate(
              n,
              x.supplyId,
              Number(x.quantity),
              "USAGE",
              a.appointmentCode,
            ),
          );
          const cleanMeds = prescription
            .map((m) => ({
              name: m.name.trim(),
              dosage: m.dosage.trim(),
              quantity: m.quantity.trim(),
            }))
            .filter((m) => m.name);
          a.medicalRecord = {
            vitals: { ...vitals },
            diagnosis:
              diagnosis.trim() || "Hoàn tất thăm khám lâm sàng theo chỉ định.",
            prescription: cleanMeds,
            advice:
              advice.trim() ||
              "Theo dõi sức khỏe tại nhà, liên hệ phòng khám khi có triệu chứng bất thường.",
            followUpDate: followUpDate || "",
            completedAt: new Date().toISOString(),
            doctorName: user.fullName || user.name || doctor?.name || "Bác sĩ",
          };
        } else if (
          nextStatus === "confirmed" &&
          (!["STAFF", "ADMIN"].includes(role) || a.status !== "pending")
        )
          throw new Error("Không thể xác nhận lịch hẹn này.");
        else if (
          nextStatus === "cancelled" &&
          (!["pending", "confirmed"].includes(a.status) || role === "DOCTOR")
        )
          throw new Error("Không thể hủy lịch hẹn này.");
        else if (
          nextStatus === "no_show" &&
          (!["STAFF", "ADMIN"].includes(role) ||
            !["pending", "confirmed"].includes(a.status))
        )
          throw new Error("Không thể đánh dấu không đến.");
        if (["cancelled", "no_show"].includes(nextStatus) && !reason.trim())
          throw new Error("Vui lòng nhập lý do thay đổi trạng thái.");
        a.status = nextStatus;
        const actor = user.fullName || user.name || user.username;
        a.logs.push({
          status: nextStatus,
          at: new Date().toISOString(),
          note:
            reason.trim() ||
            (nextStatus === "completed"
              ? "Bác sĩ hoàn tất khám & xuất vật tư FEFO"
              : nextStatus === "confirmed"
                ? "Lễ tân xác nhận tiếp nhận"
                : "Hoàn tất thao tác"),
          actor,
        });
        n.auditLogs.unshift({
          id: uid(),
          userName: actor,
          action:
            nextStatus === "completed"
              ? "COMPLETE_CONSULTATION"
              : nextStatus === "confirmed"
                ? "CONFIRM_APPOINTMENT"
                : nextStatus === "cancelled"
                  ? "CANCEL_APPOINTMENT"
                  : "MARK_NO_SHOW",
          at: new Date().toISOString(),
          reason: `${a.appointmentCode}: ${reason.trim() || nextStatus}`,
        });
        if (nextStatus === "cancelled") {
          const s = n.schedules.find((s) => s.id === a.scheduleId);
          if (s && s.status === "booked") s.status = "available";
        }
      }, "Đã cập nhật lịch hẹn.");
      setExtra("");
      setReason("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="clinic-page">
      <Heading
        title={
          consultation
            ? "Tiếp nhận & khám bệnh"
            : own
              ? "Lịch hẹn của tôi"
              : "Quản lý lịch hẹn"
        }
        description={
          consultation
            ? "Khám lâm sàng, ghi chẩn đoán, kê đơn thuốc và tự động xuất vật tư tiêu hao theo FEFO."
            : "Tra cứu lịch hẹn, xác nhận tiếp nhận, xem kết quả khám và in phiếu khám."
        }
        action={
          ["PATIENT", "STAFF", "ADMIN"].includes(role) && (
            <Action to="/booking">Đặt lịch mới</Action>
          )
        }
      />

      <Metrics items={metricsItems} />

      <div className="clinic-tabs mb-3">
        {[
          ["", "Tất cả"],
          ["pending", "Chờ xác nhận"],
          ["confirmed", "Đã xác nhận"],
          ["completed", "Đã hoàn tất"],
          ["cancelled", "Đã hủy"],
        ].map(([val, label]) => (
          <button
            key={val || "all"}
            type="button"
            className={`clinic-tab-btn${status === val && !date ? " active" : ""}`}
            onClick={() => {
              setStatus(val);
              setDate("");
            }}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className={`clinic-tab-btn${date === today() ? " active" : ""}`}
          onClick={() => setDate(date === today() ? "" : today())}
        >
          <CalendarDays size={14} className="me-1" />
          Hôm nay ({todayRows.length})
        </button>
      </div>

      <DataTable
        rows={rows}
        searchPlaceholder="Tìm theo mã lịch hẹn, tên bệnh nhân, bác sĩ..."
        filters={
          <>
            <input
              className="form-control"
              type="date"
              aria-label="Lọc ngày khám"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <select
              className="form-select"
              aria-label="Lọc trạng thái"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">Mọi trạng thái</option>
              {["pending", "confirmed", "completed", "cancelled", "no_show"].map(
                (s) => (
                  <option value={s} key={s}>
                    {
                      {
                        pending: "Chờ xác nhận",
                        confirmed: "Đã xác nhận",
                        completed: "Hoàn tất",
                        cancelled: "Đã hủy",
                        no_show: "Không đến",
                      }[s]
                    }
                  </option>
                ),
              )}
            </select>
            {!own && role !== "DOCTOR" && (
              <select
                className="form-select"
                aria-label="Lọc bác sĩ"
                value={doctorId}
                onChange={(e) => setDoctor(e.target.value)}
              >
                <option value="">Tất cả bác sĩ</option>
                {db.doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            )}
          </>
        }
        columns={[
          { key: "appointmentCode", label: "Mã lịch hẹn" },
          { key: "patient", label: "Bệnh nhân" },
          { key: "serviceName", label: "Dịch vụ" },
          {
            key: "date",
            label: "Ngày & Ca",
            render: (r) => (
              <div>
                <strong>{dateVN(r.date)}</strong>
                <div style={{ fontSize: 12, color: "#555" }}>{r.shiftLabel}</div>
              </div>
            ),
          },
          { key: "doctor", label: "Bác sĩ" },
          {
            key: "queueNumber",
            label: "STT",
            render: (r) => (
              <span className="clinic-badge">#{r.queueNumber}</span>
            ),
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (r) => <Badge value={r.status} />,
          },
          {
            key: "action",
            label: "Thao tác",
            render: (r) => (
              <button
                type="button"
                className="btn btn-light btn-sm"
                onClick={() => openDetail(r.id)}
              >
                {r.status === "completed"
                  ? "Kết quả / Đơn thuốc"
                  : consultation
                    ? "Chi tiết / Khám"
                    : "Chi tiết"}
              </button>
            ),
          },
        ]}
      />

      {current && (
        <Modal
          title={current.appointmentCode}
          onClose={() => setSelected(null)}
        >
          <div className="clinic-printable-doc">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <Badge value={current.status} />
                <span className="mint-tag">Số thứ tự #{current.queueNumber}</span>
              </div>
              {current.status === "completed" && (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1 no-print"
                  onClick={() => window.print()}
                >
                  <Printer size={14} /> In phiếu khám / Đơn thuốc
                </button>
              )}
            </div>

            <div className="clinic-detail-grid mb-3">
              <Field label="Bệnh nhân">
                <strong>{currentPatient?.name}</strong>
                {currentPatient?.phone && (
                  <small className="d-block">{currentPatient.phone}</small>
                )}
              </Field>
              <Field label="Ngày / Ca / Phòng">
                <strong>{dateVN(schedule?.workDate)}</strong> ·{" "}
                {currentSlot?.name} ({currentSlot?.startTime}–{currentSlot?.endTime}) ·{" "}
                {db.rooms.find((r) => r.id === schedule?.roomId)?.name}
              </Field>
              <Field label="Dịch vụ & Bác sĩ">
                <strong>{service?.name}</strong> · {currentDoctor?.name}
              </Field>
              <Field label="Chi phí & Thanh toán">
                <strong>{money(service?.price)}</strong> ·{" "}
                <Badge value={payment?.status || "unpaid"} />
              </Field>
            </div>

            <div className="clinic-callout mb-3">
              <strong>Triệu chứng / Ghi chú:</strong>{" "}
              {current.note || "Không có ghi chú."}
              <br />
              <strong>Tiền sử / Dị ứng:</strong>{" "}
              {currentPatient?.medicalHistory || "Chưa ghi nhận"}
            </div>

            {/* Completed Medical Record Display */}
            {current.status === "completed" && current.medicalRecord && (
              <div className="clinic-record-box mb-4">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h3 className="h5 mb-0 d-inline-flex align-items-center gap-2">
                    <FileText size={18} /> Phiếu kết quả khám & đơn thuốc
                  </h3>
                  <span className="mono-label">
                    {current.medicalRecord.doctorName}
                  </span>
                </div>

                {current.medicalRecord.vitals && (
                  <div className="clinic-vitals-grid mb-3">
                    {[
                      ["Huyết áp", current.medicalRecord.vitals.bloodPressure],
                      ["Nhịp tim", current.medicalRecord.vitals.heartRate],
                      ["Nhiệt độ", current.medicalRecord.vitals.temperature],
                      ["Cân nặng", current.medicalRecord.vitals.weight],
                    ]
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k} className="clinic-vital-chip">
                          <small>{k}</small>
                          <strong>{v}</strong>
                        </div>
                      ))}
                  </div>
                )}

                <div className="mb-3">
                  <div className="mono-label mb-1">CHẨN ĐOÁN LÂM SÀNG</div>
                  <p className="mb-0" style={{ color: "#1355b0", fontWeight: 500 }}>
                    {current.medicalRecord.diagnosis}
                  </p>
                </div>

                {current.medicalRecord.prescription?.length > 0 && (
                  <div className="mb-3">
                    <div className="mono-label mb-2">ĐƠN THUỐC CHỈ ĐỊNH</div>
                    <table className="table table-sm mb-0" style={{ fontSize: 13 }}>
                      <thead>
                        <tr>
                          <th>Tên thuốc</th>
                          <th>Cách dùng / Liều lượng</th>
                          <th>Số lượng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {current.medicalRecord.prescription.map((med, i) => (
                          <tr key={i}>
                            <td><strong>{med.name}</strong></td>
                            <td>{med.dosage}</td>
                            <td>{med.quantity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="d-flex flex-wrap justify-content-between gap-2 pt-2" style={{ borderTop: "1px solid #e5e5e5", fontSize: 13 }}>
                  <div>
                    <strong>Lời dặn:</strong> {current.medicalRecord.advice}
                  </div>
                  {current.medicalRecord.followUpDate && (
                    <div>
                      <strong>Tái khám:</strong>{" "}
                      {dateVN(current.medicalRecord.followUpDate)}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Doctor Active Consultation Workspace */}
            {consultation && role === "DOCTOR" && current.status === "confirmed" && (
              <div className="clinic-consult-box mb-3 no-print">
                <h3 className="h5 mb-3 d-inline-flex align-items-center gap-2">
                  <Stethoscope size={18} /> Ghi nhận khám bệnh & kê đơn
                </h3>

                <div className="clinic-vitals-inputs mb-3">
                  <Field label="Huyết áp">
                    <input
                      className="form-control form-control-sm"
                      value={vitals.bloodPressure}
                      onChange={(e) =>
                        setVitals({ ...vitals, bloodPressure: e.target.value })
                      }
                      placeholder="120/80 mmHg"
                    />
                  </Field>
                  <Field label="Nhịp tim">
                    <input
                      className="form-control form-control-sm"
                      value={vitals.heartRate}
                      onChange={(e) =>
                        setVitals({ ...vitals, heartRate: e.target.value })
                      }
                      placeholder="75 bpm"
                    />
                  </Field>
                  <Field label="Nhiệt độ">
                    <input
                      className="form-control form-control-sm"
                      value={vitals.temperature}
                      onChange={(e) =>
                        setVitals({ ...vitals, temperature: e.target.value })
                      }
                      placeholder="36.6 °C"
                    />
                  </Field>
                  <Field label="Cân nặng">
                    <input
                      className="form-control form-control-sm"
                      value={vitals.weight}
                      onChange={(e) =>
                        setVitals({ ...vitals, weight: e.target.value })
                      }
                      placeholder="65 kg"
                    />
                  </Field>
                </div>

                <Field label="Chẩn đoán lâm sàng">
                  <textarea
                    className="form-control"
                    rows={2}
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Nhập kết luận chẩn đoán, mã ICD-10 (nếu có)..."
                  />
                </Field>

                <div className="mb-3">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#444" }}>
                      Đơn thuốc (tùy chọn)
                    </span>
                    <button
                      type="button"
                      className="btn btn-light btn-sm d-inline-flex align-items-center gap-1"
                      onClick={() =>
                        setPrescription((p) => [
                          ...p,
                          { name: "", dosage: "", quantity: "" },
                        ])
                      }
                    >
                      <Plus size={14} /> Thêm thuốc
                    </button>
                  </div>
                  {prescription.map((row, idx) => (
                    <div key={idx} className="clinic-rx-row mb-2">
                      <input
                        className="form-control form-control-sm"
                        placeholder="Tên thuốc (VD: Paracetamol 500mg)"
                        value={row.name}
                        onChange={(e) =>
                          updatePrescriptionRow(idx, "name", e.target.value)
                        }
                      />
                      <input
                        className="form-control form-control-sm"
                        placeholder="Liều dùng (VD: 1v x 2 lần/ngày)"
                        value={row.dosage}
                        onChange={(e) =>
                          updatePrescriptionRow(idx, "dosage", e.target.value)
                        }
                      />
                      <input
                        className="form-control form-control-sm"
                        placeholder="SL (VD: 10 viên)"
                        value={row.quantity}
                        onChange={(e) =>
                          updatePrescriptionRow(idx, "quantity", e.target.value)
                        }
                      />
                      {prescription.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-light btn-sm"
                          aria-label="Xóa dòng thuốc"
                          onClick={() =>
                            setPrescription((p) => p.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="clinic-form-grid mb-3">
                  <Field label="Lời dặn bác sĩ">
                    <input
                      className="form-control"
                      value={advice}
                      onChange={(e) => setAdvice(e.target.value)}
                      placeholder="Uống nhiều nước, nghỉ ngơi..."
                    />
                  </Field>
                  <Field label="Ngày hẹn tái khám">
                    <input
                      className="form-control"
                      type="date"
                      min={today()}
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                    />
                  </Field>
                </div>

                <h4 className="h6 mt-3">Vật tư tiêu hao tự động (FEFO)</h4>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {db.norms
                    .filter((n) => n.serviceId === current.serviceId)
                    .map((n) => (
                      <span className="mint-tag" key={n.id}>
                        {db.supplies.find((s) => s.id === n.supplyId)?.name} ×{" "}
                        {n.quantity}
                      </span>
                    ))}
                  {!db.norms.some((n) => n.serviceId === current.serviceId) && (
                    <small style={{ color: "#555" }}>Không có định mức cố định.</small>
                  )}
                </div>

                <div className="clinic-form-grid">
                  <Field label="Vật tư phát sinh">
                    <select
                      className="form-select"
                      value={extra}
                      onChange={(e) => setExtra(e.target.value)}
                    >
                      <option value="">Không bổ sung</option>
                      {db.supplies.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Số lượng">
                    <input
                      className="form-control"
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                    />
                  </Field>
                </div>
              </div>
            )}

            {["pending", "confirmed"].includes(current.status) && (
              <div className="no-print">
                <Field label="Lý do / Ghi chú xử lý">
                  <textarea
                    className="form-control"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    placeholder="Bắt buộc nhập lý do nếu hủy lịch hoặc đánh dấu không đến..."
                  />
                </Field>
              </div>
            )}

            {error && (
              <p className="clinic-error no-print" role="alert">
                {error}
              </p>
            )}

            <div className="clinic-form-actions flex-wrap no-print">
              {["STAFF", "ADMIN"].includes(role) &&
                current.status === "pending" && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => change("confirmed")}
                  >
                    Xác nhận lịch
                  </button>
                )}
              {consultation &&
                role === "DOCTOR" &&
                current.status === "confirmed" && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => change("completed")}
                  >
                    Hoàn tất khám & trừ vật tư
                  </button>
                )}
              {["pending", "confirmed"].includes(current.status) &&
                role !== "DOCTOR" && (
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={() => change("cancelled")}
                  >
                    Hủy lịch
                  </button>
                )}
              {["STAFF", "ADMIN"].includes(role) &&
                ["pending", "confirmed"].includes(current.status) &&
                schedule?.workDate <= today() && (
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => change("no_show")}
                  >
                    Không đến khám
                  </button>
                )}
              {["PATIENT", "STAFF", "ADMIN"].includes(role) &&
                !payment &&
                current.status !== "cancelled" && (
                  <Link
                    className="btn btn-primary"
                    to={`/payments?appointment=${current.id}`}
                  >
                    Thanh toán
                  </Link>
                )}
            </div>

            <div className="no-print">
              <h3 className="h5 mt-4">Lịch sử trạng thái</h3>
              <ol className="clinic-timeline">
                {current.logs.map((l, i) => (
                  <li key={i}>
                    <Badge value={l.status} />
                    <small>{new Date(l.at).toLocaleString("vi-VN")}</small>
                    <p>
                      {l.note}
                      {l.actor ? ` · ${l.actor}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

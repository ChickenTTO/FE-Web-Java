import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Calendar,
  ArrowRight,
  UserPlus,
  Receipt,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useClinic } from "../contexts/ClinicContext";
import { Heading, Field, Modal, Action, Empty } from "../components/ClinicUI";
import {
  uid,
  code,
  today,
  dateAfter,
  money,
  dateVN,
  weekdayVN,
  roleOf,
} from "../services/clinicStore";

export default function ClinicBooking() {
  const { db, commit } = useClinic();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const role = roleOf(user);

  const preset = db.schedules.find((s) => s.id === params.get("schedule"));
  const initialDoctorId = preset?.doctorId || params.get("doctor") || "";
  const initialDoctor = db.doctors.find((d) => d.id === initialDoctorId);
  const initialServiceId =
    params.get("service") ||
    (initialDoctor
      ? db.services.find(
          (sv) => sv.specialtyId === initialDoctor.specialtyId && sv.isActive !== false,
        )?.id || ""
      : "");

  const patients = db.patients.filter(
    (p) => role !== "PATIENT" || p.userId === user?.id,
  );

  const [doctorId, setDoctor] = useState(initialDoctorId);
  const [serviceId, setService] = useState(initialServiceId);
  const [date, setDate] = useState(preset?.workDate || today());
  const [scheduleId, setSchedule] = useState(preset?.id || "");
  const [patientId, setPatient] = useState(() =>
    role === "PATIENT" ? patients[0]?.id || "" : "",
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [quickProfileOpen, setQuickProfileOpen] = useState(false);
  const [profileError, setProfileError] = useState("");

  const service = db.services.find((s) => s.id === serviceId);
  const doctor = db.doctors.find((d) => d.id === doctorId);
  const schedules = db.schedules
    .filter((s) => s.doctorId === doctorId && s.workDate === date)
    .sort((a, b) => a.timeSlotId.localeCompare(b.timeSlotId));
  const selected = db.schedules.find((s) => s.id === scheduleId);
  const selectedSlot = db.timeSlots.find((t) => t.id === selected?.timeSlotId);

  const next7Days = Array.from({ length: 7 }, (_, i) => dateAfter(i));

  function count(id) {
    return db.appointments.filter(
      (a) => a.scheduleId === id && a.status !== "cancelled",
    ).length;
  }

  function openCountForDate(dayStr) {
    if (!doctorId) return 0;
    return db.schedules.filter(
      (s) =>
        s.doctorId === doctorId &&
        s.workDate === dayStr &&
        s.status === "available" &&
        count(s.id) < s.maxPatients,
    ).length;
  }

  function handleServiceChange(nextServiceId) {
    setService(nextServiceId);
    const nextSvc = db.services.find((s) => s.id === nextServiceId);
    if (nextSvc && doctor && doctor.specialtyId === nextSvc.specialtyId) {
      // Keep current doctor & schedule if they match the specialty
      return;
    }
    const matchingDoctors = db.doctors.filter(
      (d) =>
        d.isActive !== false &&
        (!nextSvc || d.specialtyId === nextSvc.specialtyId),
    );
    setDoctor(matchingDoctors.length === 1 ? matchingDoctors[0].id : "");
    setSchedule("");
  }

  function handleDoctorChange(nextDoctorId) {
    setDoctor(nextDoctorId);
    setSchedule("");
    const nextDoc = db.doctors.find((d) => d.id === nextDoctorId);
    if (nextDoc && service && service.specialtyId !== nextDoc.specialtyId) {
      const firstSvc = db.services.find(
        (sv) => sv.specialtyId === nextDoc.specialtyId && sv.isActive !== false,
      );
      setService(firstSvc?.id || "");
    }
  }

  function createQuickProfile(e) {
    e.preventDefault();
    setProfileError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const name = String(f.name || "").trim();
    const phone = String(f.phone || "").trim();
    if (!name || !/^0\d{9}$/.test(phone)) {
      setProfileError("Vui lòng nhập họ tên và số điện thoại 10 chữ số hợp lệ.");
      return;
    }
    if (f.dateOfBirth && f.dateOfBirth > today()) {
      setProfileError("Ngày sinh không được ở tương lai.");
      return;
    }
    const created = commit((n) => {
      const row = {
        id: uid(),
        userId: role === "PATIENT" ? user.id : null,
        name,
        phone,
        dateOfBirth: f.dateOfBirth || "",
        gender: f.gender || "Nam",
        relationship: role === "PATIENT" ? f.relationship || "Người thân" : "Khách tại quầy",
        identityNumber: String(f.identityNumber || "").trim(),
        insuranceNumber: String(f.insuranceNumber || "").trim(),
        address: String(f.address || "").trim(),
        medicalHistory: String(f.medicalHistory || "").trim(),
      };
      n.patients.push(row);
      return row;
    }, "Đã thêm hồ sơ bệnh nhân mới.");
    setPatient(created.id);
    setQuickProfileOpen(false);
  }

  function submit(e) {
    e.preventDefault();
    setError("");
    try {
      if (!user) throw new Error("Vui lòng đăng nhập để đặt lịch khám.");
      if (!["PATIENT", "STAFF", "ADMIN"].includes(role)) {
        throw new Error(
          "Vui lòng sử dụng vai trò bệnh nhân, lễ tân hoặc quản trị để đặt lịch.",
        );
      }
      if (
        !patients.some((p) => p.id === patientId) ||
        !service ||
        !doctor ||
        !selected
      ) {
        throw new Error("Vui lòng chọn hồ sơ, dịch vụ, bác sĩ và ca khám.");
      }
      if (service.specialtyId !== doctor.specialtyId) {
        throw new Error("Dịch vụ không thuộc chuyên khoa của bác sĩ đã chọn.");
      }
      if (
        selected.status !== "available" ||
        selected.workDate < today() ||
        count(selected.id) >= selected.maxPatients
      ) {
        throw new Error(
          "SCHEDULE_FULL · Ca khám đã đầy hoặc không còn tiếp nhận. Vui lòng chọn ca khác.",
        );
      }
      const result = commit((n) => {
        if (
          n.appointments.some(
            (a) =>
              a.patientId === patientId &&
              a.scheduleId === scheduleId &&
              !["cancelled", "no_show"].includes(a.status),
          )
        ) {
          throw new Error("Hồ sơ này đã có lịch trong ca khám.");
        }
        const queueNumber =
          Math.max(
            0,
            ...n.appointments
              .filter((a) => a.scheduleId === scheduleId)
              .map((a) => a.queueNumber),
          ) + 1;
        const a = {
          id: uid(),
          appointmentCode: code("APT"),
          patientId,
          scheduleId,
          serviceId,
          status: "pending",
          queueNumber,
          note: note.trim(),
          logs: [
            {
              status: "pending",
              at: new Date().toISOString(),
              note:
                role === "PATIENT"
                  ? "Bệnh nhân đặt lịch trực tuyến"
                  : "Lễ tân tạo lịch tại quầy",
              actor: user.fullName || user.name || user.username,
            },
          ],
        };
        n.appointments.unshift(a);
        n.auditLogs.unshift({
          id: uid(),
          userName: user.fullName || user.name || user.username,
          action: "CREATE_APPOINTMENT",
          at: new Date().toISOString(),
          reason: `Tạo lịch hẹn ${a.appointmentCode} (${service.name})`,
        });
        if (count(scheduleId) + 1 >= selected.maxPatients) {
          n.schedules.find((s) => s.id === scheduleId).status = "booked";
        }
        return a;
      }, "Đặt lịch thành công.");
      setSuccess({
        ...result,
        doctorName: doctor.name,
        serviceName: service.name,
        price: service.price,
        roomName: db.rooms.find((r) => r.id === selected.roomId)?.name,
        slotName: selectedSlot
          ? `${selectedSlot.name} (${selectedSlot.startTime}–${selectedSlot.endTime})`
          : "",
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container clinic-page">
      <Heading
        eyebrow="MEDICARE / ĐẶT LỊCH"
        title="Chủ động lịch khám"
        description="Chọn hồ sơ, dịch vụ, bác sĩ và ca khám còn chỗ. Số thứ tự được cấp ngay sau khi đặt."
      />
      {!user && (
        <div className="clinic-callout mb-4">
          Bạn cần đăng nhập để lưu lịch hẹn.{" "}
          <Link to="/login" state={{ from: { pathname: "/booking" } }}>
            Đăng nhập
          </Link>{" "}
          hoặc <Link to="/register">tạo tài khoản</Link>.
        </div>
      )}
      {user && role === "DOCTOR" && (
        <div className="clinic-callout mb-4">
          Bạn đang dùng tài khoản Bác sĩ. Chuyển sang vai trò Bệnh nhân hoặc Lễ tân để đặt lịch khám mới.
        </div>
      )}

      <div className="clinic-booking-layout">
        <form className="clinic-panel p-4" onSubmit={submit}>
          <div className="mono-label mb-3">01 / THÔNG TIN KHÁM</div>
          <div className="clinic-form-grid">
            <Field label="Hồ sơ bệnh nhân">
              <select
                className="form-select"
                value={patientId}
                onChange={(e) => setPatient(e.target.value)}
                required
              >
                <option value="">Chọn hồ sơ</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.relationship || "Khách tại quầy"}
                  </option>
                ))}
              </select>
              {user && ["PATIENT", "STAFF", "ADMIN"].includes(role) && (
                <button
                  type="button"
                  className="btn btn-link p-0 text-start mt-1 d-inline-flex align-items-center gap-1"
                  style={{ fontSize: 13 }}
                  onClick={() => {
                    setProfileError("");
                    setQuickProfileOpen(true);
                  }}
                >
                  <UserPlus size={14} /> + Tạo nhanh hồ sơ mới
                </button>
              )}
            </Field>

            <Field label="Dịch vụ">
              <select
                className="form-select"
                value={serviceId}
                onChange={(e) => handleServiceChange(e.target.value)}
                required
              >
                <option value="">Chọn dịch vụ</option>
                {db.services
                  .filter((s) => s.isActive !== false)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {money(s.price)}
                    </option>
                  ))}
              </select>
            </Field>

            <Field label="Bác sĩ">
              <select
                className="form-select"
                value={doctorId}
                onChange={(e) => handleDoctorChange(e.target.value)}
                required
              >
                <option value="">Chọn bác sĩ</option>
                {db.doctors
                  .filter(
                    (d) =>
                      d.isActive !== false &&
                      (!service || d.specialtyId === service.specialtyId),
                  )
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ·{" "}
                      {db.specialties.find((sp) => sp.id === d.specialtyId)?.name}
                    </option>
                  ))}
              </select>
            </Field>

            <Field label="Ngày khám">
              <input
                className="form-control"
                type="date"
                min={today()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSchedule("");
                }}
                required
              />
            </Field>
          </div>

          <div className="mono-label mt-4 mb-2">CHỌN NHANH 7 NGÀY TỚI</div>
          <div className="clinic-date-strip mb-4">
            {next7Days.map((dStr) => {
              const openCnt = openCountForDate(dStr);
              const isSelected = date === dStr;
              return (
                <button
                  key={dStr}
                  type="button"
                  className={`clinic-date-pill${isSelected ? " active" : ""}`}
                  onClick={() => {
                    setDate(dStr);
                    setSchedule("");
                  }}
                >
                  <small>{dStr === today() ? "Hôm nay" : weekdayVN(dStr)}</small>
                  <strong>{dStr.slice(8, 10)}/{dStr.slice(5, 7)}</strong>
                  {doctorId && (
                    <span className="clinic-date-count">
                      {openCnt > 0 ? `${openCnt} ca` : "Hết"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mono-label mb-3">02 / CHỌN CA KHÁM</div>
          <div className="clinic-slot-grid">
            {schedules.map((s) => {
              const slot = db.timeSlots.find((t) => t.id === s.timeSlotId);
              const full =
                s.status !== "available" || count(s.id) >= s.maxPatients;
              return (
                <button
                  type="button"
                  className={`bk-chip ${scheduleId === s.id ? "active" : ""}`}
                  key={s.id}
                  disabled={full}
                  onClick={() => setSchedule(s.id)}
                >
                  <Calendar size={18} />
                  <strong>{slot?.name}</strong>
                  <span>
                    {slot?.startTime} – {slot?.endTime}
                  </span>
                  <small>
                    {full
                      ? s.status === "off"
                        ? "Bác sĩ nghỉ"
                        : "Không còn chỗ"
                      : `Còn ${s.maxPatients - count(s.id)} chỗ`}{" "}
                    · {db.rooms.find((r) => r.id === s.roomId)?.name}
                  </small>
                </button>
              );
            })}
          </div>
          {!schedules.length && (
            <Empty text="Chưa có ca khám cho lựa chọn này. Hãy chọn bác sĩ hoặc đổi ngày khám." />
          )}

          <Field label="Triệu chứng / Ghi chú cho bác sĩ">
            <textarea
              className="form-control"
              maxLength={500}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mô tả triệu chứng, thuốc đang dùng hoặc yêu cầu hỗ trợ..."
            />
          </Field>

          {error && (
            <div className="clinic-error" role="alert">
              {error}
            </div>
          )}

          <button className="btn btn-primary mt-4" disabled={!user}>
            Xác nhận đặt lịch <ArrowRight size={17} />
          </button>
        </form>

        <aside className="clinic-panel clinic-booking-summary">
          <span className="mint-tag">LỊCH KHÁM CỦA BẠN</span>
          <h2>Chăm sóc bắt đầu từ đây.</h2>
          {[
            ["Bệnh nhân", patients.find((p) => p.id === patientId)?.name],
            ["Dịch vụ", service?.name],
            ["Bác sĩ", doctor?.name],
            ["Ngày khám", `${weekdayVN(date)}, ${dateVN(date)}`],
            [
              "Ca khám",
              selectedSlot
                ? `${selectedSlot.name} (${selectedSlot.startTime}–${selectedSlot.endTime})`
                : "",
            ],
            [
              "Phòng khám",
              db.rooms.find((r) => r.id === selected?.roomId)?.name,
            ],
          ].map(([k, v]) => (
            <div className="clinic-summary-line" key={k}>
              <small>{k}</small>
              <strong>{v || "Chưa chọn"}</strong>
            </div>
          ))}
          <div className="clinic-summary-line">
            <small>Phí khám dự kiến</small>
            <strong className="clinic-price">{money(service?.price)}</strong>
          </div>
          <p>Vui lòng đến sớm 15 phút và mang theo CCCD, thẻ BHYT (nếu có).</p>
        </aside>
      </div>

      {quickProfileOpen && (
        <Modal
          title="Tạo nhanh hồ sơ bệnh nhân"
          onClose={() => setQuickProfileOpen(false)}
        >
          <form onSubmit={createQuickProfile}>
            <div className="clinic-form-grid">
              <Field label="Họ và tên">
                <input className="form-control" name="name" required />
              </Field>
              <Field label="Số điện thoại">
                <input
                  className="form-control"
                  name="phone"
                  type="tel"
                  maxLength={10}
                  defaultValue={role === "PATIENT" ? user?.phone || "" : ""}
                  required
                />
              </Field>
              <Field label="Ngày sinh">
                <input
                  className="form-control"
                  name="dateOfBirth"
                  type="date"
                  max={today()}
                />
              </Field>
              <Field label="Giới tính">
                <select className="form-select" name="gender" defaultValue="Nam">
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </Field>
              {role === "PATIENT" && (
                <Field label="Quan hệ">
                  <select className="form-select" name="relationship" defaultValue="Con">
                    <option value="Bản thân">Bản thân</option>
                    <option value="Con">Con</option>
                    <option value="Cha">Cha</option>
                    <option value="Mẹ">Mẹ</option>
                    <option value="Vợ / Chồng">Vợ / Chồng</option>
                    <option value="Khác">Khác</option>
                  </select>
                </Field>
              )}
              <Field label="Mã BHYT (không bắt buộc)">
                <input className="form-control" name="insuranceNumber" />
              </Field>
            </div>
            <Field label="Tiền sử bệnh / Dị ứng">
              <textarea className="form-control" name="medicalHistory" rows={2} />
            </Field>
            {profileError && (
              <p className="clinic-error" role="alert">
                {profileError}
              </p>
            )}
            <div className="clinic-form-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setQuickProfileOpen(false)}
              >
                Đóng
              </button>
              <button type="submit" className="btn btn-primary">
                Lưu & chọn hồ sơ
              </button>
            </div>
          </form>
        </Modal>
      )}

      {success && (
        <Modal title="Đặt lịch thành công" onClose={() => setSuccess(null)}>
          <div className="text-center">
            <CheckCircle2 size={56} color="#1a6fdb" />
            <h3 className="my-3" style={{ fontFamily: "var(--font-suisseintlmono)" }}>
              {success.appointmentCode}
            </h3>
            <p className="mb-1">
              Số thứ tự <strong>#{success.queueNumber}</strong> · {dateVN(date)}
            </p>
            <p className="mb-3" style={{ color: "#444", fontSize: 14 }}>
              {success.doctorName} · {success.roomName} · {success.slotName}
            </p>
            <div className="clinic-callout mb-4 text-start">
              Lịch hẹn đang chờ lễ tân xác nhận. Bạn có thể thanh toán trực tuyến ngay
              hoặc thanh toán trực tiếp tại quầy khi đến khám ({money(success.price)}).
            </div>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <Link
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
                to={`/payments?appointment=${success.id}`}
              >
                <Receipt size={16} />
                Thanh toán ngay
              </Link>
              <Action
                to={
                  ["STAFF", "ADMIN"].includes(role)
                    ? "/appointments"
                    : "/my-appointments"
                }
              >
                Xem lịch hẹn
              </Action>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

import { useState } from "react";
import { CalendarDays, Table2, ChevronLeft, ChevronRight } from "lucide-react";
import { useClinic } from "../contexts/ClinicContext";
import { useAuth } from "../contexts/AuthContext";
import {
  Heading,
  Metrics,
  DataTable,
  Badge,
  Modal,
  Field,
  AddButton,
} from "../components/ClinicUI";
import {
  today,
  dateAfter,
  dateVN,
  weekdayVN,
  uid,
  roleOf,
} from "../services/clinicStore";

export default function ClinicSchedules() {
  const { db, commit } = useClinic();
  const { user } = useAuth();
  const role = roleOf(user);
  const doctor = db.doctors.find((d) => d.userId === user.id);

  const [viewMode, setViewMode] = useState("week");
  const [weekOffset, setWeekOffset] = useState(0);
  const [modal, setModal] = useState(false);
  const [modalDoctorId, setModalDoctorId] = useState("");
  const [error, setError] = useState("");
  const [date, setDate] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const scoped = db.schedules
    .filter((s) => role !== "DOCTOR" || s.doctorId === doctor?.id)
    .map((s) => ({
      ...s,
      doctor: db.doctors.find((d) => d.id === s.doctorId)?.name || "—",
      room: db.rooms.find((r) => r.id === s.roomId)?.name || "—",
      slot: db.timeSlots.find((t) => t.id === s.timeSlotId)?.name || "—",
      count: db.appointments.filter(
        (a) => a.scheduleId === s.id && a.status !== "cancelled",
      ).length,
    }));

  const rows = scoped
    .filter(
      (s) =>
        (!date || s.workDate === date) &&
        (!doctorFilter || s.doctorId === doctorFilter) &&
        (!statusFilter || s.status === statusFilter),
    )
    .sort(
      (a, b) =>
        b.workDate.localeCompare(a.workDate) ||
        a.timeSlotId.localeCompare(b.timeSlotId),
    );

  const upcoming = scoped.filter((s) => s.workDate >= today());
  const weekDays = Array.from({ length: 7 }, (_, i) =>
    dateAfter(weekOffset * 7 + i),
  );

  const selectedModalDoctor = db.doctors.find((d) => d.id === modalDoctorId);
  const matchingRooms = db.rooms.filter(
    (r) =>
      r.isActive !== false &&
      (!selectedModalDoctor || r.specialtyId === selectedModalDoctor.specialtyId),
  );

  function save(e) {
    e.preventDefault();
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (f.start < today() || f.end < f.start)
        throw new Error("Khoảng ngày không hợp lệ.");
      const days =
        Math.round((new Date(f.end) - new Date(f.start)) / 86400000) + 1;
      if (days > 31) throw new Error("Mỗi lần chỉ tạo tối đa 31 ngày.");
      if (
        db.doctors.find((d) => d.id === f.doctorId)?.specialtyId !==
        db.rooms.find((r) => r.id === f.roomId)?.specialtyId
      )
        throw new Error("Phòng khám phải thuộc chuyên khoa của bác sĩ.");
      commit((n) => {
        for (let i = 0; i < days; i++) {
          const d = new Date(`${f.start}T12:00:00`);
          d.setDate(d.getDate() + i);
          const workDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          if (
            n.schedules.some(
              (s) =>
                s.workDate === workDate &&
                s.timeSlotId === f.timeSlotId &&
                s.status !== "off" &&
                (s.doctorId === f.doctorId || s.roomId === f.roomId),
            )
          )
            throw new Error(
              `Trùng lịch bác sĩ hoặc phòng ngày ${dateVN(workDate)}. Toàn bộ đợt chưa được lưu.`,
            );
          n.schedules.push({
            id: uid(),
            doctorId: f.doctorId,
            roomId: f.roomId,
            timeSlotId: f.timeSlotId,
            workDate,
            maxPatients: Number(f.maxPatients),
            status: "available",
          });
        }
      }, `Đã tạo ${days} ca trực mới.`);
      setModal(false);
    } catch (err) {
      setError(err.message);
    }
  }

  function off(row) {
    try {
      commit((n) => {
        if (
          n.appointments.some(
            (a) =>
              a.scheduleId === row.id &&
              ["pending", "confirmed"].includes(a.status),
          )
        )
          throw new Error(
            "Ca còn lịch hẹn. Cần xử lý lịch hẹn trước khi đăng ký nghỉ.",
          );
        n.schedules.find((s) => s.id === row.id).status =
          row.status === "off" ? "available" : "off";
      }, "Đã cập nhật lịch trực.");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="clinic-page">
      <Heading
        title={role === "DOCTOR" ? "Lịch trực của tôi" : "Xếp lịch bác sĩ"}
        description="Phân ca theo ngày, phòng khám và số lượng bệnh nhân tối đa. Hỗ trợ xem lịch tuần trực quan."
        action={
          role !== "DOCTOR" && (
            <AddButton
              onClick={() => {
                setError("");
                setModalDoctorId("");
                setModal(true);
              }}
            >
              Tạo lịch hàng loạt
            </AddButton>
          )
        }
      />

      <Metrics
        items={[
          ["Ca trực sắp tới", upcoming.length, "Từ hôm nay trở đi"],
          [
            "Đang mở nhận khám",
            upcoming.filter((s) => s.status === "available").length,
            "Sẵn sàng tiếp nhận bệnh nhân",
          ],
          [
            "Đã đầy chỗ",
            upcoming.filter((s) => s.status === "booked").length,
            "Đạt giới hạn bệnh nhân / ca",
          ],
          [
            "Đăng ký nghỉ",
            upcoming.filter((s) => s.status === "off").length,
            "Tạm ngưng tiếp nhận",
          ],
        ]}
      />

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div className="clinic-tabs mb-0">
          <button
            type="button"
            className={`clinic-tab-btn${viewMode === "week" ? " active" : ""}`}
            onClick={() => setViewMode("week")}
          >
            <CalendarDays size={15} className="me-1" />
            Lịch tuần (7 ngày)
          </button>
          <button
            type="button"
            className={`clinic-tab-btn${viewMode === "table" ? " active" : ""}`}
            onClick={() => setViewMode("table")}
          >
            <Table2 size={15} className="me-1" />
            Dạng bảng
          </button>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          {role !== "DOCTOR" && (
            <select
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: 180 }}
              aria-label="Lọc bác sĩ"
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
            >
              <option value="">Tất cả bác sĩ</option>
              {db.doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
          {viewMode === "week" && (
            <div className="d-inline-flex align-items-center gap-1">
              <button
                type="button"
                className="btn btn-light btn-sm"
                aria-label="Tuần trước"
                onClick={() => setWeekOffset((v) => v - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="btn btn-light btn-sm"
                onClick={() => setWeekOffset(0)}
              >
                Hôm nay
              </button>
              <button
                type="button"
                className="btn btn-light btn-sm"
                aria-label="Tuần sau"
                onClick={() => setWeekOffset((v) => v + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {error && !modal && (
        <p className="clinic-error mb-3" role="alert">
          {error}
        </p>
      )}

      {viewMode === "week" ? (
        <section className="clinic-panel p-3">
          <div className="clinic-week-grid">
            <div className="clinic-week-corner mono-label">CA / NGÀY</div>
            {weekDays.map((dStr) => (
              <div
                key={dStr}
                className={`clinic-week-head${dStr === today() ? " is-today" : ""}`}
              >
                <span className="mono-label">{weekdayVN(dStr)}</span>
                <strong>{dStr.slice(8, 10)}/{dStr.slice(5, 7)}</strong>
              </div>
            ))}

            {db.timeSlots.map((slot) => (
              <div key={slot.id} className="clinic-week-row-group">
                <div className="clinic-week-slot">
                  <strong>{slot.name}</strong>
                  <small>
                    {slot.startTime}–{slot.endTime}
                  </small>
                </div>
                {weekDays.map((dStr) => {
                  const cellItems = scoped.filter(
                    (s) =>
                      s.workDate === dStr &&
                      s.timeSlotId === slot.id &&
                      (!doctorFilter || s.doctorId === doctorFilter),
                  );
                  return (
                    <div key={`${slot.id}-${dStr}`} className="clinic-week-cell">
                      {cellItems.length === 0 ? (
                        <span className="clinic-week-empty">—</span>
                      ) : (
                        cellItems.map((item) => (
                          <div
                            key={item.id}
                            className={`clinic-week-chip status-${item.status}`}
                          >
                            <div className="d-flex justify-content-between align-items-center gap-1">
                              <strong className="text-truncate" title={item.doctor}>
                                {item.doctor.replace(/^(PGS\.TS\.|BS\.CKII|ThS\.BS\.|BS\.)\s*/, "")}
                              </strong>
                              <span className="mono-label">{item.room}</span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mt-1">
                              <small>
                                {item.count}/{item.maxPatients} BN
                              </small>
                              {item.workDate >= today() && (
                                <button
                                  type="button"
                                  className="clinic-week-toggle"
                                  onClick={() => off(item)}
                                >
                                  {item.status === "off" ? "Mở lại" : "Nghỉ"}
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <DataTable
          rows={rows}
          searchPlaceholder="Tìm bác sĩ, phòng khám, ca trực..."
          filters={
            <>
              <input
                className="form-control"
                aria-label="Lọc ngày trực"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <select
                className="form-select"
                aria-label="Lọc trạng thái"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">Mọi trạng thái</option>
                <option value="available">Còn chỗ</option>
                <option value="booked">Đã đầy</option>
                <option value="off">Nghỉ</option>
              </select>
            </>
          }
          columns={[
            {
              key: "workDate",
              label: "Ngày trực",
              render: (r) => `${weekdayVN(r.workDate)}, ${dateVN(r.workDate)}`,
            },
            { key: "doctor", label: "Bác sĩ" },
            { key: "room", label: "Phòng" },
            { key: "slot", label: "Ca khám" },
            {
              key: "count",
              label: "Đã đặt / Tối đa",
              render: (r) => `${r.count} / ${r.maxPatients}`,
            },
            {
              key: "status",
              label: "Trạng thái",
              render: (r) => <Badge value={r.status} />,
            },
            {
              key: "action",
              label: "Thao tác",
              render: (r) =>
                r.workDate >= today() && (
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => off(r)}
                  >
                    {r.status === "off" ? "Mở lại ca" : "Đăng ký nghỉ"}
                  </button>
                ),
            },
          ]}
        />
      )}

      {modal && (
        <Modal title="Tạo lịch trực hàng loạt" onClose={() => setModal(false)}>
          <form onSubmit={save}>
            <div className="clinic-form-grid">
              <Field label="Bác sĩ">
                <select
                  className="form-select"
                  name="doctorId"
                  value={modalDoctorId}
                  onChange={(e) => setModalDoctorId(e.target.value)}
                  required
                >
                  <option value="">Chọn bác sĩ</option>
                  {db.doctors
                    .filter((x) => x.isActive !== false)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} (
                        {db.specialties.find((sp) => sp.id === x.specialtyId)?.name}
                        )
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Phòng khám">
                <select className="form-select" name="roomId" required>
                  <option value="">Chọn phòng khám</option>
                  {matchingRooms.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} · {x.location}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ca khám">
                <select className="form-select" name="timeSlotId" required>
                  <option value="">Chọn ca khám</option>
                  {db.timeSlots.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name} ({x.startTime}–{x.endTime})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Số bệnh nhân tối đa / ca">
                <input
                  className="form-control"
                  type="number"
                  name="maxPatients"
                  min="1"
                  max="200"
                  defaultValue="15"
                  required
                />
              </Field>
              <Field label="Từ ngày">
                <input
                  className="form-control"
                  type="date"
                  name="start"
                  min={today()}
                  defaultValue={today()}
                  required
                />
              </Field>
              <Field label="Đến ngày (tối đa 31 ngày)">
                <input
                  className="form-control"
                  type="date"
                  name="end"
                  min={today()}
                  defaultValue={dateAfter(6)}
                  required
                />
              </Field>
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
                Đóng
              </button>
              <button className="btn btn-primary">Tạo lịch trực</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

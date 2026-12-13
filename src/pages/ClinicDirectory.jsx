import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Stethoscope,
  ArrowUpRight,
  Clock,
  Heart,
  Baby,
  Activity,
  Bone,
  Eye,
  ShieldCheck,
  Brain,
  ClipboardList,
} from "lucide-react";
import { useClinic } from "../contexts/ClinicContext";
import { Heading, Empty, Modal, Badge } from "../components/ClinicUI";
import { today, money, dateVN, weekdayVN } from "../services/clinicStore";

const ICONS_BY_SPECIALTY = {
  "Nội tổng quát": Heart,
  "Nhi khoa": Baby,
  "Tai Mũi Họng": Stethoscope,
  "Tim mạch": Activity,
  "Cơ – Xương – Khớp": Bone,
  "Nhãn khoa": Eye,
  "Thần kinh": Brain,
  "Da liễu": ShieldCheck,
};

export default function ClinicDirectory({ kind = "doctors" }) {
  const { db, isDemo } = useClinic();
  const [params] = useSearchParams();
  const [specialty, setSpecialty] = useState(params.get("specialty") || "");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);

  const meta = {
    doctors: {
      title: "Đội ngũ bác sĩ",
      description:
        "Tra cứu hồ sơ chuyên môn, kinh nghiệm, phí khám và lịch tiếp nhận của từng bác sĩ.",
    },
    specialties: {
      title: "Chuyên khoa",
      description:
        "Khám phá các chuyên khoa đang tiếp nhận, bác sĩ phụ trách và dịch vụ liên quan.",
    },
    services: {
      title: "Dịch vụ & giá khám",
      description:
        "Bảng giá niêm yết minh bạch, thời lượng dự kiến và đặt lịch trực tuyến nhanh chóng.",
    },
  }[kind];

  const items = db[kind].filter(
    (x) =>
      x.isActive !== false &&
      (!specialty || x.specialtyId === specialty || kind === "specialties") &&
      (x.name.toLowerCase().includes(q.toLowerCase()) ||
        (x.description || "").toLowerCase().includes(q.toLowerCase())),
  );

  function countBooked(scheduleId) {
    return db.appointments.filter(
      (a) => a.scheduleId === scheduleId && a.status !== "cancelled",
    ).length;
  }

  return (
    <div className="container clinic-page">
      <Heading
        eyebrow="MEDICARE / CHĂM SÓC SỨC KHỎE"
        title={meta.title}
        description={meta.description}
      />

      <div className="clinic-toolbar mb-4" style={{ background: "#fff", borderRadius: 20 }}>
        <input
          className="form-control"
          aria-label="Tìm tên"
          placeholder={`Tìm kiếm ${meta.title.toLowerCase()}...`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {kind !== "specialties" && (
          <select
            className="form-select"
            aria-label="Chuyên khoa"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
          >
            <option value="">Tất cả chuyên khoa</option>
            {db.specialties
              .filter((s) => s.isActive !== false)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        )}
      </div>

      <div className="clinic-directory-grid">
        {items.map((item) => {
          const spObj =
            kind === "specialties"
              ? item
              : db.specialties.find((s) => s.id === item.specialtyId);
          const Icon =
            kind === "services"
              ? ClipboardList
              : ICONS_BY_SPECIALTY[spObj?.name] || Stethoscope;

          const doctorCount =
            kind === "specialties"
              ? db.doctors.filter(
                  (d) => d.specialtyId === item.id && d.isActive !== false,
                ).length
              : 0;
          const serviceCount =
            kind === "specialties"
              ? db.services.filter(
                  (sv) => sv.specialtyId === item.id && sv.isActive !== false,
                ).length
              : 0;

          const todaySchedules =
            kind === "doctors" && isDemo
              ? db.schedules.filter(
                  (s) =>
                    s.doctorId === item.id &&
                    s.workDate === today() &&
                    s.status === "available" &&
                    countBooked(s.id) < s.maxPatients,
                )
              : [];

          return (
            <article className="clinic-directory-card" key={item.id}>
              <div className="d-flex align-items-start justify-content-between w-100">
                <div className="clinic-directory-icon mb-0">
                  <Icon size={28} />
                </div>
                {kind === "doctors" && isDemo && todaySchedules.length > 0 && (
                  <span className="mint-tag">TRỐNG LỊCH HÔM NAY</span>
                )}
                {kind === "services" && item.estimatedDurationMin && (
                  <span className="clinic-badge">
                    ~{item.estimatedDurationMin} phút
                  </span>
                )}
              </div>

              <span className="mint-tag">
                {spObj?.name || "MEDICARE"}
              </span>

              <h2>{item.name}</h2>
              <p className="mb-0">{item.description}</p>

              {kind === "specialties" && (
                <div className="mono-label" style={{ color: "#1355b0" }}>
                  {doctorCount} bác sĩ · {serviceCount} dịch vụ khám
                </div>
              )}

              {kind === "doctors" && (
                <div style={{ fontSize: 14, color: "#444" }}>
                  <div>
                    <strong>{item.qualification}</strong> · {item.experience} năm kinh nghiệm
                  </div>
                  {item.consultationFee > 0 && (
                    <div className="mt-1" style={{ color: "#1a6fdb", fontWeight: 600 }}>
                      Phí khám tham khảo: {money(item.consultationFee)}
                    </div>
                  )}
                </div>
              )}

              {kind === "services" && (
                <strong className="clinic-price">{money(item.price)}</strong>
              )}

              <div className="d-flex gap-2 mt-auto flex-wrap w-100 pt-2">
                {kind === "specialties" ? (
                  <>
                    <Link
                      className="btn btn-primary"
                      to={`/doctors?specialty=${item.id}`}
                    >
                      Xem bác sĩ <ArrowUpRight size={16} />
                    </Link>
                    <Link
                      className="btn btn-light"
                      to={`/services?specialty=${item.id}`}
                    >
                      Dịch vụ
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      className="btn btn-primary"
                      to={`/booking?${kind === "doctors" ? "doctor" : "service"}=${item.id}`}
                    >
                      Đặt lịch khám <ArrowUpRight size={16} />
                    </Link>
                    {kind === "doctors" && (
                      <button
                        type="button"
                        className="btn btn-light"
                        onClick={() => setSelected(item)}
                      >
                        Lịch khám
                      </button>
                    )}
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {!items.length && <Empty />}

      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)}>
          <div className="d-flex flex-wrap gap-2 mb-3">
            <span className="mint-tag">
              {db.specialties.find((s) => s.id === selected.specialtyId)?.name}
            </span>
            <span className="clinic-badge">
              {selected.qualification} · {selected.experience} năm KN
            </span>
          </div>
          <p style={{ color: "#444" }}>{selected.description}</p>
          <h3 className="h5 mt-4 mb-3">Lịch tiếp nhận sắp tới</h3>
          {!isDemo && <p>Lịch tiếp nhận của bác sĩ hiện chưa khả dụng.</p>}
          {isDemo && (() => {
            const upcoming = db.schedules
              .filter(
                (s) =>
                  s.doctorId === selected.id &&
                  s.workDate >= today() &&
                  s.status === "available",
              )
              .sort((a, b) => a.workDate.localeCompare(b.workDate));
            if (!upcoming.length) {
              return <Empty text="Hiện bác sĩ chưa có ca trực trống trong 7 ngày tới." />;
            }
            return upcoming.slice(0, 10).map((s) => {
              const slot = db.timeSlots.find((t) => t.id === s.timeSlotId);
              const left = Math.max(0, s.maxPatients - countBooked(s.id));
              return (
                <Link
                  className="clinic-schedule-link justify-content-between"
                  key={s.id}
                  to={`/booking?schedule=${s.id}`}
                >
                  <span className="d-inline-flex align-items-center gap-2">
                    <Clock size={18} />
                    <span>
                      <strong>
                        {weekdayVN(s.workDate)}, {dateVN(s.workDate)}
                      </strong>{" "}
                      · {slot?.name} ({slot?.startTime}–{slot?.endTime}) ·{" "}
                      {db.rooms.find((r) => r.id === s.roomId)?.name}
                    </span>
                  </span>
                  <span className="d-inline-flex align-items-center gap-2">
                    <small style={{ color: "#444" }}>Còn {left} chỗ</small>
                    <Badge value={s.status} />
                  </span>
                </Link>
              );
            });
          })()}
        </Modal>
      )}
    </div>
  );
}

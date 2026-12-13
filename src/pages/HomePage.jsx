import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarPlus,
  Phone,
  MapPin,
  Clock,
  ChevronRight,
  Stethoscope,
  Heart,
  Brain,
  Eye,
  Bone,
  Baby,
  Microscope,
  Scan,
  Radio,
  Activity,
  ShieldCheck,
  Star,
  Users,
  Award,
  Zap,
  ArrowRight,
  CheckCircle,
  Search,
  Wrench,
} from "lucide-react";
import Reveal from "../components/Reveal";
import { useClinic } from "../contexts/ClinicContext";
import { useAuth } from "../contexts/AuthContext";
import { Empty, Modal, Badge } from "../components/ClinicUI";
import { today, dateVN, money, roleOf } from "../services/clinicStore";

const SPECIALTY_ICONS = {
  "Nội tổng quát": <Heart size={26} />,
  "Nội khoa": <Heart size={26} />,
  "Nhi khoa": <Baby size={26} />,
  "Tim mạch": <Activity size={26} />,
  "Da liễu": <ShieldCheck size={26} />,
  "Cơ – Xương – Khớp": <Bone size={26} />,
  "Thần kinh": <Brain size={26} />,
  "Nhãn khoa": <Eye size={26} />,
  "Tai Mũi Họng": <Stethoscope size={26} />,
};

const CATEGORY_ICONS = {
  "Chẩn đoán hình ảnh": <Scan size={28} />,
  "Theo dõi bệnh nhân": <Activity size={28} />,
  "Tim mạch": <Heart size={28} />,
  "Xét nghiệm": <Microscope size={28} />,
  "Nhãn khoa": <Eye size={28} />,
  "Phẫu thuật": <Radio size={28} />,
};

const WHY_US = [
  {
    icon: <ShieldCheck size={24} />,
    title: "Đội ngũ chuyên gia đầu ngành",
    desc: "Bác sĩ chuyên khoa I, II, Thạc sĩ & Phó Giáo sư giàu kinh nghiệm lâm sàng.",
  },
  {
    icon: <Zap size={24} />,
    title: "Đặt lịch & quản lý số hóa",
    desc: "Chọn bác sĩ, ca khám trực tuyến, nhận số thứ tự và theo dõi kết quả ngay trên web.",
  },
  {
    icon: <Clock size={24} />,
    title: "Không chờ đợi – Phục vụ 24/7",
    desc: "Phân bổ ca sáng, chiều, tối rõ ràng cùng đường dây nóng cấp cứu hoạt động 24/7.",
  },
  {
    icon: <Star size={24} />,
    title: "Kiểm soát kho & thiết bị chuẩn",
    desc: "Quản lý vật tư theo nguyên tắc FEFO và kiểm định thiết bị y tế định kỳ minh bạch.",
  },
];

function SectionHeader({ badge, title, subtitle, center = true }) {
  return (
    <Reveal className={`mb-5 ${center ? "text-center" : ""}`}>
      {badge && (
        <span className="mint-tag mb-3" style={{ display: "inline-flex" }}>
          {badge}
        </span>
      )}
      <h2
        className="display-title"
        style={{
          fontSize: "clamp(2.5rem, 5vw, 4rem)",
          color: "var(--color-primary-blue)",
        }}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className="mt-2"
          style={{
            color: "#444444",
            fontSize: "1rem",
            maxWidth: 580,
            margin: center ? "1rem auto 0" : "1rem 0 0",
          }}
        >
          {subtitle}
        </p>
      )}
    </Reveal>
  );
}

function HeroSection({ db, isDemo }) {
  const activeDoctors = db.doctors.filter((d) => d.isActive !== false).length;
  const activeSpecialties = db.specialties.filter((s) => s.isActive !== false).length;
  const equipment = db.equipment || [];
  const activeEq = equipment.filter((e) => e.status === "Active").length;
  const latestApt = db.appointments?.[0];
  const latestPatient = db.patients?.find((p) => p.id === latestApt?.patientId);

  return (
    <section
      id="hero"
      style={{
        background: "#e5e5e5",
        minHeight: "calc(100vh - 80px)",
        display: "flex",
        alignItems: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div className="container py-5 position-relative">
        <div className="row align-items-center g-5">
          <div className="col-12 col-lg-6 hero-stagger">
            <div className="d-inline-flex align-items-center gap-2 mb-4 mint-tag">
              <span
                style={{
                  width: 8,
                  height: 8,
                  background: "var(--color-primary-blue)",
                  borderRadius: "50%",
                  display: "inline-block",
                }}
              />
              HỆ THỐNG PHÒNG KHÁM SỐ · ĐẶT LỊCH KHÔNG CHỜ ĐỢI
            </div>

            <h1
              className="display-title"
              style={{
                fontSize: "clamp(3rem, 7vw, 5.25rem)",
                color: "var(--color-primary-blue)",
              }}
            >
              Chăm sóc sức khoẻ toàn diện
              <br />
              cho gia đình bạn
            </h1>

            <p
              className="mt-4 mb-4"
              style={{
                color: "#444444",
                fontSize: "1.1rem",
                lineHeight: 1.45,
                maxWidth: 500,
              }}
            >
              MediCare kết nối bệnh nhân với đội ngũ bác sĩ chuyên khoa, quy trình tiếp
              nhận – thanh toán minh bạch và hệ thống thiết bị chẩn đoán hiện đại.
            </p>

            <div className="d-flex flex-wrap gap-3 mb-5">
              <Link
                id="hero-book-appointment-btn"
                to="/booking"
                className="d-flex align-items-center gap-2 btn-cta"
                style={{
                  background: "var(--color-primary-blue)",
                  color: "#fff",
                  fontWeight: 500,
                  fontSize: "1rem",
                  padding: "16px 26px",
                  borderRadius: 8,
                  textDecoration: "none",
                }}
              >
                <CalendarPlus size={18} />
                Đặt lịch khám ngay
              </Link>

              <a
                id="hero-hotline-btn"
                href="tel:19006868"
                className="d-flex align-items-center gap-2 btn-glass"
                style={{
                  background: "#fff100",
                  border: "1.5px solid #fff100",
                  color: "var(--color-primary-blue)",
                  fontWeight: 600,
                  fontSize: "1rem",
                  padding: "14.5px 24px",
                  borderRadius: 8,
                  textDecoration: "none",
                }}
              >
                <Phone size={18} />
                1900 6868
              </a>
            </div>

            <div className="d-flex flex-wrap gap-3">
              {[
                "ISO 9001:2015 Certified",
                "Bộ Y tế cấp phép",
                "Chuẩn kiểm định JCI",
              ].map((item) => (
                <div
                  key={item}
                  className="d-flex align-items-center gap-1 mono-label"
                  style={{ color: "#444444" }}
                >
                  <CheckCircle size={14} color="var(--color-primary-blue)" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="col-12 col-lg-6 d-none d-lg-block">
            <div style={{ position: "relative", height: 450 }}>
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  background: "var(--color-primary-blue)",
                  borderRadius: 32,
                  padding: "2.25rem",
                  width: 340,
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: 24,
                    background: "#d1ffca",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 1rem",
                  }}
                >
                  <Heart size={36} color="var(--color-primary-blue)" />
                </div>
                <div
                  className="heading-title"
                  style={{ color: "#fff", fontSize: "1.25rem", marginBottom: "0.5rem" }}
                >
                  Chăm sóc chủ động
                </div>
                <div
                  style={{
                    color: "rgba(255,255,255,0.85)",
                    fontSize: "0.875rem",
                    lineHeight: 1.45,
                  }}
                >
                  Đặt lịch nhanh theo chuyên khoa, theo dõi đơn thuốc và hóa đơn trực tuyến
                </div>
                <div className="d-flex justify-content-around mt-4 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.18)" }}>
                  {[
                    [isDemo ? `${activeDoctors}` : "150+", "Bác sĩ"],
                    [isDemo ? `${activeSpecialties}` : "30+", "Chuyên khoa"],
                    ["24/7", "Hỗ trợ"],
                  ].map(([v, l]) => (
                    <div key={l} style={{ textAlign: "center" }}>
                      <div
                        style={{
                          color: "#ffffff",
                          fontWeight: 600,
                          fontSize: "1.35rem",
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {v}
                      </div>
                      <div className="mono-label" style={{ color: "rgba(255,255,255,0.8)" }}>
                        {l}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  position: "absolute",
                  top: 24,
                  left: 0,
                  background: "#fff",
                  borderRadius: 24,
                  padding: "14px 18px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  animation: "float 3.4s ease-in-out infinite",
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    background: "#f3f3f3",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CalendarPlus size={20} color="var(--color-primary-blue)" />
                </div>
                <div>
                  <div className="mono-label" style={{ color: "#444444" }}>
                    Lịch hẹn mới nhất
                  </div>
                  <div
                    style={{
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      color: "var(--color-primary-blue)",
                    }}
                  >
                    {latestPatient?.name || "Đặt lịch trực tuyến"} · STT{" "}
                    {latestApt?.queueNumber || 1}
                  </div>
                </div>
              </div>

              <div
                style={{
                  position: "absolute",
                  bottom: 24,
                  right: 0,
                  background: "#fff",
                  borderRadius: 24,
                  padding: "14px 18px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  animation: "float 3.4s ease-in-out infinite 1.6s",
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 14,
                    background: "#d1ffca",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Activity size={20} color="var(--color-primary-blue)" />
                </div>
                <div>
                  <div className="mono-label" style={{ color: "#444444" }}>
                    Thiết bị sẵn sàng
                  </div>
                  <div
                    style={{
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      color: "var(--color-primary-blue)",
                    }}
                  >
                    {equipment.length ? `${activeEq} / ${equipment.length}` : "10 / 12"} hoạt động
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </section>
  );
}

function QuickLookupBar({ db, isDemo }) {
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);

  if (!isDemo) return null;

  const sampleCode = db.appointments?.[0]?.appointmentCode || "";
  const normalized = query.trim().toUpperCase();
  const found = normalized
    ? db.appointments.find(
        (a) => a.appointmentCode?.toUpperCase() === normalized,
      )
    : null;
  const schedule = found
    ? db.schedules.find((s) => s.id === found.scheduleId)
    : null;
  const doctor = schedule
    ? db.doctors.find((d) => d.id === schedule.doctorId)
    : null;
  const room = schedule ? db.rooms.find((r) => r.id === schedule.roomId) : null;
  const slot = schedule
    ? db.timeSlots.find((t) => t.id === schedule.timeSlotId)
    : null;
  const service = found
    ? db.services.find((s) => s.id === found.serviceId)
    : null;
  const patient = found
    ? db.patients.find((p) => p.id === found.patientId)
    : null;

  return (
    <section style={{ background: "#e5e5e5", padding: "0 0 3.5rem" }}>
      <div className="container">
        <div
          style={{
            background: "#ffffff",
            borderRadius: 32,
            padding: "2rem",
          }}
        >
          <div className="row align-items-center g-4">
            <div className="col-12 col-lg-5">
              <span className="mint-tag mb-2">TRA CỨU NHANH LỊCH HẸN</span>
              <h3
                className="heading-title mb-1"
                style={{ fontSize: "1.5rem", color: "var(--color-primary-blue)" }}
              >
                Kiểm tra trạng thái & số thứ tự
              </h3>
              <p className="mb-0" style={{ fontSize: "0.875rem", color: "#444" }}>
                Nhập mã lịch hẹn (ví dụ{" "}
                {sampleCode && (
                  <button
                    type="button"
                    className="btn btn-link p-0 align-baseline"
                    style={{
                      fontFamily: "var(--font-suisseintlmono)",
                      fontSize: "0.85rem",
                      textDecoration: "underline",
                    }}
                    onClick={() => {
                      setQuery(sampleCode);
                      setSearched(true);
                    }}
                  >
                    {sampleCode}
                  </button>
                )}
                ) để xem phòng khám và trạng thái xác nhận.
              </p>
            </div>
            <div className="col-12 col-lg-7">
              <form
                className="d-flex gap-2 flex-wrap flex-sm-nowrap"
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearched(true);
                }}
              >
                <div className="clinic-search flex-grow-1">
                  <Search size={18} />
                  <input
                    aria-label="Mã lịch hẹn"
                    placeholder="Nhập mã lịch hẹn (VD: APT-...)"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setSearched(false);
                    }}
                  />
                </div>
                <button type="submit" className="btn btn-primary px-4">
                  Tra cứu
                </button>
              </form>
            </div>
          </div>

          {searched && normalized && (
            <div className="mt-4 pt-4" style={{ borderTop: "1px solid #f0f0f0" }}>
              {found ? (
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                  <div className="d-flex flex-wrap align-items-center gap-3">
                    <strong style={{ fontFamily: "var(--font-suisseintlmono)", fontSize: 16 }}>
                      {found.appointmentCode}
                    </strong>
                    <Badge value={found.status} />
                    <span className="mint-tag">STT {found.queueNumber}</span>
                  </div>
                  <div style={{ fontSize: 14, color: "#444" }}>
                    <strong>{patient?.name}</strong> · {service?.name} ·{" "}
                    {doctor?.name} · {room?.name} · {dateVN(schedule?.workDate)} (
                    {slot?.name} {slot?.startTime}–{slot?.endTime})
                  </div>
                </div>
              ) : (
                <div className="clinic-error mt-0" role="status">
                  Không tìm thấy lịch hẹn với mã <strong>{normalized}</strong>. Vui lòng kiểm tra lại.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function StatsBar({ db, isDemo }) {
  const stats = [
    {
      value: isDemo ? `${db.specialties.filter((s) => s.isActive !== false).length}` : "30+",
      label: "Chuyên khoa tiếp nhận",
      icon: <Award size={22} />,
    },
    {
      value: isDemo ? `${db.doctors.filter((d) => d.isActive !== false).length}` : "150+",
      label: "Bác sĩ chuyên khoa",
      icon: <Users size={22} />,
    },
    {
      value: isDemo ? `${db.services.filter((s) => s.isActive !== false).length}` : "60+",
      label: "Dịch vụ & gói khám",
      icon: <Heart size={22} />,
    },
    {
      value: "98%",
      label: "Bệnh nhân hài lòng",
      icon: <Star size={22} />,
    },
  ];

  return (
    <section style={{ background: "#e5e5e5", padding: "0 0 4.5rem" }}>
      <div className="container">
        <div
          className="row g-0"
          style={{ background: "#ffffff", borderRadius: 32, overflow: "hidden" }}
        >
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="col-6 col-md-3"
              style={{
                padding: "2rem 1.5rem",
                borderRight: i < 3 ? "1px solid #f3f3f3" : "none",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 16,
                  background: "#f3f3f3",
                  color: "var(--color-primary-blue)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 0.75rem",
                }}
              >
                {s.icon}
              </div>
              <div
                style={{
                  fontSize: "clamp(1.75rem, 3vw, 2.25rem)",
                  fontWeight: 700,
                  color: "var(--color-primary-blue)",
                  lineHeight: 1,
                }}
              >
                {s.value}
              </div>
              <div
                style={{
                  fontSize: "0.85rem",
                  color: "#444444",
                  fontWeight: 500,
                  marginTop: "0.45rem",
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SpecialtyAndDoctorSection({ db, isDemo }) {
  const specialties = db.specialties.filter((s) => s.isActive !== false);

  return (
    <section id="clinics" style={{ background: "#e5e5e5", padding: "1rem 0 5rem" }}>
      <div className="container">
        <SectionHeader
          badge="MEDICARE / CHUYÊN KHOA & PHÒNG KHÁM"
          title="Chuyên khoa & bác sĩ tiếp nhận"
          subtitle="Chọn chuyên khoa hoặc bác sĩ phù hợp để xem lịch trực còn trống và đặt lịch tức thì."
        />

        {specialties.length === 0 ? (
          <Empty text="Chưa có chuyên khoa được công bố." />
        ) : (
          <div className="row g-4">
            {specialties.map((sp, idx) => {
              const icon = SPECIALTY_ICONS[sp.name] ?? <Stethoscope size={26} />;
              const leadDoctor = db.doctors.find(
                (d) => d.specialtyId === sp.id && d.isActive !== false,
              );
              const room = db.rooms.find(
                (r) => r.specialtyId === sp.id && r.isActive !== false,
              );
              const todayOpenShifts = isDemo
                ? db.schedules.filter(
                    (sc) =>
                      sc.workDate >= today() &&
                      sc.status === "available" &&
                      db.doctors.some(
                        (d) => d.id === sc.doctorId && d.specialtyId === sp.id,
                      ),
                  ).length
                : 0;
              const minPrice = db.services
                .filter((sv) => sv.specialtyId === sp.id && sv.isActive !== false)
                .reduce(
                  (min, sv) => Math.min(min, Number(sv.price) || Infinity),
                  Infinity,
                );

              return (
                <Reveal
                  key={sp.id}
                  className="col-12 col-md-6 col-lg-4"
                  delay={(idx % 3) * 70}
                >
                  <div
                    className="card h-100 border-0 card-lift"
                    style={{ borderRadius: 32, overflow: "hidden" }}
                  >
                    <div
                      style={{
                        height: 4,
                        background: "var(--color-primary-blue)",
                      }}
                    />
                    <div className="card-body p-4 d-flex flex-column">
                      <div className="d-flex align-items-start justify-content-between mb-3">
                        <div
                          style={{
                            width: 58,
                            height: 58,
                            borderRadius: 18,
                            background: "#f3f3f3",
                            color: "var(--color-primary-blue)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {icon}
                        </div>

                        <span className="mint-tag" style={{ padding: "5px 12px" }}>
                          {isDemo
                            ? todayOpenShifts > 0
                              ? `${todayOpenShifts} CA TRỐNG`
                              : "LIÊN HỆ"
                            : "ĐANG TIẾP NHẬN"}
                        </span>
                      </div>

                      <h3
                        className="heading-title mb-2"
                        style={{
                          fontSize: "1.35rem",
                          color: "var(--color-primary-blue)",
                        }}
                      >
                        {sp.name}
                      </h3>
                      <p
                        style={{
                          fontSize: "0.875rem",
                          color: "#444444",
                          lineHeight: 1.55,
                          marginBottom: "1rem",
                        }}
                      >
                        {sp.description}
                      </p>

                      {leadDoctor && (
                        <div
                          className="d-flex align-items-center gap-2 mb-2 pt-3"
                          style={{ borderTop: "1px solid #f0f0f0" }}
                        >
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: "50%",
                              background: "var(--color-primary-blue)",
                              color: "#fff",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 600,
                              fontSize: "0.78rem",
                              flexShrink: 0,
                            }}
                          >
                            {leadDoctor.name.split(" ").pop()?.[0] || "B"}
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: "0.85rem",
                                fontWeight: 600,
                                color: "#1355b0",
                              }}
                            >
                              {leadDoctor.name}
                            </div>
                            <div style={{ fontSize: "0.75rem", color: "#555" }}>
                              {leadDoctor.qualification} · {leadDoctor.experience} năm KN
                            </div>
                          </div>
                        </div>
                      )}

                      <div
                        className="d-flex align-items-center justify-content-between mb-3 mt-1"
                        style={{ fontSize: "0.8rem", color: "#444" }}
                      >
                        <span className="d-inline-flex align-items-center gap-1">
                          <MapPin size={13} color="var(--color-primary-blue)" />
                          {room ? `${room.name} (${room.location})` : "Khu khám chuyên khoa"}
                        </span>
                        {Number.isFinite(minPrice) && (
                          <strong style={{ color: "var(--color-primary-blue)" }}>
                            Từ {money(minPrice)}
                          </strong>
                        )}
                      </div>

                      <div className="d-flex gap-2 mt-auto">
                        {leadDoctor ? (
                          <Link
                            to={`/booking?doctor=${leadDoctor.id}`}
                            className="btn btn-primary flex-grow-1 d-inline-flex align-items-center justify-content-center gap-2"
                          >
                            <CalendarPlus size={15} />
                            Đặt lịch khám
                          </Link>
                        ) : (
                          <Link
                            to={`/doctors?specialty=${sp.id}`}
                            className="btn btn-primary flex-grow-1"
                          >
                            Xem bác sĩ
                          </Link>
                        )}
                        <Link
                          to={`/doctors?specialty=${sp.id}`}
                          className="btn btn-light"
                          title="Xem bác sĩ chuyên khoa"
                        >
                          <ChevronRight size={16} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}

        <div className="text-center mt-5 d-flex justify-content-center gap-3 flex-wrap">
          <Link
            to="/doctors"
            id="clinics-view-all-btn"
            className="btn btn-primary d-inline-flex align-items-center gap-2 px-4 py-2"
          >
            Xem toàn bộ đội ngũ bác sĩ
            <ArrowRight size={16} />
          </Link>
          <Link
            to="/services"
            className="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-4 py-2"
          >
            Bảng giá dịch vụ khám
          </Link>
        </div>
      </div>
    </section>
  );
}

function EquipmentSection({ db, isDemo }) {
  const { user } = useAuth();
  const [selectedEq, setSelectedEq] = useState(null);
  const canManageEquipment = ["ADMIN", "STAFF"].includes(roleOf(user)) && Boolean(user);
  const items = (db.equipment || []).slice(0, 6);

  if (!isDemo || items.length === 0) return null;

  return (
    <section id="equipment" style={{ background: "#f3f3f3", padding: "5rem 0" }}>
      <div className="container">
        <SectionHeader
          badge="MEDICARE / THIẾT BỊ Y TẾ"
          title="Trang thiết bị chẩn đoán tiên tiến"
          subtitle="Hệ thống máy chẩn đoán hình ảnh, xét nghiệm và theo dõi được kiểm định và bảo dưỡng định kỳ."
        />

        <div className="row g-4">
          {items.map((eq, i) => (
            <Reveal key={eq.id} className="col-12 col-md-6 col-lg-4" delay={(i % 3) * 70}>
              <div className="card border-0 h-100 card-lift card-lift-sm" style={{ borderRadius: 32 }}>
                <div className="card-body p-4 d-flex flex-column">
                  <div className="d-flex align-items-start justify-content-between mb-3">
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 18,
                        background: "#e8f1fd",
                        color: "var(--color-primary-blue)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {CATEGORY_ICONS[eq.category] || <Wrench size={26} />}
                    </div>
                    <Badge value={eq.status === "Active" ? "active" : "pending"} />
                  </div>

                  <span className="mono-label mb-1" style={{ color: "#444" }}>
                    {eq.code} · {eq.category}
                  </span>
                  <h4
                    className="heading-title mb-2"
                    style={{ fontSize: "1.15rem", color: "var(--color-primary-blue)" }}
                  >
                    {eq.name}
                  </h4>
                  <p style={{ fontSize: "0.85rem", color: "#444", lineHeight: 1.6 }}>
                    {eq.notes || `Trang bị tại phòng ${eq.room}.`}
                  </p>

                  <div className="d-flex align-items-center justify-content-between mt-auto pt-3" style={{ borderTop: "1px solid #f0f0f0" }}>
                    <span className="mono-label" style={{ color: "#444" }}>
                      Phòng {eq.room}
                    </span>
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                      style={{ fontSize: "0.85rem", fontWeight: 600 }}
                      onClick={() => setSelectedEq(eq)}
                    >
                      Chi tiết thiết bị <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <div
          className="mt-5 p-4 p-md-5 text-center text-md-start"
          style={{
            background: "var(--color-primary-blue)",
            color: "#fff",
            borderRadius: 32,
          }}
        >
          <div className="row align-items-center g-4">
            <div className="col-12 col-md-8">
              <div className="mono-label mb-2" style={{ color: "#d1ffca" }}>
                KIỂM ĐỊNH ĐỊNH KỲ · CHUẨN BỘ Y TẾ
              </div>
              <h3 className="heading-title mb-2" style={{ color: "#fff", fontSize: "1.75rem" }}>
                Trung tâm kỹ thuật y tế chất lượng cao
              </h3>
              <p style={{ color: "rgba(255,255,255,0.82)", fontSize: "0.95rem", margin: 0 }}>
                Toàn bộ thiết bị được quản lý lịch bảo trì số hóa, đảm bảo độ chính xác và an toàn tuyệt đối cho người bệnh.
              </p>
            </div>
            <div className="col-12 col-md-4 text-md-end">
              <Link
                to={canManageEquipment ? "/equipment" : "/booking"}
                id="equipment-explore-btn"
                className="btn d-inline-flex align-items-center gap-2"
                style={{
                  background: "#ffffff",
                  color: "var(--color-primary-blue)",
                  fontWeight: 600,
                  padding: "14px 22px",
                  borderRadius: 8,
                }}
              >
                <Activity size={16} />
                {canManageEquipment ? "Quản lý thiết bị y tế" : "Đặt lịch chẩn đoán"}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {selectedEq && (
        <Modal title={`${selectedEq.code} · ${selectedEq.name}`} onClose={() => setSelectedEq(null)}>
          <div className="d-flex align-items-center gap-2 mb-3">
            <span className="mint-tag">{selectedEq.category}</span>
            <Badge value={selectedEq.status === "Active" ? "active" : "pending"} />
          </div>
          <div className="clinic-detail-grid mb-3">
            <div className="clinic-field">
              <span>Hãng sản xuất</span>
              <strong>{selectedEq.manufacturer || "MediCare Standard"}</strong>
            </div>
            <div className="clinic-field">
              <span>Phòng trang bị</span>
              <strong>{selectedEq.room}</strong>
            </div>
            <div className="clinic-field">
              <span>Bảo trì gần nhất</span>
              <strong>{dateVN(selectedEq.lastMaintenance)}</strong>
            </div>
            <div className="clinic-field">
              <span>Kiểm định kế tiếp</span>
              <strong>{dateVN(selectedEq.nextMaintenance)}</strong>
            </div>
          </div>
          <div className="clinic-callout mb-4">
            {selectedEq.notes || "Thiết bị đang trong trạng thái theo dõi định kỳ tại phòng khám."}
          </div>
          <div className="clinic-form-actions">
            <button type="button" className="btn btn-light" onClick={() => setSelectedEq(null)}>
              Đóng
            </button>
            <Link className="btn btn-primary" to="/booking">
              Đặt lịch khám ngay
            </Link>
          </div>
        </Modal>
      )}
    </section>
  );
}

function WhyUsSection() {
  return (
    <section style={{ background: "#e5e5e5", padding: "5rem 0" }}>
      <div className="container">
        <SectionHeader
          badge="MEDICARE / GIÁ TRỊ CỐT LÕI"
          title="Đồng hành vì sức khoẻ của bạn"
          subtitle="Quy trình khám khép kín từ đặt lịch trực tuyến, tiếp nhận nhanh đến đơn thuốc điện tử."
        />
        <div className="row g-4">
          {WHY_US.map((item, i) => (
            <Reveal key={item.title} className="col-12 col-sm-6 col-lg-3" delay={i * 70}>
              <div className="text-center p-4 h-100 why-card" style={{ borderRadius: 28 }}>
                <div
                  className="why-icon"
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 18,
                    background: "#f3f3f3",
                    color: "var(--color-primary-blue)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 1rem",
                  }}
                >
                  {item.icon}
                </div>
                <h5
                  style={{
                    fontWeight: 600,
                    fontSize: "1rem",
                    color: "var(--color-primary-blue)",
                    marginBottom: "0.5rem",
                  }}
                >
                  {item.title}
                </h5>
                <p style={{ fontSize: "0.85rem", color: "#444444", lineHeight: 1.6, margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBanner() {
  return (
    <section style={{ background: "#e5e5e5", padding: "0 0 5rem" }}>
      <div className="container">
        <div
          className="p-4 p-md-5 text-center"
          style={{
            background: "var(--color-primary-blue)",
            borderRadius: 36,
          }}
        >
          <span className="mint-tag mb-3">ĐẶT LỊCH 24/7</span>
          <h2
            className="display-title mb-3"
            style={{ color: "#fff", fontSize: "clamp(2.25rem, 5vw, 3.75rem)" }}
          >
            Đặt lịch khám ngay hôm nay
          </h2>
          <p
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: "1rem",
              maxWidth: 520,
              margin: "0 auto 2rem",
            }}
          >
            Chủ động chọn bác sĩ, khung giờ phù hợp và không phải xếp hàng chờ đợi tại quầy.
          </p>
          <div className="d-flex flex-wrap gap-3 justify-content-center">
            <Link
              to="/booking"
              id="cta-book-btn"
              className="btn d-inline-flex align-items-center gap-2"
              style={{
                background: "#ffffff",
                color: "var(--color-primary-blue)",
                fontWeight: 600,
                padding: "14px 28px",
                borderRadius: 8,
              }}
            >
              <CalendarPlus size={18} />
              Đặt lịch khám ngay
            </Link>
            <a
              id="cta-hotline-btn"
              href="tel:19006868"
              className="btn d-inline-flex align-items-center gap-2"
              style={{
                background: "#fff100",
                color: "var(--color-primary-blue)",
                fontWeight: 600,
                padding: "14px 24px",
                borderRadius: 8,
              }}
            >
              <Phone size={18} />
              Gọi 1900 6868
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { db, isDemo } = useClinic();

  return (
    <>
      <HeroSection db={db} isDemo={isDemo} />
      <QuickLookupBar db={db} isDemo={isDemo} />
      <StatsBar db={db} isDemo={isDemo} />
      <SpecialtyAndDoctorSection db={db} isDemo={isDemo} />
      <EquipmentSection db={db} isDemo={isDemo} />
      <WhyUsSection />
      <CtaBanner />
    </>
  );
}

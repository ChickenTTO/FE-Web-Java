import { Link } from "react-router-dom";
import {
  Cross,
  MapPin,
  Phone,
  Mail,
  Clock,
  Heart,
} from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="public-footer">
      <div className="container py-5">
        <div className="row g-5">
          <div className="col-12 col-md-6 col-lg-4">
            <Link
              to="/"
              className="d-inline-flex align-items-center gap-2 text-decoration-none mb-3"
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: "#ffffff",
                  color: "var(--color-primary-blue)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Cross size={20} strokeWidth={2.5} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: "1.1rem", color: "#fff" }}>
                  MediCare
                </div>
                <div
                  className="mono-label"
                  style={{ color: "rgba(255,255,255,0.65)", fontSize: 10 }}
                >
                  HOSPITAL MANAGEMENT
                </div>
              </div>
            </Link>
            <p
              style={{
                fontSize: "0.875rem",
                lineHeight: 1.7,
                color: "rgba(255,255,255,0.8)",
                maxWidth: 340,
              }}
            >
              Nền tảng đặt lịch khám chuyên khoa, quản lý hồ sơ bệnh nhân, kho vật tư
              y tế FEFO và thiết bị chẩn đoán hiện đại theo chuẩn bệnh viện số.
            </p>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <h6 className="public-footer-title">Khám chữa bệnh</h6>
            <ul className="public-footer-links">
              <li><Link to="/specialties">Chuyên khoa</Link></li>
              <li><Link to="/doctors">Đội ngũ bác sĩ</Link></li>
              <li><Link to="/services">Dịch vụ & giá khám</Link></li>
              <li><Link to="/booking">Đặt lịch trực tuyến</Link></li>
            </ul>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <h6 className="public-footer-title">Tài khoản</h6>
            <ul className="public-footer-links">
              <li><Link to="/login">Đăng nhập hệ thống</Link></li>
              <li><Link to="/register">Đăng ký bệnh nhân</Link></li>
              <li><Link to="/my-appointments">Lịch hẹn của tôi</Link></li>
              <li><Link to="/help">Hướng dẫn sử dụng</Link></li>
            </ul>
          </div>

          <div className="col-12 col-lg-4">
            <h6 className="public-footer-title">Thông tin liên hệ</h6>
            <ul className="public-footer-contact">
              <li>
                <MapPin size={16} />
                <span>268 Lý Thường Kiệt, Phường 14, Quận 10, TP. Hồ Chí Minh</span>
              </li>
              <li>
                <Phone size={16} />
                <a href="tel:19006868" className="public-footer-hotline">
                  Hotline cấp cứu 24/7: 1900 6868
                </a>
              </li>
              <li>
                <Mail size={16} />
                <a href="mailto:info@medicare.com.vn">info@medicare.com.vn</a>
              </li>
              <li>
                <Clock size={16} />
                <span>T2 – T7: 07:00 – 20:00 · Cấp cứu 24/7</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="public-footer-bottom">
        <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
          <span>© {CURRENT_YEAR} MediCare Hospital Management System.</span>
          <span className="d-inline-flex align-items-center gap-1">
            Chăm sóc sức khỏe chủ động <Heart size={13} fill="#d1ffca" color="#d1ffca" /> MediCare Team
          </span>
        </div>
      </div>
    </footer>
  );
}

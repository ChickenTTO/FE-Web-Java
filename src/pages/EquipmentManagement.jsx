import { useState } from "react";
import {
  Edit3,
  Trash2,
  Activity,
  AlertTriangle,
  ClipboardList,
} from "lucide-react";
import { useClinic } from "../contexts/ClinicContext";
import { useAuth } from "../contexts/AuthContext";
import {
  Heading,
  Metrics,
  DataTable,
  Modal,
  Field,
  AddButton,
} from "../components/ClinicUI";
import { today, dateAfter, dateVN, uid } from "../services/clinicStore";

const CATEGORY_OPTIONS = [
  "Chẩn đoán hình ảnh",
  "Theo dõi bệnh nhân",
  "Hô hấp",
  "Tim mạch",
  "Phẫu thuật",
  "Xét nghiệm",
  "Nhãn khoa",
];

const EMPTY_FORM = {
  code: "",
  name: "",
  category: "",
  manufacturer: "",
  room: "",
  status: "Active",
  lastMaintenance: today(),
  nextMaintenance: dateAfter(90),
  notes: "",
};

export default function EquipmentManagement() {
  const { db, commit } = useClinic();
  const { user } = useAuth();
  const items = db.equipment || [];

  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [logTargetId, setLogTargetId] = useState(null);
  const [error, setError] = useState("");

  const activeCount = items.filter((e) => e.status === "Active").length;
  const maintCount = items.filter((e) => e.status === "Maintenance").length;
  const dueSoonCount = items.filter(
    (e) => e.nextMaintenance && e.nextMaintenance <= dateAfter(30),
  ).length;

  const rows = items.filter(
    (item) =>
      (!filterCategory || item.category === filterCategory) &&
      (!filterStatus || item.status === filterStatus),
  );

  const logTarget = items.find((e) => e.id === logTargetId);

  function saveEquipment(e) {
    e.preventDefault();
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const eqCode = String(f.code || "").trim().toUpperCase();
    const name = String(f.name || "").trim();
    const room = String(f.room || "").trim();
    if (!eqCode || !name || !f.category || !room) {
      setError("Vui lòng điền đầy đủ Mã thiết bị, Tên, Phân loại và Phòng trang bị.");
      return;
    }
    try {
      commit(
        (n) => {
          n.equipment ||= [];
          if (
            n.equipment.some(
              (x) => x.id !== editing.id && x.code.toUpperCase() === eqCode,
            )
          ) {
            throw new Error("Mã thiết bị đã tồn tại trong hệ thống.");
          }
          const payload = {
            ...editing,
            id: editing.id || uid(),
            code: eqCode,
            name,
            category: f.category,
            manufacturer: String(f.manufacturer || "").trim(),
            room,
            status: f.status || "Active",
            lastMaintenance: f.lastMaintenance || today(),
            nextMaintenance: f.nextMaintenance || dateAfter(90),
            notes: String(f.notes || "").trim(),
            maintenanceLogs: editing.maintenanceLogs || [],
          };
          const idx = n.equipment.findIndex((x) => x.id === payload.id);
          if (idx < 0) n.equipment.unshift(payload);
          else n.equipment[idx] = payload;
          n.auditLogs.unshift({
            id: uid(),
            userName: user?.fullName || user?.name || user?.username,
            action: editing.id ? "EQUIPMENT_UPDATED" : "EQUIPMENT_CREATED",
            at: new Date().toISOString(),
            reason: `${eqCode} · ${name} (${payload.status})`,
          });
        },
        editing.id ? "Đã cập nhật thiết bị y tế." : "Đã thêm thiết bị y tế mới.",
      );
      setEditing(null);
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleStatus(item) {
    const nextStatus = item.status === "Active" ? "Maintenance" : "Active";
    commit(
      (n) => {
        const target = n.equipment.find((x) => x.id === item.id);
        if (!target) return;
        target.status = nextStatus;
        target.maintenanceLogs ||= [];
        target.maintenanceLogs.unshift({
          id: uid(),
          at: new Date().toISOString(),
          technician: user?.fullName || user?.name || "Kỹ thuật viên",
          summary:
            nextStatus === "Maintenance"
              ? "Chuyển trạng thái sang Đang bảo trì"
              : "Hoàn tất bảo trì, đưa lại vào hoạt động",
          status: nextStatus,
        });
        n.auditLogs.unshift({
          id: uid(),
          userName: user?.fullName || user?.name || user?.username,
          action: "EQUIPMENT_MAINTENANCE",
          at: new Date().toISOString(),
          reason: `Đổi trạng thái ${item.code} sang ${nextStatus === "Active" ? "Đang hoạt động" : "Đang bảo trì"}`,
        });
      },
      `Đã chuyển ${item.code} sang ${nextStatus === "Active" ? "Đang hoạt động" : "Đang bảo trì"}.`,
    );
  }

  function confirmDelete() {
    if (!deleting) return;
    commit(
      (n) => {
        n.equipment = n.equipment.filter((x) => x.id !== deleting.id);
        n.auditLogs.unshift({
          id: uid(),
          userName: user?.fullName || user?.name || user?.username,
          action: "EQUIPMENT_DELETED",
          at: new Date().toISOString(),
          reason: `Xóa thiết bị ${deleting.code} · ${deleting.name}`,
        });
      },
      `Đã xóa thiết bị ${deleting.code}.`,
    );
    setDeleting(null);
  }

  function addMaintenanceLog(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const summary = String(f.summary || "").trim();
    const technician = String(f.technician || "").trim();
    if (!summary || !technician) return;
    commit(
      (n) => {
        const target = n.equipment.find((x) => x.id === logTargetId);
        if (!target) return;
        target.status = f.status;
        target.lastMaintenance = today();
        if (f.nextMaintenance) target.nextMaintenance = f.nextMaintenance;
        target.maintenanceLogs ||= [];
        target.maintenanceLogs.unshift({
          id: uid(),
          at: new Date().toISOString(),
          technician,
          summary,
          status: f.status,
        });
        n.auditLogs.unshift({
          id: uid(),
          userName: user?.fullName || user?.name || user?.username,
          action: "EQUIPMENT_MAINTENANCE",
          at: new Date().toISOString(),
          reason: `Bảo trì ${target.code}: ${summary}`,
        });
      },
      "Đã ghi nhận nhật ký bảo trì.",
    );
    e.currentTarget.reset();
  }

  return (
    <div className="clinic-page">
      <Heading
        eyebrow="MEDICARE / THIẾT BỊ Y TẾ"
        title="Quản lý thiết bị y tế"
        description="Theo dõi danh mục máy móc, vị trí phòng trang bị, trạng thái vận hành và lịch kiểm định bảo trì."
        action={
          <AddButton
            onClick={() => {
              setError("");
              setEditing({ ...EMPTY_FORM });
            }}
          >
            Thêm thiết bị mới
          </AddButton>
        }
      />

      <Metrics
        items={[
          ["Tổng thiết bị", items.length, "Được quản lý tập trung"],
          ["Đang hoạt động", activeCount, "Sẵn sàng phục vụ khám chữa bệnh"],
          ["Đang bảo trì", maintCount, "Tạm ngưng để hiệu chuẩn / sửa chữa"],
          ["Sắp đến hạn kiểm định", dueSoonCount, "Trong 30 ngày tới"],
        ]}
      />

      <DataTable
        rows={rows}
        searchPlaceholder="Tìm theo mã thiết bị, tên, hãng sản xuất, phòng..."
        filters={
          <>
            <select
              className="form-select"
              aria-label="Lọc phân loại"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="">Tất cả phân loại</option>
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              aria-label="Lọc trạng thái"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="Active">Đang hoạt động</option>
              <option value="Maintenance">Đang bảo trì</option>
            </select>
          </>
        }
        columns={[
          {
            key: "code",
            label: "Mã THB",
            render: (r) => (
              <code
                className="mono-label"
                style={{
                  background: "#f3f3f3",
                  color: "#1355b0",
                  padding: "4px 8px",
                  borderRadius: 6,
                }}
              >
                {r.code}
              </code>
            ),
          },
          {
            key: "name",
            label: "Tên thiết bị",
            render: (r) => (
              <div>
                <strong>{r.name}</strong>
                {r.manufacturer && (
                  <div style={{ fontSize: 12, color: "#555" }}>
                    {r.manufacturer}
                  </div>
                )}
              </div>
            ),
          },
          { key: "category", label: "Phân loại" },
          { key: "room", label: "Phòng" },
          {
            key: "nextMaintenance",
            label: "Kiểm định kế tiếp",
            render: (r) => dateVN(r.nextMaintenance),
          },
          {
            key: "status",
            label: "Trạng thái",
            render: (r) => (
              <button
                type="button"
                className={`clinic-badge border-0 ${r.status === "Active" ? "status-active" : "status-pending"}`}
                style={{ cursor: "pointer" }}
                onClick={() => toggleStatus(r)}
                title="Bấm để đổi nhanh trạng thái"
              >
                {r.status === "Active" ? (
                  <>
                    <Activity size={12} className="me-1" /> Đang hoạt động
                  </>
                ) : (
                  <>
                    <AlertTriangle size={12} className="me-1" /> Đang bảo trì
                  </>
                )}
              </button>
            ),
          },
          {
            key: "actions",
            label: "Thao tác",
            render: (r) => (
              <div className="d-flex gap-1 flex-wrap">
                <button
                  type="button"
                  className="btn btn-light btn-sm d-inline-flex align-items-center gap-1"
                  onClick={() => setLogTargetId(r.id)}
                  title="Nhật ký bảo trì"
                >
                  <ClipboardList size={14} /> Bảo trì
                </button>
                <button
                  type="button"
                  className="btn btn-light btn-sm"
                  onClick={() => {
                    setError("");
                    setEditing(r);
                  }}
                  aria-label="Chỉnh sửa thiết bị"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-light btn-sm"
                  onClick={() => setDeleting(r)}
                  aria-label="Xóa thiết bị"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ),
          },
        ]}
      />

      {editing && (
        <Modal
          title={editing.id ? "Chỉnh sửa thiết bị y tế" : "Thêm thiết bị y tế mới"}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={saveEquipment}>
            <div className="clinic-form-grid">
              <Field label="Mã thiết bị">
                <input
                  className="form-control"
                  name="code"
                  defaultValue={editing.code}
                  placeholder="VD: USG-011"
                  required
                />
              </Field>
              <Field label="Trạng thái">
                <select
                  className="form-select"
                  name="status"
                  defaultValue={editing.status}
                >
                  <option value="Active">Đang hoạt động</option>
                  <option value="Maintenance">Đang bảo trì</option>
                </select>
              </Field>
              <Field label="Tên thiết bị">
                <input
                  className="form-control"
                  name="name"
                  defaultValue={editing.name}
                  placeholder="Máy siêu âm màu 4D..."
                  required
                />
              </Field>
              <Field label="Phân loại">
                <select
                  className="form-select"
                  name="category"
                  defaultValue={editing.category}
                  required
                >
                  <option value="">Chọn phân loại</option>
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Hãng sản xuất">
                <input
                  className="form-control"
                  name="manufacturer"
                  defaultValue={editing.manufacturer}
                  placeholder="Siemens, GE, Philips..."
                />
              </Field>
              <Field label="Phòng trang bị">
                <input
                  className="form-control"
                  name="room"
                  list="clinic-room-suggestions"
                  defaultValue={editing.room}
                  placeholder="P.201"
                  required
                />
                <datalist id="clinic-room-suggestions">
                  {db.rooms.map((rm) => (
                    <option key={rm.id} value={rm.name} />
                  ))}
                </datalist>
              </Field>
              <Field label="Bảo trì gần nhất">
                <input
                  className="form-control"
                  type="date"
                  name="lastMaintenance"
                  defaultValue={editing.lastMaintenance || today()}
                />
              </Field>
              <Field label="Kiểm định kế tiếp">
                <input
                  className="form-control"
                  type="date"
                  name="nextMaintenance"
                  defaultValue={editing.nextMaintenance || dateAfter(90)}
                />
              </Field>
            </div>
            <Field label="Ghi chú kỹ thuật">
              <textarea
                className="form-control"
                name="notes"
                rows={3}
                defaultValue={editing.notes}
              />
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
                onClick={() => setEditing(null)}
              >
                Đóng
              </button>
              <button className="btn btn-primary">Lưu thiết bị</button>
            </div>
          </form>
        </Modal>
      )}

      {logTarget && (
        <Modal
          title={`Nhật ký bảo trì · ${logTarget.code}`}
          onClose={() => setLogTargetId(null)}
        >
          <p className="mb-3" style={{ color: "#444" }}>
            <strong>{logTarget.name}</strong> · Phòng {logTarget.room} · Kiểm định
            kế tiếp: <strong>{dateVN(logTarget.nextMaintenance)}</strong>
          </p>

          <form
            onSubmit={addMaintenanceLog}
            className="p-3 mb-4"
            style={{ background: "#f3f3f3", borderRadius: 16 }}
          >
            <div className="mono-label mb-2">GHI NHẬN ĐỢT BẢO TRÌ / KIỂM ĐỊNH MỚI</div>
            <div className="clinic-form-grid mb-2">
              <Field label="Kỹ thuật viên phụ trách">
                <input
                  className="form-control"
                  name="technician"
                  defaultValue={user?.fullName || user?.name || ""}
                  required
                />
              </Field>
              <Field label="Trạng thái sau kiểm tra">
                <select
                  className="form-select"
                  name="status"
                  defaultValue={logTarget.status}
                >
                  <option value="Active">Đang hoạt động</option>
                  <option value="Maintenance">Đang bảo trì</option>
                </select>
              </Field>
              <Field label="Hẹn kiểm định kế tiếp">
                <input
                  className="form-control"
                  type="date"
                  name="nextMaintenance"
                  defaultValue={dateAfter(90)}
                  min={today()}
                />
              </Field>
              <Field label="Nội dung thực hiện">
                <input
                  className="form-control"
                  name="summary"
                  placeholder="Hiệu chuẩn cảm biến, vệ sinh đầu dò..."
                  required
                />
              </Field>
            </div>
            <div className="d-flex justify-content-end mt-2">
              <button className="btn btn-primary btn-sm">Ghi nhật ký</button>
            </div>
          </form>

          <h3 className="h6 mb-3">Lịch sử bảo trì</h3>
          {!(logTarget.maintenanceLogs || []).length ? (
            <p style={{ color: "#666", fontSize: 14 }}>
              Chưa có bản ghi bảo trì nào cho thiết bị này.
            </p>
          ) : (
            <ol className="clinic-timeline">
              {logTarget.maintenanceLogs.map((log) => (
                <li key={log.id}>
                  <span
                    className={`clinic-badge ${log.status === "Active" ? "status-active" : "status-pending"}`}
                  >
                    {log.status === "Active" ? "Hoạt động" : "Bảo trì"}
                  </span>
                  <small>{new Date(log.at).toLocaleString("vi-VN")}</small>
                  <p>
                    <strong>{log.technician}:</strong> {log.summary}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Modal>
      )}

      {deleting && (
        <Modal title="Xác nhận xóa thiết bị" onClose={() => setDeleting(null)}>
          <p>
            Bạn có chắc chắn muốn xóa thiết bị{" "}
            <strong>
              {deleting.code} · {deleting.name}
            </strong>{" "}
            khỏi danh sách quản lý?
          </p>
          <div className="clinic-form-actions">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setDeleting(null)}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={confirmDelete}
            >
              Xác nhận xóa
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

import { useState } from "react";
import { Pencil, Power, Trash2, KeyRound } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useClinic } from "../contexts/ClinicContext";
import {
  Heading,
  DataTable,
  Modal,
  Field,
  AddButton,
  Badge,
} from "../components/ClinicUI";
import { uid, money, roleOf, today, dateVN } from "../services/clinicStore";
import { apiError } from "../services/apiHelpers";

// Fields reflect BE resources; all identifiers stay intact for API integration.
const catalogs = {
  specialties: {
    title: "Chuyên khoa",
    description: "Danh mục chuyên môn và tình trạng tiếp nhận.",
    fields: [
      ["name", "Tên chuyên khoa"],
      ["description", "Mô tả", "textarea"],
    ],
  },
  rooms: {
    title: "Phòng khám",
    description: "Không gian khám và chuyên khoa phụ trách.",
    fields: [
      ["name", "Tên / mã phòng"],
      ["location", "Vị trí"],
      ["specialtyId", "Chuyên khoa", "specialties"],
    ],
  },
  doctors: {
    title: "Đội ngũ bác sĩ",
    description: "Hồ sơ chuyên môn, kinh nghiệm và chuyên khoa.",
    fields: [
      ["name", "Họ tên bác sĩ"],
      ["userId", "Tài khoản bác sĩ", "doctorUsers?"],
      ["specialtyId", "Chuyên khoa", "specialties"],
      ["qualification", "Học vị / Chức danh"],
      ["experience", "Số năm kinh nghiệm", "number"],
      ["consultationFee", "Phí khám (VNĐ)", "number"],
      ["description", "Giới thiệu", "textarea"],
    ],
  },
  services: {
    title: "Dịch vụ y tế",
    description: "Danh mục dịch vụ, chuyên khoa và giá khám.",
    fields: [
      ["name", "Tên dịch vụ"],
      ["specialtyId", "Chuyên khoa", "specialties"],
      ["price", "Giá dịch vụ (VNĐ)", "number"],
      ["estimatedDurationMin", "Thời gian khám (phút)", "number"],
      ["description", "Mô tả", "textarea"],
    ],
  },
  timeSlots: {
    title: "Khung giờ khám",
    description: "Cấu hình các ca khám để sử dụng khi xếp lịch bác sĩ.",
    fields: [
      ["name", "Tên ca"],
      ["startTime", "Bắt đầu", "time"],
      ["endTime", "Kết thúc", "time"],
    ],
  },
  patients: {
    title: "Hồ sơ bệnh nhân",
    description: "Thông tin cá nhân, người thân, BHYT và tiền sử bệnh.",
    fields: [
      ["name", "Họ và tên"],
      ["phone", "Số điện thoại", "tel"],
      ["dateOfBirth", "Ngày sinh", "date"],
      ["gender", "Giới tính", "enum:Nam,Nữ,Khác"],
      ["relationship", "Quan hệ", "enum:Bản thân,Con,Cha,Mẹ,Vợ / Chồng,Khách tại quầy,Khác"],
      ["identityNumber", "CCCD (không bắt buộc)", "optional"],
      ["insuranceNumber", "Mã BHYT (không bắt buộc)", "optional"],
      ["address", "Địa chỉ", "optional"],
      ["medicalHistory", "Tiền sử bệnh / Dị ứng", "textarea"],
    ],
  },
  categories: {
    title: "Nhóm vật tư",
    description: "Phân loại vật tư theo nhóm cha và nhóm con.",
    fields: [
      ["name", "Tên nhóm"],
      ["parentId", "Nhóm cha (không bắt buộc)", "categories?"],
    ],
  },
  suppliers: {
    title: "Nhà cung cấp",
    description: "Đối tác cung ứng vật tư và thông tin liên hệ.",
    fields: [
      ["name", "Tên nhà cung cấp"],
      ["phone", "Số điện thoại", "tel"],
      ["email", "Email", "email"],
      ["address", "Địa chỉ"],
    ],
  },
  supplies: {
    title: "Danh mục vật tư",
    description: "Thông tin vật tư gốc, đơn vị tính và ngưỡng tồn tối thiểu.",
    fields: [
      ["sku", "Mã SKU"],
      ["name", "Tên vật tư"],
      ["categoryId", "Nhóm vật tư", "categories"],
      ["unit", "Đơn vị tính"],
      ["minStockLevel", "Ngưỡng tồn tối thiểu", "number"],
    ],
  },
  norms: {
    title: "Định mức tiêu hao",
    description: "Vật tư tự động trừ khi bác sĩ hoàn tất dịch vụ khám.",
    fields: [
      ["serviceId", "Dịch vụ", "services"],
      ["supplyId", "Vật tư", "supplies"],
      ["quantity", "Số lượng tiêu hao", "positive"],
    ],
  },
  users: {
    title: "Tài khoản người dùng",
    description: "Phân quyền, đặt lại mật khẩu và khóa / mở khóa tài khoản hệ thống.",
    fields: [
      ["name", "Họ và tên"],
      ["email", "Email", "email"],
      ["phone", "Số điện thoại", "tel"],
      ["role", "Vai trò", "enum:ADMIN,DOCTOR,STAFF,PATIENT"],
    ],
  },
};

export default function ClinicCatalog({ resource }) {
  const { db, commit, isDemo, saveResource, toggleStatus } = useClinic();
  const { user } = useAuth();
  const role = roleOf(user);
  const baseConfig = catalogs[resource];

  const remoteFields = {
    rooms: [
      ["name", "Số phòng"],
      ["location", "Tòa nhà / Khu vực", "optional"],
    ],
    doctors: [
      ["userId", "Tài khoản bác sĩ", "doctorUsers"],
      ["specialtyId", "Chuyên khoa", "specialties"],
      ["qualification", "Học vị / Chức danh", "optional"],
      ["experience", "Số năm kinh nghiệm", "number"],
      ["consultationFee", "Phí khám (VNĐ)", "number"],
      ["description", "Tiểu sử chuyên môn", "textarea"],
    ],
    timeSlots: [
      ["startTime", "Bắt đầu", "time"],
      ["endTime", "Kết thúc", "time"],
      ["session", "Buổi khám", "enum:morning,afternoon,evening"],
    ],
    patients: baseConfig.fields.filter(
      ([key]) => !["relationship", "insuranceNumber"].includes(key),
    ),
    services: [
      ["name", "Tên dịch vụ"],
      ["specialtyId", "Chuyên khoa (tùy chọn)", "specialties?"],
      ["price", "Giá dịch vụ (VNĐ)", "number"],
      ["description", "Mô tả", "textarea"],
      ["estimatedDurationMin", "Thời gian khám (phút)", "number"],
    ],
  };

  const config = isDemo
    ? { ...baseConfig, fields: [...baseConfig.fields] }
    : { ...baseConfig, fields: [...(remoteFields[resource] || baseConfig.fields)] };

  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [extraFilter, setExtraFilter] = useState("");

  if (!isDemo && resource === "users" && editing && !editing.id) {
    config.fields = [
      ...config.fields,
      ["password", "Mật khẩu khởi tạo", "password"],
    ];
  }

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const own = resource === "patients" && role === "PATIENT";
  const scopedRows = db[resource].filter((r) => !own || r.userId === user.id);
  const rows = scopedRows.filter((r) => {
    if (!extraFilter) return true;
    if (resource === "users") return r.role === extraFilter;
    if (["doctors", "services", "rooms"].includes(resource)) {
      return r.specialtyId === extraFilter;
    }
    return true;
  });

  const canEdit =
    !isDemo && resource === "patients"
      ? false
      : role === "ADMIN" ||
        (role === "STAFF" &&
          ["patients", "supplies", "suppliers", "categories"].includes(
            resource,
          )) ||
        own;

  const canToggle =
    !isDemo && role === "STAFF" && ["doctors", "services"].includes(resource);

  const relation = (type) => {
    const clean = type?.replace("?", "");
    return clean === "doctorUsers"
      ? db.users.filter((u) => u.role === "DOCTOR")
      : db[clean] || null;
  };

  function checkDeleteGuard(row) {
    if (resource === "users" && row.id === user.id) {
      return "Không thể xóa tài khoản đang đăng nhập.";
    }
    if (
      resource === "specialties" &&
      (db.doctors.some((d) => d.specialtyId === row.id) ||
        db.services.some((s) => s.specialtyId === row.id))
    ) {
      return "Chuyên khoa đang được gắn với bác sĩ hoặc dịch vụ. Hãy chuyển trạng thái sang Nghỉ thay vì xóa.";
    }
    if (
      resource === "services" &&
      db.appointments.some((a) => a.serviceId === row.id)
    ) {
      return "Dịch vụ đã phát sinh lịch hẹn. Hãy ngừng hoạt động thay vì xóa.";
    }
    if (
      resource === "patients" &&
      db.appointments.some((a) => a.patientId === row.id)
    ) {
      return "Hồ sơ đã có lịch sử khám bệnh, không thể xóa.";
    }
    if (
      resource === "supplies" &&
      db.batches.some((b) => b.supplyId === row.id)
    ) {
      return "Vật tư đã có lô nhập kho, không thể xóa.";
    }
    return "";
  }

  function confirmDelete() {
    if (!deleting) return;
    const guardMsg = checkDeleteGuard(deleting);
    if (guardMsg) {
      setError(guardMsg);
      setDeleting(null);
      return;
    }
    commit(
      (n) => {
        n[resource] = n[resource].filter((x) => x.id !== deleting.id);
        n.auditLogs.unshift({
          id: uid(),
          userName: user.fullName || user.name || user.username,
          action: "CATALOG_DELETE",
          at: new Date().toISOString(),
          reason: `Xóa mục ${deleting.name || deleting.id} trong ${config.title}`,
        });
      },
      "Đã xóa mục đã chọn.",
    );
    setDeleting(null);
  }

  async function save(e) {
    e.preventDefault();
    if (saving) return;
    setError("");
    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));
      config.fields.forEach(([key, , type]) => {
        if (["number", "positive"].includes(type))
          values[key] = Number(values[key]);
        if (typeof values[key] === "string") values[key] = values[key].trim();
      });
      if (
        config.fields.some(
          ([key, , type]) =>
            !["optional", "textarea"].includes(type) &&
            !type?.endsWith("?") &&
            values[key] === "",
        )
      )
        throw new Error("Vui lòng điền đầy đủ thông tin bắt buộc.");
      if (values.phone && !/^0\d{9}$/.test(values.phone))
        throw new Error("Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0.");
      if (resource === "patients" && values.dateOfBirth > today())
        throw new Error("Ngày sinh không được ở tương lai.");
      if (resource === "timeSlots" && values.startTime >= values.endTime)
        throw new Error("Giờ kết thúc phải sau giờ bắt đầu.");
      if (
        resource === "users" &&
        editing.id === user.id &&
        values.role !== editing.role
      )
        throw new Error("Không thể tự thay đổi vai trò hiện tại.");
      if (resource === "categories" && values.parentId) {
        let parent = values.parentId;
        while (parent) {
          if (parent === editing.id)
            throw new Error("Nhóm cha không được tạo vòng lặp.");
          parent = db.categories.find((c) => c.id === parent)?.parentId;
        }
      }
      if (
        resource === "norms" &&
        db.norms.some(
          (r) =>
            r.id !== editing.id &&
            r.serviceId === values.serviceId &&
            r.supplyId === values.supplyId,
        )
      )
        throw new Error(
          "Dịch vụ đã có định mức cho vật tư này. Hãy sửa dòng hiện có.",
        );
      for (const key of ["sku", "email", "userId"])
        if (
          values[key] &&
          resource !== "patients" &&
          db[resource].some(
            (r) => r.id !== editing.id && r[key] === values[key],
          )
        )
          throw new Error("Mã / email / tài khoản đã được sử dụng.");

      setSaving(true);
      if (!isDemo) {
        await saveResource(resource, { ...editing, ...values });
      } else {
        commit((next) => {
          const row = {
            ...editing,
            ...values,
            id: editing.id || uid(),
            ...(own ? { userId: user.id } : {}),
            ...(resource === "patients" && !own && !editing.id
              ? { userId: null }
              : {}),
            ...(resource === "users" && !editing.id
              ? { username: values.email?.split("@")[0] || values.phone }
              : {}),
          };
          const i = next[resource].findIndex((r) => r.id === row.id);
          if (i < 0) next[resource].push(row);
          else next[resource][i] = row;
        });
      }
      setEditing(null);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  const columns = config.fields
    .slice(0, resource === "patients" ? 5 : 4)
    .map(([key, label, type]) => ({
      key,
      label,
      render: (r) =>
        key === "price" || key === "consultationFee"
          ? money(r[key])
          : relation(type)
            ? relation(type).find((x) => x.id === r[key])?.name || "—"
            : String(r[key] ?? "—"),
    }));

  if (
    !["patients", "norms", "timeSlots", "categories", "supplies"].includes(
      resource,
    )
  ) {
    columns.push({
      key: "isActive",
      label: "Trạng thái",
      render: (r) => <Badge value={r.isActive === false ? "off" : "active"} />,
    });
  }

  columns.push({
    key: "actions",
    label: "Thao tác",
    render: (r) => (
      <div className="d-flex gap-1 flex-wrap">
        <button
          type="button"
          className="btn btn-light btn-sm"
          onClick={() => {
            setError("");
            setEditing(r);
          }}
        >
          <Pencil size={14} /> {canEdit ? "Chỉnh sửa" : "Chi tiết"}
        </button>
        {(canEdit || canToggle) &&
          "isActive" in r &&
          !(resource === "users" && r.id === user.id) && (
            <button
              type="button"
              className="btn btn-light btn-sm"
              aria-label={r.isActive ? "Ngừng hoạt động" : "Kích hoạt"}
              title={r.isActive ? "Ngừng hoạt động" : "Kích hoạt"}
              disabled={saving}
              onClick={async () => {
                setError("");
                setSaving(true);
                try {
                  if (!isDemo) await toggleStatus(resource, r);
                  else
                    commit((n) => {
                      n[resource].find((x) => x.id === r.id).isActive =
                        !r.isActive;
                    });
                } catch (err) {
                  setError(apiError(err));
                } finally {
                  setSaving(false);
                }
              }}
            >
              <Power size={14} />
            </button>
          )}
        {isDemo && resource === "users" && role === "ADMIN" && (
          <button
            type="button"
            className="btn btn-light btn-sm"
            title="Đặt lại mật khẩu"
            aria-label="Đặt lại mật khẩu"
            onClick={() => {
              setError("");
              setResetTarget(r);
            }}
          >
            <KeyRound size={14} />
          </button>
        )}
        {isDemo && canEdit && !(resource === "users" && r.id === user.id) && (
          <button
            type="button"
            className="btn btn-light btn-sm"
            aria-label="Xóa"
            title="Xóa"
            onClick={() => {
              setError("");
              setDeleting(r);
            }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    ),
  });

  const patientHistory =
    isDemo && resource === "patients" && editing?.id
      ? db.appointments.filter((a) => a.patientId === editing.id)
      : [];

  return (
    <div className="clinic-page">
      <Heading
        title={own ? "Hồ sơ của tôi" : config.title}
        description={config.description}
        action={
          canEdit && (
            <AddButton
              onClick={() => {
                setError("");
                setEditing({
                  isActive: true,
                  ...(resource === "services" ? { estimatedDurationMin: 20 } : {}),
                  ...(resource === "doctors" ? { consultationFee: 250000 } : {}),
                });
              }}
            />
          )
        }
      />
      {!isDemo && resource === "patients" && (
        <div className="clinic-callout mb-3">
          Hồ sơ hiện chỉ hỗ trợ tra cứu. Chức năng tạo và chỉnh sửa chưa khả dụng.
        </div>
      )}
      {error && !editing && (
        <p className="clinic-error mb-3" role="alert">
          {error}
        </p>
      )}

      <DataTable
        rows={rows}
        columns={columns}
        filters={
          resource === "users" ? (
            <select
              className="form-select"
              aria-label="Lọc vai trò"
              value={extraFilter}
              onChange={(e) => setExtraFilter(e.target.value)}
            >
              <option value="">Tất cả vai trò</option>
              {["ADMIN", "DOCTOR", "STAFF", "PATIENT"].map((rl) => (
                <option key={rl} value={rl}>
                  {rl}
                </option>
              ))}
            </select>
          ) : ["doctors", "services", "rooms"].includes(resource) ? (
            <select
              className="form-select"
              aria-label="Lọc chuyên khoa"
              value={extraFilter}
              onChange={(e) => setExtraFilter(e.target.value)}
            >
              <option value="">Tất cả chuyên khoa</option>
              {db.specialties.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))}
            </select>
          ) : null
        }
      />

      {editing && (
        <Modal
          title={
            editing.id
              ? "Thông tin chi tiết"
              : `Thêm ${config.title.toLowerCase()}`
          }
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save}>
            <div className="clinic-form-grid">
              {config.fields.map(([key, label, type]) => (
                <Field key={key} label={label}>
                  {relation(type) ? (
                    <select
                      className="form-select"
                      name={key}
                      defaultValue={editing[key] || ""}
                      required={!type.endsWith("?")}
                      disabled={
                        !canEdit ||
                        (!isDemo && key === "userId" && Boolean(editing.id))
                      }
                    >
                      <option value="">Chọn {label.toLowerCase()}</option>
                      {relation(type)
                        .filter((x) => !isDemo || x.id !== editing.id)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                    </select>
                  ) : type?.startsWith("enum:") ? (
                    <select
                      className="form-select"
                      name={key}
                      defaultValue={editing[key] || type.slice(5).split(",")[0]}
                      disabled={!canEdit}
                    >
                      {type
                        .slice(5)
                        .split(",")
                        .map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                    </select>
                  ) : type === "textarea" ? (
                    <textarea
                      className="form-control"
                      name={key}
                      defaultValue={editing[key] || ""}
                      disabled={!canEdit}
                      rows={3}
                    />
                  ) : (
                    <input
                      className="form-control"
                      name={key}
                      defaultValue={editing[key] ?? ""}
                      disabled={
                        !canEdit ||
                        (!isDemo &&
                          resource === "users" &&
                          key === "phone" &&
                          Boolean(editing.id))
                      }
                      type={
                        ["number", "positive"].includes(type)
                          ? "number"
                          : ["email", "date", "time", "tel", "password"].includes(
                                type,
                              )
                            ? type
                            : "text"
                      }
                      min={type === "positive" ? 1 : 0}
                      minLength={type === "password" ? 6 : undefined}
                      max={key === "dateOfBirth" ? today() : undefined}
                      required={type !== "optional"}
                      maxLength={
                        key === "phone" ? 10 : type === "password" ? 50 : 250
                      }
                    />
                  )}
                </Field>
              ))}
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
                onClick={() => setEditing(null)}
              >
                Đóng
              </button>
              {canEdit && (
                <button className="btn btn-primary" disabled={saving}>
                  {saving ? "Đang lưu..." : "Lưu thông tin"}
                </button>
              )}
            </div>
          </form>

          {patientHistory.length > 0 && (
            <div className="mt-4 pt-3" style={{ borderTop: "1px solid #eee" }}>
              <h3 className="h6 mb-3">
                Lịch sử khám bệnh ({patientHistory.length})
              </h3>
              <ol className="clinic-timeline">
                {patientHistory.map((apt) => {
                  const sc = db.schedules.find((s) => s.id === apt.scheduleId);
                  const sv = db.services.find((s) => s.id === apt.serviceId);
                  return (
                    <li key={apt.id}>
                      <Badge value={apt.status} />
                      <small>
                        {apt.appointmentCode} · {dateVN(sc?.workDate)}
                      </small>
                      <p>
                        <strong>{sv?.name}</strong>
                        {apt.medicalRecord?.diagnosis
                          ? ` — Chẩn đoán: ${apt.medicalRecord.diagnosis}`
                          : apt.note
                            ? ` — ${apt.note}`
                            : ""}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </Modal>
      )}

      {resetTarget && (
        <Modal
          title={`Đặt lại mật khẩu · ${resetTarget.name}`}
          onClose={() => setResetTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const pwd = String(
                new FormData(e.currentTarget).get("newPassword") || "",
              );
              if (pwd.length < 6) return;
              commit(
                (n) => {
                  const u = n.users.find((x) => x.id === resetTarget.id);
                  if (u) u.password = pwd;
                  n.auditLogs.unshift({
                    id: uid(),
                    userName: user.fullName || user.name || user.username,
                    action: "RESET_PASSWORD",
                    at: new Date().toISOString(),
                    reason: `Quản trị viên đặt lại mật khẩu cho ${resetTarget.name}`,
                  });
                },
                `Đã đặt lại mật khẩu cho ${resetTarget.name}.`,
              );
              setResetTarget(null);
            }}
          >
            <p style={{ fontSize: 14, color: "#444" }}>
              Nhập mật khẩu mới cho tài khoản <strong>{resetTarget.email || resetTarget.phone}</strong>.
            </p>
            <Field label="Mật khẩu mới (tối thiểu 6 ký tự)">
              <input
                className="form-control"
                type="password"
                name="newPassword"
                minLength={6}
                maxLength={50}
                defaultValue="123456"
                required
              />
            </Field>
            <div className="clinic-form-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setResetTarget(null)}
              >
                Hủy
              </button>
              <button className="btn btn-primary">Xác nhận đặt lại</button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <Modal title="Xác nhận xóa" onClose={() => setDeleting(null)}>
          <p>
            Bạn có chắc muốn xóa{" "}
            <strong>{deleting.name || deleting.batchNumber || deleting.id}</strong>{" "}
            khỏi {config.title.toLowerCase()}?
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

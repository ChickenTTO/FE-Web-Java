import apiClient from "./apiClient.js";
import { collectPages, normalize, resourcePaths, toPayload, unwrap } from "./apiHelpers.js";

const base = "/api/v1";
const get = (path, params) => apiClient.get(base + path, { params }).then(unwrap);

export const clinicApi = {
  // ===== 1. Xác thực (AuthController: /api/v1/auth) =====
  register: (data) => apiClient.post(`${base}/auth/register`, data).then(unwrap),
  login: (data) => apiClient.post(`${base}/auth/login`, data).then(unwrap),
  refreshToken: () => apiClient.post(`${base}/auth/refresh-token`).then(unwrap),
  logout: () => apiClient.post(`${base}/auth/logout`).then(unwrap),
  me: () => get("/auth/me"),

  // ===== 2. Danh mục dùng chung (Specialty, Room, Doctor, Service, TimeSlot, User) =====
  async list(resource, { publicOnly = false } = {}) {
    const path = resourcePaths[resource];
    if (!path) throw new Error("Swagger chưa cung cấp API cho chức năng này.");
    const data =
      resource === "specialties" && publicOnly
        ? await get("/specialties/active")
        : await collectPages(
            (page) => get(path, { page, size: 100 }),
            resource === "services" ? 0 : 1,
          );
    return data.map((row) => normalize(resource, row));
  },

  async save(resource, values) {
    const path = resourcePaths[resource];
    const creating = !values.id;
    const payload = toPayload(resource, values, creating);
    const response = creating
      ? await apiClient.post(base + path, payload)
      : await apiClient.put(`${base}${path}/${encodeURIComponent(values.id)}`, payload);
    return normalize(resource, unwrap(response));
  },

  async status(resource, row) {
    if (!["specialties", "rooms", "services", "doctors", "users"].includes(resource)) {
      throw new Error("Chức năng này chưa có API đổi trạng thái.");
    }
    const suffix = resource === "doctors" ? "availability" : "status";
    const payload =
      resource === "doctors" ? { isAvailable: !row.isActive } : { isActive: !row.isActive };
    return normalize(
      resource,
      unwrap(
        await apiClient.patch(
          `${base}${resourcePaths[resource]}/${encodeURIComponent(row.id)}/${suffix}`,
          payload,
        ),
      ),
    );
  },

  delete: (resource, id) => {
    if (!["specialties", "rooms", "timeSlots", "users"].includes(resource)) {
      throw new Error("Swagger chưa cung cấp API xóa mục này.");
    }
    return apiClient
      .delete(`${base}${resourcePaths[resource]}/${encodeURIComponent(id)}`)
      .then(unwrap);
  },

  // ===== 3. Vai trò & Hồ sơ cá nhân (RoleController, UserController, DoctorProfileController) =====
  listRoles: () => get("/roles"),
  profile: () => get("/users/profile"),
  updateProfile: (data) => apiClient.put(`${base}/users/profile`, data).then(unwrap),
  changePassword: (data) => apiClient.patch(`${base}/users/change-password`, data).then(unwrap),
  resetPassword: (id, data) =>
    apiClient.patch(`${base}/users/${encodeURIComponent(id)}/reset-password`, data).then(unwrap),
  myDoctorProfile: () => get("/doctor-profiles/me").then((row) => normalize("doctors", row)),
  updateMyDoctorProfile: (data) => apiClient.patch(`${base}/doctor-profiles/me`, data).then(unwrap),

  // ===== 4. Hồ sơ bệnh nhân (PatientProfilesController: /api/v1/patient-profiles) =====
  myPatientProfiles: () => get("/patient-profiles/me"),
  listPatientProfiles: (params) => get("/patient-profiles", params),
  createPatientProfile: (data) => apiClient.post(`${base}/patient-profiles`, data).then(unwrap),
  updatePatientProfile: (id, data) =>
    apiClient.put(`${base}/patient-profiles/${encodeURIComponent(id)}`, data).then(unwrap),
  deletePatientProfile: (id) =>
    apiClient.delete(`${base}/patient-profiles/${encodeURIComponent(id)}`).then(unwrap),

  // ===== 5. Lịch phân ca bác sĩ (DoctorScheduleController: /api/v1/doctor-schedules) =====
  listSchedules: (params) => get("/doctor-schedules", params),
  createSchedules: (data) => apiClient.post(`${base}/doctor-schedules`, data).then(unwrap),
  updateScheduleStatus: (id, status) =>
    apiClient
      .patch(`${base}/doctor-schedules/${encodeURIComponent(id)}/status`, { status })
      .then(unwrap),
  deleteSchedule: (id) =>
    apiClient.delete(`${base}/doctor-schedules/${encodeURIComponent(id)}`).then(unwrap),

  // ===== 6. Đặt lịch khám (AppointmentController: /api/v1/appointments) =====
  createAppointment: (data) => apiClient.post(`${base}/appointments`, data).then(unwrap),
  myAppointments: (params) => get("/appointments/my", params),
  doctorAppointments: (params) => get("/appointments/doctor/my", params),
  listAppointments: (params) => get("/appointments", params),
  getAppointmentById: (id) => get(`/appointments/${encodeURIComponent(id)}`),
  updateAppointmentStatus: (id, data) =>
    apiClient.patch(`${base}/appointments/${encodeURIComponent(id)}/status`, data).then(unwrap),

  // ===== 7. Thanh toán (PaymentController: /api/v1/payments) =====
  createPayment: (data) => apiClient.post(`${base}/payments`, data).then(unwrap),
  confirmPayment: (id, data = {}) =>
    apiClient.patch(`${base}/payments/${encodeURIComponent(id)}/confirm`, data).then(unwrap),
  refundPayment: (id, data = {}) =>
    apiClient.patch(`${base}/payments/${encodeURIComponent(id)}/refund`, data).then(unwrap),
  getPaymentByAppointment: (appointmentId) =>
    get(`/payments/appointment/${encodeURIComponent(appointmentId)}`),

  // ===== 8. Kho vật tư & FEFO (InventoryController: /api/v1/inventory) =====
  listSupplies: (params) => get("/inventory/supplies", params),
  createSupply: (data) => apiClient.post(`${base}/inventory/supplies`, data).then(unwrap),
  lowStockSupplies: () => get("/inventory/supplies/low-stock"),
  importSupplyBatch: (data) => apiClient.post(`${base}/inventory/import`, data).then(unwrap),
  exportSupply: (data) => apiClient.post(`${base}/inventory/export`, data).then(unwrap),

  // ===== 9. Thiết bị y tế & Dashboard (/api/v1/equipment, /api/v1/dashboard/stats) =====
  listEquipment: (params) => get("/equipment", params),
  createEquipment: (data) => apiClient.post(`${base}/equipment`, data).then(unwrap),
  updateEquipment: (id, data) =>
    apiClient.put(`${base}/equipment/${encodeURIComponent(id)}`, data).then(unwrap),
  updateEquipmentStatus: (id, status) =>
    apiClient
      .patch(`${base}/equipment/${encodeURIComponent(id)}/status`, { status })
      .then(unwrap),
  addEquipmentMaintenanceLog: (id, data) =>
    apiClient
      .post(`${base}/equipment/${encodeURIComponent(id)}/maintenance-logs`, data)
      .then(unwrap),
  deleteEquipment: (id) =>
    apiClient.delete(`${base}/equipment/${encodeURIComponent(id)}`).then(unwrap),
  dashboardStats: () => get("/dashboard/stats"),
};

export default clinicApi;

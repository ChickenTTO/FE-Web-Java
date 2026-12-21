import { AxiosError } from "axios";
import {
  DEMO_STORAGE_KEY,
  DEMO_SCHEMA_VERSION,
  initialClinic,
  uid,
  code,
  today,
  dateAfter,
  stock,
  allocate,
} from "./clinicStore.js";

const AUTH_USER_KEY = "medicare_auth_user";
const MOCK_DELAY_MS = 40;

let memoryFallbackDb = null;

function hasStorage() {
  return typeof localStorage !== "undefined";
}

function readDb() {
  if (hasStorage()) {
    try {
      const parsed = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY));
      if (
        parsed &&
        parsed._version === DEMO_SCHEMA_VERSION &&
        Array.isArray(parsed.equipment) &&
        Array.isArray(parsed.specialties)
      ) {
        return parsed;
      }
      const fresh = initialClinic({ rich: true });
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    } catch {
      const fresh = initialClinic({ rich: true });
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
  }
  if (!memoryFallbackDb) memoryFallbackDb = initialClinic({ rich: true });
  return memoryFallbackDb;
}

function writeDb(next) {
  if (hasStorage()) {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
  } else {
    memoryFallbackDb = next;
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("clinic:store-updated"));
  }
}

function getCurrentStoredUser() {
  if (!hasStorage()) return null;
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY)) || null;
  } catch {
    return null;
  }
}

function parseBody(data) {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
}

function ok(config, data, message = "Thành công", status = 200) {
  return {
    data: {
      success: true,
      code: status,
      message,
      data,
      timestamp: new Date().toISOString(),
    },
    status,
    statusText: status === 201 ? "Created" : "OK",
    headers: { "content-type": "application/json" },
    config,
  };
}

function fail(config, status, message, errorCode = status) {
  const response = {
    data: {
      success: false,
      code: errorCode,
      message,
      data: null,
      timestamp: new Date().toISOString(),
    },
    status,
    statusText: "Error",
    headers: { "content-type": "application/json" },
    config,
  };
  throw new AxiosError(message, String(status), config, null, response);
}

function pageOf(items, params = {}, firstPage = 1) {
  const page = Number(params.page ?? firstPage);
  const size = Math.max(1, Number(params.size ?? 100));
  const start = Math.max(0, (page - firstPage) * size);
  const sliced = items.slice(start, start + size);
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  return {
    items: sliced,
    pageNumber: page,
    pageSize: size,
    totalElements: items.length,
    totalPages,
    last: page - firstPage + 1 >= totalPages,
  };
}

function makeMockJwt(user) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(
    unescape(
      encodeURIComponent(
        JSON.stringify({
          sub: String(user.id),
          role: user.role,
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 900,
        }),
      ),
    ),
  );
  return `${header}.${payload}.medicare-local-sig`;
}

const ROLE_LIST = [
  { id: 1, code: "ADMIN", name: "Quản trị viên", description: "Toàn quyền quản trị hệ thống và kho vật tư" },
  { id: 2, code: "DOCTOR", name: "Bác sĩ", description: "Khám bệnh, xem lịch hẹn và kê vật tư tiêu hao" },
  { id: 3, code: "STAFF", name: "Nhân viên / Lễ tân / Thủ kho", description: "Điều phối lịch hẹn, thu ngân và xuất nhập kho" },
  { id: 4, code: "PATIENT", name: "Bệnh nhân", description: "Đặt lịch khám và tra cứu hồ sơ" },
];

const GENDER_TO_VN = { male: "Nam", female: "Nữ", other: "Khác" };
const GENDER_TO_BE = { Nam: "male", Nữ: "female", Khác: "other", male: "male", female: "female", other: "other" };

function buildSlug(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function resolveRoute(config) {
  const method = String(config.method || "get").toUpperCase();
  const rawUrl = String(config.url || "");
  const [pathname, queryStr] = rawUrl.split("?");
  const params = { ...(config.params || {}) };
  if (queryStr) {
    for (const [k, v] of new URLSearchParams(queryStr)) params[k] = v;
  }
  const path = pathname.replace(/^https?:\/\/[^/]+/, "").replace(/^\/api\/v1/, "");
  return { method, path, params, body: parseBody(config.data) };
}

export async function mockApiAdapter(config) {
  if (MOCK_DELAY_MS > 0 && typeof setTimeout === "function") {
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
  }

  const { method, path, params, body } = resolveRoute(config);
  const db = structuredClone(readDb());
  const currentUser = getCurrentStoredUser();
  const actorName = currentUser?.fullName || currentUser?.name || currentUser?.username || "Hệ thống";

  // ===================== 1. AUTH (/api/v1/auth/*) =====================
  if (method === "POST" && path === "/auth/login") {
    const identifier = String(body.identifier || body.username || body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!identifier || !password) {
      fail(config, 422, "Vui lòng nhập đầy đủ tài khoản đăng nhập và mật khẩu.");
    }
    const profile = db.users.find((u) =>
      [u.username, u.email, u.phone, u.id?.replace("demo-", "")].some(
        (v) => v && String(v).toLowerCase() === identifier,
      ),
    );
    const expectedPassword = profile?.password || "123456";
    if (!profile || password !== expectedPassword) {
      db.auditLogs.unshift({
        id: uid(),
        userName: identifier,
        action: "LOGIN_FAIL",
        at: new Date().toISOString(),
        reason: "Sai tài khoản hoặc mật khẩu",
      });
      writeDb(db);
      fail(config, 401, "Tài khoản hoặc mật khẩu không chính xác.", 2002);
    }
    if (profile.isActive === false) {
      db.auditLogs.unshift({
        id: uid(),
        userName: profile.fullName || profile.name,
        action: "LOGIN_FAIL",
        at: new Date().toISOString(),
        reason: "Tài khoản đang bị khóa",
      });
      writeDb(db);
      fail(config, 403, "Tài khoản đã bị vô hiệu hóa.", 2005);
    }

    const sessionId = uid();
    const deviceName = body.deviceName || "Web Browser";
    db.sessions.unshift({
      id: sessionId,
      userId: profile.id,
      deviceId: body.deviceId || "web-device",
      deviceName,
      lastUsedAt: new Date().toISOString(),
      expiresAt: dateAfter(30),
      isRevoked: false,
    });
    db.auditLogs.unshift({
      id: uid(),
      userName: profile.fullName || profile.name,
      action: "LOGIN_SUCCESS",
      at: new Date().toISOString(),
      reason: `Đăng nhập (${profile.role}) trên ${deviceName}`,
    });
    writeDb(db);

    return ok(
      config,
      {
        accessToken: makeMockJwt(profile),
        tokenType: "Bearer",
        expiresIn: 900,
        user: {
          id: profile.id,
          username: profile.username,
          fullName: profile.fullName || profile.name,
          email: profile.email || "",
          phone: profile.phone || "",
          role: profile.role,
          sessionId,
        },
      },
      "Đăng nhập thành công",
    );
  }

  if (method === "POST" && path === "/auth/register") {
    const fullName = String(body.fullName || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (fullName.length < 2) fail(config, 422, "Họ và tên phải từ 2 đến 100 ký tự.");
    if (!/^(0|\+84)[0-9]{9}$/.test(phone)) fail(config, 422, "Số điện thoại không hợp lệ (cần 10 chữ số).");
    if (password.length < 6 || password.length > 50) fail(config, 422, "Mật khẩu phải từ 6 đến 50 ký tự.");
    if (db.users.some((u) => u.phone === phone)) {
      fail(config, 409, "Số điện thoại đã được đăng ký trong hệ thống.", 2004);
    }
    if (email && db.users.some((u) => u.email?.toLowerCase() === email)) {
      fail(config, 409, "Email đã được đăng ký trong hệ thống.", 2003);
    }

    const newUser = {
      id: uid(),
      username: phone,
      name: fullName,
      fullName,
      email,
      phone,
      password,
      gender: GENDER_TO_BE[body.gender] || "other",
      dateOfBirth: body.dateOfBirth || null,
      address: body.address || "",
      role: "PATIENT",
      isActive: true,
    };
    db.users.push(newUser);
    db.patients.push({
      id: uid(),
      userId: newUser.id,
      name: fullName,
      phone,
      gender: GENDER_TO_VN[newUser.gender] || "Khác",
      dateOfBirth: body.dateOfBirth || "",
      address: body.address || "",
      relationship: "Bản thân",
      medicalHistory: "",
    });
    db.auditLogs.unshift({
      id: uid(),
      userName: fullName,
      action: "REGISTER",
      at: new Date().toISOString(),
      reason: "Đăng ký tài khoản bệnh nhân mới",
    });
    writeDb(db);

    return ok(
      config,
      {
        id: newUser.id,
        fullName: newUser.fullName,
        phone: newUser.phone,
        email: newUser.email,
        role: "PATIENT",
        createdAt: new Date().toISOString(),
      },
      "Đăng ký tài khoản thành công",
      201,
    );
  }

  if (method === "POST" && path === "/auth/refresh-token") {
    if (!currentUser) fail(config, 401, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
    const found = db.users.find((u) => u.id === currentUser.id) || currentUser;
    return ok(config, {
      accessToken: makeMockJwt(found),
      tokenType: "Bearer",
      expiresIn: 900,
    });
  }

  if (method === "POST" && path === "/auth/logout") {
    if (currentUser?.sessionId) {
      const s = db.sessions.find((x) => x.id === currentUser.sessionId);
      if (s) s.isRevoked = true;
      writeDb(db);
    }
    return ok(config, null, "Đăng xuất thành công");
  }

  if (method === "GET" && (path === "/auth/me" || path === "/users/profile")) {
    if (!currentUser) fail(config, 401, "Chưa đăng nhập.");
    const u = db.users.find((x) => x.id === currentUser.id) || currentUser;
    return ok(config, {
      id: u.id,
      fullName: u.fullName || u.name,
      email: u.email || "",
      phone: u.phone || "",
      gender: GENDER_TO_BE[u.gender] || "other",
      dateOfBirth: u.dateOfBirth || null,
      address: u.address || "",
      role: u.role,
      isActive: u.isActive !== false,
    });
  }

  // ===================== 2. ROLES (/api/v1/roles) =====================
  if (method === "GET" && (path === "/roles" || path === "/role")) {
    return ok(config, ROLE_LIST);
  }

  // ===================== 3. USERS (/api/v1/users/*) =====================
  if (method === "PUT" && path === "/users/profile") {
    if (!currentUser) fail(config, 401, "Chưa đăng nhập.");
    const u = db.users.find((x) => x.id === currentUser.id);
    if (!u) fail(config, 404, "Không tìm thấy tài khoản.");
    if (body.fullName) {
      u.fullName = body.fullName.trim();
      u.name = u.fullName;
    }
    if (body.email !== undefined) u.email = body.email;
    if (body.gender) u.gender = GENDER_TO_BE[body.gender] || body.gender;
    if (body.dateOfBirth !== undefined) u.dateOfBirth = body.dateOfBirth;
    if (body.address !== undefined) u.address = body.address;
    writeDb(db);
    return ok(config, u, "Cập nhật hồ sơ cá nhân thành công");
  }

  if ((method === "PATCH" || method === "PUT") && path === "/users/change-password") {
    if (!currentUser) fail(config, 401, "Chưa đăng nhập.");
    const u = db.users.find((x) => x.id === currentUser.id);
    if (!u) fail(config, 404, "Không tìm thấy tài khoản.");
    if (body.currentPassword && body.currentPassword !== (u.password || "123456")) {
      fail(config, 400, "Mật khẩu hiện tại không chính xác.");
    }
    if (!body.newPassword || body.newPassword.length < 6) {
      fail(config, 422, "Mật khẩu mới phải có từ 6 đến 50 ký tự.");
    }
    u.password = body.newPassword;
    writeDb(db);
    return ok(config, null, "Đổi mật khẩu thành công");
  }

  if (path === "/users" && method === "GET") {
    const items = db.users.map((u) => ({
      id: u.id,
      fullName: u.fullName || u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive !== false,
    }));
    return ok(config, pageOf(items, params, 1));
  }

  if (path === "/users" && method === "POST") {
    const roleObj = ROLE_LIST.find((r) => r.id === Number(body.roleId)) || ROLE_LIST[3];
    const row = {
      id: uid(),
      username: body.phone || body.email || uid().slice(0, 8),
      name: body.fullName,
      fullName: body.fullName,
      email: body.email || "",
      phone: body.phone || "",
      password: body.password || "123456",
      role: roleObj.code,
      isActive: body.isActive !== false,
    };
    db.users.push(row);
    writeDb(db);
    return ok(config, row, "Tạo tài khoản thành công", 201);
  }

  const userStatusMatch = path.match(/^\/users\/([^/]+)\/status$/);
  if (userStatusMatch && (method === "PATCH" || method === "PUT")) {
    const u = db.users.find((x) => String(x.id) === decodeURIComponent(userStatusMatch[1]));
    if (!u) fail(config, 404, "Không tìm thấy người dùng.");
    u.isActive = Boolean(body.isActive);
    writeDb(db);
    return ok(config, { id: u.id, fullName: u.fullName || u.name, role: u.role, isActive: u.isActive });
  }

  const userResetMatch = path.match(/^\/users\/([^/]+)\/reset-password$/);
  if (userResetMatch && (method === "PATCH" || method === "PUT")) {
    const u = db.users.find((x) => String(x.id) === decodeURIComponent(userResetMatch[1]));
    if (!u) fail(config, 404, "Không tìm thấy người dùng.");
    u.password = body.newPassword;
    writeDb(db);
    return ok(config, null, "Đặt lại mật khẩu thành công");
  }

  // ===================== 4. PATIENT PROFILES (/api/v1/patient-profiles*) =====================
  if (method === "GET" && (path === "/patient-profiles/me" || path === "/patient-profile/me")) {
    const list = db.patients.filter((p) => !currentUser || p.userId === currentUser.id);
    return ok(
      config,
      list.map((p) => ({
        id: p.id,
        userId: p.userId,
        fullName: p.name,
        phone: p.phone,
        identityCard: p.identityNumber || "",
        dateOfBirth: p.dateOfBirth || "",
        gender: GENDER_TO_BE[p.gender] || "other",
        address: p.address || "",
        medicalHistory: p.medicalHistory || "",
      })),
    );
  }

  if (method === "GET" && (path === "/patient-profiles" || path === "/patient-profile")) {
    return ok(config, pageOf(db.patients, params, 1));
  }

  if (method === "POST" && (path === "/patient-profiles" || path === "/patient-profile")) {
    const fullName = String(body.fullName || body.name || "").trim();
    const phone = String(body.phone || "").trim();
    if (!fullName || !/^(0|\+84)[0-9]{9}$/.test(phone)) {
      fail(config, 422, "Vui lòng nhập họ tên và số điện thoại 10 chữ số hợp lệ.");
    }
    if (body.dateOfBirth && body.dateOfBirth > today()) {
      fail(config, 422, "Ngày sinh không được ở tương lai.");
    }
    const row = {
      id: uid(),
      userId: body.userId !== undefined ? body.userId : currentUser?.role === "PATIENT" ? currentUser.id : null,
      name: fullName,
      fullName,
      phone,
      dateOfBirth: body.dateOfBirth || "",
      gender: GENDER_TO_VN[body.gender] || body.gender || "Nam",
      relationship: body.relationship || (currentUser?.role === "PATIENT" ? "Người thân" : "Khách tại quầy"),
      identityNumber: String(body.identityCard || body.identityNumber || "").trim(),
      insuranceNumber: String(body.insuranceNumber || "").trim(),
      address: String(body.address || "").trim(),
      medicalHistory: String(body.medicalHistory || "").trim(),
    };
    db.patients.push(row);
    writeDb(db);
    return ok(config, row, "Tạo hồ sơ bệnh nhân thành công", 201);
  }

  // ===================== 5. SPECIALTIES, ROOMS, DOCTORS, SERVICES, TIME SLOTS =====================
  if (method === "GET" && (path === "/specialties/active" || path === "/specialties")) {
    const rows = path.endsWith("/active")
      ? db.specialties.filter((s) => s.isActive !== false)
      : db.specialties;
    return ok(config, path.endsWith("/active") ? rows : pageOf(rows, params, 1));
  }

  if (method === "POST" && path === "/specialties") {
    const row = {
      id: uid(),
      name: body.name,
      slug: body.slug || buildSlug(body.name),
      description: body.description || "",
      isActive: body.isActive !== false,
    };
    db.specialties.push(row);
    writeDb(db);
    return ok(config, row, "Tạo chuyên khoa thành công", 201);
  }

  if (method === "GET" && (path === "/examination-rooms" || path === "/examination-rooms/active")) {
    const rows = db.rooms.map((r) => ({
      id: r.id,
      roomNumber: r.name,
      building: r.location || "",
      isActive: r.isActive !== false,
    }));
    return ok(config, path.endsWith("/active") ? rows.filter((r) => r.isActive) : pageOf(rows, params, 1));
  }

  if (method === "GET" && path === "/doctor-profiles") {
    const rows = db.doctors.map((d) => ({
      id: d.id,
      userId: d.userId,
      fullName: d.name,
      specialtyId: d.specialtyId,
      title: d.qualification || "",
      experienceYears: d.experience ?? 0,
      biography: d.description || "",
      consultationFee: d.consultationFee ?? 0,
      isAvailable: d.isActive !== false,
    }));
    return ok(config, pageOf(rows, params, 1));
  }

  if (method === "GET" && path === "/medical-services") {
    return ok(config, pageOf(db.services, params, 0));
  }

  if (method === "GET" && path === "/time-slots") {
    return ok(config, pageOf(db.timeSlots, params, 1));
  }

  // ===================== 6. DOCTOR SCHEDULES (/api/v1/doctor-schedules*) =====================
  if (method === "GET" && path === "/doctor-schedules") {
    let rows = db.schedules;
    if (params.doctorId) rows = rows.filter((s) => String(s.doctorId) === String(params.doctorId));
    if (params.workDate) rows = rows.filter((s) => s.workDate === params.workDate);
    return ok(config, rows);
  }

  if (method === "POST" && path === "/doctor-schedules") {
    const slotIds = Array.isArray(body.slotIds) ? body.slotIds : [body.timeSlotId || body.slotId];
    const created = [];
    for (const slotId of slotIds) {
      if (!slotId) continue;
      if (
        db.schedules.some(
          (s) =>
            String(s.doctorId) === String(body.doctorId) &&
            s.workDate === body.workDate &&
            String(s.timeSlotId) === String(slotId),
        )
      ) {
        fail(config, 409, "Bác sĩ đã có lịch trực trong khung giờ này.");
      }
      const row = {
        id: uid(),
        doctorId: String(body.doctorId),
        roomId: String(body.roomId || ""),
        workDate: body.workDate,
        timeSlotId: String(slotId),
        maxPatients: Number(body.maxPatients || 1),
        status: "available",
      };
      db.schedules.push(row);
      created.push(row);
    }
    writeDb(db);
    return ok(config, created, "Tạo lịch trực thành công", 201);
  }

  const schedStatusMatch = path.match(/^\/doctor-schedules\/([^/]+)\/status$/);
  if (schedStatusMatch && (method === "PATCH" || method === "PUT")) {
    const s = db.schedules.find((x) => String(x.id) === decodeURIComponent(schedStatusMatch[1]));
    if (!s) fail(config, 404, "Không tìm thấy ca trực.");
    s.status = body.status;
    writeDb(db);
    return ok(config, s, "Cập nhật trạng thái ca trực thành công");
  }

  // ===================== 7. APPOINTMENTS (/api/v1/appointments*) =====================
  if (method === "GET" && (path === "/appointments" || path === "/appointments/my" || path === "/appointments/doctor/my")) {
    let rows = db.appointments;
    if (path === "/appointments/my" && currentUser) {
      const myPatientIds = new Set(db.patients.filter((p) => p.userId === currentUser.id).map((p) => p.id));
      rows = rows.filter((a) => myPatientIds.has(a.patientId));
    }
    if (path === "/appointments/doctor/my" && currentUser) {
      const doc = db.doctors.find((d) => d.userId === currentUser.id);
      const docScheduleIds = new Set(
        db.schedules.filter((s) => doc && s.doctorId === doc.id).map((s) => s.id),
      );
      rows = rows.filter((a) => docScheduleIds.has(a.scheduleId));
    }
    return ok(config, pageOf(rows, params, 1));
  }

  if (method === "POST" && path === "/appointments") {
    const patientId = String(body.patientProfileId || body.patientId || "");
    const scheduleId = String(body.scheduleId || "");
    const serviceId = String(body.serviceId || "");
    const symptoms = String(body.symptoms || body.note || "").trim();

    const patient = db.patients.find((p) => String(p.id) === patientId);
    const schedule = db.schedules.find((s) => String(s.id) === scheduleId);
    const service = db.services.find((s) => String(s.id) === serviceId);
    if (!patient || !schedule || !service) {
      fail(config, 422, "Vui lòng chọn đầy đủ hồ sơ, dịch vụ, bác sĩ và ca khám.");
    }
    const doctor = db.doctors.find((d) => String(d.id) === String(schedule.doctorId));
    if (doctor && service.specialtyId !== doctor.specialtyId) {
      fail(config, 422, "Dịch vụ không thuộc chuyên khoa của bác sĩ đã chọn.");
    }
    const bookedCount = db.appointments.filter(
      (a) => String(a.scheduleId) === scheduleId && a.status !== "cancelled",
    ).length;
    if (schedule.status !== "available" || schedule.workDate < today() || bookedCount >= schedule.maxPatients) {
      fail(config, 409, "SCHEDULE_FULL · Ca khám đã đầy hoặc không còn tiếp nhận. Vui lòng chọn ca khác.");
    }
    if (
      db.appointments.some(
        (a) =>
          String(a.patientId) === patientId &&
          String(a.scheduleId) === scheduleId &&
          !["cancelled", "no_show"].includes(a.status),
      )
    ) {
      fail(config, 409, "Hồ sơ này đã có lịch trong ca khám.");
    }

    const queueNumber =
      Math.max(
        0,
        ...db.appointments
          .filter((a) => String(a.scheduleId) === scheduleId)
          .map((a) => Number(a.queueNumber || 0)),
      ) + 1;

    const appointment = {
      id: uid(),
      appointmentCode: code("APT"),
      patientId,
      scheduleId,
      serviceId,
      status: "pending",
      queueNumber,
      note: symptoms,
      logs: [
        {
          status: "pending",
          at: new Date().toISOString(),
          note: currentUser?.role === "PATIENT" ? "Bệnh nhân đặt lịch trực tuyến" : "Lễ tân tạo lịch tại quầy",
          actor: actorName,
        },
      ],
    };
    db.appointments.unshift(appointment);
    db.auditLogs.unshift({
      id: uid(),
      userName: actorName,
      action: "CREATE_APPOINTMENT",
      at: new Date().toISOString(),
      reason: `Tạo lịch hẹn ${appointment.appointmentCode} (${service.name})`,
    });
    if (bookedCount + 1 >= schedule.maxPatients) {
      schedule.status = "booked";
    }
    writeDb(db);

    const slot = db.timeSlots.find((t) => String(t.id) === String(schedule.timeSlotId));
    const room = db.rooms.find((r) => String(r.id) === String(schedule.roomId));
    return ok(
      config,
      {
        ...appointment,
        patientProfileId: patientId,
        patientName: patient.name,
        doctorId: doctor?.id,
        doctorName: doctor?.name,
        serviceName: service.name,
        price: service.price,
        roomNumber: room?.name,
        roomName: room?.name,
        slotName: slot ? `${slot.name} (${slot.startTime}–${slot.endTime})` : "",
        appointmentDate: schedule.workDate,
      },
      "Đặt lịch khám thành công",
      201,
    );
  }

  const apptStatusMatch = path.match(/^\/appointments\/([^/]+)\/status$/);
  if (apptStatusMatch && (method === "PATCH" || method === "PUT")) {
    const appt = db.appointments.find((a) => String(a.id) === decodeURIComponent(apptStatusMatch[1]));
    if (!appt) fail(config, 404, "Không tìm thấy lịch hẹn.");
    const nextStatus = body.status;
    if (["completed", "cancelled"].includes(appt.status)) {
      fail(config, 409, "Không thể thay đổi trạng thái của lịch hẹn đã hoàn thành hoặc đã hủy.");
    }
    appt.status = nextStatus;
    if (nextStatus === "cancelled") {
      appt.cancellationReason = body.note || "";
      const sched = db.schedules.find((s) => String(s.id) === String(appt.scheduleId));
      if (sched && sched.status === "booked") sched.status = "available";
    }
    appt.logs ||= [];
    appt.logs.push({
      status: nextStatus,
      at: new Date().toISOString(),
      note: body.note || "Cập nhật trạng thái lịch hẹn",
      actor: actorName,
    });
    writeDb(db);
    return ok(config, appt, "Cập nhật trạng thái lịch hẹn thành công");
  }

  // ===================== 8. PAYMENTS (/api/v1/payments*) =====================
  if (method === "POST" && path === "/payments") {
    const appt = db.appointments.find((a) => String(a.id) === String(body.appointmentId));
    if (!appt) fail(config, 404, "Không tìm thấy lịch hẹn.");
    const svc = db.services.find((s) => String(s.id) === String(appt.serviceId));
    const row = {
      id: uid(),
      invoiceCode: code("HD"),
      appointmentId: appt.id,
      amount: Number(body.amount ?? svc?.price ?? 0),
      method: body.paymentMethod || body.method || "CASH",
      status: body.status || "pending",
      createdAt: new Date().toISOString(),
    };
    db.payments.unshift(row);
    writeDb(db);
    return ok(config, row, "Tạo giao dịch thanh toán thành công", 201);
  }

  const payConfirmMatch = path.match(/^\/payments\/([^/]+)\/confirm$/);
  if (payConfirmMatch && (method === "PATCH" || method === "PUT")) {
    const p = db.payments.find((x) => String(x.id) === decodeURIComponent(payConfirmMatch[1]));
    if (!p) fail(config, 404, "Không tìm thấy giao dịch thanh toán.");
    p.status = "paid";
    p.paidAt = new Date().toISOString();
    p.transactionCode = body.transactionCode || code("TX");
    writeDb(db);
    return ok(config, p, "Xác nhận thanh toán thành công");
  }

  const payRefundMatch = path.match(/^\/payments\/([^/]+)\/refund$/);
  if (payRefundMatch && (method === "PATCH" || method === "PUT")) {
    const p = db.payments.find((x) => String(x.id) === decodeURIComponent(payRefundMatch[1]));
    if (!p) fail(config, 404, "Không tìm thấy giao dịch thanh toán.");
    p.status = "refunded";
    p.refundReason = body.reason || "";
    writeDb(db);
    return ok(config, p, "Hoàn tiền thành công");
  }

  // ===================== 9. INVENTORY (/api/v1/inventory/*) =====================
  if (method === "GET" && path === "/inventory/supplies") {
    const rows = db.supplies.map((s) => ({ ...s, totalQuantity: stock(db, s.id) }));
    return ok(config, pageOf(rows, params, 1));
  }

  if (method === "GET" && path === "/inventory/supplies/low-stock") {
    const rows = db.supplies
      .map((s) => ({ ...s, totalQuantity: stock(db, s.id) }))
      .filter((s) => s.totalQuantity <= Number(s.minStockLevel || 0));
    return ok(config, rows);
  }

  if (method === "POST" && path === "/inventory/import") {
    const qty = Number(body.quantity);
    if (!(qty > 0)) fail(config, 422, "Số lượng nhập phải là số nguyên dương.");
    if (!body.expirationDate || body.expirationDate <= today()) {
      fail(config, 422, "Không thể nhập lô đã hết hạn.");
    }
    const batch = {
      id: uid(),
      supplyId: String(body.supplyId),
      supplierId: String(body.supplierId || ""),
      batchNumber: String(body.batchNumber || "").trim(),
      expirationDate: body.expirationDate,
      receivedAt: today(),
      initialQuantity: qty,
      remainingQuantity: qty,
      importPrice: Number(body.importPrice || 0),
      status: "active",
    };
    db.batches.push(batch);
    const tx = {
      id: uid(),
      transactionCode: code("NK"),
      transactionType: "IMPORT",
      supplyId: batch.supplyId,
      batchId: batch.id,
      quantity: qty,
      reference: body.note || "Nhập kho",
      at: new Date().toISOString(),
    };
    db.transactions.unshift(tx);
    writeDb(db);
    return ok(config, { batch, transaction: tx }, "Nhập lô vật tư thành công", 201);
  }

  if (method === "POST" && path === "/inventory/export") {
    try {
      const rows = allocate(
        db,
        String(body.supplyId),
        Number(body.quantity),
        body.appointmentId ? "USAGE" : "EXPORT_ROOM",
        body.note || body.roomId || body.appointmentId || "Xuất kho",
      );
      writeDb(db);
      return ok(config, rows, "Xuất vật tư theo FEFO thành công");
    } catch (err) {
      fail(config, 409, err.message);
    }
  }

  // ===================== 10. EQUIPMENT (/api/v1/equipment*) =====================
  if (method === "GET" && path === "/equipment") {
    return ok(config, pageOf(db.equipment || [], params, 1));
  }

  if (method === "POST" && path === "/equipment") {
    const eqCode = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const room = String(body.room || "").trim();
    if (!eqCode || !name || !body.category || !room) {
      fail(config, 422, "Vui lòng điền đầy đủ Mã thiết bị, Tên, Phân loại và Phòng trang bị.");
    }
    db.equipment ||= [];
    if (db.equipment.some((x) => x.code.toUpperCase() === eqCode)) {
      fail(config, 409, "Mã thiết bị đã tồn tại trong hệ thống.");
    }
    const payload = {
      id: uid(),
      code: eqCode,
      name,
      category: body.category,
      manufacturer: String(body.manufacturer || "").trim(),
      room,
      status: body.status || "Active",
      lastMaintenance: body.lastMaintenance || today(),
      nextMaintenance: body.nextMaintenance || dateAfter(90),
      notes: String(body.notes || "").trim(),
      maintenanceLogs: [],
    };
    db.equipment.unshift(payload);
    db.auditLogs.unshift({
      id: uid(),
      userName: actorName,
      action: "EQUIPMENT_CREATED",
      at: new Date().toISOString(),
      reason: `${eqCode} · ${name} (${payload.status})`,
    });
    writeDb(db);
    return ok(config, payload, "Đã thêm thiết bị y tế mới.", 201);
  }

  const eqStatusMatch = path.match(/^\/equipment\/([^/]+)\/status$/);
  if (eqStatusMatch && (method === "PATCH" || method === "PUT")) {
    const id = decodeURIComponent(eqStatusMatch[1]);
    const target = (db.equipment || []).find((x) => String(x.id) === id);
    if (!target) fail(config, 404, "Không tìm thấy thiết bị y tế.");
    const nextStatus = body.status || (target.status === "Active" ? "Maintenance" : "Active");
    target.status = nextStatus;
    target.maintenanceLogs ||= [];
    target.maintenanceLogs.unshift({
      id: uid(),
      at: new Date().toISOString(),
      technician: actorName,
      summary:
        nextStatus === "Maintenance"
          ? "Chuyển trạng thái sang Đang bảo trì"
          : "Hoàn tất bảo trì, đưa lại vào hoạt động",
      status: nextStatus,
    });
    db.auditLogs.unshift({
      id: uid(),
      userName: actorName,
      action: "EQUIPMENT_MAINTENANCE",
      at: new Date().toISOString(),
      reason: `Đổi trạng thái ${target.code} sang ${nextStatus === "Active" ? "Đang hoạt động" : "Đang bảo trì"}`,
    });
    writeDb(db);
    return ok(config, target, "Đã cập nhật trạng thái thiết bị.");
  }

  const eqLogMatch = path.match(/^\/equipment\/([^/]+)\/maintenance-logs$/);
  if (eqLogMatch && method === "POST") {
    const id = decodeURIComponent(eqLogMatch[1]);
    const target = (db.equipment || []).find((x) => String(x.id) === id);
    if (!target) fail(config, 404, "Không tìm thấy thiết bị y tế.");
    const summary = String(body.summary || "").trim();
    const technician = String(body.technician || "").trim();
    if (!summary || !technician) fail(config, 422, "Vui lòng nhập kỹ thuật viên và nội dung bảo trì.");
    target.status = body.status || target.status;
    target.lastMaintenance = today();
    if (body.nextMaintenance) target.nextMaintenance = body.nextMaintenance;
    target.maintenanceLogs ||= [];
    const logItem = {
      id: uid(),
      at: new Date().toISOString(),
      technician,
      summary,
      status: target.status,
    };
    target.maintenanceLogs.unshift(logItem);
    db.auditLogs.unshift({
      id: uid(),
      userName: actorName,
      action: "EQUIPMENT_MAINTENANCE",
      at: new Date().toISOString(),
      reason: `Bảo trì ${target.code}: ${summary}`,
    });
    writeDb(db);
    return ok(config, logItem, "Đã ghi nhận nhật ký bảo trì.", 201);
  }

  const eqItemMatch = path.match(/^\/equipment\/([^/]+)$/);
  if (eqItemMatch && method === "PUT") {
    const id = decodeURIComponent(eqItemMatch[1]);
    const idx = (db.equipment || []).findIndex((x) => String(x.id) === id);
    if (idx < 0) fail(config, 404, "Không tìm thấy thiết bị y tế.");
    const eqCode = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const room = String(body.room || "").trim();
    if (!eqCode || !name || !body.category || !room) {
      fail(config, 422, "Vui lòng điền đầy đủ Mã thiết bị, Tên, Phân loại và Phòng trang bị.");
    }
    if (db.equipment.some((x) => String(x.id) !== id && x.code.toUpperCase() === eqCode)) {
      fail(config, 409, "Mã thiết bị đã tồn tại trong hệ thống.");
    }
    const updated = {
      ...db.equipment[idx],
      code: eqCode,
      name,
      category: body.category,
      manufacturer: String(body.manufacturer || "").trim(),
      room,
      status: body.status || "Active",
      lastMaintenance: body.lastMaintenance || db.equipment[idx].lastMaintenance || today(),
      nextMaintenance: body.nextMaintenance || db.equipment[idx].nextMaintenance || dateAfter(90),
      notes: String(body.notes || "").trim(),
    };
    db.equipment[idx] = updated;
    db.auditLogs.unshift({
      id: uid(),
      userName: actorName,
      action: "EQUIPMENT_UPDATED",
      at: new Date().toISOString(),
      reason: `${eqCode} · ${name} (${updated.status})`,
    });
    writeDb(db);
    return ok(config, updated, "Đã cập nhật thiết bị y tế.");
  }

  if (eqItemMatch && method === "DELETE") {
    const id = decodeURIComponent(eqItemMatch[1]);
    const target = (db.equipment || []).find((x) => String(x.id) === id);
    if (!target) fail(config, 404, "Không tìm thấy thiết bị y tế.");
    db.equipment = db.equipment.filter((x) => String(x.id) !== id);
    db.auditLogs.unshift({
      id: uid(),
      userName: actorName,
      action: "EQUIPMENT_DELETED",
      at: new Date().toISOString(),
      reason: `Xóa thiết bị ${target.code} · ${target.name}`,
    });
    writeDb(db);
    return ok(config, null, `Đã xóa thiết bị ${target.code}.`);
  }

  // ===================== 11. DASHBOARD STATS (/api/v1/dashboard/stats) =====================
  if (method === "GET" && path === "/dashboard/stats") {
    const eq = db.equipment || [];
    const todayStr = today();
    const todayAppts = db.appointments.filter((a) => {
      const s = db.schedules.find((x) => x.id === a.scheduleId);
      return s?.workDate === todayStr;
    });
    return ok(config, {
      totalEquipment: eq.length,
      activeEquipment: eq.filter((e) => e.status === "Active").length,
      maintenanceEquipment: eq.filter((e) => e.status === "Maintenance").length,
      activeRooms: db.rooms.filter((r) => r.isActive !== false).length,
      totalRooms: db.rooms.length,
      todayAppointments: todayAppts.length,
      pendingAppointments: todayAppts.filter((a) => a.status === "pending").length,
    });
  }

  fail(config, 404, `Không tìm thấy endpoint API: ${method} ${rawUrl}`);
}

export default mockApiAdapter;

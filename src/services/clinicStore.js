// Local adapter for UI development. Never use this data as an authorization source.
export const DEMO_MODE = import.meta.env?.VITE_DEMO_MODE !== "false";
export const DEMO_STORAGE_KEY = "medicare_clinic_demo_v1";
export const DEMO_SCHEMA_VERSION = 2;

export const clinicDate = (value = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));

export const today = () => clinicDate();

export const dateAfter = (days) => {
  const d = new Date(`${today()}T12:00:00+07:00`);
  return clinicDate(new Date(d.getTime() + days * 86400000));
};

export const isoAt = (daysOffset = 0, hour = 9, minute = 0) => {
  const dateStr = dateAfter(daysOffset);
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return new Date(`${dateStr}T${hh}:${mm}:00+07:00`).toISOString();
};

export const money = (n) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    Number(n) || 0,
  );

export const dateVN = (s) =>
  s ? new Date(`${s.slice(0, 10)}T12:00:00`).toLocaleDateString("vi-VN") : "—";

export const weekdayVN = (s) => {
  if (!s) return "";
  const day = new Date(`${s.slice(0, 10)}T12:00:00`).getDay();
  return ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][day];
};

export const roleOf = (user) => {
  const r = user?.role || user?.roles?.[0];
  return String(
    typeof r === "object" ? r?.code || r?.authority || r?.name : r || "PATIENT",
  ).replace("ROLE_", "");
};

export const homeFor = (user) =>
  (user?.isDemo
    ? {
        PATIENT: "/my-appointments",
        DOCTOR: "/consultations",
        STAFF: "/appointments",
        ADMIN: "/admin",
      }
    : {
        PATIENT: "/profiles",
        DOCTOR: "/settings",
        STAFF: "/catalog/services",
        ADMIN: "/admin",
      })[roleOf(user)] || "/";

export const uid = () => crypto.randomUUID();

export const code = (prefix) =>
  `${prefix}-${today().replaceAll("-", "").slice(2)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

export function initialEquipment() {
  return [
    {
      id: "eq1",
      code: "USG-001",
      name: "Máy siêu âm màu 4D Toshiba Aplio",
      category: "Chẩn đoán hình ảnh",
      room: "P.201",
      manufacturer: "Canon / Toshiba Medical",
      status: "Active",
      lastMaintenance: dateAfter(-25),
      nextMaintenance: dateAfter(65),
      notes: "Siêu âm tổng quát, sản phụ khoa và mạch máu độ phân giải cao.",
      maintenanceLogs: [
        {
          id: "ml1",
          at: isoAt(-25, 14, 0),
          technician: "KS. Trần Minh Quân",
          summary: "Kiểm định đầu dò định kỳ quý",
          status: "Active",
        },
      ],
    },
    {
      id: "eq2",
      code: "XRA-002",
      name: "Máy X-quang kỹ thuật số DR",
      category: "Chẩn đoán hình ảnh",
      room: "P.401",
      manufacturer: "Siemens Healthineers",
      status: "Active",
      lastMaintenance: dateAfter(-40),
      nextMaintenance: dateAfter(50),
      notes: "Chụp X-quang phổi, cơ xương khớp liều tia thấp.",
      maintenanceLogs: [
        {
          id: "ml2",
          at: isoAt(-40, 10, 30),
          technician: "KS. Nguyễn Văn Khánh",
          summary: "Hiệu chuẩn tấm thu nhận ảnh kỹ thuật số",
          status: "Active",
        },
      ],
    },
    {
      id: "eq3",
      code: "CTS-003",
      name: "Máy CT Scanner 128 lát cắt",
      category: "Chẩn đoán hình ảnh",
      room: "P.302",
      manufacturer: "GE Healthcare",
      status: "Maintenance",
      lastMaintenance: dateAfter(-95),
      nextMaintenance: dateAfter(5),
      notes: "Đang bảo dưỡng hệ thống làm mát bóng phát tia định kỳ.",
      maintenanceLogs: [
        {
          id: "ml3",
          at: isoAt(-2, 8, 30),
          technician: "KS. Trần Minh Quân",
          summary: "Tạm dừng kiểm tra cảm biến nhiệt và thay dầu làm mát",
          status: "Maintenance",
        },
      ],
    },
    {
      id: "eq4",
      code: "MRI-004",
      name: "Máy cộng hưởng từ MRI 3.0 Tesla",
      category: "Chẩn đoán hình ảnh",
      room: "P.401",
      manufacturer: "Philips Healthcare",
      status: "Active",
      lastMaintenance: dateAfter(-15),
      nextMaintenance: dateAfter(75),
      notes: "Chụp cộng hưởng từ sọ não, cột sống, khớp không bức xạ.",
      maintenanceLogs: [
        {
          id: "ml4",
          at: isoAt(-15, 16, 0),
          technician: "KS. Lê Hữu Tín",
          summary: "Kiểm tra mức khí Helium và hiệu chuẩn từ trường",
          status: "Active",
        },
      ],
    },
    {
      id: "eq5",
      code: "MON-005",
      name: "Monitor theo dõi bệnh nhân 7 thông số",
      category: "Theo dõi bệnh nhân",
      room: "P.201",
      manufacturer: "Mindray",
      status: "Active",
      lastMaintenance: dateAfter(-30),
      nextMaintenance: dateAfter(60),
      notes: "Theo dõi SpO2, ECG, huyết áp không xâm lấn, nhịp thở.",
      maintenanceLogs: [],
    },
    {
      id: "eq6",
      code: "ECG-006",
      name: "Máy điện tim 12 chuyển đạo",
      category: "Tim mạch",
      room: "P.302",
      manufacturer: "Nihon Kohden",
      status: "Active",
      lastMaintenance: dateAfter(-10),
      nextMaintenance: dateAfter(80),
      notes: "Đo và phân tích điện tâm đồ tự động cho khoa Tim mạch.",
      maintenanceLogs: [],
    },
    {
      id: "eq7",
      code: "END-007",
      name: "Hệ thống nội soi Tai Mũi Họng HD",
      category: "Chẩn đoán hình ảnh",
      room: "P.301",
      manufacturer: "Olympus Medical",
      status: "Active",
      lastMaintenance: dateAfter(-18),
      nextMaintenance: dateAfter(72),
      notes: "Ống soi mềm và cứng độ phân giải Full HD kèm nguồn sáng LED.",
      maintenanceLogs: [],
    },
    {
      id: "eq8",
      code: "OPT-008",
      name: "Máy đo khúc xạ & chụp đáy mắt OCT",
      category: "Nhãn khoa",
      room: "P.402",
      manufacturer: "Carl Zeiss Meditec",
      status: "Active",
      lastMaintenance: dateAfter(-22),
      nextMaintenance: dateAfter(68),
      notes: "Đo khúc xạ tự động và chụp cắt lớp võng mạc không giãn đồng tử.",
      maintenanceLogs: [],
    },
    {
      id: "eq9",
      code: "AED-009",
      name: "Máy phá rung tim tự động AED",
      category: "Tim mạch",
      room: "P.302",
      manufacturer: "ZOLL Medical",
      status: "Maintenance",
      lastMaintenance: dateAfter(-85),
      nextMaintenance: dateAfter(3),
      notes: "Chờ thay bản điện cực và kiểm tra pin dự phòng.",
      maintenanceLogs: [
        {
          id: "ml9",
          at: isoAt(-1, 11, 0),
          technician: "KS. Nguyễn Văn Khánh",
          summary: "Cảnh báo pin dưới 20%, đang đặt linh kiện thay thế",
          status: "Maintenance",
        },
      ],
    },
    {
      id: "eq10",
      code: "BIO-010",
      name: "Máy phân tích sinh hóa tự động",
      category: "Xét nghiệm",
      room: "P.201",
      manufacturer: "Roche Diagnostics",
      status: "Active",
      lastMaintenance: dateAfter(-12),
      nextMaintenance: dateAfter(45),
      notes: "Xét nghiệm công thức máu, đường huyết, mỡ máu, men gan trong 30 phút.",
      maintenanceLogs: [],
    },
  ];
}

export function initialClinic({ rich = false } = {}) {
  const baseSpecialties = [
    {
      id: "sp1",
      name: "Nội tổng quát",
      description: "Khám và chăm sóc sức khỏe toàn diện, tầm soát bệnh mạn tính.",
      isActive: true,
    },
    {
      id: "sp2",
      name: "Nhi khoa",
      description: "Chăm sóc sức khỏe trẻ sơ sinh, trẻ nhỏ và tư vấn dinh dưỡng.",
      isActive: true,
    },
    {
      id: "sp3",
      name: "Tai Mũi Họng",
      description: "Nội soi, chẩn đoán và điều trị chuyên sâu bệnh lý Tai Mũi Họng.",
      isActive: true,
    },
  ];

  const extraSpecialties = rich
    ? [
        {
          id: "sp4",
          name: "Tim mạch",
          description: "Tầm soát huyết áp, siêu âm tim, điện tâm đồ và điều trị tim mạch.",
          isActive: true,
        },
        {
          id: "sp5",
          name: "Cơ – Xương – Khớp",
          description: "Điều trị thoái hóa khớp, cột sống và phục hồi chức năng vận động.",
          isActive: true,
        },
        {
          id: "sp6",
          name: "Nhãn khoa",
          description: "Đo khúc xạ, khám đáy mắt OCT và điều trị bệnh lý về mắt.",
          isActive: true,
        },
      ]
    : [];

  const baseRooms = [
    {
      id: "r1",
      name: "P.201",
      location: "Tầng 2 · Khu A",
      specialtyId: "sp1",
      isActive: true,
    },
    {
      id: "r2",
      name: "P.202",
      location: "Tầng 2 · Khu A",
      specialtyId: "sp2",
      isActive: true,
    },
    {
      id: "r3",
      name: "P.301",
      location: "Tầng 3 · Khu B",
      specialtyId: "sp3",
      isActive: true,
    },
  ];

  const extraRooms = rich
    ? [
        {
          id: "r4",
          name: "P.302",
          location: "Tầng 3 · Khu B",
          specialtyId: "sp4",
          isActive: true,
        },
        {
          id: "r5",
          name: "P.401",
          location: "Tầng 4 · Khu C",
          specialtyId: "sp5",
          isActive: true,
        },
        {
          id: "r6",
          name: "P.402",
          location: "Tầng 4 · Khu C",
          specialtyId: "sp6",
          isActive: true,
        },
      ]
    : [];

  const baseDoctors = [
    {
      id: "d1",
      userId: "demo-doctor",
      name: "BS. Nguyễn Minh Anh",
      specialtyId: "sp1",
      qualification: "Bác sĩ chuyên khoa II",
      experience: 12,
      consultationFee: 250000,
      description: "Thăm khám nội khoa tổng quát, quản lý tăng huyết áp, đái tháo đường và bệnh mạn tính.",
      isActive: true,
    },
    {
      id: "d2",
      userId: rich ? "u-d2" : undefined,
      name: "BS. Trần Thu Hà",
      specialtyId: "sp2",
      qualification: "Thạc sĩ · Bác sĩ",
      experience: 9,
      consultationFee: 300000,
      description: "Tư vấn dinh dưỡng, hô hấp nhi và theo dõi phát triển toàn diện cho trẻ em.",
      isActive: true,
    },
    {
      id: "d3",
      userId: rich ? "u-d3" : undefined,
      name: "BS. Lê Hoàng Nam",
      specialtyId: "sp3",
      qualification: "Bác sĩ chuyên khoa I",
      experience: 10,
      consultationFee: 350000,
      description: "Nội soi chẩn đoán, điều trị viêm xoang, viêm mũi dị ứng và bệnh lý Tai Mũi Họng.",
      isActive: true,
    },
  ];

  const extraDoctors = rich
    ? [
        {
          id: "d4",
          userId: "u-d4",
          name: "PGS.TS. Phạm Quốc Việt",
          specialtyId: "sp4",
          qualification: "Phó Giáo sư · Tiến sĩ",
          experience: 18,
          consultationFee: 450000,
          description: "Chuyên gia đầu ngành tim mạch can thiệp, rối loạn nhịp tim và siêu âm tim.",
          isActive: true,
        },
        {
          id: "d5",
          userId: "u-d5",
          name: "BS.CKII Võ Thanh Tùng",
          specialtyId: "sp5",
          qualification: "Bác sĩ chuyên khoa II",
          experience: 14,
          consultationFee: 380000,
          description: "Chẩn đoán và điều trị chấn thương thể thao, thoát vị đĩa đệm và thoái hóa khớp.",
          isActive: true,
        },
        {
          id: "d6",
          userId: "u-d6",
          name: "ThS.BS. Đặng Ngọc Mai",
          specialtyId: "sp6",
          qualification: "Thạc sĩ · Bác sĩ",
          experience: 8,
          consultationFee: 300000,
          description: "Khám khúc xạ học đường, điều trị khô mắt và tầm soát đục thủy tinh thể.",
          isActive: true,
        },
      ]
    : [];

  const baseServices = [
    {
      id: "sv1",
      name: "Khám nội tổng quát",
      specialtyId: "sp1",
      price: 250000,
      estimatedDurationMin: 20,
      description: "Khám lâm sàng toàn thân, đo sinh hiệu và tư vấn tầm soát sức khỏe.",
      isActive: true,
    },
    {
      id: "sv2",
      name: "Khám nhi khoa",
      specialtyId: "sp2",
      price: 300000,
      estimatedDurationMin: 25,
      description: "Thăm khám nhi tổng quát, tư vấn tiêm chủng và dinh dưỡng theo độ tuổi.",
      isActive: true,
    },
    {
      id: "sv3",
      name: "Khám & nội soi Tai Mũi Họng",
      specialtyId: "sp3",
      price: 350000,
      estimatedDurationMin: 25,
      description: "Thăm khám chuyên khoa kèm nội soi ống mềm độ phân giải cao.",
      isActive: true,
    },
  ];

  const extraServices = rich
    ? [
        {
          id: "sv4",
          name: "Khám tim mạch & đo điện tim ECG",
          specialtyId: "sp4",
          price: 450000,
          estimatedDurationMin: 30,
          description: "Khám chuyên sâu tim mạch kèm điện tâm đồ 12 chuyển đạo đọc kết quả ngay.",
          isActive: true,
        },
        {
          id: "sv5",
          name: "Khám Cơ – Xương – Khớp chuyên sâu",
          specialtyId: "sp5",
          price: 380000,
          estimatedDurationMin: 30,
          description: "Đánh giá chức năng vận động, khớp gối, cột sống và tư vấn vật lý trị liệu.",
          isActive: true,
        },
        {
          id: "sv6",
          name: "Khám mắt & đo khúc xạ tự động",
          specialtyId: "sp6",
          price: 300000,
          estimatedDurationMin: 20,
          description: "Đo thị lực, kiểm tra nhãn áp và soi đáy mắt bằng máy OCT thế hệ mới.",
          isActive: true,
        },
        {
          id: "sv7",
          name: "Siêu âm tim Doppler màu",
          specialtyId: "sp4",
          price: 550000,
          estimatedDurationMin: 30,
          description: "Đánh giá cấu trúc van tim, chức năng co bóp và dòng chảy mạch máu tim.",
          isActive: true,
        },
        {
          id: "sv8",
          name: "Gói tầm soát sức khỏe định kỳ",
          specialtyId: "sp1",
          price: 650000,
          estimatedDurationMin: 45,
          description: "Khám nội tổng quát, xét nghiệm sinh hóa cơ bản và siêu âm ổ bụng.",
          isActive: true,
        },
      ]
    : [];

  const doctorCount = rich ? 6 : 3;
  const upcomingSchedules = Array.from({ length: 7 }, (_, i) =>
    Array.from({ length: doctorCount }, (_, idx) => {
      const n = idx + 1;
      const list = [
        {
          id: `sc${i}-${n}`,
          doctorId: `d${n}`,
          roomId: `r${n}`,
          timeSlotId: "t1",
          workDate: dateAfter(i),
          maxPatients: 15,
          status: "available",
        },
      ];
      if (rich) {
        list.push({
          id: `sc${i}-${n}-pm`,
          doctorId: `d${n}`,
          roomId: `r${n}`,
          timeSlotId: "t2",
          workDate: dateAfter(i),
          maxPatients: 12,
          status: i === 2 && n === 5 ? "off" : "available",
        });
        if (n <= 2 && i < 5) {
          list.push({
            id: `sc${i}-${n}-ev`,
            doctorId: `d${n}`,
            roomId: `r${n}`,
            timeSlotId: "t3",
            workDate: dateAfter(i),
            maxPatients: 8,
            status: "available",
          });
        }
      }
      return list;
    }).flat(),
  ).flat();

  const pastSchedules = rich
    ? [1, 2, 3, 4, 5].flatMap((daysAgo) =>
        [1, 2, 3, 4, 5, 6].map((n) => ({
          id: `sc-past-${daysAgo}-${n}`,
          doctorId: `d${n}`,
          roomId: `r${n}`,
          timeSlotId: "t1",
          workDate: dateAfter(-daysAgo),
          maxPatients: 15,
          status: "available",
        })),
      )
    : [];

  const basePatients = [
    {
      id: "p1",
      userId: "demo-patient",
      name: "Nguyễn Hoàng An",
      phone: "0901234567",
      dateOfBirth: "1995-04-12",
      gender: "Nam",
      relationship: "Bản thân",
      identityNumber: "079095012345",
      insuranceNumber: "DN4790950123456",
      address: "268 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh",
      medicalHistory: "Dị ứng penicillin",
    },
    {
      id: "p2",
      userId: "demo-patient",
      name: "Nguyễn Minh Khang",
      phone: "0901234567",
      dateOfBirth: "2020-06-18",
      gender: "Nam",
      relationship: "Con",
      identityNumber: "",
      insuranceNumber: "TE1792020618001",
      address: "268 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh",
      medicalHistory: "Chưa ghi nhận dị ứng thuốc",
    },
  ];

  const extraPatients = rich
    ? [
        {
          id: "p3",
          userId: null,
          name: "Trần Thị Minh Châu",
          phone: "0912345678",
          dateOfBirth: "1988-09-24",
          gender: "Nữ",
          relationship: "Khách tại quầy",
          identityNumber: "079188045678",
          insuranceNumber: "GD4791880456789",
          address: "Quận 3, TP. Hồ Chí Minh",
          medicalHistory: "Viêm dạ dày nhẹ",
        },
        {
          id: "p4",
          userId: null,
          name: "Lê Đức Thịnh",
          phone: "0923456789",
          dateOfBirth: "1976-11-05",
          gender: "Nam",
          relationship: "Khách tại quầy",
          identityNumber: "079076098765",
          insuranceNumber: "DN4790760987654",
          address: "Quận Bình Thạnh, TP. Hồ Chí Minh",
          medicalHistory: "Tăng huyết áp độ I, đang duy trì Amlodipine 5mg",
        },
        {
          id: "p5",
          userId: null,
          name: "Phạm Gia Huy",
          phone: "0934567890",
          dateOfBirth: "1992-02-14",
          gender: "Nam",
          relationship: "Khách tại quầy",
          identityNumber: "079092033445",
          insuranceNumber: "",
          address: "TP. Thủ Đức, TP. Hồ Chí Minh",
          medicalHistory: "Đau khớp gối sau chơi thể thao",
        },
        {
          id: "p6",
          userId: null,
          name: "Hoàng Mỹ Linh",
          phone: "0945678901",
          dateOfBirth: "2001-07-30",
          gender: "Nữ",
          relationship: "Khách tại quầy",
          identityNumber: "079201077889",
          insuranceNumber: "SV4792010778890",
          address: "Quận Phú Nhuận, TP. Hồ Chí Minh",
          medicalHistory: "Cận thị 2.5 độ hai mắt",
        },
      ]
    : [];

  const baseAppointments = [
    {
      id: "a1",
      appointmentCode: rich ? `APT-${today().replaceAll("-", "").slice(2)}-1001` : code("APT"),
      patientId: "p1",
      scheduleId: "sc0-1",
      serviceId: "sv1",
      status: "pending",
      queueNumber: 1,
      note: "Khám sức khỏe định kỳ, mệt nhẹ buổi sáng",
      logs: [
        {
          status: "pending",
          at: isoAt(0, 7, 45),
          note: "Bệnh nhân đặt lịch trực tuyến",
          actor: "Nguyễn Hoàng An",
        },
      ],
    },
    {
      id: "a2",
      appointmentCode: rich ? `APT-${today().replaceAll("-", "").slice(2)}-1002` : code("APT"),
      patientId: "p2",
      scheduleId: "sc0-2",
      serviceId: "sv2",
      status: "confirmed",
      queueNumber: 1,
      note: "Tái khám dinh dưỡng và kiểm tra hô hấp",
      logs: [
        {
          status: "pending",
          at: isoAt(-1, 16, 20),
          note: "Tạo lịch hẹn",
          actor: "Nguyễn Hoàng An",
        },
        {
          status: "confirmed",
          at: isoAt(0, 8, 5),
          note: "Lễ tân xác nhận tiếp nhận",
          actor: "Lễ tân MediCare",
        },
      ],
    },
  ];

  const extraAppointments = rich
    ? [
        {
          id: "a3",
          appointmentCode: `APT-${today().replaceAll("-", "").slice(2)}-1003`,
          patientId: "p3",
          scheduleId: "sc0-1",
          serviceId: "sv1",
          status: "confirmed",
          queueNumber: 2,
          note: "Đau đầu nhẹ, kiểm tra huyết áp và công thức máu",
          logs: [
            {
              status: "pending",
              at: isoAt(0, 8, 0),
              note: "Đăng ký khám tại quầy",
              actor: "Lễ tân MediCare",
            },
            {
              status: "confirmed",
              at: isoAt(0, 8, 12),
              note: "Đã thu phí và chuyển phòng khám P.201",
              actor: "Lễ tân MediCare",
            },
          ],
        },
        {
          id: "a4",
          appointmentCode: `APT-${today().replaceAll("-", "").slice(2)}-1004`,
          patientId: "p4",
          scheduleId: "sc0-4",
          serviceId: "sv4",
          status: "completed",
          queueNumber: 1,
          note: "Tái khám tim mạch, đo điện tâm đồ định kỳ",
          medicalRecord: {
            vitals: {
              bloodPressure: "128/82 mmHg",
              heartRate: "74 bpm",
              temperature: "36.6 °C",
              weight: "69 kg",
            },
            diagnosis: "Tăng huyết áp vô căn đang kiểm soát ổn định (I10)",
            prescription: [
              { name: "Amlodipine 5mg", dosage: "1 viên/ngày uống sáng sau ăn", quantity: "30 viên" },
              { name: "Atorvastatin 10mg", dosage: "1 viên/ngày uống tối", quantity: "30 viên" },
            ],
            advice: "Giảm muối dưới 5g/ngày, đi bộ 30 phút mỗi ngày, đo huyết áp tại nhà sáng/tối.",
            followUpDate: dateAfter(30),
            completedAt: isoAt(0, 9, 25),
            doctorName: "PGS.TS. Phạm Quốc Việt",
          },
          logs: [
            { status: "pending", at: isoAt(-1, 14, 10), note: "Đặt lịch khám", actor: "Lễ tân MediCare" },
            { status: "confirmed", at: isoAt(0, 8, 15), note: "Xác nhận tiếp nhận", actor: "Lễ tân MediCare" },
            { status: "completed", at: isoAt(0, 9, 25), note: "Hoàn tất khám, kê đơn tái khám sau 30 ngày", actor: "PGS.TS. Phạm Quốc Việt" },
          ],
        },
        {
          id: "a5",
          appointmentCode: `APT-${today().replaceAll("-", "").slice(2)}-1005`,
          patientId: "p5",
          scheduleId: "sc0-5",
          serviceId: "sv5",
          status: "pending",
          queueNumber: 1,
          note: "Đau gối phải khi leo cầu thang 1 tuần nay",
          logs: [
            { status: "pending", at: isoAt(0, 9, 10), note: "Đặt lịch khám chuyên khoa", actor: "Lễ tân MediCare" },
          ],
        },
        {
          id: "a6",
          appointmentCode: `APT-${dateAfter(-2).replaceAll("-", "").slice(2)}-0901`,
          patientId: "p1",
          scheduleId: "sc-past-2-1",
          serviceId: "sv8",
          status: "completed",
          queueNumber: 1,
          note: "Khám tầm soát sức khỏe tổng quát định kỳ",
          medicalRecord: {
            vitals: {
              bloodPressure: "118/76 mmHg",
              heartRate: "70 bpm",
              temperature: "36.5 °C",
              weight: "66 kg",
            },
            diagnosis: "Sức khỏe ổn định, thiếu vitamin D nhẹ",
            prescription: [
              { name: "Vitamin D3 1000 IU", dosage: "1 viên/ngày sau ăn sáng", quantity: "30 viên" },
              { name: "Omega-3 Fish Oil", dosage: "1 viên/ngày sau ăn trưa", quantity: "30 viên" },
            ],
            advice: "Ngủ đủ 7–8 tiếng, bổ sung rau xanh và tái khám kiểm tra định kỳ sau 6 tháng.",
            followUpDate: dateAfter(180),
            completedAt: isoAt(-2, 10, 15),
            doctorName: "BS. Nguyễn Minh Anh",
          },
          logs: [
            { status: "pending", at: isoAt(-3, 15, 0), note: "Tạo lịch hẹn", actor: "Nguyễn Hoàng An" },
            { status: "confirmed", at: isoAt(-2, 8, 10), note: "Lễ tân xác nhận", actor: "Lễ tân MediCare" },
            { status: "completed", at: isoAt(-2, 10, 15), note: "Hoàn tất khám & trả kết quả", actor: "BS. Nguyễn Minh Anh" },
          ],
        },
        {
          id: "a7",
          appointmentCode: `APT-${dateAfter(-1).replaceAll("-", "").slice(2)}-0952`,
          patientId: "p6",
          scheduleId: "sc-past-1-6",
          serviceId: "sv6",
          status: "completed",
          queueNumber: 1,
          note: "Mỏi mắt, khô mắt khi làm việc máy tính nhiều",
          medicalRecord: {
            vitals: {
              bloodPressure: "112/70 mmHg",
              heartRate: "72 bpm",
              temperature: "36.5 °C",
              weight: "51 kg",
            },
            diagnosis: "Hội chứng khô mắt do điều tiết màn hình, cận thị ổn định 2.5D",
            prescription: [
              { name: "Nước mắt nhân tạo Systane Ultra", dosage: "Nhỏ 1–2 giọt/lần, 4 lần/ngày", quantity: "1 lọ" },
            ],
            advice: "Áp dụng quy tắc 20-20-20 khi dùng máy tính, hạn chế đọc điện thoại trong tối.",
            followUpDate: dateAfter(60),
            completedAt: isoAt(-1, 10, 40),
            doctorName: "ThS.BS. Đặng Ngọc Mai",
          },
          logs: [
            { status: "pending", at: isoAt(-2, 18, 0), note: "Đặt lịch khám", actor: "Lễ tân MediCare" },
            { status: "confirmed", at: isoAt(-1, 8, 30), note: "Lễ tân xác nhận", actor: "Lễ tân MediCare" },
            { status: "completed", at: isoAt(-1, 10, 40), note: "Hoàn tất khám mắt", actor: "ThS.BS. Đặng Ngọc Mai" },
          ],
        },
        {
          id: "a8",
          appointmentCode: `APT-${dateAfter(-1).replaceAll("-", "").slice(2)}-0953`,
          patientId: "p3",
          scheduleId: "sc-past-1-3",
          serviceId: "sv3",
          status: "completed",
          queueNumber: 1,
          note: "Đau rát họng, nghẹt mũi kéo dài 4 ngày",
          medicalRecord: {
            vitals: {
              bloodPressure: "120/78 mmHg",
              heartRate: "78 bpm",
              temperature: "37.2 °C",
              weight: "55 kg",
            },
            diagnosis: "Viêm mũi họng cấp không biến chứng (J00)",
            prescription: [
              { name: "Xịt mũi nước biển sâu Sterimar", dosage: "Xịt 2 nhát/bên mũi, 3 lần/ngày", quantity: "1 chai" },
              { name: "Loratadine 10mg", dosage: "1 viên uống tối trước ngủ", quantity: "7 viên" },
            ],
            advice: "Súc họng nước muối ấm sáng tối, uống nhiều nước ấm, giữ ấm cổ.",
            followUpDate: dateAfter(7),
            completedAt: isoAt(-1, 11, 5),
            doctorName: "BS. Lê Hoàng Nam",
          },
          logs: [
            { status: "pending", at: isoAt(-1, 8, 20), note: "Đăng ký khám tại quầy", actor: "Lễ tân MediCare" },
            { status: "confirmed", at: isoAt(-1, 8, 25), note: "Xác nhận tiếp nhận", actor: "Lễ tân MediCare" },
            { status: "completed", at: isoAt(-1, 11, 5), note: "Hoàn tất nội soi & kê đơn", actor: "BS. Lê Hoàng Nam" },
          ],
        },
        {
          id: "a9",
          appointmentCode: `APT-${dateAfter(-3).replaceAll("-", "").slice(2)}-0840`,
          patientId: "p4",
          scheduleId: "sc-past-3-4",
          serviceId: "sv7",
          status: "completed",
          queueNumber: 1,
          note: "Siêu âm tim Doppler màu kiểm tra van tim",
          medicalRecord: {
            vitals: {
              bloodPressure: "130/84 mmHg",
              heartRate: "75 bpm",
              temperature: "36.6 °C",
              weight: "69 kg",
            },
            diagnosis: "Hở van hai lá nhẹ sinh lý, chức năng tâm thu EF 64% bình thường",
            prescription: [],
            advice: "Tiếp tục duy trì thuốc huyết áp và tái khám theo hẹn.",
            followUpDate: dateAfter(90),
            completedAt: isoAt(-3, 9, 50),
            doctorName: "PGS.TS. Phạm Quốc Việt",
          },
          logs: [
            { status: "confirmed", at: isoAt(-3, 8, 0), note: "Xác nhận tiếp nhận", actor: "Lễ tân MediCare" },
            { status: "completed", at: isoAt(-3, 9, 50), note: "Hoàn tất siêu âm tim", actor: "PGS.TS. Phạm Quốc Việt" },
          ],
        },
        {
          id: "a10",
          appointmentCode: `APT-${dateAfter(-4).replaceAll("-", "").slice(2)}-0811`,
          patientId: "p2",
          scheduleId: "sc-past-4-2",
          serviceId: "sv2",
          status: "completed",
          queueNumber: 1,
          note: "Bé ho nhẹ về đêm, kiểm tra phổi",
          medicalRecord: {
            vitals: {
              bloodPressure: "—",
              heartRate: "96 bpm",
              temperature: "36.8 °C",
              weight: "19 kg",
            },
            diagnosis: "Viêm đường hô hấp trên nhẹ, phổi trong",
            prescription: [
              { name: "Siro thảo dược Prospan", dosage: "5ml/lần, uống 2 lần/ngày", quantity: "1 chai" },
            ],
            advice: "Giữ ấm ngực cổ, vệ sinh mũi bằng nước muối sinh lý.",
            followUpDate: dateAfter(10),
            completedAt: isoAt(-4, 10, 10),
            doctorName: "BS. Trần Thu Hà",
          },
          logs: [
            { status: "confirmed", at: isoAt(-4, 8, 30), note: "Xác nhận tiếp nhận", actor: "Lễ tân MediCare" },
            { status: "completed", at: isoAt(-4, 10, 10), note: "Hoàn tất khám nhi", actor: "BS. Trần Thu Hà" },
          ],
        },
        {
          id: "a11",
          appointmentCode: `APT-${dateAfter(-5).replaceAll("-", "").slice(2)}-0790`,
          patientId: "p6",
          scheduleId: "sc-past-5-5",
          serviceId: "sv5",
          status: "cancelled",
          queueNumber: 1,
          note: "Bệnh nhân bận công tác đột xuất",
          logs: [
            { status: "pending", at: isoAt(-6, 10, 0), note: "Đặt lịch khám", actor: "Lễ tân MediCare" },
            { status: "cancelled", at: isoAt(-5, 7, 30), note: "Khách yêu cầu hủy và hoàn phí", actor: "Lễ tân MediCare" },
          ],
        },
      ]
    : [];

  const payments = rich
    ? [
        {
          id: "pay1",
          invoiceCode: `HD-${today().replaceAll("-", "").slice(2)}-001`,
          appointmentId: "a3",
          amount: 250000,
          method: "CASH",
          status: "paid",
          paidAt: isoAt(0, 8, 12),
          createdAt: isoAt(0, 8, 12),
        },
        {
          id: "pay2",
          invoiceCode: `HD-${today().replaceAll("-", "").slice(2)}-002`,
          appointmentId: "a4",
          amount: 450000,
          method: "VNPAY",
          status: "paid",
          paidAt: isoAt(0, 8, 16),
          createdAt: isoAt(0, 8, 14),
        },
        {
          id: "pay3",
          invoiceCode: `HD-${today().replaceAll("-", "").slice(2)}-003`,
          appointmentId: "a5",
          amount: 380000,
          method: "MOMO",
          status: "pending",
          paidAt: null,
          createdAt: isoAt(0, 9, 12),
        },
        {
          id: "pay4",
          invoiceCode: `HD-${dateAfter(-1).replaceAll("-", "").slice(2)}-014`,
          appointmentId: "a7",
          amount: 300000,
          method: "MOMO",
          status: "paid",
          paidAt: isoAt(-1, 8, 35),
          createdAt: isoAt(-1, 8, 30),
        },
        {
          id: "pay5",
          invoiceCode: `HD-${dateAfter(-1).replaceAll("-", "").slice(2)}-015`,
          appointmentId: "a8",
          amount: 350000,
          method: "CASH",
          status: "paid",
          paidAt: isoAt(-1, 8, 25),
          createdAt: isoAt(-1, 8, 25),
        },
        {
          id: "pay6",
          invoiceCode: `HD-${dateAfter(-2).replaceAll("-", "").slice(2)}-009`,
          appointmentId: "a6",
          amount: 650000,
          method: "VNPAY",
          status: "paid",
          paidAt: isoAt(-2, 8, 15),
          createdAt: isoAt(-2, 8, 10),
        },
        {
          id: "pay7",
          invoiceCode: `HD-${dateAfter(-3).replaceAll("-", "").slice(2)}-005`,
          appointmentId: "a9",
          amount: 550000,
          method: "VNPAY",
          status: "paid",
          paidAt: isoAt(-3, 8, 5),
          createdAt: isoAt(-3, 8, 2),
        },
        {
          id: "pay8",
          invoiceCode: `HD-${dateAfter(-4).replaceAll("-", "").slice(2)}-003`,
          appointmentId: "a10",
          amount: 300000,
          method: "CASH",
          status: "paid",
          paidAt: isoAt(-4, 8, 35),
          createdAt: isoAt(-4, 8, 35),
        },
        {
          id: "pay9",
          invoiceCode: `HD-${dateAfter(-5).replaceAll("-", "").slice(2)}-001`,
          appointmentId: "a11",
          amount: 380000,
          method: "VNPAY",
          status: "refunded",
          paidAt: isoAt(-6, 10, 5),
          createdAt: isoAt(-6, 10, 0),
          refundReason: "Bệnh nhân hủy lịch trước 24 giờ do bận công tác",
          refundedAt: isoAt(-5, 8, 0),
        },
      ]
    : [];

  const categories = [
    { id: "c1", name: "Vật tư tiêu hao", parentId: "" },
    { id: "c2", name: "Bảo hộ y tế", parentId: "c1" },
    ...(rich ? [{ id: "c3", name: "Dung dịch sát khuẩn", parentId: "c1" }] : []),
  ];

  const suppliers = [
    {
      id: "sup1",
      name: "Công ty Y tế An Khang",
      phone: "02838220000",
      email: "contact@ankhang.example",
      address: "TP. Hồ Chí Minh",
      isActive: true,
    },
    ...(rich
      ? [
          {
            id: "sup2",
            name: "Thiết bị Y tế MedTech Việt Nam",
            phone: "02839112233",
            email: "sales@medtechvn.example",
            address: "Quận 7, TP. Hồ Chí Minh",
            isActive: true,
          },
        ]
      : []),
  ];

  const supplies = [
    {
      id: "s1",
      sku: "VT-GANG-M",
      name: "Găng tay y tế size M",
      categoryId: "c2",
      unit: "Đôi",
      minStockLevel: 50,
    },
    {
      id: "s2",
      sku: "VT-BONG",
      name: "Bông y tế vô trùng",
      categoryId: "c1",
      unit: "Gói",
      minStockLevel: 30,
    },
    {
      id: "s3",
      sku: "VT-KHAUTRANG",
      name: "Khẩu trang y tế",
      categoryId: "c2",
      unit: "Cái",
      minStockLevel: 100,
    },
    ...(rich
      ? [
          {
            id: "s4",
            sku: "VT-BOMTIEM-5",
            name: "Bơm tiêm vô trùng 5ml",
            categoryId: "c1",
            unit: "Cái",
            minStockLevel: 60,
          },
          {
            id: "s5",
            sku: "VT-CON-70",
            name: "Dung dịch sát khuẩn cồn 70°",
            categoryId: "c3",
            unit: "Chai",
            minStockLevel: 20,
          },
          {
            id: "s6",
            sku: "VT-BANGGAC",
            name: "Băng gạc vô trùng 10x10cm",
            categoryId: "c1",
            unit: "Hộp",
            minStockLevel: 25,
          },
        ]
      : []),
  ];

  const batches = [
    {
      id: "b1",
      supplyId: "s1",
      supplierId: "sup1",
      batchNumber: "LOT-GT-001",
      expirationDate: dateAfter(20),
      receivedAt: today(),
      initialQuantity: 100,
      remainingQuantity: 100,
      importPrice: 2500,
      status: "active",
    },
    {
      id: "b2",
      supplyId: "s1",
      supplierId: "sup1",
      batchNumber: "LOT-GT-002",
      expirationDate: dateAfter(180),
      receivedAt: today(),
      initialQuantity: 200,
      remainingQuantity: 200,
      importPrice: 2600,
      status: "active",
    },
    {
      id: "b3",
      supplyId: "s2",
      supplierId: "sup1",
      batchNumber: "LOT-B-001",
      expirationDate: dateAfter(120),
      receivedAt: today(),
      initialQuantity: 20,
      remainingQuantity: 20,
      importPrice: 10000,
      status: "active",
    },
    {
      id: "b4",
      supplyId: "s3",
      supplierId: "sup1",
      batchNumber: "LOT-KT-001",
      expirationDate: dateAfter(-2),
      receivedAt: dateAfter(-180),
      initialQuantity: 50,
      remainingQuantity: 50,
      importPrice: 1000,
      status: "expired",
    },
    ...(rich
      ? [
          {
            id: "b5",
            supplyId: "s4",
            supplierId: "sup2",
            batchNumber: "LOT-BT-2026A",
            expirationDate: dateAfter(240),
            receivedAt: dateAfter(-10),
            initialQuantity: 200,
            remainingQuantity: 180,
            importPrice: 3200,
            status: "active",
          },
          {
            id: "b6",
            supplyId: "s5",
            supplierId: "sup2",
            batchNumber: "LOT-CON-09",
            expirationDate: dateAfter(18),
            receivedAt: dateAfter(-45),
            initialQuantity: 30,
            remainingQuantity: 12,
            importPrice: 28000,
            status: "active",
          },
          {
            id: "b7",
            supplyId: "s6",
            supplierId: "sup1",
            batchNumber: "LOT-BG-112",
            expirationDate: dateAfter(150),
            receivedAt: dateAfter(-15),
            initialQuantity: 100,
            remainingQuantity: 95,
            importPrice: 15000,
            status: "active",
          },
        ]
      : []),
  ];

  const transactions = rich
    ? [
        {
          id: "tr1",
          transactionCode: `NK-${dateAfter(-5).replaceAll("-", "").slice(2)}-01`,
          transactionType: "IMPORT",
          supplyId: "s1",
          batchId: "b2",
          quantity: 200,
          reference: "Nhập bổ sung kho quý IV · An Khang",
          at: isoAt(-5, 9, 0),
        },
        {
          id: "tr2",
          transactionCode: `NK-${dateAfter(-4).replaceAll("-", "").slice(2)}-02`,
          transactionType: "IMPORT",
          supplyId: "s4",
          batchId: "b5",
          quantity: 200,
          reference: "Nhập lô bơm tiêm vô trùng 5ml",
          at: isoAt(-4, 14, 15),
        },
        {
          id: "tr3",
          transactionCode: `XK-${dateAfter(-3).replaceAll("-", "").slice(2)}-01`,
          transactionType: "EXPORT_ROOM",
          supplyId: "s4",
          batchId: "b5",
          quantity: -20,
          reference: "P.201 · Cấp phát đầu tuần",
          at: isoAt(-3, 8, 30),
        },
        {
          id: "tr4",
          transactionCode: `TH-${dateAfter(-2).replaceAll("-", "").slice(2)}-01`,
          transactionType: "USAGE",
          supplyId: "s5",
          batchId: "b6",
          quantity: -4,
          reference: `APT-${dateAfter(-2).replaceAll("-", "").slice(2)}-0901`,
          at: isoAt(-2, 10, 15),
        },
        {
          id: "tr5",
          transactionCode: `TH-${dateAfter(-1).replaceAll("-", "").slice(2)}-02`,
          transactionType: "USAGE",
          supplyId: "s6",
          batchId: "b7",
          quantity: -5,
          reference: `APT-${dateAfter(-1).replaceAll("-", "").slice(2)}-0953`,
          at: isoAt(-1, 11, 5),
        },
      ]
    : [];

  const norms = [
    { id: "n1", serviceId: "sv1", supplyId: "s1", quantity: 2 },
    { id: "n2", serviceId: "sv2", supplyId: "s1", quantity: 1 },
    { id: "n3", serviceId: "sv3", supplyId: "s2", quantity: 1 },
    ...(rich
      ? [
          { id: "n4", serviceId: "sv4", supplyId: "s1", quantity: 1 },
          { id: "n5", serviceId: "sv5", supplyId: "s6", quantity: 1 },
          { id: "n6", serviceId: "sv8", supplyId: "s4", quantity: 2 },
        ]
      : []),
  ];

  const users = [
    {
      id: "demo-admin",
      username: "admin",
      name: "Quản trị MediCare",
      email: "admin@medicare.example",
      phone: "0900000001",
      gender: "Nam",
      dateOfBirth: "1990-01-15",
      address: "268 Lý Thường Kiệt, Quận 10, TP.HCM",
      role: "ADMIN",
      isActive: true,
    },
    {
      id: "demo-doctor",
      username: "doctor",
      name: "BS. Nguyễn Minh Anh",
      email: "doctor@medicare.example",
      phone: "0900000002",
      gender: "Nữ",
      dateOfBirth: "1986-05-20",
      address: "Quận 3, TP.HCM",
      role: "DOCTOR",
      isActive: true,
    },
    {
      id: "demo-staff",
      username: "staff",
      name: "Lễ tân MediCare",
      email: "staff@medicare.example",
      phone: "0900000003",
      gender: "Nữ",
      dateOfBirth: "1996-08-11",
      address: "Quận 10, TP.HCM",
      role: "STAFF",
      isActive: true,
    },
    {
      id: "demo-patient",
      username: "patient",
      name: "Nguyễn Hoàng An",
      email: "patient@medicare.example",
      phone: "0901234567",
      gender: "Nam",
      dateOfBirth: "1995-04-12",
      address: "268 Lý Thường Kiệt, Quận 10, TP.HCM",
      role: "PATIENT",
      isActive: true,
    },
    ...(rich
      ? [
          {
            id: "u-d2",
            username: "bs.thuha",
            name: "BS. Trần Thu Hà",
            email: "thuha@medicare.example",
            phone: "0900000012",
            role: "DOCTOR",
            isActive: true,
          },
          {
            id: "u-d3",
            username: "bs.hoangnam",
            name: "BS. Lê Hoàng Nam",
            email: "hoangnam@medicare.example",
            phone: "0900000013",
            role: "DOCTOR",
            isActive: true,
          },
          {
            id: "u-d4",
            username: "bs.quocviet",
            name: "PGS.TS. Phạm Quốc Việt",
            email: "quocviet@medicare.example",
            phone: "0900000014",
            role: "DOCTOR",
            isActive: true,
          },
          {
            id: "u-d5",
            username: "bs.thanhtung",
            name: "BS.CKII Võ Thanh Tùng",
            email: "thanhtung@medicare.example",
            phone: "0900000015",
            role: "DOCTOR",
            isActive: true,
          },
          {
            id: "u-d6",
            username: "bs.ngocmai",
            name: "ThS.BS. Đặng Ngọc Mai",
            email: "ngocmai@medicare.example",
            phone: "0900000016",
            role: "DOCTOR",
            isActive: true,
          },
        ]
      : []),
  ];

  const sessions = rich
    ? [
        {
          id: "sess-seed-1",
          userId: "demo-admin",
          deviceName: "Edge trên Windows 11 (Máy trạm điều hành)",
          lastUsedAt: isoAt(-1, 17, 30),
          expiresAt: dateAfter(6),
          isRevoked: false,
        },
        {
          id: "sess-seed-2",
          userId: "demo-doctor",
          deviceName: "Chrome trên iPad Pro (Phòng khám P.201)",
          lastUsedAt: isoAt(0, 7, 50),
          expiresAt: dateAfter(7),
          isRevoked: false,
        },
        {
          id: "sess-seed-3",
          userId: "demo-patient",
          deviceName: "Safari trên iPhone 15",
          lastUsedAt: isoAt(-1, 20, 15),
          expiresAt: dateAfter(5),
          isRevoked: false,
        },
      ]
    : [];

  const auditLogs = rich
    ? [
        {
          id: "log1",
          userName: "PGS.TS. Phạm Quốc Việt",
          action: "COMPLETE_CONSULTATION",
          at: isoAt(0, 9, 25),
          reason: `Hoàn tất ca khám APT-${today().replaceAll("-", "").slice(2)}-1004 & trừ vật tư FEFO`,
        },
        {
          id: "log2",
          userName: "Lễ tân MediCare",
          action: "PAYMENT_RECEIVED",
          at: isoAt(0, 8, 16),
          reason: `Thu phí 450.000 ₫ (VNPAY) cho lịch hẹn APT-${today().replaceAll("-", "").slice(2)}-1004`,
        },
        {
          id: "log3",
          userName: "Lễ tân MediCare",
          action: "CONFIRM_APPOINTMENT",
          at: isoAt(0, 8, 12),
          reason: `Xác nhận tiếp nhận bệnh nhân Trần Thị Minh Châu tại P.201`,
        },
        {
          id: "log4",
          userName: "Quản trị MediCare",
          action: "EQUIPMENT_MAINTENANCE",
          at: isoAt(-1, 11, 0),
          reason: "Chuyển trạng thái AED-009 sang Đang bảo trì",
        },
        {
          id: "log5",
          userName: "Lễ tân MediCare",
          action: "INVENTORY_IMPORT",
          at: isoAt(-4, 14, 15),
          reason: "Nhập kho 200 Bơm tiêm vô trùng 5ml (LOT-BT-2026A)",
        },
        {
          id: "log6",
          userName: "Quản trị MediCare",
          action: "PAYMENT_REFUND",
          at: isoAt(-5, 8, 0),
          reason: "Hoàn tiền 380.000 ₫ (VNPAY) cho lịch hẹn hủy trước 24h",
        },
      ]
    : [];

  return {
    _version: DEMO_SCHEMA_VERSION,
    specialties: [...baseSpecialties, ...extraSpecialties],
    rooms: [...baseRooms, ...extraRooms],
    doctors: [...baseDoctors, ...extraDoctors],
    services: [...baseServices, ...extraServices],
    timeSlots: [
      { id: "t1", name: "Ca sáng", startTime: "08:00", endTime: "11:30" },
      { id: "t2", name: "Ca chiều", startTime: "13:30", endTime: "17:00" },
      { id: "t3", name: "Ca tối", startTime: "17:30", endTime: "20:00" },
    ],
    schedules: [...upcomingSchedules, ...pastSchedules],
    patients: [...basePatients, ...extraPatients],
    appointments: [...baseAppointments, ...extraAppointments],
    payments,
    categories,
    suppliers,
    supplies,
    batches,
    transactions,
    norms,
    equipment: initialEquipment(),
    users,
    sessions,
    auditLogs,
  };
}

export function stock(db, id) {
  return db.batches
    .filter(
      (b) =>
        b.supplyId === id &&
        b.status === "active" &&
        b.expirationDate > today(),
    )
    .reduce((s, b) => s + Number(b.remainingQuantity), 0);
}

export function previewFefo(db, supplyId, quantity) {
  const qty = Number(quantity);
  if (!supplyId || !(qty > 0)) return { ok: false, items: [], available: stock(db, supplyId) };
  const available = stock(db, supplyId);
  const eligible = db.batches
    .filter(
      (b) =>
        b.supplyId === supplyId &&
        b.status === "active" &&
        b.expirationDate > today() &&
        b.remainingQuantity > 0,
    )
    .sort(
      (a, b) =>
        a.expirationDate.localeCompare(b.expirationDate) ||
        a.receivedAt.localeCompare(b.receivedAt),
    );
  let remaining = qty;
  const items = [];
  for (const b of eligible) {
    if (!remaining) break;
    const taken = Math.min(remaining, Number(b.remainingQuantity));
    items.push({
      batchId: b.id,
      batchNumber: b.batchNumber,
      expirationDate: b.expirationDate,
      available: Number(b.remainingQuantity),
      taken,
    });
    remaining -= taken;
  }
  return { ok: remaining === 0, items, available, shortage: remaining };
}

export function allocate(db, supplyId, quantity, type, reference) {
  if (!(quantity > 0)) throw new Error("Số lượng phải lớn hơn 0.");
  if (stock(db, supplyId) < quantity)
    throw new Error("INSUFFICIENT_STOCK · Không đủ tồn kho khả dụng.");
  let remaining = quantity;
  const result = [];
  db.batches
    .filter(
      (b) =>
        b.supplyId === supplyId &&
        b.status === "active" &&
        b.expirationDate > today() &&
        b.remainingQuantity > 0,
    )
    .sort(
      (a, b) =>
        a.expirationDate.localeCompare(b.expirationDate) ||
        a.receivedAt.localeCompare(b.receivedAt),
    )
    .forEach((b) => {
      if (!remaining) return;
      const taken = Math.min(remaining, Number(b.remainingQuantity));
      b.remainingQuantity -= taken;
      remaining -= taken;
      if (!b.remainingQuantity) b.status = "depleted";
      const row = {
        id: uid(),
        transactionCode: code(type === "USAGE" ? "TH" : "XK"),
        transactionType: type,
        supplyId,
        batchId: b.id,
        quantity: -taken,
        reference,
        at: new Date().toISOString(),
      };
      db.transactions.unshift(row);
      result.push(row);
    });
  return result;
}

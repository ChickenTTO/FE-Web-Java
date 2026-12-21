import test from "node:test";
import assert from "node:assert/strict";
import { clinicApi } from "../src/services/clinicApi.js";
import { dateAfter } from "../src/services/clinicStore.js";

test("mockApiAdapter handles POST /api/v1/auth/login and rejects wrong password", async () => {
  const res = await clinicApi.login({
    identifier: "admin",
    password: "123456",
    deviceId: "test-dev-1",
    deviceName: "Node Test",
  });
  assert.ok(res.accessToken);
  assert.equal(res.user.role, "ADMIN");

  await assert.rejects(
    () =>
      clinicApi.login({
        identifier: "admin",
        password: "wrong-password",
      }),
    (err) => err.response?.status === 401,
  );
});

test("mockApiAdapter handles POST /api/v1/auth/register and blocks duplicate phone", async () => {
  const uniquePhone = "098" + String(Date.now()).slice(-7);
  const created = await clinicApi.register({
    fullName: "Nguyễn Kiểm Thử",
    phone: uniquePhone,
    email: `test_${uniquePhone}@medicare.example`,
    password: "password123",
    gender: "male",
  });
  assert.equal(created.role, "PATIENT");
  assert.equal(created.phone, uniquePhone);

  await assert.rejects(
    () =>
      clinicApi.register({
        fullName: "Trùng SĐT",
        phone: uniquePhone,
        password: "password123",
        gender: "female",
      }),
    (err) => err.response?.status === 409,
  );
});

test("mockApiAdapter handles equipment CRUD and status toggle", async () => {
  const eq = await clinicApi.createEquipment({
    code: "tst-900",
    name: "Máy test siêu âm",
    category: "Chẩn đoán hình ảnh",
    room: "P.201",
    status: "Active",
  });
  assert.equal(eq.code, "TST-900");

  const toggled = await clinicApi.updateEquipmentStatus(eq.id, "Maintenance");
  assert.equal(toggled.status, "Maintenance");

  await clinicApi.deleteEquipment(eq.id);
});

test("mockApiAdapter handles FEFO inventory import and export", async () => {
  const imported = await clinicApi.importSupplyBatch({
    supplyId: "s2",
    supplierId: "sup1",
    batchNumber: "LOT-API-TEST-01",
    quantity: 25,
    importPrice: 12000,
    expirationDate: dateAfter(180),
    note: "Nhập kiểm thử API",
  });
  assert.equal(imported.batch.remainingQuantity, 25);

  const exported = await clinicApi.exportSupply({
    supplyId: "s2",
    quantity: 5,
    roomId: "r1",
    note: "Xuất kiểm thử API",
  });
  assert.ok(Array.isArray(exported) && exported.length >= 1);
});

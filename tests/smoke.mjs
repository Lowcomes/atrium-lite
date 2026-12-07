import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
const url = process.env.ATRIUM_URL || "http://127.0.0.1:4238/";
const executablePath =
  process.env.CHROME_PATH ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
  ].find(existsSync);
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({
  viewport: { width: 1366, height: 900 },
  acceptDownloads: true,
});
page.setDefaultTimeout(8500);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (label) =>
  page.getByRole("button", { name: label, exact: true });
const dialog = page.getByRole("dialog");
const field = (label) => dialog.getByLabel(label, { exact: false });
const db = () =>
  page.evaluate(async () => {
    const request = indexedDB.open("atrium-lite-v1");
    return new Promise((resolve) => {
      request.onsuccess = () => {
        const db = request.result;
        const read = db
          .transaction("workspace")
          .objectStore("workspace")
          .get("current");
        read.onsuccess = () => {
          db.close();
          resolve(read.result);
        };
      };
    });
  });
async function visit(route) {
  await page.goto(url + "#/" + route);
  await page.locator("main h1").waitFor();
}
async function confirm(label = "Подтвердить") {
  await dialog.getByRole("button", { name: label, exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
}
async function role(fullname) {
  await button("Сменить роль").click();
  await dialog.getByRole("button", { name: new RegExp(fullname) }).click();
  await page.waitForURL((u) => u.hash === "#/home");
  await dialog.waitFor({ state: "hidden" });
}
const user = [
  "Анна Волкова",
  "Михаил Соколов",
  "Ирина Белова",
  "Елена Смирнова",
  "Павел Орлов",
];
const attachment = {
  name: "result.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8xkAAAAASUVORK5CYII=",
    "base64",
  ),
};
try {
  await visit("home");
  assert.equal((await db()).buildings.length, 52);
  assert.equal(
    await page.locator(".metric strong").nth(2).textContent(),
    "91%",
  );
  await button("Обучение").click();
  await dialog.getByText("Далее", { exact: true }).click();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  for (const route of [
    "buildings",
    "rooms",
    "tenants",
    "leases",
    "tasks",
    "requests",
    "ledger",
    "docs",
    "staff",
    "map",
    "calendar",
    "audit",
    "notifications",
  ]) {
    await visit(route);
    assert.ok(await page.locator("h1").count());
  }
  assert.equal(
    await page
      .locator("nav")
      .getByText(/Снабжение|Согласования|Строительство|Аналитика/)
      .count(),
    0,
  );
  await visit("map");
  await page.waitForSelector(".property-pin");
  assert.equal(await page.locator(".property-pin").count(), 52);
  const pins = page.locator(".property-pin");
  const pinName = await pins.nth(1).getAttribute("title");
  await pins.nth(1).evaluate((element) => element.click());
  await page.locator(".map-card h3").filter({ hasText: pinName }).waitFor();
  const statusFilter = page.getByLabel("Статус объекта", { exact: true });
  await statusFilter.selectOption({ index: 1 });
  await page.waitForFunction(
    () =>
      document.querySelectorAll(".property-pin").length ===
        document.querySelectorAll(".map-row").length &&
      document.querySelectorAll(".map-row").length > 0,
  );
  await statusFilter.selectOption("");
  await page.waitForFunction(
    () => document.querySelectorAll(".property-pin").length >= 52,
  );

  await visit("buildings");
  await button("Добавить").click();
  await field("Название").fill("Тестовый дом");
  await field("Адрес").fill("Учебный проезд");
  await field("Общая площадь").fill("1280");
  await field("Этажность").fill("6");
  await field("Статус").selectOption("Строится");
  await confirm("Сохранить");
  const building = (await db()).buildings[0];
  assert.equal(building.status, "Строится");
  await button("Помещения").last().click();
  await button("Добавить").click();
  await field("Номер или название").fill("Проверка-301");
  await field("Площадь").fill("42");
  await field("Этаж").fill("3");
  await confirm("Сохранить");
  const room = (await db()).rooms[0];
  assert.equal(room.building, building.id);
  await visit("leases");
  await button("Добавить").click();
  await field("Номер договора").fill("QA-LEASE");
  await field("Объект").selectOption(building.id);
  await field("Помещение").selectOption(room.id);
  await field("Аренда в месяц").fill("29000");
  await field("Вложение").setInputFiles(attachment);
  await confirm("Сохранить");
  assert.equal((await db()).rooms[0].status, "Арендуется");
  assert.equal((await db()).docs[0].link, (await db()).leases[0].id);
  console.log("Portfolio, file attachment, map, occupancy and lease passed");
  const initialCount = (await db()).ledger.length;
  await role(user[1]);
  await visit("tasks");
  await button("Добавить").click();
  await field("Название задачи").fill("Починить дверь");
  await field("Тип").selectOption("Ремонт");
  await field("Исполнитель").selectOption("u2");
  await confirm("Сохранить");
  const task = (await db()).tasks[0];
  assert.equal(task.status, "Новая");
  await role(user[2]);
  await button("Уведомления").click();
  await page.getByRole("button", { name: /Починить дверь/ }).click();
  await button("Начать работу").click();
  await confirm();
  await button("Завершить задачу").click();
  await field("Фактическая стоимость").fill("430.29");
  await field("Вложение").setInputFiles(attachment);
  await confirm();
  assert.equal((await db()).tasks[0].status, "Выполнена");
  assert.equal((await db()).tasks[0].cost, 430.29);
  assert.equal((await db()).ledger.length, initialCount);
  await button("Заявка на закупку").click();
  await field("Название закупки").fill("Петли для двери");
  await field("Поставщик").fill("Поставщик");
  await field("Сумма").fill("1500");
  await confirm("Сохранить черновик");
  const request = (await db()).requests[0];
  assert.equal(request.task, task.id);
  assert.equal(request.status, "Черновик");
  await button("На согласование").click();
  await confirm();
  assert.equal(await button("Согласовать").count(), 0);
  await role(user[0]);
  await visit("requests/q0");
  await button("Отклонить").click();
  await field("Причина отклонения").fill("Проверить поставщика");
  await confirm();
  assert.equal(
    (await db()).requests.find((x) => x.id === "q0").status,
    "Отклонено",
  );
  await button("Отменить заявку").click();
  await confirm();
  assert.equal(
    (await db()).requests.find((x) => x.id === "q0").status,
    "Отменено",
  );
  await visit("requests/" + request.id);
  await button("Согласовать").click();
  await field("Комментарий").fill("Проверено");
  await confirm();
  assert.equal((await db()).notifications[0].to, "u2");
  await button("Изменить").click();
  await field("Сумма").fill("1732.17");
  await confirm("Сохранить");
  assert.equal((await db()).requests[0].status, "На согласовании");
  await role(user[4]);
  await visit("requests");
  assert.equal(
    await page.locator("tbody").getByText("Петли для двери").count(),
    0,
  );
  await role(user[0]);
  await visit("requests/" + request.id);
  await button("Согласовать").click();
  await confirm();
  await role(user[4]);
  await visit("requests/" + request.id);
  await button("Отметить закупку").click();
  await confirm();
  assert.equal((await db()).requests[0].status, "Закуплено");
  assert.equal((await db()).ledger.length, initialCount);
  console.log(
    "Single approval, reapproval, supply, tasks and notifications passed",
  );
  await role(user[3]);
  await visit("requests/" + request.id);
  await button("Внести расход").click();
  await confirm("Сохранить");
  const operation = (await db()).ledger[0];
  assert.equal(operation.request, request.id);
  assert.equal(operation.amount, 1732.17);
  assert.equal(operation.kind, "Расход");
  await visit("ledger");
  await page.getByLabel("Поиск по реестру").fill("Петли для двери");
  assert.match(await page.locator(".cash-summary").innerText(), /-1\s732,17/);
  const deadline = operation.date;
  await page.getByLabel("С", { exact: true }).fill(deadline);
  await page.getByLabel("По", { exact: true }).fill(deadline);
  assert.equal(await page.locator("tbody tr").count(), 1);
  await page.getByLabel("По", { exact: true }).fill("");
  await page.getByLabel("С", { exact: true }).fill("2099-12-10");
  assert.equal(await page.locator("tbody tr").count(), 0);
  await page.reload();
  await visit("docs");
  await page.locator("tbody tr").first().click();
  const download = page.waitForEvent("download");
  await button("Скачать").click();
  assert.equal((await download).suggestedFilename(), "result.png");
  await role(user[0]);
  for (const action of [
    "Сохранить копию",
    "Восстановить примеры",
    "Восстановить копию",
  ]) {
    await button("Данные и демо").click();
    await button(action).click();
    await confirm();
    if (action === "Восстановить примеры")
      assert.equal((await db()).buildings.length, 52);
  }
  assert.equal((await db()).buildings.length, 53);
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Открыть меню").click();
  await page.locator("nav").getByText("Закупки").click();
  await page.locator("tbody").waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 1,
    ),
    false,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Manual ledger, linked payment, persistence, backup restore and mobile passed",
  );
} catch (e) {
  console.log(
    errors,
    await page
      .locator("body")
      .innerText()
      .then((s) => s.slice(-530)),
  );
  throw e;
} finally {
  await browser.close();
}

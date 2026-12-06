import { day, iso } from "../shared/format";
import { ROLES, entities, buildStatus, condition } from "./model";
export const users = [
  "Анна Волкова",
  "Михаил Соколов",
  "Ирина Белова",
  "Елена Смирнова",
  "Павел Орлов",
];
export const photo = (i) => "./media/building-" + i + ".jpg";
const zones = ["Север", "Запад", "Юг", "Восток"];
const streets = [
  "Ленинградский проспект",
  "Большая Тульская улица",
  "Береговой проезд",
  "улица Архитектора Власова",
  "Варшавское шоссе",
  "Дмитровское шоссе",
  "Пресненская набережная",
  "Складочная улица",
  "Новодмитровская улица",
  "Ленинский проспект",
  "Шарикоподшипниковская улица",
  "Электрозаводская улица",
  "Звенигородское шоссе",
];
export function seed() {
  const s = Object.fromEntries(entities.map((k) => [k, []]));
  s.revision = 0;
  s.staff = users.map((name, i) => ({
    id: "u" + i,
    persona: i,
    name,
    role: ROLES[i],
    email:
      ["director", "manager", "engineer", "accounting", "supply"][i] +
      "@atrium.example",
    supervisor: i === 2 ? "u1" : "",
    status: "Работает",
  }));
  s.staff.push(
    {
      id: "u5",
      name: "Алексей Громов",
      role: ROLES[1],
      email: "gromov@atrium.example",
      status: "Работает",
    },
    {
      id: "u6",
      name: "Никита Фомин",
      role: ROLES[2],
      supervisor: "u5",
      email: "fomin@atrium.example",
      status: "Работает",
    },
  );
  const names = [
    "Меридиан",
    "Парк Лайн",
    "Северная башня",
    "Речной квартал",
    "Атлас",
    "Горизонт",
    "Вектор",
    "Каскад",
    "Фабрика",
    "Панорама",
    "Платформа",
    "Маяк",
    "Орбита",
  ];
  const tenants = [
    "Бюро «Форма»",
    "ООО «Линия»",
    "Студия «Модуль»",
    "АО «Полюс»",
    "ООО «Точка роста»",
    "Группа «Контекст»",
    "ООО «Альта»",
    "Бюро «Масштаб»",
  ];
  s.tenants = tenants.map((name, i) => ({
    id: "a" + i,
    name,
    contact: [
      "Александр Котов",
      "Мария Павлова",
      "Николай Зотов",
      "Екатерина Лукина",
    ][i % 4],
    phone: "+7 (495) 555-01-0" + i,
    email: "office" + (i + 1) + "@arenda.example",
    address: "Москва, " + streets[i] + ", " + (i + 6),
    details: "Учебная организация",
    status: "Активен",
  }));
  for (let i = 0; i < 52; i++) {
    const project = i === 3 || i >= 49,
      manager = i % 4 === 2 ? "u5" : "u1";
    const b = {
      id: "b" + i,
      name:
        (i === 3 ? "МФК " : i % 7 === 6 ? "ТК " : "БЦ ") +
        "«" +
        names[i % 13] +
        (i >= 13 ? " • " + zones[Math.floor(i / 13)] : "") +
        "»",
      address: "Москва, " + streets[i % 13] + ", " + (8 + i * 2),
      area: 3400 + ((i * 1681 + 9120) % 23570),
      floors: 4 + (i % 13),
      manager,
      staff: manager === "u1" ? "u2" : "u6",
      condition: i % 14 === 7 ? condition[2] : condition[i % 5 === 0 ? 1 : 0],
      status: project
        ? "Строится"
        : i % 14 === 7
          ? buildStatus[4]
          : i % 7 === 2
            ? buildStatus[2]
            : i % 3 === 0
              ? buildStatus[1]
              : buildStatus[0],
      created: day(-420 + i),
      lat: +(55.75 + Math.sin(i * 2.45) * (0.015 + (i % 7) * 0.014)).toFixed(5),
      lng: +(37.61 + Math.cos(i * 1.73) * (0.024 + (i % 9) * 0.019)).toFixed(5),
      photo: photo([0, 2, 5, 2, 1, 5, 4][i % 7]),
    };
    s.buildings.push(b);
    if (project) continue;
    for (let j = 0; j < 4; j++) {
      const rr = {
        id: "r" + i + "-" + j,
        name: j + 1 + "0" + ((i % 8) + 1),
        building: b.id,
        floor: j + 1,
        area: 70 + ((i * 7 + j * 11) % 94),
        purpose: ["Офис", "Офис", "Торговый зал", "Склад"][j],
        status:
          j === 3 && i % 3 === 0
            ? "Свободно"
            : j === 2 && i % 5 === 1
              ? "Используется компанией"
              : j === 3 && i % 8 === 4
                ? "Вне эксплуатации"
                : "Арендуется",
        features: "Отдельный вход, доступ по пропускам",
      };
      s.rooms.push(rr);
      if (rr.status === "Арендуется") {
        const l = {
          id: "l" + i + "-" + j,
          name: "ДА-" + String(1000 + i * 4 + j),
          building: b.id,
          room: rr.id,
          tenant: "a" + ((i + j) % 8),
          start: day(-210 - i),
          end: day(j === 0 && i % 12 === 0 ? 12 + (i % 10) : 155 + i + j),
          rate: rr.area * 1150,
          status: "Действует",
        };
        s.leases.push(l);
      }
    }
  }

  populate(s);
  return s;
}

function populate(s) {
  const names = [
    "Проверить вентиляцию в холле",
    "Заменить потолочные светильники",
    "Устранить течь в санузле",
    "Принять отделку фасада",
    "Проверить насос",
    "Отрегулировать доводчик",
    "Обслужить тепловой узел",
    "Осмотреть кровлю",
  ];
  for (let i = 0; i < 16; i++) {
    const b = s.buildings[i];
    const status = ["В работе", "Новая", "Выполнена", "Новая"][i % 4];
    s.tasks.push({
      id: "t" + i,
      building: b.id,
      room: s.rooms.find((x) => x.building === b.id)?.id || "",
      name: names[i % 8],
      category: ["Обслуживание", "Ремонт", "Ремонт", "Поручение"][i % 4],
      description: "Провести осмотр на объекте и зафиксировать результат.",
      worker: b.staff,
      author: b.manager,
      priority: i % 3 === 0 ? "Высокий" : "Обычный",
      due: day(i - 4),
      status,
      cost: status === "Выполнена" ? 3400 : 0,
      created: day(-8),
    });
  }
  const items = [
    "Фильтры для вентиляции",
    "Светильники для холла",
    "Трубы для санузла",
    "Фасадные панели",
    "Манометры",
    "Дверные доводчики",
  ];
  s.requests = items.map((name, i) => ({
    id: "q" + i,
    name,
    building: "b" + i,
    quantity: 4 + i,
    unit: "шт.",
    amount: [18500, 27300, 8600, 125000, 5900, 7200][i],
    supplier: ["Техноснаб", "Свет плюс", "МастерКомплект"][i % 3],
    author: i === 2 ? "u6" : "u1",
    status: [
      "На согласовании",
      "Согласовано",
      "Закуплено",
      "Черновик",
      "На согласовании",
      "Отклонено",
    ][i],
    created: day(-6 + i),
    description: "Для текущих работ на объекте",
  }));
  for (let month = 0; month < 6; month++) {
    for (let i = 0; i < 18; i++) {
      const contract = s.leases[(i * 7) % s.leases.length];
      const now = new Date();
      const date = iso(
        new Date(
          now.getFullYear(),
          now.getMonth() - month,
          Math.min(now.getDate(), 1 + (i % 12)),
        ),
      );
      const amount = Math.round(((84000 + i * 5300) * (11 - month)) / 8);
      s.ledger.push({
        id: "in" + month + "-" + i,
        kind: "Доход",
        name: "Аренда · " + contract.name,
        category: "Аренда",
        date,
        amount,
        building: contract.building,
        lease: contract.id,
        author: "u3",
      });
      s.ledger.push({
        id: "out" + month + "-" + i,
        kind: "Расход",
        name:
          "Эксплуатация · " +
          s.buildings.find((b) => b.id === contract.building).name,
        category: "Обслуживание",
        date,
        amount: Math.round(amount * (0.27 + ((i + month) % 4) * 0.06)),
        building: contract.building,
        author: "u3",
      });
    }
  }
  s.docs = [
    {
      id: "doc0",
      entity: "buildings",
      link: "b0",
      building: "b0",
      name: "Фасад БЦ «Меридиан».jpg",
      category: "Фото",
      author: "u1",
      date: day(-3),
      url: photo(0),
    },
    {
      id: "doc1",
      entity: "tasks",
      link: "t1",
      building: "b1",
      name: "Холл перед ремонтом.jpg",
      category: "Фото",
      author: "u2",
      date: day(-1),
      url: photo(1),
    },
  ];
  for (const x of s.tasks.filter((x) => x.status === "Новая"))
    s.notifications.push({
      id: "n" + x.id,
      to: x.worker,
      type: "tasks",
      ref: x.id,
      title: x.name,
      text: "Вам назначена задача",
      time: day(-1) + "T10:00:00",
      read: false,
    });
  for (const index of [1, 2, 5]) {
    const x = s.requests[index],
      decision = index === 5 ? "Отклонено" : "Согласовано",
      time = day(-1) + "T14:00:00";
    s.audit.push({
      id: "d" + index,
      type: "requests",
      ref: x.id,
      name: x.name,
      actor: "u0",
      by: s.staff[0].name,
      time,
      action: decision,
      comment: index === 5 ? "Уточните количество." : "В рамках заявки.",
      changes: [{ key: "status", old: "На согласовании", value: decision }],
    });
    s.notifications.push({
      id: "n" + x.id,
      to: x.author,
      type: "requests",
      ref: x.id,
      title: x.name,
      text: "Решение по закупке · " + decision,
      time,
      read: false,
    });
  }
}

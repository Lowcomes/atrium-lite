import React, { useState, useEffect, useRef } from "react";
import { CircleHelp } from "lucide-react";
import "driver.js/dist/driver.css";
import "./tutorial.css";
import { useApp } from "../shared/ui";
import { titles } from "../entities/model";

const topics = {
  buildings:
    "Здание объединяет помещения, задачи и документы. Для стройки выберите статус «Строится» и заведите обычные задачи.",
  rooms:
    "При расчёте заполняемости учитываются аренда и собственное использование. Помещения вне эксплуатации исключаются из доступных.",
  tenants:
    "Карточка арендатора объединяет контакты и договоры по разным объектам.",
  leases:
    "Выберите помещение, арендатора, даты и ставку. Подписанный договор можно загрузить файлом. Оплаты вносятся вручную.",
  tasks:
    "Ремонт, обслуживание и поручение — типы одной задачи. Начните работу, затем укажите результат, стоимость и при необходимости добавьте фото.",
  requests:
    "Создайте черновик и отправьте его директору. Согласованную заявку снабжение отмечает как закупленную. При изменении суммы потребуется новое решение.",
  ledger:
    "Здесь учитываются только фактические доходы и расходы. Укажите дату и сумму, при необходимости выберите договор или закупку. Разница равна доходам за вычетом расходов.",
  staff:
    "Выберите сотрудника или создайте профиль. Сменить участника демонстрации можно через аватар.",
  docs: "Выберите объект и запись, к которой относится файл. В карточке можно скачать вложение и увидеть его реквизиты.",
  calendar:
    "Выберите день, чтобы увидеть задачи и даты окончания договоров. Нажатие на событие открывает его карточку.",
  map: "Выберите здание на карте или в списке. В карточке рядом с картой можно перейти к сведениям об объекте.",
  audit:
    "Откройте «Изменения» под действием, чтобы сверить прежние и новые значения.",
  notifications:
    "Здесь появляются назначения задач и решения по вашим закупкам. Сообщение ведёт к исходной записи.",
};
function screenSteps(section, detail, r) {
  const steps = [];
  function add(selector, title, description) {
    const element = document.querySelector(selector);
    if (element?.getClientRects().length)
      steps.push({ element, popover: { title, description } });
  }
  if (section === "home") {
    add(
      ".page-title h1",
      "Атриум Лайт",
      "Это ваш обзор объектов и работы команды. Изменения сохраняются в этом браузере.",
    );
    add(
      ".metrics",
      "Показатели за сегодня",
      "Нажмите на карточку, чтобы перейти к списку. Заполняемость показывает долю занятых помещений среди доступных.",
    );
    add(
      ".flow .chart",
      "Поступления и расходы",
      "Выберите столбец месяца, чтобы увидеть операции по выбранному объекту. Задачи и закупки сами по себе не меняют суммы.",
    );
    add(
      ".attention .panel-title",
      "Что требует внимания",
      r === 4
        ? "Откройте согласованную заявку и отметьте закупку после получения."
        : "Каждая строка открывает реестр с готовым фильтром. Решения по заявкам принимаются в разделе «Закупки».",
    );
    add(
      ".header-profile",
      "Смена роли",
      "Выберите сотрудника, чтобы посмотреть его задачи и уведомления или продолжить закупку от лица снабжения.",
    );
  } else {
    add(".page-title h1", titles[section], topics[section]);
    add(
      ".filters .search",
      "Поиск",
      "Введите часть названия или номера. Соседние фильтры уточняют результат.",
    );
    add(
      ".workflow-actions button:first-child",
      "Следующий шаг",
      "Откройте действие и проверьте данные перед подтверждением. Доступные варианты зависят от текущего статуса и роли.",
    );
    add(
      ".tabs",
      "Связанные данные",
      "Откройте вкладку, чтобы посмотреть записи, связанные с этой карточкой.",
    );
    add(
      ".page-title .actions .primary",
      "Новая запись",
      "Заполните обязательные поля со звёздочкой и сохраните изменения.",
    );
    add(
      ".help-trigger",
      "Обучение по разделам",
      "Подсказки меняются при переходе на другой экран. Чтобы вернуться к ним, нажмите «Обучение».",
    );
  }
  return steps;
}
export default function TutorialButton({ section, detail }) {
  const { r, toast } = useApp();
  const instance = useRef(null);
  const button = useRef(null);
  useEffect(() => () => instance.current?.destroy(), []);

  async function start() {
    let driver;
    try {
      ({ driver } = await import("driver.js"));
    } catch {
      toast(
        "Не удалось загрузить обучение. Обновите страницу и попробуйте снова.",
      );
      return;
    }
    if (!button.current || instance.current?.isActive()) return;
    const steps = screenSteps(section, detail, r);
    const hash = location.hash;
    const scroll = window.scrollY;
    const tour = driver({
      steps,
      animate: false,
      smoothScroll: false,
      disableActiveInteraction: true,
      showProgress: true,
      progressText: "Шаг {{current}} из {{total}}",
      prevBtnText: "Назад",
      nextBtnText: "Далее",
      doneBtnText: "Готово",
      closeBtnLabel: "Закрыть обучение",
      stageRadius: 9,
      stagePadding: 5,
      popoverOffset: 10,
      overlayColor: "#123a33",
      overlayOpacity: 0.48,
      popoverClass: "atrium-tutorial",
      onDestroyed: () => {
        instance.current = null;
        requestAnimationFrame(() => {
          if (location.hash === hash && button.current) {
            button.current.focus({ preventScroll: true });
            window.scrollTo({ top: scroll, behavior: "instant" });
          }
        });
      },
    });
    instance.current = tour;
    tour.drive();
  }

  return (
    <button
      type="button"
      ref={button}
      className="help-trigger"
      onClick={start}
      aria-haspopup="dialog"
    >
      <CircleHelp size={16} aria-hidden="true" />
      <span>Обучение</span>
    </button>
  );
}

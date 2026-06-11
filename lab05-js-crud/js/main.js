/* =========================================================
   main.js — інтерактивність мінісайту (Практична робота ПР3)
   Код структуровано у функції ініціалізації. Кожна функція
   перевіряє наявність потрібних елементів, бо не всі блоки
   присутні на кожній сторінці.
   ========================================================= */

document.addEventListener('DOMContentLoaded', init);

function init() {
  initThemeToggle();   // має йти першою, щоб тема відновилася одразу
  initActiveNav();
  initMenuToggle();
  initBackToTop();
  initYear();
  initAccordion();
  initFilters();
  initModal();
  initContactForm();
  initDemoButton();
}

/* ---- 2. Підсвічування активної сторінки в навігації ---- */
function initActiveNav() {
  const links = document.querySelectorAll('.nav-list a');
  links.forEach((link) => {
    // Порівнюємо абсолютний шлях посилання з поточним шляхом сторінки
    if (link.href && new URL(link.href).pathname === location.pathname) {
      link.classList.add('is-active');
    }
  });
}

/* ---- 3. Кнопка відкриття/закриття мобільного меню ---- */
function initMenuToggle() {
  const toggle = document.getElementById('menuToggle');
  const navList = document.getElementById('navList');
  if (!toggle || !navList) return;

  toggle.addEventListener('click', () => {
    const isOpen = navList.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  // Після вибору пункту меню на мобільному список закривається
  navList.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navList.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ---- 4. Перемикач світлої/темної теми (зі збереженням) ---- */
function initThemeToggle() {
  const STORAGE_KEY = 'siteTheme';

  // Відновлюємо збережену тему до взаємодії користувача
  if (localStorage.getItem(STORAGE_KEY) === 'dark') {
    document.body.classList.add('theme-dark');
  }

  const toggle = document.getElementById('themeToggle');
  if (!toggle) return;

  toggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('theme-dark');
    localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light');
  });
}

/* ---- 5а. Кнопка «Вгору» ---- */
function initBackToTop() {
  const btn = document.getElementById('backToTop');
  if (!btn) return;

  // Показуємо кнопку лише після прокручування вниз
  window.addEventListener('scroll', () => {
    btn.hidden = window.scrollY < 300;
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ---- 5б. Динамічний рік у footer ---- */
function initYear() {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

/* ---- 6. Акордеон ---- */
function initAccordion() {
  const accordion = document.getElementById('accordion');
  if (!accordion) return;

  const headers = accordion.querySelectorAll('.accordion-header');
  headers.forEach((header) => {
    header.addEventListener('click', () => {
      const panel = header.nextElementSibling;
      const isOpen = header.getAttribute('aria-expanded') === 'true';

      // Закриваємо всі панелі, лишаємо відкритою лише поточну
      headers.forEach((h) => {
        h.setAttribute('aria-expanded', 'false');
        h.nextElementSibling.hidden = true;
      });

      if (!isOpen) {
        header.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
      }
    });
  });
}

/* ---- 7. Фільтрація карток за категорією ---- */
function initFilters() {
  const bar = document.getElementById('filterBar');
  if (!bar) return;

  const buttons = bar.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.service-card');

  bar.addEventListener('click', (event) => {
    const btn = event.target.closest('.filter-btn');
    if (!btn) return;

    // Підсвічуємо активну кнопку
    buttons.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');

    // Показуємо лише картки потрібної категорії (hidden прибирає й проміжки)
    const filter = btn.dataset.filter;
    cards.forEach((card) => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.hidden = !match;
    });
  });
}

/* ---- 8. Модальне вікно для зображення ---- */
function initModal() {
  const modal = document.getElementById('imageModal');
  if (!modal) return;

  const modalImg = document.getElementById('modalImg');
  const zoomables = document.querySelectorAll('.zoomable');

  // Відкриття по кліку на зображення
  zoomables.forEach((img) => {
    img.addEventListener('click', () => {
      modalImg.src = img.src;
      modalImg.alt = img.alt;
      modal.hidden = false;
    });
  });

  // Закриття: кнопка «✕» та клік по затемненню (елементи з data-close)
  modal.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-close')) modal.hidden = true;
  });

  // Закриття клавішею Escape
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') modal.hidden = true;
  });
}

/* ---- 9 + 10. Форма: валідація, лічильник, чернетка, submit ---- */
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const DRAFT_KEY = 'contactDraft';
  const counter = document.getElementById('charCounter');
  const message = form.querySelector('#message');
  const result = document.getElementById('formResult');
  const resultList = document.getElementById('resultList');

  // 9. Лічильник символів для textarea
  function updateCounter() {
    if (counter && message) {
      counter.textContent = `${message.value.length} / ${message.maxLength} символів`;
    }
  }

  // 10. Збереження чернетки під час введення
  function saveDraft() {
    const data = Object.fromEntries(new FormData(form).entries());
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
  }

  // 10. Відновлення чернетки після перезавантаження
  function restoreDraft() {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    Object.entries(data).forEach(([key, value]) => {
      const field = form.elements[key];
      if (field) field.value = value;
    });
  }

  // 9. Перевірка одного поля + показ повідомлення про помилку
  function setError(name, msg) {
    const field = form.elements[name];
    const box = form.querySelector(`[data-error-for="${name}"]`);
    if (box) box.textContent = msg;
    if (field && field.classList) field.classList.toggle('invalid', Boolean(msg));
  }

  function validate() {
    let ok = true;

    const name = form.elements['name'].value.trim();
    if (name.length < 2) { setError('name', 'Ім’я має містити щонайменше 2 символи.'); ok = false; }
    else setError('name', '');

    const email = form.elements['email'].value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('email', 'Введіть коректний email.'); ok = false; }
    else setError('email', '');

    const msg = form.elements['message'].value.trim();
    if (msg.length === 0) { setError('message', 'Повідомлення не може бути порожнім.'); ok = false; }
    else setError('message', '');

    if (!form.elements['agree'].checked) { setError('agree', 'Потрібно погодитися з правилами.'); ok = false; }
    else setError('agree', '');

    return ok;
  }

  // Події введення: лічильник + збереження чернетки
  form.addEventListener('input', () => {
    updateCounter();
    saveDraft();
  });

  // 10. Submit: без реального відправлення, показуємо підтвердження
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validate()) return;

    const data = Object.fromEntries(new FormData(form).entries());

    // Показуємо введені значення в інтерфейсі
    if (result && resultList) {
      resultList.innerHTML = '';
      Object.entries(data).forEach(([key, value]) => {
        const li = document.createElement('li');
        li.textContent = `${key}: ${value}`;
        resultList.appendChild(li);
      });
      result.hidden = false;
      result.scrollIntoView({ behavior: 'smooth' });
    }

    // Чернетку після успіху очищуємо
    localStorage.removeItem(DRAFT_KEY);
    form.reset();
    updateCounter();
  });

  // Кнопка очищення чернетки
  const clearBtn = document.getElementById('clearDraft');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      localStorage.removeItem(DRAFT_KEY);
      form.reset();
      updateCounter();
      if (result) result.hidden = true;
    });
  }

  // Ініціалізація при завантаженні сторінки
  restoreDraft();
  updateCounter();
}

/* ---- Демо-кнопка з попередньої практичної ---- */
function initDemoButton() {
  const btn = document.getElementById('demoBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const oldText = btn.textContent;
    btn.textContent = 'ТИ НАТИСНУВ(ЛА) МЕНЕ!! \u2764';
    setTimeout(() => (btn.textContent = oldText), 1000);
  });
}

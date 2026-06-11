/* =========================================================
   catalog.js — сторінка каталогу (читання списку + видалення)
   Використовує api.js. Пошук, фільтр, сортування та пагінація
   виконуються на боці сервера через query-параметри json-server.
   ========================================================= */

document.addEventListener('DOMContentLoaded', initCatalogPage);

const PAGE_LIMIT = 6;

const catalogState = {
  query: '',
  category: 'all',
  sort: 'default',
  page: 1,
  total: null,
  pendingDeleteId: null,
};

function initCatalogPage() {
  const catalog = document.querySelector('[data-catalog]');
  if (!catalog) return;

  restoreStateFromURL();
  showToastFromURL();
  initCatalogControls();
  initDeleteModal();
  loadAndRender();
}

/* ---- Побудова query string (Б1: стан зберігається в URL) ---- */
function buildQuery() {
  const params = new URLSearchParams();
  if (catalogState.query) params.set('q', catalogState.query);
  if (catalogState.category !== 'all') params.set('category', catalogState.category);
  if (catalogState.sort !== 'default') {
    const [field, order] = catalogState.sort.split('-');
    params.set('_sort', field);
    params.set('_order', order);
  }
  params.set('_page', String(catalogState.page));
  params.set('_limit', String(PAGE_LIMIT));
  return params;
}

function syncURL(params) {
  history.replaceState(null, '', `${location.pathname}?${params.toString()}`);
}

function restoreStateFromURL() {
  const p = new URLSearchParams(location.search);
  catalogState.query = p.get('q') || '';
  catalogState.category = p.get('category') || 'all';
  const sortField = p.get('_sort');
  const sortOrder = p.get('_order');
  catalogState.sort = sortField ? `${sortField}-${sortOrder || 'asc'}` : 'default';
  catalogState.page = Number(p.get('_page')) || 1;

  document.getElementById('searchInput').value = catalogState.query;
  document.getElementById('categoryFilter').value = catalogState.category;
  document.getElementById('sortSelect').value = catalogState.sort;
}

/* ---- 3 + 4. Завантаження списку та стани UI ---- */
async function loadAndRender() {
  const params = buildQuery();
  syncURL(params);

  setState('loading');
  try {
    const { items, total } = await getItems(params.toString());
    catalogState.total = total;

    if (items.length === 0) {
      setState('empty');
      renderCards([]);
    } else {
      setState('ok');
      renderCards(items);
    }
    renderPagination();
  } catch (error) {
    setState('error', error.message);
  }
}

function setState(name, msg) {
  const loading = document.getElementById('loadingState');
  const error = document.getElementById('errorState');
  const empty = document.getElementById('emptyState');
  const catalog = document.getElementById('catalog');
  const pagination = document.getElementById('pagination');

  loading.hidden = name !== 'loading';
  empty.hidden = name !== 'empty';
  error.hidden = name !== 'error';
  if (name === 'error') {
    error.textContent = '\u26A0 ' + msg;
    catalog.hidden = true;
    pagination.hidden = true;
  } else {
    catalog.hidden = false;
  }
}

/* ---- 3. Динамічний рендеринг карток ---- */
function renderCards(items) {
  const catalog = document.getElementById('catalog');
  catalog.innerHTML = '';
  items.forEach((item) => catalog.appendChild(createCard(item)));
}

function createCard(item) {
  const card = document.createElement('article');
  card.className = 'service-card card catalog-card';

  const statusClass = item.status === 'published' ? 'status-pub' : 'status-draft';
  const statusText = item.status === 'published' ? 'Опубліковано' : 'Чернетка';

  card.innerHTML = `
    <div class="card-top">
      <span class="category-tag">${item.category}</span>
      <span class="status-badge ${statusClass}">${statusText}</span>
    </div>
    <h3>${item.title}</h3>
    <p class="meta">${item.price ? item.price + ' \u0433\u0440\u043d' : '\u0411\u0435\u0437\u043A\u043E\u0448\u0442\u043E\u0432\u043D\u043E'}</p>
    <p class="desc">${item.description}</p>
    <div class="card-actions">
      <a class="details-btn" href="item-form.html?id=${item.id}">\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438</a>
      <button class="del-btn" data-id="${item.id}">\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438</button>
    </div>
  `;

  card.querySelector('.del-btn').addEventListener('click', () => askDelete(item.id, item.title));
  return card;
}

/* ---- 9. Пагінація ---- */
function renderPagination() {
  const pagination = document.getElementById('pagination');
  const info = document.getElementById('pageInfo');
  const prev = document.getElementById('prevPage');
  const next = document.getElementById('nextPage');

  const totalPages = catalogState.total
    ? Math.max(1, Math.ceil(catalogState.total / PAGE_LIMIT))
    : 1;

  if (totalPages <= 1) { pagination.hidden = true; return; }

  pagination.hidden = false;
  info.textContent = `\u0421\u0442\u043E\u0440\u0456\u043D\u043A\u0430 ${catalogState.page} \u0437 ${totalPages}`;
  prev.disabled = catalogState.page <= 1;
  next.disabled = catalogState.page >= totalPages;
}

/* ---- Контроли ---- */
function initCatalogControls() {
  const search = document.getElementById('searchInput');
  const category = document.getElementById('categoryFilter');
  const sort = document.getElementById('sortSelect');

  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      catalogState.query = search.value;
      catalogState.page = 1;
      loadAndRender();
    }, 300);
  });

  category.addEventListener('change', () => {
    catalogState.category = category.value;
    catalogState.page = 1;
    loadAndRender();
  });

  sort.addEventListener('change', () => {
    catalogState.sort = sort.value;
    catalogState.page = 1;
    loadAndRender();
  });

  document.getElementById('prevPage').addEventListener('click', () => {
    if (catalogState.page > 1) { catalogState.page--; loadAndRender(); }
  });
  document.getElementById('nextPage').addEventListener('click', () => {
    catalogState.page++; loadAndRender();
  });
}

/* ---- 8. Видалення через кастомне модальне підтвердження ---- */
function initDeleteModal() {
  const modal = document.getElementById('confirmModal');
  if (!modal) return;

  modal.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-close')) closeModal();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  document.getElementById('confirmDelete').addEventListener('click', confirmDelete);

  function closeModal() {
    modal.hidden = true;
    catalogState.pendingDeleteId = null;
  }
  initDeleteModal.close = closeModal;
}

function askDelete(id, title) {
  const modal = document.getElementById('confirmModal');
  document.getElementById('confirmText').textContent =
    `\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u00AB${title}\u00BB? \u0426\u044E \u0434\u0456\u044E \u043D\u0435 \u043C\u043E\u0436\u043D\u0430 \u0441\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438.`;
  catalogState.pendingDeleteId = id;
  modal.hidden = false;
}

async function confirmDelete() {
  const id = catalogState.pendingDeleteId;
  if (!id) return;
  const btn = document.getElementById('confirmDelete');
  btn.disabled = true;
  btn.textContent = '\u0412\u0438\u0434\u0430\u043B\u0435\u043D\u043D\u044F\u2026';
  try {
    await deleteItem(id);
    initDeleteModal.close();
    showToast('\u0417\u0430\u043F\u0438\u0441 \u0432\u0438\u0434\u0430\u043B\u0435\u043D\u043E.');
    loadAndRender();
  } catch (error) {
    initDeleteModal.close();
    setState('error', error.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438';
  }
}

/* ---- 10. Повідомлення про успіх ---- */
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = '\u2713 ' + message;
  toast.hidden = false;
  setTimeout(() => { toast.hidden = true; }, 3000);
}

function showToastFromURL() {
  const p = new URLSearchParams(location.search);
  if (p.get('created')) showToast('\u0417\u0430\u043F\u0438\u0441 \u0441\u0442\u0432\u043E\u0440\u0435\u043D\u043E.');
  else if (p.get('updated')) showToast('\u0417\u0430\u043F\u0438\u0441 \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043E.');
}

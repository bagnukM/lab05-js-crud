/* =========================================================
   api.js — шар роботи з REST API (json-server)
   Уся fetch()-логіка зосереджена тут, щоб не дублювати її
   у різних частинах застосунку.
   ========================================================= */

const API_URL = 'http://localhost:3000/items';

// GET /items (з можливим query string для пошуку/фільтра/сортування/пагінації)
async function getItems(queryString = '') {
  const url = queryString ? `${API_URL}?${queryString}` : API_URL;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Не вдалося отримати список записів.');
  // json-server повертає загальну кількість у заголовку X-Total-Count
  const total = Number(response.headers.get('X-Total-Count')) || null;
  const items = await response.json();
  return { items, total };
}

// GET /items/:id
async function getItemById(id) {
  const response = await fetch(`${API_URL}/${id}`);
  if (!response.ok) throw new Error('Не вдалося отримати запис.');
  return response.json();
}

// POST /items
async function createItem(data) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Не вдалося створити запис.');
  return response.json();
}

// PATCH /items/:id
async function updateItem(id, data) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Не вдалося оновити запис.');
  return response.json();
}

// DELETE /items/:id
async function deleteItem(id) {
  const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Не вдалося видалити запис.');
}

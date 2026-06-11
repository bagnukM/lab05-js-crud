/* =========================================================
   form.js — створення та редагування запису
   Один файл обслуговує два сценарії: create (POST) і edit (PATCH).
   Режим визначається наявністю ?id= в URL.
   ========================================================= */

document.addEventListener('DOMContentLoaded', initItemFormPage);

async function initItemFormPage() {
  const form = document.getElementById('itemForm');
  if (!form) return;

  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  const isEdit = Boolean(id);

  // Налаштовуємо заголовок/кнопку під режим (Б4: розділення create/edit)
  document.getElementById('formTitle').textContent = isEdit ? 'Редагувати запис' : 'Додати запис';
  document.getElementById('submitBtn').textContent = isEdit ? 'Оновити' : 'Створити';

  // 7. У режимі редагування завантажуємо поточні дані й заповнюємо форму
  if (isEdit) {
    try {
      const item = await getItemById(id);
      form.elements.title.value = item.title || '';
      form.elements.category.value = item.category || 'frontend';
      form.elements.status.value = item.status || 'published';
      form.elements.price.value = item.price ?? 0;
      form.elements.description.value = item.description || '';
    } catch (error) {
      showFormError(error.message);
    }
  }

  form.addEventListener('submit', (event) => handleSubmit(event, form, isEdit, id));
}

/* ---- 6. Клієнтська валідація ---- */
function validateForm(form) {
  let ok = true;

  const title = form.elements.title.value.trim();
  if (title.length < 3) { setFieldError('title', 'Назва має містити щонайменше 3 символи.'); ok = false; }
  else setFieldError('title', '');

  const priceRaw = form.elements.price.value;
  const price = Number(priceRaw);
  if (priceRaw === '' || Number.isNaN(price) || price < 0) {
    setFieldError('price', 'Ціна має бути числом 0 або більше.'); ok = false;
  } else setFieldError('price', '');

  const description = form.elements.description.value.trim();
  if (description.length === 0) { setFieldError('description', 'Опис не може бути порожнім.'); ok = false; }
  else setFieldError('description', '');

  return ok;
}

function setFieldError(name, msg) {
  const box = document.querySelector(`[data-error-for="${name}"]`);
  const field = document.getElementById(name);
  if (box) box.textContent = msg;
  if (field) field.classList.toggle('invalid', Boolean(msg));
}

function showFormError(msg) {
  const box = document.getElementById('formError');
  if (box) { box.textContent = '\u26A0 ' + msg; box.hidden = false; }
}

/* ---- 5 + 7. Відправлення: POST (create) або PATCH (edit) ---- */
async function handleSubmit(event, form, isEdit, id) {
  event.preventDefault();
  if (!validateForm(form)) return;

  // Збираємо дані з форми в об'єкт; price приводимо до числа
  const data = Object.fromEntries(new FormData(form).entries());
  data.price = Number(data.price);

  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = '\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043D\u044F\u2026'; // Збереження…

  try {
    if (isEdit) {
      await updateItem(id, data);
      // 10. Після успіху повертаємось у каталог із повідомленням
      location.href = 'catalog.html?updated=1';
    } else {
      await createItem(data);
      location.href = 'catalog.html?created=1';
    }
  } catch (error) {
    showFormError(error.message);
    submitBtn.disabled = false;
    submitBtn.textContent = isEdit ? '\u041E\u043D\u043E\u0432\u0438\u0442\u0438' : '\u0421\u0442\u0432\u043E\u0440\u0438\u0442\u0438';
  }
}

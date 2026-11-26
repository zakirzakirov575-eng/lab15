const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000/api'
  : 'https://your-backend-service.onrender.com/api';

let authToken = localStorage.getItem('jwt_token') || '';

const statusBadge = document.getElementById('status-badge');
const authMessage = document.getElementById('auth-message');
const itemsList = document.getElementById('items-list');

async function checkApiHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    const data = await response.json();
    if (data.status === 'ok' && data.db_connected) {
      statusBadge.textContent = 'API и Облачная БД: Online';
      statusBadge.className = 'badge online';
    } else {
      throw new Error('DB disconnected');
    }
  } catch (err) {
    statusBadge.textContent = 'Ошибка подключения к API';
    statusBadge.className = 'badge offline';
  }
}

async function fetchItems() {
  try {
    const response = await fetch(`${API_BASE_URL}/items`);
    const items = await response.json();
    itemsList.innerHTML = '';
    if (items.length === 0) {
      itemsList.innerHTML = '<li>Записей пока нет.</li>';
      return;
    }
    items.forEach(item => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${item.title}</strong><p>${item.description || ''}</p>`;
      itemsList.appendChild(li);
    });
  } catch (err) {
    itemsList.innerHTML = '<li>Не удалось загрузить данные.</li>';
  }
}

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('reg-username').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;

  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password })
  });
  const data = await res.json();
  authMessage.textContent = res.ok ? `Пользователь ${data.user.username} зарегистрирован!` : data.message;
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (res.ok) {
    authToken = data.token;
    localStorage.setItem('jwt_token', authToken);
    authMessage.textContent = `Вы вошли как ${data.user.username}`;
  } else {
    authMessage.textContent = data.message;
  }
});

document.getElementById('item-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!authToken) {
    authMessage.textContent = 'Сначала выполните вход для получения JWT-токена!';
    return;
  }
  const title = document.getElementById('item-title').value;
  const description = document.getElementById('item-desc').value;

  const res = await fetch(`${API_BASE_URL}/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    },
    body: JSON.stringify({ title, description })
  });

  if (res.ok) {
    document.getElementById('item-form').reset();
    fetchItems();
  } else {
    const errData = await res.json();
    authMessage.textContent = errData.message;
  }
});

document.getElementById('refresh-btn').addEventListener('click', fetchItems);

checkApiHealth();
fetchItems();

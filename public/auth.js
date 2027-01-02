const API_BASE_URL = 'http://localhost:3000';

const loginTab = document.getElementById('login-tab');
const registerTab = document.getElementById('register-tab');
const loginPanel = document.getElementById('login-panel');
const registerPanel = document.getElementById('register-panel');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authMessage = document.getElementById('auth-message');

// Show a message in the shared login and registration message area.
function showAuthMessage(message, type = 'error') {
  authMessage.textContent = message;
  authMessage.style.color = type === 'success' ? '#258f73' : '#a33f4b';
}

// Show one form and update the selected tab's appearance and accessibility state.
function showAuthForm(formName) {
  const showLogin = formName === 'login';

  loginPanel.hidden = !showLogin;
  registerPanel.hidden = showLogin;
  loginTab.classList.toggle('is-active', showLogin);
  registerTab.classList.toggle('is-active', !showLogin);
  loginTab.setAttribute('aria-selected', String(showLogin));
  registerTab.setAttribute('aria-selected', String(!showLogin));
  loginTab.tabIndex = showLogin ? 0 : -1;
  registerTab.tabIndex = showLogin ? -1 : 0;
}

loginTab.addEventListener('click', () => {
  showAuthForm('login');
  showAuthMessage('');
});

registerTab.addEventListener('click', () => {
  showAuthForm('register');
  showAuthMessage('');
});

document.getElementById('open-register').addEventListener('click', () => {
  showAuthForm('register');
  showAuthMessage('');
});

document.getElementById('open-login').addEventListener('click', () => {
  showAuthForm('login');
  showAuthMessage('');
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showAuthMessage('');

  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  if (!name || !email || !password) {
    showAuthMessage('Please enter your name, email, and password.');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name, email, password })
    });

    const result = await response.json();
    if (!response.ok) {
      showAuthMessage(result.message || 'Registration failed. Please try again.');
      return;
    }

    registerForm.reset();
    document.getElementById('login-email').value = email;
    showAuthForm('login');
    showAuthMessage(result.message || 'Account created. You can now log in.', 'success');
  } catch (error) {
    console.error('Registration request failed:', error);
    showAuthMessage('Could not connect to the server. Please try again.');
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showAuthMessage('');

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) {
    showAuthMessage('Please enter your email and password.');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();
    if (!response.ok) {
      showAuthMessage(result.message || 'Login failed. Please check your details.');
      return;
    }

    window.location.href = 'dashboard.html';
  } catch (error) {
    console.error('Login request failed:', error);
    showAuthMessage('Could not connect to the server. Please try again.');
  }
});

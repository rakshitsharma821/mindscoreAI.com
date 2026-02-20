const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not defined");
}

// 🔐 Token Management
export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('authToken');
}

export function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('authToken', token);
  // Also set cookie for middleware
  document.cookie = `authToken=${token}; path=/; max-age=604800`; // 7 days
}

export function removeToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('authToken');
  // Clear cookie
  document.cookie = 'authToken=; path=/; max-age=0';
}

export function getAuthHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
}

// ✅ AUTH APIS
export async function registerUser(email: string, password: string) {
  try {
    console.log('🔵 Registering user:', email);
    console.log('🔵 API URL:', API_URL);
    
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    console.log('🟢 Response status:', res.status);
    const data = await res.json();
    console.log('🟢 Response data:', data);

    if (!res.ok) {
      throw new Error(data.message || 'Registration failed');
    }

    setToken(data.token);
    return data;
  } catch (error) {
    console.error('🔴 Registration error:', error);
    throw error;
  }
}

export async function loginUser(email: string, password: string) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || 'Login failed');
  }

  const data = await res.json();
  setToken(data.token);
  return data;
}

export async function getCurrentUser() {
  const res = await fetch(`${API_URL}/api/auth/me`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!res.ok) throw new Error('Failed to get user');
  return res.json();
}

// 📋 QUESTIONS APIS
export async function getQuestions() {
  const res = await fetch(`${API_URL}/api/questions`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!res.ok) throw new Error('Failed to fetch questions');
  return res.json();
}

export async function submitAnswers(answers: Array<{ questionId: string; selectedOptionScore: number }>) {
  const res = await fetch(`${API_URL}/api/questions/submit-answers`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ answers }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || 'Failed to submit answers');
  }

  return res.json();
}

export async function seedQuestions() {
  const res = await fetch(`${API_URL}/api/questions/seed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) throw new Error('Failed to seed questions');
  return res.json();
}

// 📊 RESULTS APIS
export async function saveResult(score: number, message: string) {
  const res = await fetch(`${API_URL}/api/result`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ score, message }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || 'Failed to save result');
  }

  return res.json();
}

export async function getLatestResult() {
  const res = await fetch(`${API_URL}/api/result/latest`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!res.ok) throw new Error('No result found');
  return res.json();
}

// 🔗 BLOCKCHAIN APIS
export async function generateWalletToken(walletAddress: string) {
  const res = await fetch(`${API_URL}/api/blockchain/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address: walletAddress }),
  });

  if (!res.ok) throw new Error('Failed to generate wallet token');
  return res.json();
}

// 💬 EMOTION/CHAT APIS (For AI check-in)
export async function sendEmotion(text: string) {
  const res = await fetch(`${API_URL}/api/emotion`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ text }),
  });

  if (!res.ok) throw new Error("API failed");
  return res.json();
}

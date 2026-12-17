const API = '/api';

export async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });
  const data = await response.json().catch(() => ({}));

  if (response.status === 401 && token) {
    localStorage.removeItem('pmh-session');
    window.dispatchEvent(new Event('pmh:session-expired'));
  }
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function checkHealth() {
  return request('/health');
}

export function validateChain() {
  return request('/chain/validate');
}

export function getRecords() {
  return request('/records');
}

export function createRecord(payload) {
  return request('/records', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function verifyRecord(query) {
  return request(`/records/verify/${encodeURIComponent(query.trim())}`);
}

export function tamperRecord(id, payload) {
  return request(`/records/${encodeURIComponent(id)}/tamper`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

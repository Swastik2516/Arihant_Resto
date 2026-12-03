export interface ManagerData {
  _id: string;
  name: string;
  username: string;
  role: string;
  accountStatus: string;
  lastLogin?: string;
  createdAt: string;
}

interface ApiError { error: string }

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...options.headers,
    },
  });

  const text = await res.text();
  let data: T | ApiError;
  try {
    data = JSON.parse(text) as T | ApiError;
  } catch {
    throw new Error(`Server returned unexpected response (HTTP ${res.status})`);
  }

  if (!res.ok) {
    throw new Error((data as ApiError).error ?? 'Request failed');
  }

  return data as T;
}

export async function apiLogin(username: string, password: string): Promise<ManagerData> {
  const data = await apiFetch<{ manager: ManagerData }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return data.manager;
}

export async function apiMe(): Promise<ManagerData> {
  const data = await apiFetch<{ manager: ManagerData }>('/api/auth/me');
  return data.manager;
}

export async function apiLogout(): Promise<void> {
  await apiFetch<{ message: string }>('/api/auth/logout', { method: 'POST' });
}

export async function apiGet<T>(path: string): Promise<T> {
  const data = await apiFetch<{ data: T }>(path);
  return data.data;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const data = await apiFetch<{ data: T }>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return data.data;
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  const data = await apiFetch<{ data: T }>(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return data.data;
}

export async function apiDelete<T>(path: string): Promise<T> {
  const data = await apiFetch<{ data: T }>(path, { method: 'DELETE' });
  return data.data;
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const data = await apiFetch<{ data: T }>(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  return data.data;
}

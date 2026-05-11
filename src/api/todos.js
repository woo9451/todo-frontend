const raw = import.meta.env.VITE_API_BASE
const BASE = (
  typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : '/todos'
).replace(/\/$/, '')

function buildUrl(pathSuffix = '', query = {}) {
  const path = `${BASE}${pathSuffix}`
  const url = BASE.startsWith('http')
    ? new URL(path)
    : new URL(path, window.location.origin)
  Object.entries(query).forEach(([k, v]) => {
    if (v != null && v !== '') url.searchParams.set(k, String(v))
  })
  return url.toString()
}

async function handleResponse(res) {
  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text }
    }
  }
  if (!res.ok) {
    throw new Error(data?.message || `요청 실패 (${res.status})`)
  }
  return data
}

export function getTodos(date) {
  const query = date ? { date } : {}
  return fetch(buildUrl('', query)).then(handleResponse)
}

export function createTodo({ content, date }) {
  return fetch(buildUrl(''), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, date }),
  }).then(handleResponse)
}

export function updateTodo(id, patch) {
  return fetch(buildUrl(`/${id}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  }).then(handleResponse)
}

export function deleteTodo(id) {
  return fetch(buildUrl(`/${id}`), { method: 'DELETE' }).then(handleResponse)
}

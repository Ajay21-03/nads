// In production (Vercel), VITE_API_URL points to the Railway backend.
// In development, it's empty so the Vite proxy handles /api → localhost:8080
const BASE = (import.meta.env.VITE_API_URL || '') + '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `HTTP ${res.status}`)
  }
  return res.json()
}

export async function uploadFiles(pcapFile, kismetFile) {
  const form = new FormData()
  if (pcapFile)   form.append('pcapFile',   pcapFile)
  if (kismetFile) form.append('kismetFile', kismetFile)
  return request('/upload', { method: 'POST', body: form })
}

export async function runAnalysis(analysisId) {
  return request('/analyze', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ analysisId }),
  })
}

export async function healthCheck() {
  return request('/health')
}

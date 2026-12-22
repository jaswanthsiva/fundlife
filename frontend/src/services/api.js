import { SEED_DATA } from '../data/seedData'

const STORAGE_KEY = 'blood_bridge_state_v2'
const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

const clone = (val) => JSON.parse(JSON.stringify(val))

const readStore = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const initial = clone(SEED_DATA)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
      return initial
    }
    const parsed = JSON.parse(raw)
    return {
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : clone(SEED_DATA.campaigns),
      blood_requests: Array.isArray(parsed.blood_requests) ? parsed.blood_requests : clone(SEED_DATA.blood_requests),
      verified_donors: Array.isArray(parsed.verified_donors) ? parsed.verified_donors : clone(SEED_DATA.verified_donors),
      sos_responses: Array.isArray(parsed.sos_responses) ? parsed.sos_responses : clone(SEED_DATA.sos_responses),
      donations: Array.isArray(parsed.donations) ? parsed.donations : clone(SEED_DATA.donations),
    }
  } catch {
    return clone(SEED_DATA)
  }
}

const writeStore = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota issues
  }
  return state
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 1500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function loadInitialData() {
  try {
    await fetchWithTimeout(`${API_BASE}/api/health`, {}, 1200)
    const [campaigns, blood_requests, verified_donors, sos_responses, donations] = await Promise.all([
      fetchWithTimeout(`${API_BASE}/api/campaigns`),
      fetchWithTimeout(`${API_BASE}/api/blood-requests`),
      fetchWithTimeout(`${API_BASE}/api/verified-donors`),
      fetchWithTimeout(`${API_BASE}/api/sos-responses`),
      fetchWithTimeout(`${API_BASE}/api/donations`),
    ])
    return {
      mode: 'api',
      data: { campaigns, blood_requests, verified_donors, sos_responses, donations },
    }
  } catch {
    return {
      mode: 'local',
      data: readStore(),
    }
  }
}

export async function createCampaign(payload, mode) {
  if (mode === 'api') {
    return fetchWithTimeout(`${API_BASE}/api/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }
  const store = readStore()
  const newCamp = {
    ...payload,
    id: Date.now(),
    funds_collected: 0,
    donors_count: 0,
    verified: false,
    created_at: new Date().toISOString(),
  }
  store.campaigns.unshift(newCamp)
  writeStore(store)
  return newCamp
}

export async function donateToCampaign(campaignId, payload, mode) {
  if (mode === 'api') {
    return fetchWithTimeout(`${API_BASE}/api/campaigns/${campaignId}/donate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }
  const store = readStore()
  const target = store.campaigns.find((c) => c.id === campaignId)
  if (!target) throw new Error('Campaign not found')
  target.funds_collected += Number(payload.amount)
  target.donors_count = (target.donors_count || 0) + 1
  const entry = {
    id: Date.now(),
    campaign_id: campaignId,
    campaign_title: target.title,
    donor_name: payload.donor_name,
    amount: Number(payload.amount),
    message: payload.message || '',
    created_at: new Date().toISOString(),
  }
  store.donations.unshift(entry)
  writeStore(store)
  return { campaign: target, donation: entry }
}

export async function deleteCampaign(campaignId, mode) {
  if (mode === 'api') {
    await fetchWithTimeout(`${API_BASE}/api/campaigns/${campaignId}`, { method: 'DELETE' })
    return
  }
  const store = readStore()
  store.campaigns = store.campaigns.filter((c) => c.id !== campaignId)
  writeStore(store)
}

export async function createBloodRequest(payload, mode) {
  if (mode === 'api') {
    return fetchWithTimeout(`${API_BASE}/api/blood-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }
  const store = readStore()
  const newReq = {
    ...payload,
    id: Date.now(),
    blood_group: payload.blood_group.toUpperCase(),
    created_at: new Date().toISOString(),
  }
  store.blood_requests.unshift(newReq)
  writeStore(store)
  return newReq
}

export async function updateBloodRequestStatus(requestId, status, mode) {
  if (mode === 'api') {
    return fetchWithTimeout(`${API_BASE}/api/blood-requests/${requestId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
  }
  const store = readStore()
  const target = store.blood_requests.find((r) => r.id === requestId)
  if (!target) throw new Error('Request not found')
  target.status = status
  writeStore(store)
  return target
}

export async function deleteBloodRequest(requestId, mode) {
  if (mode === 'api') {
    await fetchWithTimeout(`${API_BASE}/api/blood-requests/${requestId}`, { method: 'DELETE' })
    return
  }
  const store = readStore()
  store.blood_requests = store.blood_requests.filter((r) => r.id !== requestId)
  writeStore(store)
}

export async function createSOSResponse(payload, mode) {
  if (mode === 'api') {
    return fetchWithTimeout(`${API_BASE}/api/respond-sos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }
  const store = readStore()
  const entry = {
    ...payload,
    id: Date.now(),
    blood_group: payload.blood_group.toUpperCase(),
    created_at: new Date().toISOString(),
  }
  store.sos_responses.unshift(entry)
  writeStore(store)
  return entry
}

export async function createDonor(payload, mode) {
  if (mode === 'api') {
    return fetchWithTimeout(`${API_BASE}/api/verified-donors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }
  const store = readStore()
  const newDonor = {
    ...payload,
    id: Date.now(),
    blood_group: payload.blood_group.toUpperCase(),
    donations: 0,
  }
  store.verified_donors.unshift(newDonor)
  writeStore(store)
  return newDonor
}

export async function updateDonorStatus(donorId, status, mode) {
  if (mode === 'api') {
    return fetchWithTimeout(`${API_BASE}/api/verified-donors/${donorId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
  }
  const store = readStore()
  const target = store.verified_donors.find((d) => d.id === donorId)
  if (!target) throw new Error('Donor not found')
  target.status = status
  writeStore(store)
  return target
}

export function resetLocalDemoData() {
  const fresh = clone(SEED_DATA)
  writeStore(fresh)
  return fresh
}

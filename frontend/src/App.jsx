import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BLOOD_GROUPS,
  DONOR_STATUS_OPTIONS,
  STATUS_OPTIONS,
  formatCompactINR,
  formatINR,
  formatTimeAgo,
} from './data/seedData'
import {
  createBloodRequest,
  createCampaign,
  createDonor,
  createSOSResponse,
  deleteBloodRequest,
  deleteCampaign,
  donateToCampaign,
  loadInitialData,
  resetLocalDemoData,
  updateBloodRequestStatus,
  updateDonorStatus,
} from './services/api'
import Modal from './components/Modal'
import CompatibilityModal from './components/CompatibilityModal'
import {
  ActivityIcon,
  AlertIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  DropletIcon,
  HeartHandshakeIcon,
  InfoIcon,
  LogoMark,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  TrashIcon,
  UsersIcon,
} from './components/Icons'
import './App.css'

const URGENCY_RANK = { Critical: 0, Urgent: 1, High: 2, Normal: 3, Fulfilled: 4 }
const DONATION_PRESETS = [500, 1000, 2500, 5000]
const NEXT_DONOR_STATUS = {
  Available: 'Online',
  Online: 'Active',
  Active: 'Busy',
  Busy: 'Available',
}

function App() {
  const [mode, setMode] = useState('local')
  const [loading, setLoading] = useState(true)

  const [campaigns, setCampaigns] = useState([])
  const [bloodRequests, setBloodRequests] = useState([])
  const [donors, setDonors] = useState([])
  const [responses, setResponses] = useState([])
  const [donations, setDonations] = useState([])

  // Filters & view state
  const [searchTerm, setSearchTerm] = useState('')
  const [bloodFilter, setBloodFilter] = useState('ALL')
  const [showFulfilled, setShowFulfilled] = useState(true)
  const [mobileTab, setMobileTab] = useState('sos')

  // Modal state
  const [activeModal, setActiveModal] = useState(null)
  // activeModal can be: 'sos' | 'fund' | 'donor' | 'compat' | { type: 'respond', request } | { type: 'donate', campaign }

  // Donation modal amount helper
  const [donationAmount, setDonationAmount] = useState(1000)

  // Toasts & copied feedback
  const [toasts, setToasts] = useState([])
  const [copiedKey, setCopiedKey] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const pushToast = useCallback((message, tone = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  useEffect(() => {
    let active = true
    loadInitialData().then(({ mode: detectedMode, data }) => {
      if (!active) return
      setMode(detectedMode)
      setCampaigns(data.campaigns)
      setBloodRequests(data.blood_requests)
      setDonors(data.verified_donors)
      setResponses(data.sos_responses)
      setDonations(data.donations || [])
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const copyText = useCallback(
    async (text, key, label = 'Copied') => {
      try {
        await navigator.clipboard.writeText(text)
        setCopiedKey(key)
        pushToast(`${label}: ${text}`, 'emerald')
        setTimeout(() => setCopiedKey(''), 1800)
      } catch {
        pushToast('Unable to copy to clipboard', 'rose')
      }
    },
    [pushToast],
  )

  // Computed KPI metrics
  const stats = useMemo(() => {
    const activeSos = bloodRequests.filter((r) => r.status !== 'Fulfilled')
    const criticalCount = activeSos.filter((r) => r.status === 'Critical').length
    const totalRaised = campaigns.reduce((sum, c) => sum + (Number(c.funds_collected) || 0), 0)
    const totalGoal = campaigns.reduce((sum, c) => sum + (Number(c.funds_required) || 0), 0)
    const readyDonors = donors.filter((d) => d.status !== 'Busy').length
    return {
      activeSosCount: activeSos.length,
      criticalCount,
      totalRaised,
      totalGoal,
      readyDonors,
      totalDonors: donors.length,
      totalResponses: responses.length,
    }
  }, [bloodRequests, campaigns, donors, responses])

  // Filtered datasets
  const query = searchTerm.trim().toLowerCase()

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (!query) return true
      return [c.title, c.org_name, c.address, c.category, c.email, c.summary]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query))
    })
  }, [campaigns, query])

  const filteredRequests = useMemo(() => {
    return bloodRequests
      .filter((r) => {
        if (!showFulfilled && r.status === 'Fulfilled') return false
        if (bloodFilter !== 'ALL' && r.blood_group !== bloodFilter) return false
        if (!query) return true
        return [r.hospital, r.blood_group, r.loc, r.status, r.contact, r.note]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(query))
      })
      .sort((a, b) => (URGENCY_RANK[a.status] ?? 9) - (URGENCY_RANK[b.status] ?? 9))
  }, [bloodRequests, bloodFilter, query, showFulfilled])

  const filteredDonors = useMemo(() => {
    return donors.filter((d) => {
      if (bloodFilter !== 'ALL' && d.blood_group !== bloodFilter) return false
      if (!query) return true
      return [d.name, d.blood_group, d.loc, d.status, d.phone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query))
    })
  }, [donors, bloodFilter, query])

  // Handlers
  const handleAddSOS = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const f = new FormData(e.target)
      const payload = {
        hospital: f.get('hospital').trim(),
        blood_group: f.get('blood_group'),
        units: Number(f.get('units')) || 1,
        loc: f.get('loc').trim(),
        status: f.get('status'),
        contact: f.get('contact').trim(),
        note: f.get('note').trim(),
      }
      const created = await createBloodRequest(payload, mode)
      setBloodRequests((prev) => [created, ...prev])
      setActiveModal(null)
      setMobileTab('sos')
      pushToast(`SOS broadcasted for ${created.blood_group} at ${created.hospital}`, 'rose')
    } catch {
      pushToast('Could not broadcast SOS. Please try again.', 'rose')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleSOSStatus = async (req) => {
    const nextStatus = req.status === 'Fulfilled' ? 'Urgent' : 'Fulfilled'
    try {
      const updated = await updateBloodRequestStatus(req.id, nextStatus, mode)
      setBloodRequests((prev) => prev.map((r) => (r.id === req.id ? updated : r)))
      pushToast(
        nextStatus === 'Fulfilled'
          ? `Marked ${req.hospital} request as Fulfilled`
          : `Reopened ${req.hospital} request as Urgent`,
        nextStatus === 'Fulfilled' ? 'emerald' : 'amber',
      )
    } catch {
      pushToast('Failed to update request status', 'rose')
    }
  }

  const handleDeleteSOS = async (req) => {
    try {
      await deleteBloodRequest(req.id, mode)
      setBloodRequests((prev) => prev.filter((r) => r.id !== req.id))
      pushToast(`Removed SOS alert for ${req.hospital}`, 'info')
    } catch {
      pushToast('Failed to delete SOS alert', 'rose')
    }
  }

  const handleRespondSubmit = async (e) => {
    e.preventDefault()
    if (!activeModal?.request) return
    setSubmitting(true)
    try {
      const f = new FormData(e.target)
      const targetReq = activeModal.request
      const payload = {
        donor_name: f.get('donor_name').trim(),
        phone: f.get('phone').trim(),
        blood_group: f.get('blood_group'),
        eta: f.get('eta'),
        target_sos: targetReq.hospital,
        target_id: targetReq.id,
      }
      const created = await createSOSResponse(payload, mode)
      setResponses((prev) => [created, ...prev])
      setActiveModal(null)
      pushToast(`Response dispatched! ${created.donor_name} heading to ${targetReq.hospital}`, 'emerald')
    } catch {
      pushToast('Could not submit response', 'rose')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddFund = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const f = new FormData(e.target)
      const rawGoal = Number(String(f.get('funds_required')).replace(/[^0-9]/g, ''))
      if (!rawGoal || rawGoal < 100) {
        pushToast('Please enter a goal amount of at least ₹100', 'amber')
        setSubmitting(false)
        return
      }
      const payload = {
        title: f.get('title').trim(),
        org_name: f.get('org_name').trim() || 'Community',
        category: f.get('category'),
        summary: f.get('summary').trim(),
        address: f.get('address').trim(),
        email: f.get('email').trim(),
        funds_required: rawGoal,
      }
      const created = await createCampaign(payload, mode)
      setCampaigns((prev) => [created, ...prev])
      setActiveModal(null)
      setMobileTab('funds')
      pushToast(`Fundraiser "${created.title}" launched`, 'sky')
    } catch {
      pushToast('Could not create fundraiser', 'rose')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDonateSubmit = async (e) => {
    e.preventDefault()
    if (!activeModal?.campaign) return
    const amount = Number(donationAmount)
    if (!amount || amount < 50) {
      pushToast('Minimum contribution is ₹50', 'amber')
      return
    }
    setSubmitting(true)
    try {
      const f = new FormData(e.target)
      const payload = {
        donor_name: f.get('donor_name').trim() || 'Anonymous Supporter',
        amount,
        message: f.get('message').trim(),
      }
      const { campaign, donation } = await donateToCampaign(activeModal.campaign.id, payload, mode)
      setCampaigns((prev) => prev.map((c) => (c.id === campaign.id ? campaign : c)))
      setDonations((prev) => [donation, ...prev])
      setActiveModal(null)
      pushToast(`Thank you! ${formatINR(amount)} contributed to ${campaign.title}`, 'emerald')
    } catch {
      pushToast('Contribution could not be recorded', 'rose')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteCampaign = async (camp) => {
    try {
      await deleteCampaign(camp.id, mode)
      setCampaigns((prev) => prev.filter((c) => c.id !== camp.id))
      pushToast(`Removed fundraiser "${camp.title}"`, 'info')
    } catch {
      pushToast('Could not remove fundraiser', 'rose')
    }
  }

  const handleAddDonor = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const f = new FormData(e.target)
      const payload = {
        name: f.get('name').trim(),
        blood_group: f.get('blood_group'),
        loc: f.get('loc').trim(),
        phone: f.get('phone').trim(),
        status: f.get('status'),
      }
      const created = await createDonor(payload, mode)
      setDonors((prev) => [created, ...prev])
      setActiveModal(null)
      setMobileTab('donors')
      pushToast(`${created.name} (${created.blood_group}) registered as a volunteer`, 'emerald')
    } catch {
      pushToast('Could not register volunteer', 'rose')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCycleDonorStatus = async (donor) => {
    const next = NEXT_DONOR_STATUS[donor.status] || 'Available'
    try {
      const updated = await updateDonorStatus(donor.id, next, mode)
      setDonors((prev) => prev.map((d) => (d.id === donor.id ? updated : d)))
      pushToast(`${donor.name} is now marked ${next}`, next === 'Busy' ? 'amber' : 'emerald')
    } catch {
      pushToast('Could not update donor status', 'rose')
    }
  }

  const handleResetDemo = () => {
    const fresh = resetLocalDemoData()
    setCampaigns(fresh.campaigns)
    setBloodRequests(fresh.blood_requests)
    setDonors(fresh.verified_donors)
    setResponses(fresh.sos_responses)
    setDonations(fresh.donations)
    setSearchTerm('')
    setBloodFilter('ALL')
    setShowFulfilled(true)
    pushToast('Demo workspace restored to initial seed data', 'info')
  }

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true">
        <div className="ambient-orb orb-rose" />
        <div className="ambient-orb orb-sky" />
        <div className="ambient-orb orb-emerald" />
        <div className="grid-pattern" />
      </div>

      {/* COMMAND HEADER */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <LogoMark className="brand-logo-svg" />
            <div className="brand-copy">
              <div className="brand-title-row">
                <h1 className="brand-wordmark">
                  BLOOD<span>BRIDGE</span>
                </h1>
                <span
                  className={`sync-pill ${mode === 'api' ? 'is-live' : 'is-local'}`}
                  title={
                    mode === 'api'
                      ? 'Connected to live FastAPI backend'
                      : 'Running standalone with browser localStorage sync'
                  }
                >
                  <span className="sync-dot" />
                  {mode === 'api' ? 'Live API' : 'Local Sync'}
                </span>
              </div>
              <p className="brand-tagline">Linking hearts to save lives · Visakhapatnam Command</p>
            </div>
          </div>

          <div className="search-wrap">
            <SearchIcon className="search-icon" />
            <input
              type="search"
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search hospital, blood group, area, donor..."
              aria-label="Search blood requests, fundraisers, and volunteers"
            />
            {searchTerm && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="header-cta-group">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setActiveModal('donor')}
            >
              <UsersIcon className="icon-xs" />
              <span>Join Donor</span>
            </button>
            <button
              type="button"
              className="btn btn-sky-outline"
              onClick={() => setActiveModal('fund')}
            >
              <PlusIcon className="icon-xs" />
              <span>Raise Fund</span>
            </button>
            <button
              type="button"
              className="btn btn-rose"
              onClick={() => setActiveModal('sos')}
            >
              <AlertIcon className="icon-xs" />
              <span>Broadcast SOS</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* EXECUTIVE KPI STRIP */}
        <section className="kpi-grid" aria-label="Live command metrics">
          <div className="kpi-card kpi-rose">
            <div className="kpi-top">
              <span className="kpi-label">Active SOS Alerts</span>
              <span className="kpi-icon-wrap">
                <DropletIcon className="icon-sm" />
              </span>
            </div>
            <div className="kpi-value">{stats.activeSosCount}</div>
            <div className="kpi-foot">
              <span className="kpi-chip chip-rose">{stats.criticalCount} Critical</span>
              <span>awaiting dispatch</span>
            </div>
          </div>

          <div className="kpi-card kpi-sky">
            <div className="kpi-top">
              <span className="kpi-label">Total Funds Raised</span>
              <span className="kpi-icon-wrap">
                <HeartHandshakeIcon className="icon-sm" />
              </span>
            </div>
            <div className="kpi-value">{formatCompactINR(stats.totalRaised)}</div>
            <div className="kpi-foot">
              <span className="kpi-chip chip-sky">
                {stats.totalGoal > 0 ? `${Math.round((stats.totalRaised / stats.totalGoal) * 100)}%` : '0%'}
              </span>
              <span>of {formatCompactINR(stats.totalGoal)} goal</span>
            </div>
          </div>

          <div className="kpi-card kpi-emerald">
            <div className="kpi-top">
              <span className="kpi-label">Ready Volunteers</span>
              <span className="kpi-icon-wrap">
                <UsersIcon className="icon-sm" />
              </span>
            </div>
            <div className="kpi-value">{stats.readyDonors}</div>
            <div className="kpi-foot">
              <span className="kpi-chip chip-emerald">Online</span>
              <span>of {stats.totalDonors} verified donors</span>
            </div>
          </div>

          <div className="kpi-card kpi-amber">
            <div className="kpi-top">
              <span className="kpi-label">Responses Dispatched</span>
              <span className="kpi-icon-wrap">
                <ActivityIcon className="icon-sm" />
              </span>
            </div>
            <div className="kpi-value">{stats.totalResponses}</div>
            <div className="kpi-foot">
              <span className="kpi-chip chip-amber">{donations.length} Gifts</span>
              <span>recorded this session</span>
            </div>
          </div>
        </section>

        {/* FILTER & QUICK ACTIONS BAR */}
        <section className="toolbar" aria-label="Filters">
          <div className="filter-group">
            <span className="filter-caption">Blood Group</span>
            <div className="pill-scroller">
              <button
                type="button"
                className={`filter-pill ${bloodFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setBloodFilter('ALL')}
              >
                All Types
              </button>
              {BLOOD_GROUPS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  className={`filter-pill mono ${bloodFilter === bg ? 'active' : ''}`}
                  onClick={() => setBloodFilter(bloodFilter === bg ? 'ALL' : bg)}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          <div className="toolbar-right">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={showFulfilled}
                onChange={(e) => setShowFulfilled(e.target.checked)}
              />
              <span className="toggle-track" aria-hidden="true">
                <span className="toggle-thumb" />
              </span>
              <span>Show Fulfilled</span>
            </label>

            <button
              type="button"
              className="btn-subtle"
              onClick={() => setActiveModal('compat')}
            >
              <InfoIcon className="icon-xs" />
              <span>Compatibility Guide</span>
            </button>
          </div>
        </section>

        {/* MOBILE SECTION TABS */}
        <nav className="mobile-tabs" aria-label="Dashboard sections">
          <button
            type="button"
            className={`mobile-tab ${mobileTab === 'sos' ? 'active tab-rose' : ''}`}
            onClick={() => setMobileTab('sos')}
          >
            SOS ({filteredRequests.length})
          </button>
          <button
            type="button"
            className={`mobile-tab ${mobileTab === 'funds' ? 'active tab-sky' : ''}`}
            onClick={() => setMobileTab('funds')}
          >
            Funds ({filteredCampaigns.length})
          </button>
          <button
            type="button"
            className={`mobile-tab ${mobileTab === 'donors' ? 'active tab-emerald' : ''}`}
            onClick={() => setMobileTab('donors')}
          >
            Donors ({filteredDonors.length})
          </button>
        </nav>

        {/* 3-COLUMN WORKSPACE GRID */}
        {loading ? (
          <div className="loading-grid">
            {[1, 2, 3].map((col) => (
              <div key={col} className="skeleton-col">
                <div className="skeleton-head" />
                <div className="skeleton-card" />
                <div className="skeleton-card" />
              </div>
            ))}
          </div>
        ) : (
          <div className="workspace-grid">
            {/* COLUMN 1: FUNDRAISERS */}
            <section
              className={`panel-col ${mobileTab === 'funds' ? 'is-mobile-active' : ''}`}
              aria-label="Medical Fundraisers"
            >
              <div className="col-header">
                <div className="col-title-wrap">
                  <span className="status-beacon beacon-sky" />
                  <h2>Medical Fundraisers</h2>
                  <span className="col-count">{filteredCampaigns.length}</span>
                </div>
                <button
                  type="button"
                  className="col-mini-btn sky"
                  onClick={() => setActiveModal('fund')}
                >
                  + New
                </button>
              </div>

              <div className="col-scroll">
                {filteredCampaigns.length === 0 ? (
                  <div className="empty-state">
                    <p>No fundraisers match your search.</p>
                    <button type="button" className="btn btn-sky-outline" onClick={() => setSearchTerm('')}>
                      Clear Search
                    </button>
                  </div>
                ) : (
                  filteredCampaigns.map((camp) => {
                    const goal = Math.max(1, Number(camp.funds_required) || 1)
                    const raised = Number(camp.funds_collected) || 0
                    const pct = Math.min(100, Math.round((raised / goal) * 100))
                    const completed = raised >= goal

                    return (
                      <article key={camp.id} className="surface-card card-fund">
                        <div className="card-meta-row">
                          <div className="badge-cluster">
                            <span className="tag-pill tag-sky">{camp.category || 'Medical Aid'}</span>
                            <span className="org-label">
                              {camp.org_name}
                              {camp.verified && (
                                <ShieldCheckIcon className="verified-icon" title="Verified organization" />
                              )}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="icon-btn-muted"
                            onClick={() => handleDeleteCampaign(camp)}
                            title="Remove fundraiser"
                            aria-label={`Remove ${camp.title}`}
                          >
                            <TrashIcon className="icon-xs" />
                          </button>
                        </div>

                        <h3 className="card-title">{camp.title}</h3>
                        {camp.summary && <p className="card-summary">{camp.summary}</p>}

                        <div className="meta-details">
                          <span>
                            <MapPinIcon className="icon-xxs" />
                            {camp.address}
                          </span>
                          <span>
                            <MailIcon className="icon-xxs" />
                            {camp.email}
                          </span>
                        </div>

                        <div className="progress-block">
                          <div className="progress-stats">
                            <div>
                              <strong className="money-raised">{formatINR(raised)}</strong>
                              <span className="money-goal"> of {formatINR(goal)}</span>
                            </div>
                            <span className={`pct-label ${completed ? 'is-complete' : ''}`}>{pct}%</span>
                          </div>
                          <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                            <div
                              className={`progress-fill ${completed ? 'fill-emerald' : 'fill-sky'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="card-footer-row">
                          <span className="supporters-note">
                            {camp.donors_count || 0} donors · {formatTimeAgo(camp.created_at)}
                          </span>
                          <button
                            type="button"
                            className={`btn btn-sm ${completed ? 'btn-emerald-soft' : 'btn-sky'}`}
                            onClick={() => {
                              setDonationAmount(1000)
                              setActiveModal({ type: 'donate', campaign: camp })
                            }}
                          >
                            {completed ? 'Support More' : 'Contribute'}
                          </button>
                        </div>
                      </article>
                    )
                  })
                )}

                {donations.length > 0 && (
                  <div className="mini-feed">
                    <div className="mini-feed-head">
                      <span>Recent Contributions</span>
                      <span className="col-count">{donations.length}</span>
                    </div>
                    {donations.slice(0, 3).map((d) => (
                      <div key={d.id} className="feed-item feed-sky">
                        <div className="feed-main">
                          <strong>{d.donor_name}</strong> donated{' '}
                          <span className="mono accent-sky">{formatINR(d.amount)}</span>
                          <div className="feed-sub">{d.campaign_title}</div>
                        </div>
                        <span className="feed-time">{formatTimeAgo(d.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* COLUMN 2: EMERGENCY DISPATCH */}
            <section
              className={`panel-col ${mobileTab === 'sos' ? 'is-mobile-active' : ''}`}
              aria-label="Emergency Blood Dispatch"
            >
              <div className="col-header">
                <div className="col-title-wrap">
                  <span className="status-beacon beacon-rose pulse-beacon" />
                  <h2>Emergency Dispatch</h2>
                  <span className="col-count">{filteredRequests.length}</span>
                </div>
                <button
                  type="button"
                  className="col-mini-btn rose"
                  onClick={() => setActiveModal('sos')}
                >
                  + SOS
                </button>
              </div>

              <div className="col-scroll">
                {filteredRequests.length === 0 ? (
                  <div className="empty-state">
                    <p>No emergency alerts match the active filters.</p>
                    <button
                      type="button"
                      className="btn btn-rose-outline"
                      onClick={() => {
                        setBloodFilter('ALL')
                        setSearchTerm('')
                        setShowFulfilled(true)
                      }}
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  filteredRequests.map((req) => {
                    const isCritical = req.status === 'Critical'
                    const isFulfilled = req.status === 'Fulfilled'
                    const statusKey = req.status.toLowerCase()
                    const copyId = `sos-${req.id}`

                    return (
                      <article
                        key={req.id}
                        className={`surface-card card-sos status-${statusKey}`}
                      >
                        <div className="card-meta-row">
                          <div className="badge-cluster">
                            <span className={`blood-chip mono ${isFulfilled ? 'chip-muted' : 'chip-blood'}`}>
                              {req.blood_group}
                            </span>
                            <span className={`urgency-pill urgency-${statusKey}`}>
                              {isCritical && <span className="mini-pulse" />}
                              {req.status}
                            </span>
                            <span className="units-pill mono">
                              {req.units || 1} {Number(req.units) === 1 ? 'unit' : 'units'}
                            </span>
                          </div>
                          <span className="timestamp-note">
                            <ClockIcon className="icon-xxs" />
                            {formatTimeAgo(req.created_at)}
                          </span>
                        </div>

                        <h3 className="card-title">{req.hospital}</h3>
                        {req.note && <p className="card-summary">{req.note}</p>}

                        <div className="meta-details">
                          <span>
                            <MapPinIcon className="icon-xxs" />
                            {req.loc}
                          </span>
                          <a href={`tel:${req.contact}`} className="detail-link mono">
                            <PhoneIcon className="icon-xxs" />
                            {req.contact}
                          </a>
                          <button
                            type="button"
                            className="inline-copy-btn"
                            onClick={() => copyText(req.contact, copyId, 'Contact copied')}
                            title="Copy phone number"
                            aria-label={`Copy contact for ${req.hospital}`}
                          >
                            {copiedKey === copyId ? (
                              <CheckIcon className="icon-xxs accent-emerald" />
                            ) : (
                              <CopyIcon className="icon-xxs" />
                            )}
                          </button>
                        </div>

                        <div className="sos-actions-row">
                          {!isFulfilled ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-rose flex-1"
                              onClick={() => setActiveModal({ type: 'respond', request: req })}
                            >
                              Respond Now
                            </button>
                          ) : (
                            <span className="fulfilled-banner flex-1">
                              <CheckCircleIcon className="icon-xs" />
                              Request Fulfilled
                            </span>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => handleToggleSOSStatus(req)}
                            title={isFulfilled ? 'Reopen request' : 'Mark as fulfilled'}
                          >
                            {isFulfilled ? 'Reopen' : 'Fulfill'}
                          </button>
                          <button
                            type="button"
                            className="icon-btn-muted"
                            onClick={() => handleDeleteSOS(req)}
                            title="Delete alert"
                            aria-label={`Delete alert for ${req.hospital}`}
                          >
                            <TrashIcon className="icon-xs" />
                          </button>
                        </div>
                      </article>
                    )
                  })
                )}

                {responses.length > 0 && (
                  <div className="mini-feed">
                    <div className="mini-feed-head">
                      <span>Live Dispatch Feed</span>
                      <span className="col-count">{responses.length}</span>
                    </div>
                    {responses.slice(0, 5).map((resp) => (
                      <div key={resp.id} className="feed-item feed-emerald">
                        <div className="feed-main">
                          <strong>{resp.donor_name}</strong>{' '}
                          <span className="mono accent-emerald">({resp.blood_group})</span> →{' '}
                          {resp.target_sos}
                          <div className="feed-sub">
                            ETA {resp.eta || '20 mins'} · {resp.phone}
                          </div>
                        </div>
                        <span className="feed-time">{formatTimeAgo(resp.created_at)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* COLUMN 3: VERIFIED VOLUNTEERS */}
            <section
              className={`panel-col ${mobileTab === 'donors' ? 'is-mobile-active' : ''}`}
              aria-label="Verified Volunteers"
            >
              <div className="col-header">
                <div className="col-title-wrap">
                  <span className="status-beacon beacon-emerald" />
                  <h2>Verified Volunteers</h2>
                  <span className="col-count">{filteredDonors.length}</span>
                </div>
                <button
                  type="button"
                  className="col-mini-btn emerald"
                  onClick={() => setActiveModal('donor')}
                >
                  + Join
                </button>
              </div>

              <div className="col-scroll">
                {filteredDonors.length === 0 ? (
                  <div className="empty-state">
                    <p>No donors found for this blood group or query.</p>
                    <button
                      type="button"
                      className="btn btn-emerald-soft"
                      onClick={() => {
                        setBloodFilter('ALL')
                        setSearchTerm('')
                      }}
                    >
                      Show All Donors
                    </button>
                  </div>
                ) : (
                  <div className="donor-list">
                    {filteredDonors.map((donor) => {
                      const isBusy = donor.status === 'Busy'
                      const copyId = `donor-${donor.id}`
                      const initials = donor.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()

                      return (
                        <article key={donor.id} className="surface-card donor-card">
                          <div className="donor-left">
                            <div className={`donor-avatar ${isBusy ? 'is-busy' : ''}`}>
                              {initials}
                              <span className={`avatar-dot ${isBusy ? 'dot-busy' : 'dot-online'}`} />
                            </div>
                            <div className="donor-info">
                              <div className="donor-name-row">
                                <h3>{donor.name}</h3>
                                <span className="blood-chip-sm mono">{donor.blood_group}</span>
                              </div>
                              <div className="donor-meta">
                                <span>
                                  <MapPinIcon className="icon-xxs" />
                                  {donor.loc}
                                </span>
                                <span className="mono">{donor.donations || 0} donations</span>
                              </div>
                            </div>
                          </div>

                          <div className="donor-right">
                            <button
                              type="button"
                              className={`donor-status-btn ${isBusy ? 'is-busy' : 'is-ready'}`}
                              onClick={() => handleCycleDonorStatus(donor)}
                              title="Click to cycle availability status"
                            >
                              {donor.status}
                            </button>
                            <div className="donor-actions">
                              <button
                                type="button"
                                className="circle-action"
                                onClick={() => copyText(donor.phone, copyId, 'Phone copied')}
                                title={`Copy ${donor.phone}`}
                                aria-label={`Copy phone number for ${donor.name}`}
                              >
                                {copiedKey === copyId ? (
                                  <CheckIcon className="icon-xs accent-emerald" />
                                ) : (
                                  <CopyIcon className="icon-xs" />
                                )}
                              </button>
                              <a
                                href={`tel:${donor.phone}`}
                                className="circle-action call"
                                title={`Call ${donor.phone}`}
                                aria-label={`Call ${donor.name}`}
                              >
                                <PhoneIcon className="icon-xs" />
                              </a>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="app-footer">
        <div className="footer-inner">
          <div className="footer-left">
            <span className="footer-brand">BLOODBRIDGE · Visakhapatnam</span>
            <span className="footer-sep">•</span>
            <span>Emergency Ambulance Helpline: <strong className="mono">108</strong></span>
          </div>
          <div className="footer-right">
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setActiveModal('compat')}
            >
              ABO Compatibility
            </button>
            {mode === 'local' && (
              <button
                type="button"
                className="footer-link-btn"
                onClick={handleResetDemo}
              >
                <RefreshIcon className="icon-xxs" />
                Reset Demo Data
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* MODALS */}
      {activeModal === 'sos' && (
        <Modal
          title="Broadcast Emergency SOS"
          subtitle="Alert verified volunteers across Visakhapatnam immediately."
          accent="rose"
          onClose={() => setActiveModal(null)}
        >
          <form onSubmit={handleAddSOS} className="modal-form">
            <label className="field">
              <span>Hospital Name *</span>
              <input name="hospital" required placeholder="e.g. KGH Visakhapatnam" className="input" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Blood Group *</span>
                <select name="blood_group" defaultValue="O-" className="input">
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Units Needed *</span>
                <input name="units" type="number" min="1" max="20" defaultValue="2" required className="input mono" />
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                <span>Urgency Level *</span>
                <select name="status" defaultValue="Critical" className="input">
                  {STATUS_OPTIONS.filter((s) => s !== 'Fulfilled').map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Contact Number *</span>
                <input name="contact" required placeholder="e.g. 98765 43210" className="input mono" />
              </label>
            </div>
            <label className="field">
              <span>Area / Location *</span>
              <input name="loc" required placeholder="e.g. MVP Colony, Main Road" className="input" />
            </label>
            <label className="field">
              <span>Patient / Ward Note</span>
              <textarea name="note" rows="2" placeholder="Optional details (e.g. ICU Gate 2, surgery standby)" className="input textarea" />
            </label>
            <div className="modal-actions-row">
              <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-rose">
                {submitting ? 'Broadcasting...' : 'Post SOS Alert'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {activeModal === 'fund' && (
        <Modal
          title="Start a Medical Fundraiser"
          subtitle="Launch a transparent campaign for urgent care or community health drives."
          accent="sky"
          onClose={() => setActiveModal(null)}
        >
          <form onSubmit={handleAddFund} className="modal-form">
            <label className="field">
              <span>Campaign Title *</span>
              <input name="title" required placeholder="e.g. Emergency Dialysis Support" className="input" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Organization / Host</span>
                <input name="org_name" placeholder="e.g. LifeCare NGO" className="input" />
              </label>
              <label className="field">
                <span>Category</span>
                <select name="category" defaultValue="Critical Care" className="input">
                  <option value="Critical Care">Critical Care</option>
                  <option value="Community Health">Community Health</option>
                  <option value="Blood Bank">Blood Bank</option>
                  <option value="Surgery Relief">Surgery Relief</option>
                </select>
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                <span>Goal Amount (₹) *</span>
                <input name="funds_required" type="number" min="100" step="100" required placeholder="100000" className="input mono" />
              </label>
              <label className="field">
                <span>Contact Email / Phone *</span>
                <input name="email" required placeholder="help@org.in" className="input" />
              </label>
            </div>
            <label className="field">
              <span>Location / Address *</span>
              <input name="address" required placeholder="e.g. Dwaraka Nagar, Vizag" className="input" />
            </label>
            <label className="field">
              <span>Short Summary</span>
              <textarea name="summary" rows="2" placeholder="Briefly describe how the funds will help..." className="input textarea" />
            </label>
            <div className="modal-actions-row">
              <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-sky">
                {submitting ? 'Launching...' : 'Launch Fundraiser'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {activeModal?.type === 'donate' && (
        <Modal
          title="Contribute to Fundraiser"
          subtitle={activeModal.campaign.title}
          accent="sky"
          onClose={() => setActiveModal(null)}
        >
          <div className="modal-context-box sky">
            <span>
              Raised <strong>{formatINR(activeModal.campaign.funds_collected)}</strong> of{' '}
              <strong>{formatINR(activeModal.campaign.funds_required)}</strong>
            </span>
            <span className="tag-pill tag-sky">{activeModal.campaign.org_name}</span>
          </div>
          <form onSubmit={handleDonateSubmit} className="modal-form">
            <div className="field">
              <span>Select Amount (₹)</span>
              <div className="preset-grid">
                {DONATION_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={`preset-btn mono ${Number(donationAmount) === amt ? 'active' : ''}`}
                    onClick={() => setDonationAmount(amt)}
                  >
                    {formatINR(amt)}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span>Custom Amount (₹) *</span>
              <input
                type="number"
                min="50"
                step="50"
                value={donationAmount}
                onChange={(e) => setDonationAmount(e.target.value)}
                required
                className="input mono"
              />
            </label>
            <label className="field">
              <span>Your Name *</span>
              <input name="donor_name" required placeholder="e.g. K. Ramesh" className="input" />
            </label>
            <label className="field">
              <span>Encouragement Note</span>
              <input name="message" placeholder="Optional message of support" className="input" />
            </label>
            <div className="modal-actions-row">
              <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-sky">
                {submitting ? 'Processing...' : `Contribute ${formatINR(donationAmount)}`}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {activeModal?.type === 'respond' && (
        <Modal
          title="Dispatch Donor Response"
          subtitle={`Confirming response to ${activeModal.request.hospital}`}
          accent="rose"
          onClose={() => setActiveModal(null)}
        >
          <div className="modal-context-box rose">
            <span className="blood-chip mono chip-blood">{activeModal.request.blood_group}</span>
            <span>
              <strong>{activeModal.request.units || 1} units</strong> · {activeModal.request.loc}
            </span>
          </div>
          <form onSubmit={handleRespondSubmit} className="modal-form">
            <label className="field">
              <span>Your Full Name *</span>
              <input name="donor_name" required placeholder="e.g. P. Jaswanth Siva" className="input" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Your Phone *</span>
                <input name="phone" required placeholder="e.g. 98855 44332" className="input mono" />
              </label>
              <label className="field">
                <span>Your Blood Group *</span>
                <select name="blood_group" defaultValue={activeModal.request.blood_group} className="input">
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Estimated Arrival (ETA)</span>
              <select name="eta" defaultValue="20 mins" className="input">
                <option value="10 mins">Within 10 mins</option>
                <option value="20 mins">Within 20 mins</option>
                <option value="30 mins">Within 30 mins</option>
                <option value="45 mins">Within 45 mins</option>
                <option value="1 hour">Within 1 hour</option>
              </select>
            </label>
            <div className="modal-actions-row">
              <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-rose">
                {submitting ? 'Confirming...' : 'Confirm Response'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {activeModal === 'donor' && (
        <Modal
          title="Register as Volunteer Donor"
          subtitle="Join the verified Visakhapatnam rapid-response donor network."
          accent="emerald"
          onClose={() => setActiveModal(null)}
        >
          <form onSubmit={handleAddDonor} className="modal-form">
            <label className="field">
              <span>Full Name *</span>
              <input name="name" required placeholder="e.g. Aditya M." className="input" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Blood Group *</span>
                <select name="blood_group" defaultValue="O+" className="input">
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Availability *</span>
                <select name="status" defaultValue="Available" className="input">
                  {DONOR_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                <span>Area / Neighborhood *</span>
                <input name="loc" required placeholder="e.g. Madhurawada" className="input" />
              </label>
              <label className="field">
                <span>Mobile Number *</span>
                <input name="phone" required placeholder="e.g. 98480 12345" className="input mono" />
              </label>
            </div>
            <div className="modal-actions-row">
              <button type="button" className="btn btn-secondary" onClick={() => setActiveModal(null)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-emerald">
                {submitting ? 'Registering...' : 'Register Volunteer'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {activeModal === 'compat' && (
        <CompatibilityModal
          onClose={() => setActiveModal(null)}
          onSelectGroup={(bg) => setBloodFilter(bg)}
        />
      )}

      {/* TOAST STACK */}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            <span className="toast-dot" />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default App

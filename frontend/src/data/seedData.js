export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']

export const STATUS_OPTIONS = ['Critical', 'Urgent', 'High', 'Normal', 'Fulfilled']

export const DONOR_STATUS_OPTIONS = ['Available', 'Online', 'Active', 'Busy']

export const BLOOD_COMPATIBILITY = {
  'O-': { donateTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], receiveFrom: ['O-'], label: 'Universal Donor' },
  'O+': { donateTo: ['O+', 'A+', 'B+', 'AB+'], receiveFrom: ['O-', 'O+'], label: 'Common Donor' },
  'A-': { donateTo: ['A-', 'A+', 'AB-', 'AB+'], receiveFrom: ['O-', 'A-'], label: 'Rare Type' },
  'A+': { donateTo: ['A+', 'AB+'], receiveFrom: ['O-', 'O+', 'A-', 'A+'], label: 'Common Type' },
  'B-': { donateTo: ['B-', 'B+', 'AB-', 'AB+'], receiveFrom: ['O-', 'B-'], label: 'Rare Type' },
  'B+': { donateTo: ['B+', 'AB+'], receiveFrom: ['O-', 'O+', 'B-', 'B+'], label: 'Common Type' },
  'AB-': { donateTo: ['AB-', 'AB+'], receiveFrom: ['O-', 'A-', 'B-', 'AB-'], label: 'Rare Plasma' },
  'AB+': { donateTo: ['AB+'], receiveFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], label: 'Universal Recipient' },
}

export const SEED_DATA = {
  campaigns: [
    {
      id: 1,
      title: 'Orphanage Med-Kit Support',
      org_name: 'Streecause',
      category: 'Community Health',
      summary: 'Supplying 120 essential first-aid kits, pediatric antibiotics, and ORS packs to three Visakhapatnam care homes.',
      address: 'VIIT Campus, Duvvada',
      email: 'contact@streecause.org',
      funds_collected: 45000,
      funds_required: 100000,
      donors_count: 38,
      verified: true,
      created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
    },
    {
      id: 2,
      title: 'Emergency Heart Surgery',
      org_name: 'LifeCare NGO',
      category: 'Critical Care',
      summary: 'Urgent valve replacement surgery for a 9-year-old patient admitted to the pediatric cardiology wing.',
      address: 'MVP Colony, Vizag',
      email: 'help@lifecare.in',
      funds_collected: 350000,
      funds_required: 500000,
      donors_count: 114,
      verified: true,
      created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    },
    {
      id: 3,
      title: 'Thalassemia Blood Drive 2026',
      org_name: 'Vizag Youth Red Cross',
      category: 'Blood Bank',
      summary: 'Funding leukodepleted blood bags, screening kits, and cold-chain storage for monthly transfusion camps.',
      address: 'Beach Road, Visakhapatnam',
      email: 'drive@vizagredcross.org',
      funds_collected: 82500,
      funds_required: 120000,
      donors_count: 64,
      verified: true,
      created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
  ],
  blood_requests: [
    {
      id: 101,
      hospital: 'City Central Hospital',
      blood_group: 'O-',
      units: 2,
      loc: 'Main Road',
      status: 'Critical',
      contact: '91234 56780',
      note: 'Trauma ward emergency — universal negative donor required immediately.',
      created_at: new Date(Date.now() - 18 * 60000).toISOString(),
    },
    {
      id: 102,
      hospital: 'Metro Emergency Care',
      blood_group: 'B+',
      units: 3,
      loc: 'MVP Colony',
      status: 'Urgent',
      contact: '98765 43210',
      note: 'Scheduled bypass surgery prep at 9:00 AM tomorrow.',
      created_at: new Date(Date.now() - 52 * 60000).toISOString(),
    },
    {
      id: 103,
      hospital: 'Seven Hills Hospital',
      blood_group: 'AB-',
      units: 1,
      loc: 'Rockdale Layout',
      status: 'Critical',
      contact: '94401 22334',
      note: 'ICU platelet replacement support needed.',
      created_at: new Date(Date.now() - 88 * 60000).toISOString(),
    },
    {
      id: 104,
      hospital: 'Apollo Health City',
      blood_group: 'A+',
      units: 2,
      loc: 'Arilova',
      status: 'High',
      contact: '95500 11223',
      note: 'Maternity ward standby units.',
      created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    },
    {
      id: 105,
      hospital: 'Indus Hospitals',
      blood_group: 'O+',
      units: 2,
      loc: 'Jagadamba',
      status: 'Normal',
      contact: '90000 55667',
      note: 'Routine orthopedic transfusion reserve.',
      created_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    },
    {
      id: 106,
      hospital: 'KGH Visakhapatnam',
      blood_group: 'B-',
      units: 2,
      loc: 'Maharanipeta',
      status: 'Urgent',
      contact: '91122 33445',
      note: 'Emergency ward transfusion desk, Gate 2.',
      created_at: new Date(Date.now() - 6 * 3600000).toISOString(),
    },
  ],
  verified_donors: [
    { id: 201, name: 'P. Jaswanth Siva', phone: '91111 33333', blood_group: 'B+', loc: 'MVP Colony', status: 'Available', donations: 5 },
    { id: 202, name: 'Raghavendra', phone: '98877 66554', blood_group: 'A-', loc: 'NAD Junction', status: 'Available', donations: 3 },
    { id: 203, name: 'Bhargava', phone: '99988 77766', blood_group: 'O+', loc: 'Seethammadhara', status: 'Online', donations: 7 },
    { id: 204, name: 'Sandeep K.', phone: '94411 22334', blood_group: 'O+', loc: 'Srikakulam', status: 'Available', donations: 2 },
    { id: 205, name: 'Meera R.', phone: '98855 44332', blood_group: 'B-', loc: 'Madhurawada', status: 'Online', donations: 4 },
    { id: 206, name: 'Anil V.', phone: '91223 34455', blood_group: 'A+', loc: 'Dwaraka Nagar', status: 'Available', donations: 6 },
    { id: 207, name: 'Sneha P.', phone: '99887 76655', blood_group: 'O-', loc: 'Pendurthi', status: 'Online', donations: 9 },
    { id: 208, name: 'Kiran T.', phone: '90000 22112', blood_group: 'AB-', loc: 'Gajuwaka', status: 'Active', donations: 3 },
    { id: 209, name: 'Suresh B.', phone: '91122 88776', blood_group: 'O+', loc: 'Arilova', status: 'Online', donations: 5 },
  ],
  sos_responses: [
    {
      id: 301,
      donor_name: 'Sneha P.',
      phone: '99887 76655',
      blood_group: 'O-',
      target_sos: 'City Central Hospital',
      target_id: 101,
      eta: '15 mins',
      created_at: new Date(Date.now() - 8 * 60000).toISOString(),
    },
  ],
  donations: [
    {
      id: 401,
      campaign_id: 2,
      campaign_title: 'Emergency Heart Surgery',
      donor_name: 'K. Ramesh',
      amount: 5000,
      message: 'Wishing a speedy recovery!',
      created_at: new Date(Date.now() - 42 * 60000).toISOString(),
    },
  ],
}

export const formatINR = (amount) => {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num)
}

export const formatCompactINR = (amount) => {
  const num = Number(amount) || 0
  if (num >= 100000) return `₹${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`
  if (num >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}K`
  return formatINR(num)
}

export const formatTimeAgo = (iso) => {
  if (!iso) return 'Just now'
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (diffSec < 60) return 'Just now'
  const mins = Math.floor(diffSec / 60)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

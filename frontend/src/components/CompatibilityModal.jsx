import { useState } from 'react'
import { BLOOD_COMPATIBILITY, BLOOD_GROUPS } from '../data/seedData'
import Modal from './Modal'

export default function CompatibilityModal({ onClose, onSelectGroup }) {
  const [active, setActive] = useState('O-')
  const info = BLOOD_COMPATIBILITY[active]

  return (
    <Modal
      title="Blood Group Compatibility Matrix"
      subtitle="Select any blood type to inspect safe red-cell donation and transfusion matches."
      accent="sky"
      onClose={onClose}
      wide
    >
      <div className="compat-pills">
        {BLOOD_GROUPS.map((bg) => (
          <button
            key={bg}
            type="button"
            className={`compat-pill ${active === bg ? 'active' : ''}`}
            onClick={() => setActive(bg)}
          >
            {bg}
          </button>
        ))}
      </div>

      <div className="compat-card">
        <div className="compat-header">
          <span className="compat-selected-bg">{active}</span>
          <span className="compat-role-tag">{info.label}</span>
        </div>

        <div className="compat-grid">
          <div className="compat-box donate">
            <h4>Can Donate To ({info.donateTo.length})</h4>
            <div className="compat-chips">
              {info.donateTo.map((g) => (
                <span key={g} className="compat-chip chip-emerald">{g}</span>
              ))}
            </div>
          </div>
          <div className="compat-box receive">
            <h4>Can Receive From ({info.receiveFrom.length})</h4>
            <div className="compat-chips">
              {info.receiveFrom.map((g) => (
                <span key={g} className="compat-chip chip-sky">{g}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="modal-actions-row">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
        >
          Close
        </button>
        <button
          type="button"
          className="btn btn-sky"
          onClick={() => {
            onSelectGroup(active)
            onClose()
          }}
        >
          Filter Dashboard by {active}
        </button>
      </div>
    </Modal>
  )
}

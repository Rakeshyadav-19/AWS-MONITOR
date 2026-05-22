'use client'
import { useState } from 'react'
import { AlertTriangle, Settings } from 'lucide-react'
import SettingsModal from '@/components/SettingsModal'

export default function NoCredentialsBanner() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div style={{
        background: 'var(--yellow-subtle)', border: '1px solid var(--yellow)',
        borderRadius: 'var(--radius)', padding: '16px 20px',
        display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24,
      }}>
        <AlertTriangle size={18} color="var(--yellow)" style={{ flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>AWS credentials not configured</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Connect your AWS account to see real-time metrics and data.</div>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)} style={{ flexShrink: 0 }}>
          <Settings size={14} />
          Configure AWS
        </button>
      </div>
      {open && <SettingsModal onClose={() => setOpen(false)} />}
    </>
  )
}

'use client'
import { useState, useEffect } from 'react'
import { X, Key, Shield, Globe, Clock, Eye, EyeOff, CheckCircle, AlertTriangle, ExternalLink, ChevronDown } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'

const REGIONS = [
  'us-east-1','us-east-2','us-west-1','us-west-2',
  'eu-west-1','eu-west-2','eu-west-3','eu-central-1',
  'ap-southeast-1','ap-southeast-2','ap-northeast-1','ap-south-1',
  'sa-east-1','ca-central-1','af-south-1','me-south-1',
]

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const { refresh } = useAuth()
  const [form, setForm] = useState({
    accessKeyId: '',
    secretAccessKey: '',
    region: 'us-east-1',
    refreshInterval: 60,
  })
  const [showSecret, setShowSecret] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState<'credentials'|'guide'>('credentials')

  const loadSettings = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/settings')
      const data = await res.json()
      if (data.settings) {
        setForm({
          accessKeyId: data.settings.accessKeyId,
          secretAccessKey: '',
          region: data.settings.region,
          refreshInterval: data.settings.refreshInterval,
        })
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const handleSave = async () => {
    if (!form.accessKeyId || !form.secretAccessKey) {
      setError('Both Access Key ID and Secret Access Key are required')
      return
    }
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSuccess(true)
      await refresh()
      setTimeout(() => { setSuccess(false); onClose() }, 1500)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        {/* Header */}
        <div style={{ padding: '20px 24px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Settings</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>Configure your AWS credentials and preferences</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, padding: '16px 24px 0' }}>
          {[['credentials', 'AWS Credentials'], ['guide', 'IAM Setup Guide']].map(([tab, label]) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              style={{
                padding: '8px 14px', border: 'none', cursor: 'pointer',
                borderRadius: 'var(--radius-sm)', fontSize: 13, fontWeight: 500,
                fontFamily: 'inherit',
                background: activeTab === tab ? 'var(--accent-subtle)' : 'transparent',
                color: activeTab === tab ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ padding: 24 }}>
          {activeTab === 'credentials' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Access Key ID */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>
                  <Key size={13} style={{ display: 'inline', marginRight: 6 }} />
                  Access Key ID
                </label>
                <input
                  className="input font-mono"
                  placeholder="AKIAIOSFODNN7EXAMPLE"
                  value={form.accessKeyId}
                  onChange={e => setForm(f => ({ ...f, accessKeyId: e.target.value }))}
                />
              </div>

              {/* Secret Access Key */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>
                  <Shield size={13} style={{ display: 'inline', marginRight: 6 }} />
                  Secret Access Key
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="input font-mono"
                    type={showSecret ? 'text' : 'password'}
                    placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                    value={form.secretAccessKey}
                    onChange={e => setForm(f => ({ ...f, secretAccessKey: e.target.value }))}
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    onClick={() => setShowSecret(s => !s)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                  >
                    {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Region */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>
                  <Globe size={13} style={{ display: 'inline', marginRight: 6 }} />
                  Default Region
                </label>
                <div style={{ position: 'relative' }}>
                  <select
                    className="input"
                    value={form.region}
                    onChange={e => setForm(f => ({ ...f, region: e.target.value }))}
                    style={{ appearance: 'none', paddingRight: 36 }}
                  >
                    {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <ChevronDown size={16} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                </div>
              </div>

              {/* Refresh Interval */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>
                  <Clock size={13} style={{ display: 'inline', marginRight: 6 }} />
                  Auto-refresh Interval: {form.refreshInterval}s
                </label>
                <input
                  type="range" min={30} max={300} step={30}
                  value={form.refreshInterval}
                  onChange={e => setForm(f => ({ ...f, refreshInterval: parseInt(e.target.value) }))}
                  style={{ width: '100%', accentColor: 'var(--accent)' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  <span>30s</span><span>5 min</span>
                </div>
              </div>

              {/* Security note */}
              <div style={{
                background: 'var(--blue-subtle)', border: '1px solid var(--blue)',
                borderRadius: 'var(--radius-sm)', padding: '10px 14px',
                fontSize: 12, color: 'var(--blue)', display: 'flex', gap: 8, alignItems: 'flex-start',
              }}>
                <Shield size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>Credentials are encrypted and stored securely in your database. Use an IAM user with read-only permissions for best security.</span>
              </div>

              {error && (
                <div style={{ background: 'var(--red-subtle)', border: '1px solid var(--red)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: 13, color: 'var(--red)', display: 'flex', gap: 8 }}>
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                  {error}
                </div>
              )}

              {success && (
                <div style={{ background: 'var(--green-subtle)', border: '1px solid var(--green)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', fontSize: 13, color: 'var(--green)', display: 'flex', gap: 8 }}>
                  <CheckCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                  Settings saved successfully!
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button className="btn-secondary" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
                <button className="btn-primary" onClick={handleSave} disabled={saving} style={{ flex: 2 }}>
                  {saving ? 'Saving...' : 'Save Credentials'}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: 15, color: 'var(--text-primary)' }}>How to create AWS IAM credentials</h3>

              {[
                { step: 1, title: 'Sign in to AWS Console', body: 'Go to console.aws.amazon.com and sign in to your AWS account.' },
                { step: 2, title: 'Open IAM Service', body: 'Search for "IAM" in the AWS services search bar and open the IAM dashboard.' },
                { step: 3, title: 'Create a new IAM User', body: 'Click "Users" → "Add users". Enter a username like "cloud-monitor-readonly". Select "Access key - Programmatic access".' },
                { step: 4, title: 'Attach Permissions', body: 'Attach the following AWS managed policies: ReadOnlyAccess (or custom policy below). This grants read-only access to all services.' },
                { step: 5, title: 'Get your credentials', body: 'After creating the user, download or copy the Access Key ID and Secret Access Key. You will only see the secret key once!' },
              ].map(item => (
                <div key={item.step} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                    background: 'var(--accent)', color: 'white',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700,
                  }}>{item.step}</div>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{item.title}</div>
                    <div>{item.body}</div>
                  </div>
                </div>
              ))}

              <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', padding: 14, marginTop: 4 }}>
                <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>Recommended Policies</div>
                {['CloudWatchReadOnlyAccess', 'AmazonEC2ReadOnlyAccess', 'AmazonS3ReadOnlyAccess', 'AWSLambda_ReadOnlyAccess'].map(p => (
                  <div key={p} style={{ fontSize: 12, fontFamily: 'monospace', padding: '3px 0', color: 'var(--blue)' }}>• {p}</div>
                ))}
              </div>

              <a
                href="https://console.aws.amazon.com/iam"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                style={{ marginTop: 16, textDecoration: 'none', justifyContent: 'center' }}
              >
                <ExternalLink size={14} />
                Open AWS IAM Console
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

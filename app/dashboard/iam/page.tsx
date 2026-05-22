'use client'
import { useState, useEffect } from 'react'
import { Users, Shield, Key, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

export default function IAMPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<'users'|'roles'|'policies'>('users')

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/iam').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const usersWithOldKeys = data?.users?.filter((u: any) =>
    u.accessKeys?.some((k: any) => {
      if (!k.created) return false
      const age = (Date.now() - new Date(k.created).getTime()) / (1000 * 60 * 60 * 24)
      return age > 90
    })
  ).length || 0

  return (
    <div>
      <PageHeader title="IAM" subtitle="Identity and Access Management" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="IAM Users" value={data?.summary?.users ?? '—'} icon={<Users size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Roles" value={data?.summary?.roles ?? '—'} icon={<Shield size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
        <StatCard title="Custom Policies" value={data?.summary?.policies ?? '—'} icon={<Key size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Old Access Keys (90d+)" value={usersWithOldKeys} icon={<AlertTriangle size={20} />} iconColor={usersWithOldKeys > 0 ? 'var(--red)' : 'var(--green)'} iconBg={usersWithOldKeys > 0 ? 'var(--red-subtle)' : 'var(--green-subtle)'} loading={loading} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[['users','Users'],['roles','Roles'],['policies','Policies']].map(([tab,label]) => (
          <button key={tab} onClick={() => setActiveTab(tab as any)} style={{ padding: '8px 16px', border: '1px solid var(--border)', borderRadius: 8, background: activeTab === tab ? 'var(--accent)' : 'var(--bg-card)', color: activeTab === tab ? 'white' : 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 500 }}>{label}</button>
        ))}
      </div>

      {activeTab === 'users' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Username</th><th>Password Last Used</th><th>Access Keys</th><th>Created</th></tr></thead>
            <tbody>
              {data?.users?.map((u: any) => {
                const hasOldKey = u.accessKeys?.some((k: any) => {
                  if (!k.created) return false
                  return (Date.now() - new Date(k.created).getTime()) / (1000*60*60*24) > 90
                })
                return (
                  <tr key={u.userName}>
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{u.userName}</div>
                      {hasOldKey && <span style={{ fontSize: 10, background: 'var(--yellow-subtle)', color: 'var(--yellow)', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>Old key</span>}
                    </td>
                    <td style={{ fontSize: 12 }}>{u.passwordLastUsed ? new Date(u.passwordLastUsed).toLocaleDateString() : 'Never'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {u.accessKeys?.map((k: any, i: number) => (
                          <span key={i} style={{ fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4, background: k.status === 'Active' ? 'var(--green-subtle)' : 'var(--red-subtle)', color: k.status === 'Active' ? 'var(--green)' : 'var(--red)' }}>{k.status}</span>
                        ))}
                        {(!u.accessKeys || u.accessKeys.length === 0) && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>None</span>}
                      </div>
                    </td>
                    <td style={{ fontSize: 12 }}>{u.createDate ? new Date(u.createDate).toLocaleDateString() : '—'}</td>
                  </tr>
                )
              })}
              {(!data?.users || data.users.length === 0) && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No IAM users found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Role Name</th><th>Description</th><th>Created</th></tr></thead>
            <tbody>
              {data?.roles?.map((r: any) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: 12 }}>{r.name}</td>
                  <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{r.description || '—'}</td>
                  <td style={{ fontSize: 12 }}>{r.createDate ? new Date(r.createDate).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {(!data?.roles || data.roles.length === 0) && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No roles found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'policies' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Policy Name</th><th>Attachments</th><th>Created</th></tr></thead>
            <tbody>
              {data?.policies?.map((p: any, i: number) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: 12 }}>{p.name}</td>
                  <td>{p.attachmentCount}</td>
                  <td style={{ fontSize: 12 }}>{p.createDate ? new Date(p.createDate).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {(!data?.policies || data.policies.length === 0) && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No custom policies found</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

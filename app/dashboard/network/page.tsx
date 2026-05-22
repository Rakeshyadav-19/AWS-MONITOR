'use client'
import { useState, useEffect } from 'react'
import { Network, Shield, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'

export default function NetworkPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<'vpcs'|'subnets'|'sg'>('vpcs')

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/vpc').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  return (
    <div>
      <PageHeader title="Network & VPC" subtitle="VPCs, Subnets, and Security Groups" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard title="VPCs" value={data?.summary?.vpcs ?? '—'} icon={<Network size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Subnets" value={data?.summary?.subnets ?? '—'} icon={<Network size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
        <StatCard title="Security Groups" value={data?.summary?.securityGroups ?? '—'} icon={<Shield size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Open Ingress SGs" value={data?.summary?.openSecurityGroups ?? '—'} icon={<AlertTriangle size={20} />} iconColor="var(--red)" iconBg="var(--red-subtle)" loading={loading} />
        <StatCard title="Internet GWs" value={data?.summary?.internetGateways ?? '—'} icon={<Network size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
        <StatCard title="NAT Gateways" value={data?.summary?.natGateways ?? '—'} icon={<Network size={20} />} iconColor="var(--accent)" iconBg="var(--accent-subtle)" loading={loading} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[['vpcs','VPCs'],['subnets','Subnets'],['sg','Security Groups']].map(([tab,label]) => (
          <button key={tab} onClick={() => setActiveTab(tab as any)} style={{ padding: '8px 16px', border: '1px solid var(--border)', borderRadius: 8, background: activeTab === tab ? 'var(--accent)' : 'var(--bg-card)', color: activeTab === tab ? 'white' : 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 500 }}>{label}</button>
        ))}
      </div>

      {activeTab === 'vpcs' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Name / ID</th><th>CIDR</th><th>State</th><th>Default</th></tr></thead>
            <tbody>
              {data?.vpcs?.map((v: any) => (
                <tr key={v.id}>
                  <td><div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{v.name}</div><div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>{v.id}</div></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{v.cidr}</td>
                  <td><span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: 'var(--green-subtle)', color: 'var(--green)' }}>{v.state}</span></td>
                  <td>{v.isDefault ? '✓ Default' : '—'}</td>
                </tr>
              ))}
              {(!data?.vpcs || data.vpcs.length === 0) && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No VPCs found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'subnets' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Subnet ID</th><th>VPC</th><th>CIDR</th><th>AZ</th><th>Available IPs</th><th>Public</th></tr></thead>
            <tbody>
              {data?.subnets?.map((s: any) => (
                <tr key={s.id}>
                  <td><div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 12 }}>{s.name || s.id}</div><div style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-muted)' }}>{s.id}</div></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{s.vpcId}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{s.cidr}</td>
                  <td style={{ fontSize: 12 }}>{s.az}</td>
                  <td>{s.availableIPs}</td>
                  <td>{s.public ? <span style={{ color: 'var(--blue)', fontWeight: 600, fontSize: 12 }}>Public</span> : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Private</span>}</td>
                </tr>
              ))}
              {(!data?.subnets || data.subnets.length === 0) && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No subnets found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'sg' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Name / ID</th><th>VPC</th><th>Inbound Rules</th><th>Outbound Rules</th><th>Risk</th></tr></thead>
            <tbody>
              {data?.securityGroups?.map((sg: any) => (
                <tr key={sg.id}>
                  <td><div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 13 }}>{sg.name}</div><div style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-muted)' }}>{sg.id}</div></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{sg.vpcId}</td>
                  <td>{sg.inboundRules}</td>
                  <td>{sg.outboundRules}</td>
                  <td>{sg.hasOpenIngress
                    ? <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: 'var(--red-subtle)', color: 'var(--red)' }}>⚠ Open 0.0.0.0/0</span>
                    : <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: 'var(--green-subtle)', color: 'var(--green)' }}>Restricted</span>
                  }</td>
                </tr>
              ))}
              {(!data?.securityGroups || data.securityGroups.length === 0) && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No security groups found</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

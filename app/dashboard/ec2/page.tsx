'use client'
import { useState, useEffect } from 'react'
import { Server, Cpu, Download, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { detectAnomalies } from '@/lib/anomaly'
import { exportToCSV } from '@/lib/export'

const TIME_RANGES = [
  { label: '1h', hours: 1, period: 300 },
  { label: '6h', hours: 6, period: 900 },
  { label: '24h', hours: 24, period: 3600 },
  { label: '7d', hours: 168, period: 21600 },
]

export default function EC2Page() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [cpuData, setCpuData] = useState<any[]>([])
  const [selectedInstance, setSelectedInstance] = useState<string>('')
  const [timeRange, setTimeRange] = useState(TIME_RANGES[2])
  const [loading, setLoading] = useState(true)
  const [cpuLoading, setCpuLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [anomalies, setAnomalies] = useState<any[]>([])

  const fetchInstances = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/ec2').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  const fetchCPU = async (instanceId?: string, range = timeRange) => {
    setCpuLoading(true)
    try {
      const params = new URLSearchParams({ action: 'ec2-cpu', hours: String(range.hours), period: String(range.period) })
      if (instanceId) params.set('instanceId', instanceId)
      const res = await fetch(`/api/aws/cloudwatch?${params}`).then(r => r.json())
      if (!res.error && res.datapoints) {
        const pts = res.datapoints.sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
          .map((d: any) => ({ time: new Date(d.timestamp).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }), average: parseFloat((d.average || 0).toFixed(2)), maximum: parseFloat((d.maximum || 0).toFixed(2)), value: d.average || 0, timestamp: d.timestamp }))
        setCpuData(pts)
        const detected = detectAnomalies(pts, 'average')
        setAnomalies(detected)
      }
    } finally { setCpuLoading(false) }
  }

  useEffect(() => {
    if (user?.hasAwsSettings) { fetchInstances(); fetchCPU() }
    else setLoading(false)
  }, [user])

  const handleInstanceChange = (id: string) => {
    setSelectedInstance(id)
    fetchCPU(id || undefined, timeRange)
  }

  const handleTimeRange = (range: typeof TIME_RANGES[0]) => {
    setTimeRange(range)
    fetchCPU(selectedInstance || undefined, range)
  }

  const handleExport = () => {
    if (data?.instances) exportToCSV(data.instances, 'ec2-instances')
  }

  return (
    <div>
      <PageHeader title="EC2 Instances" subtitle="Amazon Elastic Compute Cloud" onRefresh={() => { fetchInstances(true); fetchCPU(selectedInstance || undefined, timeRange) }} refreshing={refreshing}>
        <button className="btn-secondary" onClick={handleExport} style={{ fontSize: 13 }}>
          <Download size={14} /> Export CSV
        </button>
      </PageHeader>
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Total" value={data?.summary?.total ?? '—'} icon={<Server size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="Running" value={data?.summary?.running ?? '—'} icon={<Server size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Stopped" value={data?.summary?.stopped ?? '—'} icon={<Server size={20} />} iconColor="var(--red)" iconBg="var(--red-subtle)" loading={loading} />
        <StatCard title="Pending" value={data?.summary?.pending ?? '—'} icon={<Server size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
      </div>

      {/* CPU Chart with controls */}
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cpu size={16} color="var(--accent)" /> CPU Utilization
            {anomalies.length > 0 && (
              <span style={{ fontSize: 11, fontWeight: 700, background: 'var(--red-subtle)', color: 'var(--red)', padding: '2px 8px', borderRadius: 10 }}>
                {anomalies.length} anomaly{anomalies.length > 1 ? 's' : ''} detected
              </span>
            )}
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Instance picker */}
            {data?.instances?.length > 0 && (
              <select className="input" value={selectedInstance} onChange={e => handleInstanceChange(e.target.value)} style={{ width: 'auto', padding: '6px 12px', fontSize: 12 }}>
                <option value="">All instances</option>
                {data.instances.map((i: any) => (
                  <option key={i.instanceId} value={i.instanceId}>{i.name || i.instanceId}</option>
                ))}
              </select>
            )}
            {/* Time range */}
            <div style={{ display: 'flex', gap: 4, background: 'var(--bg-secondary)', borderRadius: 8, padding: 4 }}>
              {TIME_RANGES.map(r => (
                <button key={r.label} onClick={() => handleTimeRange(r)} style={{ padding: '4px 10px', border: 'none', borderRadius: 6, background: timeRange.label === r.label ? 'var(--accent)' : 'transparent', color: timeRange.label === r.label ? 'white' : 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600, transition: 'all 0.15s' }}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {cpuLoading ? (
          <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Loading...</div>
        ) : cpuData.length > 0 ? (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={cpuData}>
              <defs>
                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickFormatter={v => `${v}%`} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} formatter={(v: any, name: any) => [`${v}%`, name]} />
              {anomalies.map((a, i) => (
                <ReferenceLine key={i} x={new Date(a.timestamp).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })} stroke="var(--red)" strokeDasharray="3 3" label={{ value: '⚠', position: 'top', fontSize: 10 }} />
              ))}
              <Area type="monotone" dataKey="average" name="Average CPU" stroke="#3b82f6" strokeWidth={2} fill="url(#cpuGrad)" />
              <Area type="monotone" dataKey="maximum" name="Max CPU" stroke="#ff6b35" strokeWidth={1.5} fill="none" strokeDasharray="4 2" />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No CPU data available for this period</div>
        )}
        {anomalies.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {anomalies.map((a, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, background: 'var(--red-subtle)', color: 'var(--red)', padding: '4px 10px', borderRadius: 8, fontWeight: 600 }}>
                <AlertTriangle size={11} />
                {new Date(a.timestamp).toLocaleTimeString()}: {a.value.toFixed(1)}% ({a.severity})
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, fontSize: 15 }}>All Instances</span>
          <button className="btn-secondary" onClick={handleExport} style={{ fontSize: 12, padding: '6px 12px' }}>
            <Download size={13} /> CSV
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr><th>Name / ID</th><th>Type</th><th>State</th><th>Public IP</th><th>Private IP</th><th>Launch</th><th>AZ</th><th>Platform</th></tr>
            </thead>
            <tbody>
              {data?.instances?.map((inst: any) => (
                <tr key={inst.instanceId} onClick={() => handleInstanceChange(inst.instanceId)} style={{ cursor: 'pointer' }}>
                  <td>
                    <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 13 }}>{inst.name || '(unnamed)'}</div>
                    <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-muted)', marginTop: 1 }}>{inst.instanceId}</div>
                  </td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{inst.instanceType}</span></td>
                  <td><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className={`status-dot ${inst.state}`} /><span style={{ fontSize: 12 }}>{inst.state}</span></div></td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{inst.publicIp || '—'}</span></td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{inst.privateIp || '—'}</span></td>
                  <td style={{ fontSize: 12 }}>{inst.launchTime ? new Date(inst.launchTime).toLocaleDateString() : '—'}</td>
                  <td style={{ fontSize: 12 }}>{inst.availabilityZone || '—'}</td>
                  <td style={{ fontSize: 12 }}>{inst.platform || 'Linux'}</td>
                </tr>
              ))}
              {(!data?.instances || data.instances.length === 0) && (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No EC2 instances found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

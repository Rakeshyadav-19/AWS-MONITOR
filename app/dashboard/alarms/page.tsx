'use client'
import { useState, useEffect } from 'react'
import { Bell, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

export default function AlarmsPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState('ALL')

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/cloudwatch?action=alarms').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const alarms = data?.alarms || []
  const alarmCount = alarms.filter((a: any) => a.stateValue === 'ALARM').length
  const okCount = alarms.filter((a: any) => a.stateValue === 'OK').length
  const insufficientCount = alarms.filter((a: any) => a.stateValue === 'INSUFFICIENT_DATA').length

  const filtered = filter === 'ALL' ? alarms : alarms.filter((a: any) => a.stateValue === filter)

  const pieData = [
    { name: 'ALARM', value: alarmCount, color: '#ef4444' },
    { name: 'OK', value: okCount, color: '#10b981' },
    { name: 'INSUFFICIENT_DATA', value: insufficientCount, color: '#f59e0b' },
  ].filter(d => d.value > 0)

  return (
    <div>
      <PageHeader title="CloudWatch Alarms" subtitle="Real-time alarm monitoring" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="Total Alarms" value={alarms.length} icon={<Bell size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="In Alarm" value={alarmCount} icon={<AlertTriangle size={20} />} iconColor="var(--red)" iconBg="var(--red-subtle)" loading={loading} />
        <StatCard title="OK" value={okCount} icon={<CheckCircle size={20} />} iconColor="var(--green)" iconBg="var(--green-subtle)" loading={loading} />
        <StatCard title="Insufficient Data" value={insufficientCount} icon={<AlertCircle size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20, marginBottom: 20 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>State Distribution</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" nameKey="name">
                  {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No alarms configured</div>}
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>All Alarms</h3>
            <div style={{ display: 'flex', gap: 6 }}>
              {['ALL', 'ALARM', 'OK', 'INSUFFICIENT_DATA'].map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{
                  padding: '4px 10px', border: '1px solid var(--border)', borderRadius: 20,
                  background: filter === f ? 'var(--accent)' : 'transparent',
                  color: filter === f ? 'white' : 'var(--text-muted)',
                  cursor: 'pointer', fontSize: 11, fontFamily: 'inherit', fontWeight: 500,
                }}>{f === 'INSUFFICIENT_DATA' ? 'N/A' : f}</button>
              ))}
            </div>
          </div>
          <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filtered.map((alarm: any, i: number) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 10,
                padding: '10px 12px', borderRadius: 8,
                background: alarm.stateValue === 'ALARM' ? 'var(--red-subtle)' : alarm.stateValue === 'OK' ? 'var(--green-subtle)' : 'var(--yellow-subtle)',
                border: `1px solid ${alarm.stateValue === 'ALARM' ? 'var(--red)' : alarm.stateValue === 'OK' ? 'var(--green)' : 'var(--yellow)'}22`,
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%', marginTop: 4, flexShrink: 0,
                  background: alarm.stateValue === 'ALARM' ? 'var(--red)' : alarm.stateValue === 'OK' ? 'var(--green)' : 'var(--yellow)',
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{alarm.alarmName}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {alarm.metricName} · {alarm.namespace}
                    {alarm.threshold != null && ` · Threshold: ${alarm.threshold}`}
                  </div>
                </div>
                <span style={{
                  fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10, flexShrink: 0,
                  background: alarm.stateValue === 'ALARM' ? 'var(--red)' : alarm.stateValue === 'OK' ? 'var(--green)' : 'var(--yellow)',
                  color: 'white',
                }}>{alarm.stateValue}</span>
              </div>
            ))}
            {filtered.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No alarms in this state</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

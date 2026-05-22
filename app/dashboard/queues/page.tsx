'use client'
import { useState, useEffect } from 'react'
import { MessageSquare, Bell, Inbox } from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import PageHeader from '@/components/dashboard/PageHeader'
import NoCredentialsBanner from '@/components/dashboard/NoCredentialsBanner'
import StatCard from '@/components/dashboard/StatCard'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function QueuesPage() {
  const { user } = useAuth()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<'sqs'|'sns'>('sqs')

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/aws/queues').then(r => r.json())
      if (!res.error) setData(res)
    } finally { setLoading(false); setRefreshing(false) }
  }

  useEffect(() => { if (user?.hasAwsSettings) fetchData(); else setLoading(false) }, [user])

  const chartData = data?.queues?.filter((q: any) => q.messages > 0).slice(0, 10).map((q: any) => ({
    name: q.name?.length > 18 ? q.name.slice(0, 16) + '..' : q.name,
    messages: q.messages, inFlight: q.messagesInFlight,
  })) || []

  return (
    <div>
      <PageHeader title="Messaging" subtitle="SNS Topics & SQS Queues" onRefresh={() => fetchData(true)} refreshing={refreshing} />
      {!user?.hasAwsSettings && <NoCredentialsBanner />}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard title="SQS Queues" value={data?.summary?.totalQueues ?? '—'} icon={<MessageSquare size={20} />} iconColor="var(--blue)" iconBg="var(--blue-subtle)" loading={loading} />
        <StatCard title="SNS Topics" value={data?.summary?.totalTopics ?? '—'} icon={<Bell size={20} />} iconColor="var(--purple)" iconBg="var(--purple-subtle)" loading={loading} />
        <StatCard title="Total Messages" value={data?.summary?.totalMessages ?? '—'} icon={<Inbox size={20} />} iconColor="var(--yellow)" iconBg="var(--yellow-subtle)" loading={loading} />
      </div>

      {chartData.length > 0 && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>Queue Depth</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="messages" name="Available" fill="#3b82f6" radius={[4,4,0,0]} />
              <Bar dataKey="inFlight" name="In-Flight" fill="#f59e0b" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[['sqs','SQS Queues'],['sns','SNS Topics']].map(([tab, label]) => (
          <button key={tab} onClick={() => setActiveTab(tab as any)} style={{ padding: '8px 16px', border: '1px solid var(--border)', borderRadius: 8, background: activeTab === tab ? 'var(--accent)' : 'var(--bg-card)', color: activeTab === tab ? 'white' : 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 500 }}>{label}</button>
        ))}
      </div>

      {activeTab === 'sqs' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Queue Name</th><th>Type</th><th>Messages</th><th>In-Flight</th><th>Delayed</th><th>Visibility Timeout</th></tr></thead>
            <tbody>
              {data?.queues?.map((q: any, i: number) => (
                <tr key={i}>
                  <td>
                    <div style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>{q.name}</div>
                    {q.isDLQ && <span style={{ fontSize: 10, background: 'var(--red-subtle)', color: 'var(--red)', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>DLQ</span>}
                  </td>
                  <td><span style={{ fontSize: 11, fontWeight: 600 }}>{q.isFifo ? 'FIFO' : 'Standard'}</span></td>
                  <td style={{ fontWeight: 600, color: q.messages > 0 ? 'var(--yellow)' : 'var(--text-muted)' }}>{q.messages}</td>
                  <td>{q.messagesInFlight}</td>
                  <td>{q.messagesDelayed}</td>
                  <td>{q.visibilityTimeout}s</td>
                </tr>
              ))}
              {(!data?.queues || data.queues.length === 0) && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No SQS queues found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'sns' && (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>Topic Name</th><th>Type</th><th>Subscriptions</th><th>ARN</th></tr></thead>
            <tbody>
              {data?.topics?.map((t: any, i: number) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{t.name}</td>
                  <td><span style={{ fontSize: 11, fontWeight: 600 }}>{t.type}</span></td>
                  <td>{t.subscriptions}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--text-muted)' }}>{t.arn}</td>
                </tr>
              ))}
              {(!data?.topics || data.topics.length === 0) && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No SNS topics found</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

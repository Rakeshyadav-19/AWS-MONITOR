import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getRoute53Client } from '@/lib/aws-clients'
import { ListHostedZonesCommand, ListHealthChecksCommand, GetHealthCheckStatusCommand } from '@aws-sdk/client-route-53'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const r53 = getRoute53Client(user.awsSettings)

  try {
    const [zonesRes, healthRes] = await Promise.allSettled([
      r53.send(new ListHostedZonesCommand({})),
      r53.send(new ListHealthChecksCommand({})),
    ])

    const zones = zonesRes.status === 'fulfilled' ? zonesRes.value.HostedZones?.map(z => ({
      id: z.Id?.split('/').pop(), name: z.Name, private: z.Config?.PrivateZone,
      recordCount: z.ResourceRecordSetCount, comment: z.Config?.Comment,
    })) || [] : []

    const healthChecks = healthRes.status === 'fulfilled' ? healthRes.value.HealthChecks || [] : []
    const healthWithStatus = await Promise.allSettled(
      healthChecks.slice(0, 15).map(async (hc) => {
        let status = 'Unknown'
        try {
          const s = await r53.send(new GetHealthCheckStatusCommand({ HealthCheckId: hc.Id! }))
          status = s.HealthCheckObservations?.[0]?.StatusReport?.Status || 'Unknown'
        } catch {}
        const cfg = hc.HealthCheckConfig
        return {
          id: hc.Id, type: cfg?.Type, endpoint: cfg?.FullyQualifiedDomainName || cfg?.IPAddress,
          port: cfg?.Port, path: cfg?.ResourcePath, healthy: status.includes('Success'), status,
        }
      })
    )

    const checks = healthWithStatus.filter(r => r.status === 'fulfilled').map(r => (r as any).value)
    return NextResponse.json({
      hostedZones: zones, healthChecks: checks,
      summary: { zones: zones.length, healthChecks: checks.length, healthyChecks: checks.filter(c => c.healthy).length },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

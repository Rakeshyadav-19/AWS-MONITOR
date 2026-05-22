import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getAPIGatewayClient, getCloudWatchClient } from '@/lib/aws-clients'
import { GetRestApisCommand, GetStagesCommand } from '@aws-sdk/client-api-gateway'
import { GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const apigw = getAPIGatewayClient(user.awsSettings)
  const cw = getCloudWatchClient(user.awsSettings)
  const end = new Date()
  const start = new Date(end.getTime() - 24 * 3600 * 1000)

  try {
    const apisRes = await apigw.send(new GetRestApisCommand({ limit: 50 }))
    const apis = apisRes.items || []

    const apisWithMetrics = await Promise.allSettled(
      apis.slice(0, 10).map(async (api) => {
        let stagesData: string[] = []
        let count4xx = 0, count5xx = 0, latency = 0, requests = 0
        try {
          const stages = await apigw.send(new GetStagesCommand({ restApiId: api.id! }))
          stagesData = stages.item?.map(s => s.stageName || '') || []

          const [req, e4, e5, lat] = await Promise.allSettled([
            cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/ApiGateway', MetricName: 'Count', Dimensions: [{ Name: 'ApiName', Value: api.name! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Sum'] })),
            cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/ApiGateway', MetricName: '4XXError', Dimensions: [{ Name: 'ApiName', Value: api.name! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Sum'] })),
            cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/ApiGateway', MetricName: '5XXError', Dimensions: [{ Name: 'ApiName', Value: api.name! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Sum'] })),
            cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/ApiGateway', MetricName: 'Latency', Dimensions: [{ Name: 'ApiName', Value: api.name! }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Average'] })),
          ])
          if (req.status === 'fulfilled') requests = req.value.Datapoints?.reduce((s, d) => s + (d.Sum || 0), 0) || 0
          if (e4.status === 'fulfilled') count4xx = e4.value.Datapoints?.reduce((s, d) => s + (d.Sum || 0), 0) || 0
          if (e5.status === 'fulfilled') count5xx = e5.value.Datapoints?.reduce((s, d) => s + (d.Sum || 0), 0) || 0
          if (lat.status === 'fulfilled') latency = lat.value.Datapoints?.[0]?.Average || 0
        } catch {}
        return { id: api.id, name: api.name, description: api.description, createdDate: api.createdDate?.toISOString(), stages: stagesData, requests: Math.round(requests), errors4xx: Math.round(count4xx), errors5xx: Math.round(count5xx), latencyMs: latency.toFixed(0) }
      })
    )

    const result = apisWithMetrics.filter(r => r.status === 'fulfilled').map(r => (r as any).value)
    return NextResponse.json({ apis: result, summary: { total: apis.length, totalRequests: result.reduce((s: number, a: any) => s + a.requests, 0) } })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getCloudFrontClient, getCloudWatchClient } from '@/lib/aws-clients'
import { ListDistributionsCommand } from '@aws-sdk/client-cloudfront'
import { GetMetricStatisticsCommand } from '@aws-sdk/client-cloudwatch'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const cf = getCloudFrontClient(user.awsSettings)
  const cw = getCloudWatchClient({ ...user.awsSettings, region: 'us-east-1' })
  const end = new Date(); const start = new Date(end.getTime() - 24 * 3600 * 1000)

  try {
    const distRes = await cf.send(new ListDistributionsCommand({}))
    const dists = distRes.DistributionList?.Items || []

    const withMetrics = await Promise.allSettled(dists.slice(0, 10).map(async (d) => {
      let requests = 0, bytesDownloaded = 0, errorRate = 0
      try {
        const [req, bytes, errors] = await Promise.allSettled([
          cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/CloudFront', MetricName: 'Requests', Dimensions: [{ Name: 'DistributionId', Value: d.Id! }, { Name: 'Region', Value: 'Global' }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Sum'] })),
          cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/CloudFront', MetricName: 'BytesDownloaded', Dimensions: [{ Name: 'DistributionId', Value: d.Id! }, { Name: 'Region', Value: 'Global' }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Sum'] })),
          cw.send(new GetMetricStatisticsCommand({ Namespace: 'AWS/CloudFront', MetricName: '4xxErrorRate', Dimensions: [{ Name: 'DistributionId', Value: d.Id! }, { Name: 'Region', Value: 'Global' }], StartTime: start, EndTime: end, Period: 3600, Statistics: ['Average'] })),
        ])
        if (req.status === 'fulfilled') requests = req.value.Datapoints?.reduce((s, dp) => s + (dp.Sum || 0), 0) || 0
        if (bytes.status === 'fulfilled') bytesDownloaded = bytes.value.Datapoints?.reduce((s, dp) => s + (dp.Sum || 0), 0) || 0
        if (errors.status === 'fulfilled') errorRate = errors.value.Datapoints?.[0]?.Average || 0
      } catch {}
      return {
        id: d.Id, domainName: d.DomainName, status: d.Status, enabled: d.Enabled,
        aliases: d.Aliases?.Items || [],
        origins: d.Origins?.Items?.map(o => o.DomainName) || [],
        priceClass: d.PriceClass, httpVersion: d.HttpVersion,
        requests: Math.round(requests), bytesGB: (bytesDownloaded / 1e9).toFixed(3), errorRate: errorRate.toFixed(2),
      }
    }))

    const result = withMetrics.filter(r => r.status === 'fulfilled').map(r => (r as any).value)
    return NextResponse.json({
      distributions: result,
      summary: { total: dists.length, enabled: result.filter((d: any) => d.enabled).length, totalRequests: result.reduce((s: number, d: any) => s + d.requests, 0) },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

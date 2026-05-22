import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getHealthClient } from '@/lib/aws-clients'
import { DescribeEventsCommand } from '@aws-sdk/client-health'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const health = getHealthClient(user.awsSettings)

  try {
    const eventsRes = await health.send(new DescribeEventsCommand({
      filter: { eventStatusCodes: ['open', 'upcoming'] },
      maxResults: 50,
    }))

    const events = eventsRes.events?.map(e => ({
      arn: e.arn, service: e.service, eventTypeCode: e.eventTypeCode,
      eventTypeCategory: e.eventTypeCategory, region: e.region,
      statusCode: e.statusCode, startTime: e.startTime?.toISOString(),
      endTime: e.endTime?.toISOString(), lastUpdatedTime: e.lastUpdatedTime?.toISOString(),
    })) || []

    return NextResponse.json({
      events,
      summary: {
        total: events.length,
        open: events.filter(e => e.statusCode === 'open').length,
        upcoming: events.filter(e => e.statusCode === 'upcoming').length,
        issues: events.filter(e => e.eventTypeCategory === 'issue').length,
        maintenance: events.filter(e => e.eventTypeCategory === 'scheduledChange').length,
      },
    })
  } catch (error: any) {
    // Health API requires Business/Enterprise support; gracefully handle
    if (error.message?.includes('SubscriptionRequiredException')) {
      return NextResponse.json({ events: [], summary: { total: 0, open: 0, upcoming: 0, issues: 0, maintenance: 0 }, note: 'AWS Health API requires Business or Enterprise support plan.' })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

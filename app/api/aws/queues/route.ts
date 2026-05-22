import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getSNSClient, getSQSClient } from '@/lib/aws-clients'
import { ListTopicsCommand, GetTopicAttributesCommand } from '@aws-sdk/client-sns'
import { ListQueuesCommand, GetQueueAttributesCommand } from '@aws-sdk/client-sqs'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const sns = getSNSClient(user.awsSettings)
  const sqs = getSQSClient(user.awsSettings)

  try {
    const [topicsRes, queuesRes] = await Promise.allSettled([
      sns.send(new ListTopicsCommand({})),
      sqs.send(new ListQueuesCommand({ MaxResults: 50 })),
    ])

    const topics: any[] = []
    if (topicsRes.status === 'fulfilled') {
      const topicList = topicsRes.value.Topics || []
      const topicDetails = await Promise.allSettled(topicList.slice(0, 15).map(t =>
        sns.send(new GetTopicAttributesCommand({ TopicArn: t.TopicArn! }))
      ))
      topicDetails.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          const attrs = r.value.Attributes || {}
          topics.push({
            arn: topicList[i].TopicArn,
            name: topicList[i].TopicArn?.split(':').pop(),
            subscriptions: parseInt(attrs.SubscriptionsConfirmed || '0'),
            type: attrs.FifoTopic === 'true' ? 'FIFO' : 'Standard',
          })
        }
      })
    }

    const queues: any[] = []
    if (queuesRes.status === 'fulfilled') {
      const queueUrls = queuesRes.value.QueueUrls || []
      const queueDetails = await Promise.allSettled(queueUrls.slice(0, 20).map(url =>
        sqs.send(new GetQueueAttributesCommand({ QueueUrl: url, AttributeNames: ['All'] }))
      ))
      queueDetails.forEach((r, i) => {
        if (r.status === 'fulfilled') {
          const attrs = r.value.Attributes || {}
          const url = queueUrls[i]
          queues.push({
            url, name: url.split('/').pop(),
            messages: parseInt(attrs.ApproximateNumberOfMessages || '0'),
            messagesInFlight: parseInt(attrs.ApproximateNumberOfMessagesNotVisible || '0'),
            messagesDelayed: parseInt(attrs.ApproximateNumberOfMessagesDelayed || '0'),
            visibilityTimeout: attrs.VisibilityTimeout,
            isFifo: url.endsWith('.fifo'),
            isDLQ: url.includes('dlq') || url.includes('dead'),
            createdTimestamp: attrs.CreatedTimestamp,
          })
        }
      })
    }

    return NextResponse.json({
      topics, queues,
      summary: { totalTopics: topics.length, totalQueues: queues.length, totalMessages: queues.reduce((s, q) => s + q.messages, 0) },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

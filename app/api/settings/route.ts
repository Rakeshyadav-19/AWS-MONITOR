import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const settings = await prisma.awsSettings.findUnique({ where: { userId: user.id } })
  if (!settings) return NextResponse.json({ settings: null })

  return NextResponse.json({
    settings: {
      ...settings,
      accessKeyId: settings.accessKeyId.slice(0, 4) + '****' + settings.accessKeyId.slice(-4),
      secretAccessKey: '************************************',
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { accessKeyId, secretAccessKey, region, refreshInterval } = await req.json()
  if (!accessKeyId || !secretAccessKey) {
    return NextResponse.json({ error: 'Access Key ID and Secret Access Key are required' }, { status: 400 })
  }

  const settings = await prisma.awsSettings.upsert({
    where: { userId: user.id },
    update: { accessKeyId, secretAccessKey, region: region || 'us-east-1', refreshInterval: refreshInterval || 60 },
    create: { userId: user.id, accessKeyId, secretAccessKey, region: region || 'us-east-1', refreshInterval: refreshInterval || 60 },
  })

  return NextResponse.json({ success: true, settings })
}

export async function DELETE() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await prisma.awsSettings.deleteMany({ where: { userId: user.id } })
  return NextResponse.json({ success: true })
}

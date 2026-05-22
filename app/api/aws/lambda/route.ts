import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getLambdaClient } from '@/lib/aws-clients'
import { ListFunctionsCommand } from '@aws-sdk/client-lambda'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const lambda = getLambdaClient(user.awsSettings)

  try {
    const result = await lambda.send(new ListFunctionsCommand({ MaxItems: 50 }))
    const functions = result.Functions?.map(f => ({
      functionName: f.FunctionName,
      runtime: f.Runtime,
      memory: f.MemorySize,
      timeout: f.Timeout,
      lastModified: f.LastModified,
      codeSize: f.CodeSize,
      description: f.Description,
      handler: f.Handler,
      role: f.Role,
    })) || []

    const summary = {
      total: functions.length,
      runtimes: [...new Set(functions.map(f => f.runtime).filter(Boolean))],
      totalMemory: functions.reduce((acc, f) => acc + (f.memory || 0), 0),
    }

    return NextResponse.json({ functions, summary })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

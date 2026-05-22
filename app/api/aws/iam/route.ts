import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { getIAMClient } from '@/lib/aws-clients'
import { ListUsersCommand, ListRolesCommand, ListPoliciesCommand, GetAccountSummaryCommand, ListAccessKeysCommand } from '@aws-sdk/client-iam'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!user.awsSettings) return NextResponse.json({ error: 'AWS credentials not configured' }, { status: 400 })

  const iam = getIAMClient(user.awsSettings)

  try {
    const [usersRes, rolesRes, policiesRes, summaryRes] = await Promise.allSettled([
      iam.send(new ListUsersCommand({ MaxItems: 50 })),
      iam.send(new ListRolesCommand({ MaxItems: 50 })),
      iam.send(new ListPoliciesCommand({ Scope: 'Local', MaxItems: 50 })),
      iam.send(new GetAccountSummaryCommand({})),
    ])

    const users = usersRes.status === 'fulfilled' ? usersRes.value.Users || [] : []
    const usersWithKeys = await Promise.allSettled(
      users.slice(0, 20).map(async (u) => {
        let accessKeys: any[] = []
        try {
          const keysRes = await iam.send(new ListAccessKeysCommand({ UserName: u.UserName }))
          accessKeys = keysRes.AccessKeyMetadata?.map(k => ({ id: k.AccessKeyId, status: k.Status, created: k.CreateDate?.toISOString() })) || []
        } catch {}
        return {
          userName: u.UserName, userId: u.UserId, arn: u.Arn,
          createDate: u.CreateDate?.toISOString(), passwordLastUsed: u.PasswordLastUsed?.toISOString(),
          accessKeys,
        }
      })
    )

    const roles = rolesRes.status === 'fulfilled' ? rolesRes.value.Roles?.map(r => ({
      name: r.RoleName, id: r.RoleId, arn: r.Arn, createDate: r.CreateDate?.toISOString(), description: r.Description,
    })) || [] : []

    const policies = policiesRes.status === 'fulfilled' ? policiesRes.value.Policies?.map(p => ({
      name: p.PolicyName, arn: p.Arn, attachmentCount: p.AttachmentCount, createDate: p.CreateDate?.toISOString(),
    })) || [] : []

    const summary = summaryRes.status === 'fulfilled' ? summaryRes.value.SummaryMap : {}

    return NextResponse.json({
      users: usersWithKeys.filter(r => r.status === 'fulfilled').map(r => (r as any).value),
      roles, policies, accountSummary: summary,
      summary: { users: users.length, roles: roles.length, policies: policies.length },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

import { Info, RefreshCw, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { userApi } from '../../api/userApi'
import { Badge, type BadgeTone } from '../../components/ui/Badge'
import { PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { FilterChips, type ChipOption } from '../../components/ui/Controls'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { TextField } from '../../components/ui/Field'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { DashboardPage } from '../../layouts/DashboardLayout'
import { ROLES, type Role } from '../../types/api'
import { ROLE_LABELS, formatDate } from '../../utils/format'

const ROLE_TONES: Record<Role, BadgeTone> = { CUSTOMER: 'neutral', STAFF: 'info', ADMIN: 'ember' }

/** Read-only directory from GET /api/users (ADMIN only). */
export default function UsersPage() {
  useDocumentTitle('Users')
  const users = useApiQuery((signal) => userApi.listAll(signal), [])
  const [role, setRole] = useState<Role | 'ALL'>('ALL')
  const [search, setSearch] = useState('')

  const options: ChipOption<Role | 'ALL'>[] = [
    { value: 'ALL', label: 'Everyone', count: users.data?.length },
    ...ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r], count: users.data?.filter((u) => u.role === r).length })),
  ]

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return (users.data ?? [])
      .filter((u) => role === 'ALL' || u.role === role)
      .filter((u) => !needle || u.username.toLowerCase().includes(needle) || u.email.toLowerCase().includes(needle))
      .sort((a, b) => a.id - b.id)
  }, [users.data, role, search])

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Everyone registered with the BistroByte user service."
        actions={
          <Button variant="secondary" onClick={users.reload} loading={users.refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Refresh
          </Button>
        }
      />

      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <FilterChips label="Role" options={options} value={role} onChange={setRole} />
        <div className="w-full lg:max-w-xs">
          <TextField label="Search users" labelHidden type="search" placeholder="Username or email" value={search} onChange={(e) => setSearch(e.target.value)} icon={<Search className="size-4" aria-hidden="true" />} />
        </div>
      </div>

      <div className="mt-6">
        {users.loading ? (
          <Skeleton className="h-64 rounded-3xl" />
        ) : users.error && !users.data ? (
          <ErrorState error={users.error} onRetry={users.reload} title="Users couldn't be loaded" />
        ) : visible.length === 0 ? (
          <EmptyState icon={Users} title="No users match" />
        ) : (
          <div className="overflow-x-auto rounded-3xl border border-cream-300/80 bg-cream-50 shadow-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream-100/70 text-xs font-bold tracking-wide text-ink-500 uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    ID
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Username
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Email
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Role
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Joined
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {visible.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 text-ink-500 tabular-nums">#{u.id}</td>
                    <td className="px-3 py-3 font-semibold text-ink-900">{u.username}</td>
                    <td className="px-3 py-3 text-ink-700">{u.email}</td>
                    <td className="px-3 py-3">
                      <Badge tone={ROLE_TONES[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                    </td>
                    <td className="px-5 py-3 text-ink-600">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-6 flex gap-2 text-xs text-ink-500">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        This directory is read-only: the user service exposes no endpoints to change roles, edit or remove accounts.
      </p>
    </DashboardPage>
  )
}

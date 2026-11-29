import type { AttendanceRecord, User } from '../types/attendance'

interface DashboardStatsProps {
    logs: AttendanceRecord[]
    users: User[]
    offlineQueueCount: number
    isAdmin: boolean
}

export function DashboardStats({
    logs,
    users,
    offlineQueueCount,
    isAdmin,
}: DashboardStatsProps) {
    const flaggedCount = logs.filter((log) => log.status === 'FLAGGED').length
    const activeShiftsCount = logs.filter((log) => !log.checkOutTime).length
    const enrolledFacesCount = users.filter((u) => Boolean(u.biometricHash)).length

    return (
        <section
            aria-label="Attendance summary"
            className={`grid grid-cols-2 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                } gap-3`}
        >
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3">
                <p className="text-xs font-medium text-slate-400">Attendance Logs</p>
                <p className="mt-1 text-2xl font-bold text-white">{logs.length}</p>
            </div>

            <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3">
                <p className="text-xs font-medium text-slate-400">Active Shifts</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">
                    {activeShiftsCount}
                </p>
            </div>

            <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3">
                <p className="text-xs font-medium text-slate-400">Flagged Check-Ins</p>
                <p className="mt-1 text-2xl font-bold text-rose-300">
                    {flaggedCount}
                </p>
            </div>

            {isAdmin ? (
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3">
                    <p className="text-xs font-medium text-slate-400">Enrolled Faces</p>
                    <p className="mt-1 text-2xl font-bold text-purple-300">
                        {enrolledFacesCount}
                        <span className="text-sm font-normal text-slate-400">
                            {' '}
                            / {users.length}
                        </span>
                    </p>
                </div>
            ) : (
                offlineQueueCount > 0 && (
                    <div className="rounded-xl bg-slate-900/90 border border-amber-500/30 px-4 py-3">
                        <p className="text-xs font-medium text-amber-300">Offline Queue</p>
                        <p className="mt-1 text-2xl font-bold text-amber-300">
                            {offlineQueueCount}
                        </p>
                    </div>
                )
            )}
        </section>
    )
}
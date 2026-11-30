import { useEffect, useMemo } from 'react'
import type { AttendanceRecord, User } from '../types/attendance'

interface EmployeeProfileModalProps {
    employee: User | null
    logs: AttendanceRecord[]
    onClose: () => void
    onSelectEmployeeForEnroll?: (employeeCode: string) => void
}

function formatTimestamp(value?: string | null, fallback = '—'): string {
    if (!value) return fallback
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return fallback
    return parsed.toLocaleString()
}

export function EmployeeProfileModal({
    employee,
    logs,
    onClose,
    onSelectEmployeeForEnroll,
}: EmployeeProfileModalProps) {
    useEffect(() => {
        if (!employee) return
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [employee, onClose])

    const summary = useMemo(() => {
        if (!employee) {
            return {
                employeeLogs: [] as AttendanceRecord[],
                totalHours: 0,
                verifiedCount: 0,
                flaggedCount: 0,
                activeShift: undefined as AttendanceRecord | undefined,
            }
        }

        const employeeLogs = logs.filter(
            (log) =>
                log.user?.employeeCode?.toUpperCase() ===
                employee.employeeCode.toUpperCase() || log.userId === employee.id
        )

        let totalHours = 0
        let verifiedCount = 0
        let flaggedCount = 0
        let activeShift: AttendanceRecord | undefined

        for (const log of employeeLogs) {
            if (typeof log.totalHours === 'number' && !Number.isNaN(log.totalHours)) {
                totalHours += log.totalHours
            }
            if (log.status === 'VERIFIED') verifiedCount += 1
            if (log.status === 'FLAGGED') flaggedCount += 1
            if (!log.checkOutTime && !activeShift) {
                activeShift = log
            }
        }

        return {
            employeeLogs,
            totalHours: Number(totalHours.toFixed(2)),
            verifiedCount,
            flaggedCount,
            activeShift,
        }
    }, [employee, logs])

    if (!employee) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`${employee.fullName} profile`}
            onClick={onClose}
        >
            <div
                className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4 shadow-xl"
                onClick={(event) => event.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                {employee.employeeCode}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                {employee.role}
                            </span>
                            {summary.activeShift && (
                                <span className="text-xs px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                                    On Active Shift
                                </span>
                            )}
                        </div>
                        <h2 className="mt-1.5 text-lg font-semibold">{employee.fullName}</h2>
                        <p className="text-xs text-slate-400">{employee.email}</p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-700 hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-300"
                    >
                        Close
                    </button>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-3">
                        <p className="text-[11px] text-slate-400">Total Logs</p>
                        <p className="mt-1 text-base font-semibold font-mono">
                            {summary.employeeLogs.length}
                        </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-3">
                        <p className="text-[11px] text-slate-400">Total Hours</p>
                        <p className="mt-1 text-base font-semibold font-mono text-amber-300">
                            {summary.totalHours} hrs
                        </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-3">
                        <p className="text-[11px] text-slate-400">Verified</p>
                        <p className="mt-1 text-base font-semibold font-mono text-emerald-300">
                            {summary.verifiedCount}
                        </p>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-3">
                        <p className="text-[11px] text-slate-400">Flagged</p>
                        <p className="mt-1 text-base font-semibold font-mono text-amber-300">
                            {summary.flaggedCount}
                        </p>
                    </div>
                </div>

                {/* Biometrics Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/60 border border-slate-800 p-3 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="text-slate-400">Biometrics:</span>
                        {employee.biometricHash ? (
                            <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-medium text-emerald-300">
                                Enrolled
                            </span>
                        ) : (
                            <span className="rounded bg-slate-800 px-2 py-0.5 font-medium text-slate-400">
                                Not Enrolled
                            </span>
                        )}
                    </div>
                    {onSelectEmployeeForEnroll && (
                        <button
                            type="button"
                            onClick={() => {
                                onSelectEmployeeForEnroll(employee.employeeCode)
                                onClose()
                            }}
                            className="rounded-md bg-violet-600/80 hover:bg-violet-500 px-2.5 py-1 font-medium text-white"
                        >
                            {employee.biometricHash ? 'Re-Enroll Face' : 'Enroll Face'}
                        </button>
                    )}
                </div>

                {/* Recent Attendance History */}
                <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Recent Check-Ins
                    </h3>
                    {summary.employeeLogs.length === 0 ? (
                        <p className="text-xs text-slate-400 py-3">
                            No attendance logs recorded for this employee yet.
                        </p>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-slate-800">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
                                    <tr>
                                        <th className="py-2 px-3">Status</th>
                                        <th className="py-2 px-3">Mode</th>
                                        <th className="py-2 px-3">Check-In</th>
                                        <th className="py-2 px-3">Check-Out</th>
                                        <th className="py-2 px-3">Hours</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {summary.employeeLogs.map((log) => (
                                        <tr key={log.id}>
                                            <td
                                                className={`py-2 px-3 font-medium ${log.status === 'FLAGGED'
                                                        ? 'text-amber-300'
                                                        : 'text-slate-200'
                                                    }`}
                                            >
                                                {log.status}
                                            </td>
                                            <td className="py-2 px-3 text-slate-300">
                                                {log.workMode ?? 'REMOTE'}
                                            </td>
                                            <td className="py-2 px-3 text-slate-300">
                                                {formatTimestamp(log.checkInTime)}
                                            </td>
                                            <td className="py-2 px-3 text-slate-300">
                                                {log.checkOutTime
                                                    ? formatTimestamp(log.checkOutTime)
                                                    : 'Active'}
                                            </td>
                                            <td className="py-2 px-3 font-mono text-amber-300">
                                                {log.totalHours !== null &&
                                                    log.totalHours !== undefined
                                                    ? `${log.totalHours}h`
                                                    : '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
import type { AttendanceRecord } from '../types/attendance'
import { formatCoordKey, geocodeCache } from '../utils/location'

interface AttendanceLogsTableProps {
    logs: AttendanceRecord[]
    isAdmin: boolean
    loading: boolean
    resolvedAddresses: Record<string, string>
}

export function AttendanceLogsTable({
    logs,
    isAdmin,
    loading,
    resolvedAddresses,
}: AttendanceLogsTableProps) {
    return (
        <section className="rounded-xl bg-slate-900 border border-slate-800 p-4">
            <h2 className="text-base font-semibold mb-3">
                {isAdmin
                    ? `Attendance Logs (${logs.length})`
                    : `My Attendance Logs (${logs.length})`}
            </h2>
            {loading ? (
                <p className="text-sm text-slate-400">Loading...</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="text-slate-400 border-b border-slate-800">
                            <tr>
                                <th className="py-2 pr-4">Employee</th>
                                <th className="py-2 pr-4">Status</th>
                                {isAdmin && <th className="py-2 pr-4">Location</th>}
                                <th className="py-2 pr-4">Confidence</th>
                                <th className="py-2 pr-4">Check-In Time</th>
                                <th className="py-2 pr-4">Check-Out Time</th>
                                <th className="py-2 pr-4">Hours</th>
                                <th className="py-2">Offline</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {logs.map((log) => {
                                const hasCoords =
                                    typeof log.latitude === 'number' &&
                                    typeof log.longitude === 'number'
                                const mode = log.workMode ?? 'REMOTE'
                                const coordKey = hasCoords
                                    ? formatCoordKey(log.latitude!, log.longitude!)
                                    : ''
                                const placeName = hasCoords
                                    ? resolvedAddresses[coordKey] ||
                                    geocodeCache.get(coordKey) ||
                                    ''
                                    : ''

                                return (
                                    <tr key={log.id}>
                                        <td className="py-2 pr-4">
                                            {log.user?.employeeCode ?? log.userId} —{' '}
                                            {log.user?.fullName ?? 'Employee'}
                                        </td>
                                        <td className="py-2 pr-4 text-emerald-400">
                                            {log.status}
                                        </td>
                                        {isAdmin && (
                                            <td className="py-2 pr-4">
                                                <div className="flex flex-col gap-0.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <span
                                                            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${mode === 'OFFICE'
                                                                    ? 'bg-emerald-500/20 text-emerald-300'
                                                                    : 'bg-sky-500/20 text-sky-300'
                                                                }`}
                                                        >
                                                            {mode}
                                                        </span>
                                                        {log.locationLabel && (
                                                            <span className="text-xs text-slate-200">
                                                                {log.locationLabel}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {placeName && (
                                                        <span className="text-xs text-slate-200">
                                                            {placeName}
                                                        </span>
                                                    )}
                                                    {hasCoords ? (
                                                        <a
                                                            href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-xs font-mono text-slate-400 hover:text-sky-300 underline decoration-slate-700"
                                                        >
                                                            {log.latitude!.toFixed(4)},{' '}
                                                            {log.longitude!.toFixed(4)}
                                                        </a>
                                                    ) : (
                                                        <span className="text-xs text-slate-500">
                                                            No GPS
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                        <td className="py-2 pr-4">{log.confidenceScore ?? '—'}</td>
                                        <td className="py-2 pr-4 text-slate-300">
                                            {new Date(log.checkInTime).toLocaleString()}
                                        </td>
                                        <td className="py-2 pr-4 text-slate-300">
                                            {log.checkOutTime
                                                ? new Date(log.checkOutTime).toLocaleString()
                                                : 'Active'}
                                        </td>
                                        <td className="py-2 pr-4 text-amber-300">
                                            {log.totalHours !== null && log.totalHours !== undefined
                                                ? `${log.totalHours} hrs`
                                                : '—'}
                                        </td>
                                        <td className="py-2">
                                            {log.isOfflineSync ? (
                                                <span className="rounded bg-amber-500/20 px-2 py-1 text-xs font-medium text-amber-300">
                                                    Synced
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-500">—</span>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}
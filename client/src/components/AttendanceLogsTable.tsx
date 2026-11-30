import { useMemo, useState } from 'react'
import type { AttendanceRecord } from '../types/attendance'
import { formatCoordKey, geocodeCache } from '../utils/location'
import { readStoredToken } from '../utils/storage'

interface AttendanceLogsTableProps {
    logs: AttendanceRecord[]
    isAdmin: boolean
    loading: boolean
    resolvedAddresses: Record<string, string>
    onLogReviewed?: () => Promise<void> | void
}

type DatePreset = 'ALL' | 'TODAY' | 'LAST_7_DAYS' | 'CUSTOM'

function getStatusClasses(status: string): string {
    switch (status) {
        case 'VERIFIED':
            return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
        case 'FLAGGED':
            return 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        case 'REJECTED':
            return 'bg-rose-500/15 text-rose-300 border-rose-500/30'
        default:
            return 'bg-slate-700/40 text-slate-300 border-slate-600/40'
    }
}

function escapeCsvCell(value: unknown): string {
    if (value === null || value === undefined) return ''
    const str = String(value)
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`
    }
    return str
}

export function AttendanceLogsTable({
    logs,
    isAdmin,
    loading,
    resolvedAddresses,
    onLogReviewed,
}: AttendanceLogsTableProps) {
    const [reviewingId, setReviewingId] = useState<string | null>(null)
    const [reviewError, setReviewError] = useState<string | null>(null)

    const [searchQuery, setSearchQuery] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [modeFilter, setModeFilter] = useState('ALL')
    const [datePreset, setDatePreset] = useState<DatePreset>('ALL')
    const [fromDate, setFromDate] = useState('')
    const [toDate, setToDate] = useState('')

    const apiBaseUrl =
        import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || ''

    const filteredLogs = useMemo(() => {
        const query = searchQuery.trim().toLowerCase()
        const now = new Date()
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const sevenDaysAgo = new Date(startOfToday)
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)

        return logs.filter((log) => {
            if (statusFilter !== 'ALL' && log.status !== statusFilter) {
                return false
            }

            const mode = log.workMode ?? 'REMOTE'
            if (modeFilter !== 'ALL' && mode !== modeFilter) {
                return false
            }

            const checkIn = new Date(log.checkInTime)
            if (datePreset === 'TODAY' && checkIn < startOfToday) {
                return false
            }
            if (datePreset === 'LAST_7_DAYS' && checkIn < sevenDaysAgo) {
                return false
            }
            if (datePreset === 'CUSTOM') {
                if (fromDate) {
                    const fromBoundary = new Date(`${fromDate}T00:00:00`)
                    if (checkIn < fromBoundary) return false
                }
                if (toDate) {
                    const toBoundary = new Date(`${toDate}T23:59:59.999`)
                    if (checkIn > toBoundary) return false
                }
            }

            if (query) {
                const code = (log.user?.employeeCode ?? log.userId ?? '').toLowerCase()
                const name = (log.user?.fullName ?? '').toLowerCase()
                const label = (log.locationLabel ?? '').toLowerCase()
                if (!code.includes(query) && !name.includes(query) && !label.includes(query)) {
                    return false
                }
            }

            return true
        })
    }, [logs, searchQuery, statusFilter, modeFilter, datePreset, fromDate, toDate])

    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        statusFilter !== 'ALL' ||
        modeFilter !== 'ALL' ||
        datePreset !== 'ALL'

    function resetFilters() {
        setSearchQuery('')
        setStatusFilter('ALL')
        setModeFilter('ALL')
        setDatePreset('ALL')
        setFromDate('')
        setToDate('')
    }

    function handleExportCsv() {
        const headers = [
            'Employee Code',
            'Employee Name',
            'Status',
            'Work Mode',
            'Location Label',
            'Resolved Address',
            'Latitude',
            'Longitude',
            'Confidence Score',
            'Check-In Time',
            'Check-Out Time',
            'Total Hours',
            'Offline Synced',
        ]

        const rows = filteredLogs.map((log) => {
            const hasCoords =
                typeof log.latitude === 'number' && typeof log.longitude === 'number'
            const coordKey = hasCoords ? formatCoordKey(log.latitude!, log.longitude!) : ''
            const placeName = hasCoords
                ? resolvedAddresses[coordKey] || geocodeCache.get(coordKey) || ''
                : ''

            return [
                log.user?.employeeCode ?? log.userId,
                log.user?.fullName ?? 'Employee',
                log.status,
                log.workMode ?? 'REMOTE',
                log.locationLabel ?? '',
                placeName,
                hasCoords ? log.latitude : '',
                hasCoords ? log.longitude : '',
                log.confidenceScore ?? '',
                new Date(log.checkInTime).toISOString(),
                log.checkOutTime ? new Date(log.checkOutTime).toISOString() : 'Active',
                log.totalHours ?? '',
                log.isOfflineSync ? 'Yes' : 'No',
            ]
                .map(escapeCsvCell)
                .join(',')
        })

        const csvContent = [headers.join(','), ...rows].join('\n')
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        const dateStamp = new Date().toISOString().slice(0, 10)
        link.href = url
        link.download = `biologix-attendance-${dateStamp}.csv`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }

    async function handleReview(logId: string, decision: 'APPROVE' | 'REJECT') {
        setReviewError(null)
        setReviewingId(logId)

        try {
            const note =
                decision === 'REJECT'
                    ? window.prompt('Optional rejection note for this check-in:') ?? undefined
                    : undefined

            const token = readStoredToken()
            const res = await fetch(`${apiBaseUrl}/api/attendance/${logId}/review`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    decision,
                    ...(note && note.trim() ? { reviewNote: note.trim() } : {}),
                }),
            })

            const data = await res.json().catch(() => ({}))
            if (!res.ok) {
                throw new Error(data.message || `Review failed (${res.status})`)
            }

            if (onLogReviewed) {
                await onLogReviewed()
            }
        } catch (err) {
            setReviewError(err instanceof Error ? err.message : 'Failed to review log')
        } finally {
            setReviewingId(null)
        }
    }

    return (
        <section className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">
                    {isAdmin
                        ? `Attendance Logs (${filteredLogs.length}${hasActiveFilters ? ` of ${logs.length}` : ''
                        })`
                        : `My Attendance Logs (${filteredLogs.length}${hasActiveFilters ? ` of ${logs.length}` : ''
                        })`}
                </h2>
                <div className="flex items-center gap-2">
                    {reviewError && (
                        <span className="text-xs text-rose-400">{reviewError}</span>
                    )}
                    {isAdmin && (
                        <button
                            type="button"
                            disabled={filteredLogs.length === 0}
                            onClick={handleExportCsv}
                            className="rounded-lg bg-sky-600/80 hover:bg-sky-500 disabled:opacity-40 px-3 py-1.5 text-xs font-medium text-white"
                        >
                            Export CSV ({filteredLogs.length})
                        </button>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950/60 border border-slate-800 p-2.5 text-xs">
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                        isAdmin
                            ? 'Search code, name, or location...'
                            : 'Search location...'
                    }
                    className="rounded-md bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500 min-w-[190px]"
                />

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                    className="rounded-md bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100"
                >
                    <option value="ALL">All Statuses</option>
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="FLAGGED">FLAGGED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="OFFLINE_QUEUED">OFFLINE_QUEUED</option>
                </select>

                <select
                    value={modeFilter}
                    onChange={(e) => setModeFilter(e.target.value)}
                    aria-label="Filter by work mode"
                    className="rounded-md bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100"
                >
                    <option value="ALL">All Modes</option>
                    <option value="OFFICE">OFFICE</option>
                    <option value="REMOTE">REMOTE</option>
                </select>

                <select
                    value={datePreset}
                    onChange={(e) => setDatePreset(e.target.value as DatePreset)}
                    aria-label="Filter by date range"
                    className="rounded-md bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100"
                >
                    <option value="ALL">All Dates</option>
                    <option value="TODAY">Today</option>
                    <option value="LAST_7_DAYS">Last 7 Days</option>
                    <option value="CUSTOM">Custom Range</option>
                </select>

                {datePreset === 'CUSTOM' && (
                    <div className="flex items-center gap-1.5">
                        <input
                            type="date"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100"
                        />
                        <span className="text-slate-500">to</span>
                        <input
                            type="date"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            className="rounded-md bg-slate-900 border border-slate-700 px-2 py-1 text-slate-100"
                        />
                    </div>
                )}

                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="rounded-md border border-slate-700 hover:bg-slate-800 px-2.5 py-1.5 text-slate-300"
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {loading ? (
                <p className="text-sm text-slate-400">Loading...</p>
            ) : filteredLogs.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">
                    No attendance logs match the current filters.
                </p>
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
                                <th className="py-2 pr-4">Offline</th>
                                {isAdmin && <th className="py-2">Review</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {filteredLogs.map((log) => {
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
                                const isFlagged = log.status === 'FLAGGED'
                                const isBusy = reviewingId === log.id

                                return (
                                    <tr key={log.id}>
                                        <td className="py-2 pr-4">
                                            {log.user?.employeeCode ?? log.userId} —{' '}
                                            {log.user?.fullName ?? 'Employee'}
                                        </td>
                                        <td className="py-2 pr-4">
                                            <span
                                                className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${getStatusClasses(
                                                    log.status,
                                                )}`}
                                            >
                                                {log.status}
                                            </span>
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
                                        <td className="py-2 pr-4">
                                            {log.isOfflineSync ? (
                                                <span className="rounded bg-amber-500/20 px-2 py-1 text-xs font-medium text-amber-300">
                                                    Synced
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-500">—</span>
                                            )}
                                        </td>
                                        {isAdmin && (
                                            <td className="py-2">
                                                {isFlagged ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() => handleReview(log.id, 'APPROVE')}
                                                            className="rounded bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-50 px-2 py-1 text-xs font-medium text-white"
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() => handleReview(log.id, 'REJECT')}
                                                            className="rounded bg-rose-600/80 hover:bg-rose-500 disabled:opacity-50 px-2 py-1 text-xs font-medium text-white"
                                                        >
                                                            Reject
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-500">—</span>
                                                )}
                                            </td>
                                        )}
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
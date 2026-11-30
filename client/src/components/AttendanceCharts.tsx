import { useMemo } from 'react'
import type { AttendanceRecord } from '../types/attendance'

interface AttendanceChartsProps {
    logs: AttendanceRecord[]
}

const STATUS_META: Array<{
    key: string
    label: string
    barClass: string
    badgeClass: string
}> = [
        {
            key: 'VERIFIED',
            label: 'Verified',
            barClass: 'bg-emerald-500',
            badgeClass: 'text-emerald-300',
        },
        {
            key: 'FLAGGED',
            label: 'Flagged',
            barClass: 'bg-amber-400',
            badgeClass: 'text-amber-300',
        },
        {
            key: 'REJECTED',
            label: 'Rejected',
            barClass: 'bg-rose-500',
            badgeClass: 'text-rose-300',
        },
        {
            key: 'OFFLINE_QUEUED',
            label: 'Offline Queued',
            barClass: 'bg-sky-400',
            badgeClass: 'text-sky-300',
        },
    ]

export function AttendanceCharts({ logs }: AttendanceChartsProps) {
    const analytics = useMemo(() => {
        const total = logs.length

        const statusCounts: Record<string, number> = {
            VERIFIED: 0,
            FLAGGED: 0,
            REJECTED: 0,
            OFFLINE_QUEUED: 0,
        }

        let officeCount = 0
        let remoteCount = 0

        for (const log of logs) {
            if (log.status in statusCounts) {
                statusCounts[log.status] += 1
            } else {
                statusCounts[log.status] = (statusCounts[log.status] ?? 0) + 1
            }

            if ((log.workMode ?? 'REMOTE') === 'OFFICE') {
                officeCount += 1
            } else {
                remoteCount += 1
            }
        }

        const now = new Date()
        const days = Array.from({ length: 7 }, (_, idx) => {
            const offset = 6 - idx
            const dayStart = new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate() - offset
            )
            const dayEnd = new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate() - offset + 1
            )

            const count = logs.filter((log) => {
                const t = new Date(log.checkInTime)
                return t >= dayStart && t < dayEnd
            }).length

            return {
                key: dayStart.toISOString().slice(0, 10),
                label: dayStart.toLocaleDateString(undefined, { weekday: 'short' }),
                count,
            }
        })

        const maxDaily = Math.max(1, ...days.map((d) => d.count))

        return {
            total,
            statusCounts,
            officeCount,
            remoteCount,
            days,
            maxDaily,
        }
    }, [logs])

    const modeTotal = analytics.officeCount + analytics.remoteCount
    const officePct = modeTotal > 0 ? Math.round((analytics.officeCount / modeTotal) * 100) : 0
    const remotePct = modeTotal > 0 ? 100 - officePct : 0

    return (
        <section className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Attendance Analytics</h2>
                <span className="text-xs text-slate-400">
                    Based on {analytics.total} {analytics.total === 1 ? 'log' : 'logs'}
                </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* 7-Day Check-In Trend */}
                <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Last 7 Days Check-Ins
                        </h3>
                        <span className="text-xs font-mono text-sky-300">
                            Peak: {analytics.days.reduce((m, d) => Math.max(m, d.count), 0)}
                        </span>
                    </div>

                    <svg
                        viewBox="0 0 280 120"
                        className="w-full h-32 overflow-visible"
                        role="img"
                        aria-label="Last 7 days check-in bar chart"
                    >
                        {analytics.days.map((day, i) => {
                            const slotWidth = 280 / analytics.days.length
                            const barWidth = 22
                            const x = i * slotWidth + (slotWidth - barWidth) / 2
                            const maxBarHeight = 76
                            const barHeight =
                                day.count > 0
                                    ? Math.max(6, (day.count / analytics.maxDaily) * maxBarHeight)
                                    : 2
                            const y = 86 - barHeight

                            return (
                                <g key={day.key}>
                                    <text
                                        x={x + barWidth / 2}
                                        y={y - 5}
                                        textAnchor="middle"
                                        className="fill-slate-300 text-[10px] font-mono"
                                    >
                                        {day.count}
                                    </text>
                                    <rect
                                        x={x}
                                        y={y}
                                        width={barWidth}
                                        height={barHeight}
                                        rx={4}
                                        className={
                                            day.count > 0 ? 'fill-sky-500' : 'fill-slate-800'
                                        }
                                    />
                                    <text
                                        x={x + barWidth / 2}
                                        y={106}
                                        textAnchor="middle"
                                        className="fill-slate-400 text-[10px]"
                                    >
                                        {day.label}
                                    </text>
                                </g>
                            )
                        })}
                    </svg>
                </div>

                {/* Status Breakdown */}
                <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-3.5 space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Verification Status
                    </h3>

                    <div className="space-y-2.5">
                        {STATUS_META.map((item) => {
                            const count = analytics.statusCounts[item.key] ?? 0
                            const pct =
                                analytics.total > 0
                                    ? Math.round((count / analytics.total) * 100)
                                    : 0

                            return (
                                <div key={item.key} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className={item.badgeClass}>{item.label}</span>
                                        <span className="font-mono text-slate-300">
                                            {count} ({pct}%)
                                        </span>
                                    </div>
                                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all ${item.barClass}`}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Work Mode Split */}
                <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-3.5 flex flex-col justify-between space-y-3">
                    <div className="space-y-3">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Work Mode Split
                        </h3>

                        <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden flex">
                            <div
                                className="h-full bg-emerald-500 transition-all"
                                style={{ width: `${officePct}%` }}
                                title={`Office: ${analytics.officeCount}`}
                            />
                            <div
                                className="h-full bg-sky-500 transition-all"
                                style={{ width: `${remotePct}%` }}
                                title={`Remote: ${analytics.remoteCount}`}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                            <div className="rounded-md bg-slate-900 border border-slate-800 p-2.5">
                                <div className="flex items-center gap-1.5 text-xs text-emerald-300">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                    Office
                                </div>
                                <p className="mt-1 text-lg font-semibold font-mono">
                                    {analytics.officeCount}
                                    <span className="ml-1.5 text-xs font-normal text-slate-400">
                                        {officePct}%
                                    </span>
                                </p>
                            </div>

                            <div className="rounded-md bg-slate-900 border border-slate-800 p-2.5">
                                <div className="flex items-center gap-1.5 text-xs text-sky-300">
                                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                                    Remote
                                </div>
                                <p className="mt-1 text-lg font-semibold font-mono">
                                    {analytics.remoteCount}
                                    <span className="ml-1.5 text-xs font-normal text-slate-400">
                                        {remotePct}%
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <p className="text-xs text-slate-400">
                        Updates automatically when new check-ins or reviews happen.
                    </p>
                </div>
            </div>
        </section>
    )
}
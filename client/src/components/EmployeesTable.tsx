import { useState } from 'react'
import type { User } from '../types/attendance'
import { readStoredToken } from '../utils/storage'

interface EmployeesTableProps {
    users: User[]
    loading: boolean
    onUserUpdated?: () => Promise<void> | void
    onViewProfile?: (user: User) => void
}

export function EmployeesTable({
    users,
    loading,
    onUserUpdated,
    onViewProfile,
}: EmployeesTableProps) {
    const [busyCode, setBusyCode] = useState<string | null>(null)
    const [actionFeedback, setActionFeedback] = useState<{
        type: 'ok' | 'error'
        text: string
    } | null>(null)

    const apiBaseUrl =
        import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || ''

    async function handleResetPassword(employeeCode: string) {
        setActionFeedback(null)
        const nextPassword = window.prompt(
            `Enter new password for ${employeeCode} (at least 6 characters):`,
            'Employee123!'
        )
        if (nextPassword === null) return

        const trimmed = nextPassword.trim()
        if (trimmed.length < 6) {
            setActionFeedback({
                type: 'error',
                text: 'Password must be at least 6 characters.',
            })
            return
        }

        setBusyCode(employeeCode)
        try {
            const token = readStoredToken()
            const res = await fetch(
                `${apiBaseUrl}/api/users/${encodeURIComponent(employeeCode)}/reset-password`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({ newPassword: trimmed }),
                }
            )
            const data = await res.json().catch(() => ({}))
            if (!res.ok || data.status === 'error') {
                throw new Error(data.message || `Failed to reset password (${res.status})`)
            }

            setActionFeedback({
                type: 'ok',
                text: data.message || `Password reset for ${employeeCode}.`,
            })
            if (onUserUpdated) {
                await onUserUpdated()
            }
        } catch (err) {
            setActionFeedback({
                type: 'error',
                text: err instanceof Error ? err.message : 'Failed to reset password.',
            })
        } finally {
            setBusyCode(null)
        }
    }

    async function handleClearBiometrics(employeeCode: string) {
        setActionFeedback(null)
        const confirmed = window.confirm(
            `Clear enrolled face data for ${employeeCode}? They will need to re-enroll before AI verification.`
        )
        if (!confirmed) return

        setBusyCode(employeeCode)
        try {
            const token = readStoredToken()
            const res = await fetch(
                `${apiBaseUrl}/api/users/${encodeURIComponent(employeeCode)}/biometrics`,
                {
                    method: 'DELETE',
                    headers: {
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                }
            )
            const data = await res.json().catch(() => ({}))
            if (!res.ok || data.status === 'error') {
                throw new Error(data.message || `Failed to clear biometrics (${res.status})`)
            }

            setActionFeedback({
                type: 'ok',
                text: data.message || `Cleared biometric data for ${employeeCode}.`,
            })
            if (onUserUpdated) {
                await onUserUpdated()
            }
        } catch (err) {
            setActionFeedback({
                type: 'error',
                text: err instanceof Error ? err.message : 'Failed to clear biometrics.',
            })
        } finally {
            setBusyCode(null)
        }
    }

    return (
        <section className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">
                    Employees ({users.length})
                </h2>
                {actionFeedback && (
                    <span
                        className={`text-xs ${actionFeedback.type === 'ok'
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                            }`}
                    >
                        {actionFeedback.text}
                    </span>
                )}
            </div>
            {loading ? (
                <p className="text-sm text-slate-400">Loading...</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="text-slate-400 border-b border-slate-800">
                            <tr>
                                <th className="py-2 pr-4">Code</th>
                                <th className="py-2 pr-4">Name</th>
                                <th className="py-2 pr-4">Email</th>
                                <th className="py-2 pr-4">Role</th>
                                <th className="py-2 pr-4">Biometrics</th>
                                <th className="py-2">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {users.map((u) => {
                                const isBusy = busyCode === u.employeeCode
                                return (
                                    <tr key={u.id}>
                                        <td className="py-2 pr-4 font-mono text-emerald-400">
                                            {u.employeeCode}
                                        </td>
                                        <td className="py-2 pr-4">{u.fullName}</td>
                                        <td className="py-2 pr-4 text-slate-300">{u.email}</td>
                                        <td className="py-2 pr-4">{u.role}</td>
                                        <td className="py-2 pr-4">
                                            {u.biometricHash ? (
                                                <span className="rounded bg-emerald-500/20 px-2 py-1 text-xs font-medium text-emerald-400">
                                                    Enrolled
                                                </span>
                                            ) : (
                                                <span className="rounded bg-slate-700/60 px-2 py-1 text-xs font-medium text-slate-400">
                                                    Not Enrolled
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-2">
                                            <div className="flex items-center gap-1.5">
                                                {onViewProfile && (
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => onViewProfile(u)}
                                                        className="rounded bg-sky-600/80 hover:bg-sky-500 disabled:opacity-40 px-2 py-1 text-xs font-medium text-white"
                                                    >
                                                        Profile
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() =>
                                                        void handleResetPassword(u.employeeCode)
                                                    }
                                                    className="rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 px-2 py-1 text-xs font-medium text-slate-200"
                                                >
                                                    Reset PW
                                                </button>
                                                {u.biometricHash && (
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            void handleClearBiometrics(
                                                                u.employeeCode
                                                            )
                                                        }
                                                        className="rounded bg-rose-600/80 hover:bg-rose-500 disabled:opacity-40 px-2 py-1 text-xs font-medium text-white"
                                                    >
                                                        Clear Face
                                                    </button>
                                                )}
                                            </div>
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
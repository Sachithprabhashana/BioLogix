import type { User } from '../types/attendance'

interface EmployeesTableProps {
    users: User[]
    loading: boolean
}

export function EmployeesTable({ users, loading }: EmployeesTableProps) {
    return (
        <section className="rounded-xl bg-slate-900 border border-slate-800 p-4">
            <h2 className="text-base font-semibold mb-3">
                Employees ({users.length})
            </h2>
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
                                <th className="py-2">Biometrics</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {users.map((u) => (
                                <tr key={u.id}>
                                    <td className="py-2 pr-4 font-mono text-emerald-400">
                                        {u.employeeCode}
                                    </td>
                                    <td className="py-2 pr-4">{u.fullName}</td>
                                    <td className="py-2 pr-4 text-slate-300">{u.email}</td>
                                    <td className="py-2 pr-4">{u.role}</td>
                                    <td className="py-2">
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
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    )
}
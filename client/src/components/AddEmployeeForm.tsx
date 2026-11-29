import type { FormEvent } from 'react'
import type { UserRole } from '../types/attendance'

interface AddEmployeeFormProps {
    employeeCode: string
    fullName: string
    email: string
    password: string
    role: UserRole
    onEmployeeCodeChange: (value: string) => void
    onFullNameChange: (value: string) => void
    onEmailChange: (value: string) => void
    onPasswordChange: (value: string) => void
    onRoleChange: (value: UserRole) => void
    onSubmit: (e: FormEvent) => void
}

export function AddEmployeeForm({
    employeeCode,
    fullName,
    email,
    password,
    role,
    onEmployeeCodeChange,
    onFullNameChange,
    onEmailChange,
    onPasswordChange,
    onRoleChange,
    onSubmit,
}: AddEmployeeFormProps) {
    return (
        <form
            onSubmit={onSubmit}
            className="rounded-xl bg-slate-900 border border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
            <input
                type="text"
                placeholder="Code (e.g. EMP002)"
                value={employeeCode}
                onChange={(e) => onEmployeeCodeChange(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
            <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => onFullNameChange(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
            <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
            <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
            <select
                value={role}
                onChange={(e) =>
                    onRoleChange(e.target.value === 'ADMIN' ? 'ADMIN' : 'EMPLOYEE')
                }
                className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            >
                <option value="EMPLOYEE">EMPLOYEE</option>
                <option value="ADMIN">ADMIN</option>
            </select>
            <button
                type="submit"
                className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 text-sm cursor-pointer"
            >
                Save Employee
            </button>
        </form>
    )
}
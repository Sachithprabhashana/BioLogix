import type { FormEvent } from 'react'

interface LoginFormProps {
    loginIdentifier: string
    loginPassword: string
    loggingIn: boolean
    authError: string
    onIdentifierChange: (value: string) => void
    onPasswordChange: (value: string) => void
    onSubmit: (e: FormEvent) => void
}

export function LoginForm({
    loginIdentifier,
    loginPassword,
    loggingIn,
    authError,
    onIdentifierChange,
    onPasswordChange,
    onSubmit,
}: LoginFormProps) {
    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
            <form
                onSubmit={onSubmit}
                className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4"
            >
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">BioLogix</h1>
                    <p className="text-sm text-slate-400">
                        Sign in with your email or employee code
                    </p>
                </div>

                {authError && (
                    <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-sm text-rose-300">
                        {authError}
                    </div>
                )}

                <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-400">
                        Email or Employee Code
                    </label>
                    <input
                        type="text"
                        placeholder="EMP001 or admin@biologix.com"
                        value={loginIdentifier}
                        onChange={(e) => onIdentifierChange(e.target.value)}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                    />
                </div>

                <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-400">
                        Password
                    </label>
                    <input
                        type="password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => onPasswordChange(e.target.value)}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loggingIn}
                    className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 text-sm disabled:opacity-50 cursor-pointer"
                >
                    {loggingIn ? 'Signing in...' : 'Sign In'}
                </button>
            </form>
        </div>
    )
}
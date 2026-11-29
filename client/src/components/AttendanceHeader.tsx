import type { ChangeEvent } from 'react'
import type { User, WorkMode } from '../types/attendance'
import { WebcamCapture } from './WebcamCapture'

interface AttendanceHeaderProps {
    currentUser: User
    isAdmin: boolean
    users: User[]
    selectedCode: string
    workMode: WorkMode
    locationLabel: string
    enrollingFace: boolean
    offlineQueueCount: number
    syncingQueue: boolean
    showAddUser: boolean
    selectedFile: File | null
    photoPreview: string | null
    onSelectedCodeChange: (code: string) => void
    onWorkModeChange: (mode: WorkMode) => void
    onLocationLabelChange: (label: string) => void
    onFileChange: (e: ChangeEvent<HTMLInputElement>) => void
    onAiCheckIn: () => void
    onEnrollFace: () => void
    onTestCheckIn: () => void
    onSyncOffline: () => void
    onCheckOut: () => void
    onToggleAddUser: () => void
    onPhotoCaptured: (file: File, previewUrl: string) => void
    onCameraError: (message: string) => void
    onLogout: () => void
}

export function AttendanceHeader({
    currentUser,
    isAdmin,
    users,
    selectedCode,
    workMode,
    locationLabel,
    enrollingFace,
    offlineQueueCount,
    syncingQueue,
    showAddUser,
    selectedFile,
    photoPreview,
    onSelectedCodeChange,
    onWorkModeChange,
    onLocationLabelChange,
    onFileChange,
    onAiCheckIn,
    onEnrollFace,
    onTestCheckIn,
    onSyncOffline,
    onCheckOut,
    onToggleAddUser,
    onPhotoCaptured,
    onCameraError,
    onLogout,
}: AttendanceHeaderProps) {
    return (
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight">BioLogix</h1>
                    <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${isAdmin
                                ? 'bg-purple-500/20 text-purple-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                    >
                        {currentUser.role}
                    </span>
                </div>
                <p className="text-sm text-slate-400">
                    Signed in as {currentUser.fullName} ({currentUser.employeeCode})
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {isAdmin ? (
                    <select
                        value={selectedCode}
                        onChange={(e) => onSelectedCodeChange(e.target.value)}
                        className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
                    >
                        {users.length > 0 ? (
                            users.map((u) => (
                                <option key={u.id} value={u.employeeCode}>
                                    {u.employeeCode} — {u.fullName}
                                </option>
                            ))
                        ) : (
                            <option value={currentUser.employeeCode}>
                                {currentUser.employeeCode}
                            </option>
                        )}
                    </select>
                ) : (
                    <span className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm font-mono text-emerald-400">
                        {currentUser.employeeCode}
                    </span>
                )}

                <select
                    value={workMode}
                    onChange={(e) =>
                        onWorkModeChange(e.target.value === 'OFFICE' ? 'OFFICE' : 'REMOTE')
                    }
                    aria-label="Work Mode"
                    className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-100"
                >
                    <option value="REMOTE">Remote</option>
                    <option value="OFFICE">Office</option>
                </select>

                <input
                    type="text"
                    placeholder="Location note (e.g. Home, Colombo HQ)"
                    value={locationLabel}
                    onChange={(e) => onLocationLabelChange(e.target.value)}
                    className="w-48 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm placeholder:text-slate-500"
                />

                <input
                    type="file"
                    accept="image/*"
                    onChange={onFileChange}
                    className="text-xs text-slate-300 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-100 hover:file:bg-slate-700 cursor-pointer"
                />

                <button
                    type="button"
                    onClick={onAiCheckIn}
                    className="rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold px-4 py-2 text-sm cursor-pointer"
                >
                    AI Verify Check-In
                </button>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={onEnrollFace}
                        disabled={enrollingFace}
                        className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-500 disabled:opacity-50 cursor-pointer"
                    >
                        {enrollingFace ? 'Enrolling...' : 'Enroll Face'}
                    </button>
                )}

                <button
                    type="button"
                    onClick={onTestCheckIn}
                    className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 text-sm cursor-pointer"
                >
                    Test Check-In
                </button>

                {offlineQueueCount > 0 && (
                    <button
                        type="button"
                        onClick={onSyncOffline}
                        disabled={syncingQueue}
                        className="rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold px-4 py-2 text-sm disabled:opacity-50 cursor-pointer"
                    >
                        {syncingQueue
                            ? 'Syncing...'
                            : `Sync Offline (${offlineQueueCount})`}
                    </button>
                )}

                <button
                    type="button"
                    onClick={onCheckOut}
                    className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold px-4 py-2 text-sm cursor-pointer"
                >
                    Check-Out
                </button>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={onToggleAddUser}
                        className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold px-3.5 py-2 text-sm cursor-pointer"
                    >
                        {showAddUser ? 'Close Form' : '+ Add Employee'}
                    </button>
                )}

                <WebcamCapture
                    onPhotoCaptured={onPhotoCaptured}
                    onCameraError={onCameraError}
                />

                <button
                    type="button"
                    onClick={onLogout}
                    className="rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-medium px-3 py-2 text-sm cursor-pointer"
                >
                    Logout
                </button>

                {photoPreview && (
                    <div className="mt-2 flex items-center gap-3">
                        <img
                            src={photoPreview}
                            alt="Selected check-in preview"
                            className="h-20 w-20 rounded-lg border border-slate-700 object-cover"
                        />
                        <span className="text-xs text-slate-400">
                            {selectedFile?.name} ready for AI verification
                        </span>
                    </div>
                )}
            </div>
        </header>
    )
}
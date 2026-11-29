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
        <header className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-bold tracking-tight text-white">
                            BioLogix
                        </h1>
                        <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${isAdmin
                                    ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                                    : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                                }`}
                        >
                            {currentUser.role}
                        </span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-400">
                        Signed in as{' '}
                        <span className="text-slate-200 font-medium">
                            {currentUser.fullName}
                        </span>{' '}
                        <span className="font-mono text-xs text-slate-400">
                            ({currentUser.employeeCode})
                        </span>
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    {isAdmin && (
                        <button
                            type="button"
                            onClick={onToggleAddUser}
                            className="rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-100 font-medium px-3.5 py-2 text-sm transition cursor-pointer"
                        >
                            {showAddUser ? 'Close Form' : '+ Add Employee'}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onLogout}
                        className="rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 font-medium px-3.5 py-2 text-sm transition cursor-pointer"
                    >
                        Logout
                    </button>
                </div>
            </div>

            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-400">
                            Target Employee
                        </label>
                        {isAdmin ? (
                            <select
                                value={selectedCode}
                                onChange={(e) => onSelectedCodeChange(e.target.value)}
                                className="w-full rounded-lg bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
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
                            <div className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm font-mono text-emerald-400">
                                {currentUser.employeeCode}
                            </div>
                        )}
                    </div>

                    <div className="space-y-1">
                        <label
                            htmlFor="work-mode-select"
                            className="block text-xs font-medium text-slate-400"
                        >
                            Work Mode
                        </label>
                        <select
                            id="work-mode-select"
                            value={workMode}
                            onChange={(e) =>
                                onWorkModeChange(e.target.value === 'OFFICE' ? 'OFFICE' : 'REMOTE')
                            }
                            className="w-full rounded-lg bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                        >
                            <option value="REMOTE">Remote</option>
                            <option value="OFFICE">Office</option>
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label
                            htmlFor="location-note-input"
                            className="block text-xs font-medium text-slate-400"
                        >
                            Location Note
                        </label>
                        <input
                            id="location-note-input"
                            type="text"
                            placeholder="e.g. Home, Colombo HQ"
                            value={locationLabel}
                            onChange={(e) => onLocationLabelChange(e.target.value)}
                            className="w-full rounded-lg bg-slate-950 border border-slate-700/80 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="block text-xs font-medium text-slate-400">
                            {isAdmin ? 'Face Image / Camera' : 'Live Camera'}
                        </label>
                        <div className="flex items-center gap-2">
                            {isAdmin && (
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={onFileChange}
                                    className="w-full text-xs text-slate-300 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-800 file:px-2.5 file:py-2 file:text-xs file:font-semibold file:text-slate-100 hover:file:bg-slate-700 cursor-pointer"
                                />
                            )}
                            <WebcamCapture
                                onPhotoCaptured={onPhotoCaptured}
                                onCameraError={onCameraError}
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={onAiCheckIn}
                            className="rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold px-4 py-2 text-sm transition cursor-pointer"
                        >
                            AI Verify Check-In
                        </button>

                        {isAdmin && (
                            <button
                                type="button"
                                onClick={onTestCheckIn}
                                className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 text-sm transition cursor-pointer"
                            >
                                Test Check-In
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onCheckOut}
                            className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold px-4 py-2 text-sm transition cursor-pointer"
                        >
                            Check-Out
                        </button>

                        {isAdmin && (
                            <button
                                type="button"
                                onClick={onEnrollFace}
                                disabled={enrollingFace}
                                className="rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium px-4 py-2 text-sm disabled:opacity-50 transition cursor-pointer"
                            >
                                {enrollingFace ? 'Enrolling...' : 'Enroll Face'}
                            </button>
                        )}

                        {offlineQueueCount > 0 && (
                            <button
                                type="button"
                                onClick={onSyncOffline}
                                disabled={syncingQueue}
                                className="rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold px-4 py-2 text-sm disabled:opacity-50 transition cursor-pointer"
                            >
                                {syncingQueue
                                    ? 'Syncing...'
                                    : `Sync Offline (${offlineQueueCount})`}
                            </button>
                        )}
                    </div>

                    {photoPreview && (
                        <div className="flex items-center gap-3 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-1.5">
                            <img
                                src={photoPreview}
                                alt="Selected check-in preview"
                                className="h-12 w-12 rounded-lg border border-slate-700 object-cover"
                            />
                            <div className="text-xs">
                                <p className="text-slate-200 font-medium truncate max-w-48">
                                    {selectedFile?.name || 'Captured photo'}
                                </p>
                                <p className="text-slate-400">Ready for AI verification</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}
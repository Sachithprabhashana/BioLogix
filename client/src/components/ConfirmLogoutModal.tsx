interface ConfirmLogoutModalProps {
    open: boolean
    onConfirm: () => void
    onCancel: () => void
}

export function ConfirmLogoutModal({
    open,
    onConfirm,
    onCancel,
}: ConfirmLogoutModalProps) {
    if (!open) return null

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
            <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 shadow-xl">
                <div className="space-y-1">
                    <h2
                        id="logout-modal-title"
                        className="text-base font-semibold text-white"
                    >
                        Confirm Logout
                    </h2>
                    <p className="text-sm text-slate-400">
                        Are you sure you want to sign out of BioLogix?
                    </p>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium px-4 py-2 text-sm transition cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold px-4 py-2 text-sm transition cursor-pointer"
                    >
                        Logout
                    </button>
                </div>
            </div>
        </div>
    )
}
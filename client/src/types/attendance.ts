export type WorkMode = 'REMOTE' | 'OFFICE'
export type LocationSource = 'GPS' | 'IP' | 'NONE'
export type UserRole = 'ADMIN' | 'EMPLOYEE'

export interface CapturedLocation {
    latitude: number | null
    longitude: number | null
    source: LocationSource
    reason?: string
}

export interface User {
    id: string
    employeeCode: string
    fullName: string
    email: string
    role: UserRole
    biometricHash?: string | null
}

export interface AttendanceRecord {
    id: string
    userId: string
    workMode?: WorkMode
    checkInTime: string
    checkOutTime?: string | null
    totalHours?: number | null
    latitude: number | null
    longitude: number | null
    locationLabel?: string | null
    confidenceScore: number | null
    status: string
    isOfflineSync: boolean
    user?: {
        employeeCode: string
        fullName: string
        email: string
    }
}

export interface OfflineQueuedCheckIn {
    id: string
    employeeCode: string
    workMode: WorkMode
    checkInTime: string
    latitude: number | null
    longitude: number | null
    locationLabel: string | null
    confidenceScore: number | null
    status: 'OFFLINE_QUEUED'
    isOfflineSync: true
}
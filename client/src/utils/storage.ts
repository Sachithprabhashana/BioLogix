import type { OfflineQueuedCheckIn, User } from '../types/attendance'

export const OFFLINE_QUEUE_KEY = 'biologix_offline_queue_v1'
export const AUTH_TOKEN_KEY = 'biologix_auth_token_v1'
export const AUTH_USER_KEY = 'biologix_auth_user_v1'

export function readOfflineQueue(): OfflineQueuedCheckIn[] {
    try {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY)
        if (!raw) return []
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

export function writeOfflineQueue(items: OfflineQueuedCheckIn[]): void {
    try {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items))
    } catch (err) {
        console.error('Failed to save offline queue:', err)
    }
}

export function readStoredToken(): string | null {
    try {
        return localStorage.getItem(AUTH_TOKEN_KEY)
    } catch {
        return null
    }
}

export function readStoredUser(): User | null {
    try {
        const raw = localStorage.getItem(AUTH_USER_KEY)
        if (!raw) return null
        return JSON.parse(raw) as User
    } catch {
        return null
    }
}

export function writeAuthSession(token: string, user: User): void {
    try {
        localStorage.setItem(AUTH_TOKEN_KEY, token)
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    } catch (err) {
        console.error('Failed to save auth session:', err)
    }
}

export function clearAuthSession(): void {
    try {
        localStorage.removeItem(AUTH_TOKEN_KEY)
        localStorage.removeItem(AUTH_USER_KEY)
    } catch (err) {
        console.error('Failed to clear auth session:', err)
    }
}
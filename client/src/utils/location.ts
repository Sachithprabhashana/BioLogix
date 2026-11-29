import type { CapturedLocation } from '../types/attendance'

export const geocodeCache = new Map<string, string>()

export function formatCoordKey(lat: number, lng: number): string {
    return `${lat.toFixed(4)},${lng.toFixed(4)}`
}

export async function reverseGeocodeCoords(
    lat: number,
    lng: number
): Promise<string> {
    const key = formatCoordKey(lat, lng)
    const cached = geocodeCache.get(key)
    if (cached) return cached

    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
            lat
        )}&lon=${encodeURIComponent(lng)}&zoom=16&addressdetails=1`

        const res = await fetch(url, {
            headers: {
                Accept: 'application/json',
            },
        })
        if (!res.ok) return ''

        const data = await res.json()
        const addr = data?.address || {}
        const parts = [
            addr.road || addr.neighbourhood || addr.suburb,
            addr.city || addr.town || addr.village || addr.county,
            addr.state,
        ].filter((part): part is string => Boolean(part))

        const uniqueParts = parts.filter(
            (item, idx) =>
                parts.findIndex((p) => p.toLowerCase() === item.toLowerCase()) === idx
        )
        const label =
            uniqueParts.slice(0, 3).join(', ') ||
            (typeof data?.display_name === 'string'
                ? data.display_name.split(',').slice(0, 3).join(',').trim()
                : '')

        if (label) {
            geocodeCache.set(key, label)
        }
        return label
    } catch {
        return ''
    }
}

export async function fetchIpLocationFallback(): Promise<CapturedLocation | null> {
    try {
        const res = await fetch('https://ipwho.is/')
        if (!res.ok) return null
        const data = await res.json()
        if (
            data?.success &&
            typeof data.latitude === 'number' &&
            typeof data.longitude === 'number'
        ) {
            return {
                latitude: Number(data.latitude.toFixed(6)),
                longitude: Number(data.longitude.toFixed(6)),
                source: 'IP',
            }
        }
        return null
    } catch {
        return null
    }
}

export function captureDeviceLocation(): Promise<CapturedLocation> {
    return new Promise((resolve) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            void fetchIpLocationFallback().then((ipLoc) => {
                resolve(
                    ipLoc ?? {
                        latitude: null,
                        longitude: null,
                        source: 'NONE',
                        reason: 'Geolocation not supported by browser',
                    }
                )
            })
            return
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                resolve({
                    latitude: Number(position.coords.latitude.toFixed(6)),
                    longitude: Number(position.coords.longitude.toFixed(6)),
                    source: 'GPS',
                })
            },
            (error) => {
                const reason =
                    error.code === error.PERMISSION_DENIED
                        ? 'Location permission denied in browser'
                        : error.code === error.TIMEOUT
                            ? 'GPS request timed out'
                            : 'Position unavailable'

                void fetchIpLocationFallback().then((ipLoc) => {
                    if (ipLoc) {
                        resolve({ ...ipLoc, reason })
                    } else {
                        resolve({
                            latitude: null,
                            longitude: null,
                            source: 'NONE',
                            reason,
                        })
                    }
                })
            },
            {
                enableHighAccuracy: true,
                timeout: 12000,
                maximumAge: 0,
            }
        )
    })
}

export function formatLocationStatus(coords: CapturedLocation): string {
    if (typeof coords.latitude === 'number' && typeof coords.longitude === 'number') {
        return `${coords.source}: ${coords.latitude}, ${coords.longitude}`
    }
    return `No location (${coords.reason || 'unavailable'})`
}
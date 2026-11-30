import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from 'react'
import { AddEmployeeForm } from './components/AddEmployeeForm'
import { AttendanceHeader } from './components/AttendanceHeader'
import { AttendanceLogsTable } from './components/AttendanceLogsTable'
import { ConfirmLogoutModal } from './components/ConfirmLogoutModal'
import { DashboardStats } from './components/DashboardStats'
import { EmployeeProfileModal } from './components/EmployeeProfileModal'
import { EmployeesTable } from './components/EmployeesTable'
import { LoginForm } from './components/LoginForm'
import { AttendanceCharts } from './components/AttendanceCharts'
import type {
  AttendanceRecord,
  OfflineQueuedCheckIn,
  User,
  UserRole,
  WorkMode,
} from './types/attendance'
import {
  captureDeviceLocation,
  formatCoordKey,
  formatLocationStatus,
  geocodeCache,
  reverseGeocodeCoords,
} from './utils/location'
import {
  clearAuthSession,
  readOfflineQueue,
  readStoredToken,
  readStoredUser,
  writeAuthSession,
  writeOfflineQueue,
} from './utils/storage'

export function App() {
  const [token, setToken] = useState<string | null>(() => readStoredToken())
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    readStoredUser()
  )
  const [loginIdentifier, setLoginIdentifier] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)
  const [authError, setAuthError] = useState('')
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false)
  const [selectedProfileUser, setSelectedProfileUser] = useState<User | null>(null)

  const [users, setUsers] = useState<User[]>([])
  const [logs, setLogs] = useState<AttendanceRecord[]>([])
  const [resolvedAddresses, setResolvedAddresses] = useState<Record<string, string>>(
    {}
  )
  const [selectedCode, setSelectedCode] = useState(
    () => readStoredUser()?.employeeCode || 'EMP001'
  )
  const [workMode, setWorkMode] = useState<WorkMode>('REMOTE')
  const [locationLabel, setLocationLabel] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const [showAddUser, setShowAddUser] = useState(false)
  const [employeeCode, setEmployeeCode] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('Employee123')
  const [role, setRole] = useState<UserRole>('EMPLOYEE')
  const [enrollingFace, setEnrollingFace] = useState(false)

  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedCheckIn[]>(() =>
    readOfflineQueue()
  )
  const [syncingQueue, setSyncingQueue] = useState(false)

  const isAdmin = currentUser?.role === 'ADMIN'
  const activeEmployeeCode = isAdmin
    ? selectedCode
    : currentUser?.employeeCode || selectedCode

  const handleLogout = useCallback(() => {
    clearAuthSession()
    setConfirmLogoutOpen(false)
    setToken(null)
    setCurrentUser(null)
    setUsers([])
    setLogs([])
    setResolvedAddresses({})
    setStatusMessage('')
  }, [])

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers)
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }
      const res = await fetch(input, { ...init, headers })
      if (res.status === 401) {
        handleLogout()
      }
      return res
    },
    [token, handleLogout]
  )

  useEffect(() => {
    if (!isAdmin || logs.length === 0) return

    let active = true
    const uniqueCoords = new Map<string, { lat: number; lng: number }>()

    for (const log of logs) {
      if (typeof log.latitude === 'number' && typeof log.longitude === 'number') {
        const key = formatCoordKey(log.latitude, log.longitude)
        if (!uniqueCoords.has(key) && !geocodeCache.has(key)) {
          uniqueCoords.set(key, { lat: log.latitude, lng: log.longitude })
        } else if (geocodeCache.has(key) && !resolvedAddresses[key]) {
          setResolvedAddresses((prev) => ({
            ...prev,
            [key]: geocodeCache.get(key)!,
          }))
        }
      }
    }

    if (uniqueCoords.size === 0) return

    void (async () => {
      const entries = Array.from(uniqueCoords.entries())
      for (const [key, { lat, lng }] of entries) {
        const address = await reverseGeocodeCoords(lat, lng)
        if (!active) return
        if (address) {
          setResolvedAddresses((prev) => ({ ...prev, [key]: address }))
        }
      }
    })()

    return () => {
      active = false
    }
  }, [isAdmin, logs, resolvedAddresses])

  async function enqueueOfflineCheckIn(
    code: string,
    confidenceScore: number | null = null
  ) {
    const coords = await captureDeviceLocation()
    const cleanLabel = locationLabel.trim() || null

    const item: OfflineQueuedCheckIn = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      employeeCode: code,
      workMode,
      checkInTime: new Date().toISOString(),
      latitude: coords.latitude,
      longitude: coords.longitude,
      locationLabel: cleanLabel,
      confidenceScore,
      status: 'OFFLINE_QUEUED',
      isOfflineSync: true,
    }

    setOfflineQueue((prev) => {
      const next = [...prev, item]
      writeOfflineQueue(next)
      setStatusMessage(
        `Offline: queued ${workMode} check-in for ${code} (${next.length} pending sync).`
      )
      return next
    })
  }

  const loadDashboardData = useCallback(async () => {
    if (!token || !currentUser) return
    setLoading(true)
    try {
      const logsRes = await authFetch('/api/attendance')
      const logsJson = await logsRes.json()
      if (Array.isArray(logsJson.data)) {
        const allLogs: AttendanceRecord[] = logsJson.data
        setLogs(
          currentUser.role === 'ADMIN'
            ? allLogs
            : allLogs.filter(
              (log) =>
                log.user?.employeeCode === currentUser.employeeCode ||
                log.userId === currentUser.id
            )
        )
      }

      if (currentUser.role === 'ADMIN') {
        const usersRes = await authFetch('/api/users')
        const usersJson = await usersRes.json()
        if (Array.isArray(usersJson.data)) setUsers(usersJson.data)
      }
    } catch {
      setStatusMessage('Could not reach backend API.')
    } finally {
      setLoading(false)
    }
  }, [token, currentUser, authFetch])

  const syncOfflineQueue = useCallback(
    async (queueToSync?: OfflineQueuedCheckIn[]) => {
      if (!token) return
      const currentQueue = queueToSync ?? readOfflineQueue()
      if (currentQueue.length === 0 || syncingQueue) return

      setSyncingQueue(true)
      try {
        const remaining: OfflineQueuedCheckIn[] = []
        let syncedCount = 0

        for (const item of currentQueue) {
          try {
            const res = await authFetch('/api/attendance/check-in', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                employeeCode: item.employeeCode,
                workMode: item.workMode ?? 'REMOTE',
                checkInTime: item.checkInTime,
                latitude: item.latitude,
                longitude: item.longitude,
                locationLabel: item.locationLabel ?? null,
                confidenceScore: item.confidenceScore,
                status: 'OFFLINE_QUEUED',
                isOfflineSync: true,
              }),
            })

            if (res.ok) {
              syncedCount += 1
            } else {
              remaining.push(item)
            }
          } catch {
            remaining.push(item)
          }
        }

        setOfflineQueue(remaining)
        writeOfflineQueue(remaining)

        if (syncedCount > 0) {
          setStatusMessage(
            `Synced ${syncedCount} offline check-in${syncedCount > 1 ? 's' : ''} to server.`
          )
          await loadDashboardData()
        }
      } finally {
        setSyncingQueue(false)
      }
    },
    [token, syncingQueue, authFetch, loadDashboardData]
  )

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    const identifier = loginIdentifier.trim()
    if (!identifier || !loginPassword) {
      setAuthError('Please enter your email (or employee code) and password.')
      return
    }

    setLoggingIn(true)
    setAuthError('')
    try {
      const payload = identifier.includes('@')
        ? { email: identifier, password: loginPassword }
        : { employeeCode: identifier, password: loginPassword }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok || !data.token || !data.user) {
        setAuthError(data.message || 'Invalid credentials.')
        return
      }

      writeAuthSession(data.token, data.user)
      setToken(data.token)
      setCurrentUser(data.user)
      setSelectedCode(data.user.employeeCode)
      setLoginPassword('')
    } catch {
      setAuthError('Could not connect to backend server.')
    } finally {
      setLoggingIn(false)
    }
  }

  async function handleAiCheckIn() {
    if (!selectedFile) {
      setStatusMessage('Please choose an image first.')
      return
    }

    if (!navigator.onLine) {
      await enqueueOfflineCheckIn(activeEmployeeCode)
      return
    }

    setStatusMessage('Capturing GPS location & verifying face...')
    try {
      const coords = await captureDeviceLocation()
      const cleanLabel = locationLabel.trim()

      const formData = new FormData()
      formData.append('employeeCode', activeEmployeeCode)
      formData.append('workMode', workMode)
      if (
        typeof coords.latitude === 'number' &&
        typeof coords.longitude === 'number'
      ) {
        formData.append('latitude', String(coords.latitude))
        formData.append('longitude', String(coords.longitude))
      }
      if (cleanLabel) {
        formData.append('locationLabel', cleanLabel)
      }
      formData.append('image', selectedFile)

      const res = await authFetch('/api/attendance/verify-check-in', {
        method: 'POST',
        body: formData,
      })
      const result = await res.json()

      if (!res.ok) {
        setStatusMessage(result.message || 'AI check-in failed.')
        return
      }

      const score = result.data?.confidenceScore ?? '—'
      const logStatus = result.data?.status ?? 'REVIEW'
      const gpsNote = formatLocationStatus(coords)
      setStatusMessage(
        isAdmin
          ? `AI Check-In saved (${logStatus}, ${workMode}, ${gpsNote}, confidence: ${score}) for ${activeEmployeeCode}.`
          : `AI Check-In saved (${logStatus}, ${workMode}, confidence: ${score}) for ${activeEmployeeCode}.`
      )
      await loadDashboardData()
    } catch {
      await enqueueOfflineCheckIn(activeEmployeeCode)
    }
  }

  async function handleTestCheckIn() {
    if (!navigator.onLine) {
      await enqueueOfflineCheckIn(activeEmployeeCode, 0.96)
      return
    }

    setStatusMessage('Capturing GPS location & recording check-in...')
    try {
      const coords = await captureDeviceLocation()
      const cleanLabel = locationLabel.trim() || null

      const res = await authFetch('/api/attendance/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeCode: activeEmployeeCode,
          workMode,
          latitude: coords.latitude,
          longitude: coords.longitude,
          locationLabel: cleanLabel,
          confidenceScore: 0.96,
          status: 'VERIFIED',
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setStatusMessage(data.message || 'Check-in failed.')
        return
      }
      const gpsNote = formatLocationStatus(coords)
      setStatusMessage(
        isAdmin
          ? `${workMode} check-in recorded for ${activeEmployeeCode} (${gpsNote}).`
          : `${workMode} check-in recorded for ${activeEmployeeCode}.`
      )
      await loadDashboardData()
    } catch {
      await enqueueOfflineCheckIn(activeEmployeeCode, 0.96)
    }
  }

  async function handleCheckOut() {
    if (!activeEmployeeCode) return

    setStatusMessage('Recording check-out...')
    try {
      const res = await authFetch('/api/attendance/check-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeCode: activeEmployeeCode }),
      })

      const data = await res.json()
      if (!res.ok) {
        setStatusMessage(data.error || data.message || 'Check-out failed.')
        return
      }

      setStatusMessage(data.message || `Checked out ${activeEmployeeCode}.`)
      await loadDashboardData()
    } catch {
      setStatusMessage('Network error while checking out.')
    }
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()

    if (!employeeCode.trim() || !fullName.trim() || !email.trim()) {
      setStatusMessage('Please fill in Employee Code, Full Name, and Email.')
      return
    }

    setStatusMessage('Creating employee...')
    try {
      const res = await authFetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeCode: employeeCode.trim(),
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          role,
        }),
      })
      const data = await res.json()

      if (!res.ok) {
        setStatusMessage(data.message || 'Could not create employee.')
        return
      }

      const createdCode = data.data?.employeeCode || employeeCode.trim()
      setEmployeeCode('')
      setFullName('')
      setEmail('')
      setPassword('Employee123')
      setShowAddUser(false)
      setSelectedCode(createdCode)
      setStatusMessage(`Added employee ${createdCode}.`)
      await loadDashboardData()
    } catch {
      setStatusMessage('Network error while creating employee.')
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setSelectedFile(file)
    if (file) {
      setPhotoPreview(URL.createObjectURL(file))
    } else {
      setPhotoPreview(null)
    }
  }

  useEffect(() => {
    if (token && currentUser) {
      void loadDashboardData()
    }
  }, [token, currentUser, loadDashboardData])

  useEffect(() => {
    const onOnline = () => {
      const pending = readOfflineQueue()
      if (pending.length > 0 && token) {
        void syncOfflineQueue(pending)
      }
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [syncOfflineQueue, token])

  const handleEnrollFace = async () => {
    if (!activeEmployeeCode) {
      setStatusMessage('Please select an employee first.')
      return
    }

    if (!selectedFile) {
      setStatusMessage('Please choose a photo or capture from the webcam first.')
      return
    }

    try {
      setEnrollingFace(true)
      setStatusMessage('')

      const formData = new FormData()
      formData.append('image', selectedFile)

      const res = await authFetch(
        `/api/users/${encodeURIComponent(activeEmployeeCode)}/enroll-face`,
        {
          method: 'POST',
          body: formData,
        }
      )

      const data = await res.json()

      if (!res.ok || data.status === 'error') {
        setStatusMessage(data.message || 'Failed to enroll face.')
        return
      }

      setStatusMessage(data.message || `Face enrolled for ${activeEmployeeCode}`)

      if (data.user) {
        setUsers((prev) =>
          prev.map((u) =>
            u.employeeCode === data.user.employeeCode
              ? { ...u, biometricHash: data.user.biometricHash }
              : u
          )
        )
      }
    } catch (err) {
      console.error('Enroll face error:', err)
      setStatusMessage('Error connecting to server while enrolling face.')
    } finally {
      setEnrollingFace(false)
    }
  }

  if (!token || !currentUser) {
    return (
      <LoginForm
        loginIdentifier={loginIdentifier}
        loginPassword={loginPassword}
        loggingIn={loggingIn}
        authError={authError}
        onIdentifierChange={setLoginIdentifier}
        onPasswordChange={setLoginPassword}
        onSubmit={handleLogin}
      />
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <AttendanceHeader
          currentUser={currentUser}
          isAdmin={isAdmin}
          users={users}
          selectedCode={selectedCode}
          workMode={workMode}
          locationLabel={locationLabel}
          enrollingFace={enrollingFace}
          offlineQueueCount={offlineQueue.length}
          syncingQueue={syncingQueue}
          showAddUser={showAddUser}
          selectedFile={selectedFile}
          photoPreview={photoPreview}
          onSelectedCodeChange={setSelectedCode}
          onWorkModeChange={setWorkMode}
          onLocationLabelChange={setLocationLabel}
          onFileChange={handleFileChange}
          onAiCheckIn={handleAiCheckIn}
          onEnrollFace={handleEnrollFace}
          onTestCheckIn={handleTestCheckIn}
          onSyncOffline={() => void syncOfflineQueue()}
          onCheckOut={handleCheckOut}
          onToggleAddUser={() => setShowAddUser((prev) => !prev)}
          onPhotoCaptured={(file, previewUrl) => {
            setSelectedFile(file)
            setPhotoPreview(previewUrl)
            setStatusMessage(
              'Webcam photo captured. Click "AI Verify Check-In" to submit.'
            )
          }}
          onCameraError={setStatusMessage}
          onLogout={() => setConfirmLogoutOpen(true)}
        />

        {statusMessage && (
          <div
            role="status"
            className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3 text-sm text-emerald-300"
          >
            {statusMessage}
          </div>
        )}

        <DashboardStats
          logs={logs}
          users={users}
          offlineQueueCount={offlineQueue.length}
          isAdmin={isAdmin}
        />

        {isAdmin && showAddUser && (
          <AddEmployeeForm
            employeeCode={employeeCode}
            fullName={fullName}
            email={email}
            password={password}
            role={role}
            onEmployeeCodeChange={setEmployeeCode}
            onFullNameChange={setFullName}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onRoleChange={setRole}
            onSubmit={handleCreateUser}
          />
        )}

        {isAdmin && (
          <EmployeesTable
            users={users}
            loading={loading}
            onUserUpdated={loadDashboardData}
            onViewProfile={setSelectedProfileUser}
          />
        )}

        <AttendanceCharts logs={logs} />
        <AttendanceLogsTable
          logs={logs}
          isAdmin={isAdmin}
          loading={loading}
          resolvedAddresses={resolvedAddresses}
          onLogReviewed={loadDashboardData}
        />
      </div>

      <EmployeeProfileModal
        employee={selectedProfileUser}
        logs={logs}
        onClose={() => setSelectedProfileUser(null)}
        onSelectEmployeeForEnroll={(code) => {
          setSelectedCode(code)
          setStatusMessage(
            `Selected ${code} for face enrollment. Choose a photo or open the webcam, then click Enroll Face.`
          )
        }}
      />

      <ConfirmLogoutModal
        open={confirmLogoutOpen}
        onCancel={() => setConfirmLogoutOpen(false)}
        onConfirm={handleLogout}
      />
    </div>
  )
}

export default App
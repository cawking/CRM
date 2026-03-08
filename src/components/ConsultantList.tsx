'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

type Consultant = {
  id: string
  name: string
  email: string
  isActive: boolean
  isAssignable: boolean
  mustChangePassword: boolean
  createdAt: string
  _count: { assignments: number }
}

// ─── 토글 버튼 ────────────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed ${
        checked ? 'bg-blue-600' : 'bg-gray-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

// ─── 조교 카드 ────────────────────────────────────────────────────────────────

function ConsultantCard({ consultant }: { consultant: Consultant }) {
  const router = useRouter()
  const t = useTranslations('consultants')
  const [isActive, setIsActive] = useState(consultant.isActive)
  const [isAssignable, setIsAssignable] = useState(consultant.isAssignable)
  const [name, setName] = useState(consultant.name)
  const [email, setEmail] = useState(consultant.email)
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(consultant.name)
  const [editingEmail, setEditingEmail] = useState(false)
  const [emailInput, setEmailInput] = useState(consultant.email)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [showCustomers, setShowCustomers] = useState(false)
  const [customers, setCustomers] = useState<{ id: string; name: string; phone: string | null }[]>([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [showPwReset, setShowPwReset] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [showPwChange, setShowPwChange] = useState(false)
  const [changePw, setChangePw] = useState('')

  async function loadCustomers() {
    if (showCustomers) { setShowCustomers(false); return }
    setShowCustomers(true)
    setLoadingCustomers(true)
    try {
      const res = await fetch(`/api/consultants/${consultant.id}/customers`)
      if (res.ok) setCustomers(await res.json())
    } catch { /* ignore */ }
    setLoadingCustomers(false)
  }

  async function patch(fields: Record<string, unknown>) {
    setSaving(true)
    setError(null)
    setSuccessMsg(null)
    const res = await fetch(`/api/consultants/${consultant.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    })
    setSaving(false)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? t('saveFailed'))
      setIsActive(consultant.isActive)
      setIsAssignable(consultant.isAssignable)
      setName(name)
      setEmail(email)
      return false
    }
    router.refresh()
    return true
  }

  function handleActiveToggle(v: boolean) {
    setIsActive(v)
    if (!v) setIsAssignable(false)
    patch({ isActive: v, ...(v === false ? { isAssignable: false } : {}) })
  }

  function handleAssignableToggle(v: boolean) {
    setIsAssignable(v)
    patch({ isAssignable: v })
  }

  function saveNameEdit() {
    const trimmed = nameInput.trim()
    if (!trimmed || trimmed === name) {
      setNameInput(name)
      setEditingName(false)
      return
    }
    setName(trimmed)
    setEditingName(false)
    patch({ name: trimmed })
  }

  function cancelNameEdit() {
    setNameInput(name)
    setEditingName(false)
  }

  function handleNameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') cancelNameEdit()
  }

  async function saveEmailEdit() {
    const trimmed = emailInput.trim().toLowerCase()
    if (!trimmed || trimmed === email) {
      setEmailInput(email)
      setEditingEmail(false)
      return
    }
    const ok = await patch({ email: trimmed })
    if (ok) {
      setEmail(trimmed)
      setEditingEmail(false)
    }
  }

  function cancelEmailEdit() {
    setEmailInput(email)
    setEditingEmail(false)
  }

  async function handlePwReset() {
    const ok = await patch({ password: newPassword })
    if (ok) {
      setShowPwReset(false)
      setNewPassword('')
      setSuccessMsg(t('pwResetSuccess'))
    }
  }

  async function handlePwChange() {
    const ok = await patch({ password: changePw })
    if (ok) {
      setShowPwChange(false)
      setChangePw('')
      setSuccessMsg(t('pwChangeSuccess'))
    }
  }

  return (
    <div className={`bg-white rounded-xl border p-5 transition-opacity ${!isActive ? 'opacity-60 border-gray-200' : 'border-gray-200'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {editingName ? (
              <div className="flex items-center gap-1.5 w-full">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={handleNameKeyDown}
                  autoFocus
                  className="text-sm font-semibold text-gray-900 border border-blue-400 rounded px-2 py-0.5 bg-white flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label={t('editName')}
                />
                <button
                  type="button"
                  onClick={saveNameEdit}
                  disabled={saving}
                  className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {t('changeButton')}
                </button>
                <button
                  type="button"
                  onClick={cancelNameEdit}
                  className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded hover:bg-gray-200"
                >
                  {t('cancelButton')}
                </button>
              </div>
            ) : (
              <p
                role="button"
                tabIndex={0}
                className="text-sm font-semibold text-gray-900 truncate cursor-pointer hover:text-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                title={t('editName')}
                aria-label={t('editName')}
                onClick={() => { setNameInput(name); setEditingName(true) }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') { setNameInput(name); setEditingName(true) }
                }}
              >
                {name}
              </p>
            )}
            {consultant.mustChangePassword && (
              <span className="shrink-0 text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">
                {t('initialPwBadge')}
              </span>
            )}
          </div>

          {/* 이메일 (편집 가능) */}
          {editingEmail ? (
            <div className="flex items-center gap-1.5 mt-1">
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') cancelEmailEdit() }}
                autoFocus
                className="text-xs text-gray-700 border border-blue-400 rounded px-2 py-0.5 bg-white flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-label={t('editEmail')}
              />
              <button
                type="button"
                onClick={saveEmailEdit}
                disabled={saving}
                className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {t('changeButton')}
              </button>
              <button
                type="button"
                onClick={cancelEmailEdit}
                className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded hover:bg-gray-200"
              >
                {t('cancelButton')}
              </button>
            </div>
          ) : (
            <p
              role="button"
              tabIndex={0}
              className="text-xs text-gray-400 mt-0.5 truncate cursor-pointer hover:text-blue-500 transition-colors"
              title={t('editEmail')}
              onClick={() => { setEmailInput(email); setEditingEmail(true) }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') { setEmailInput(email); setEditingEmail(true) }
              }}
            >
              {email}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={loadCustomers}
          className="shrink-0 text-right hover:bg-blue-50 rounded-lg px-2 py-1 transition-colors"
        >
          <p className="text-xl font-bold text-blue-600 tabular-nums">
            {consultant._count.assignments}
          </p>
          <p className="text-xs text-gray-400">{t('managedCustomers')}</p>
        </button>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-6">
        <div className="flex items-center gap-2 select-none">
          <Toggle
            checked={isActive}
            onChange={handleActiveToggle}
            label={t('toggleActive')}
            disabled={saving}
          />
          <span className="text-xs text-gray-600">{t('active')}</span>
        </div>

        <div className="flex items-center gap-2 select-none">
          <Toggle
            checked={isAssignable}
            onChange={handleAssignableToggle}
            label={t('toggleAssignable')}
            disabled={saving || !isActive}
          />
          <span className="text-xs text-gray-600">{t('assignable')}</span>
        </div>

        {saving && (
          <span className="text-xs text-gray-400 ml-auto">{t('saving')}</span>
        )}
      </div>

      {/* 비밀번호 관리 버튼 */}
      <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => { setShowPwReset(true); setShowPwChange(false) }}
          className="text-xs bg-orange-50 text-orange-700 px-2.5 py-1 rounded-lg hover:bg-orange-100 transition-colors font-medium"
        >
          {t('pwResetButton')}
        </button>
        <button
          type="button"
          onClick={() => { setShowPwChange(true); setShowPwReset(false) }}
          className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg hover:bg-indigo-100 transition-colors font-medium"
        >
          {t('pwChangeButton')}
        </button>
        <span className={`text-xs self-center ml-auto ${consultant.mustChangePassword ? 'text-yellow-600' : 'text-green-600'}`}>
          {consultant.mustChangePassword ? t('pwStatusInitial') : t('pwStatusChanged')}
        </span>
      </div>

      {/* 비밀번호 초기화 폼 */}
      {showPwReset && (
        <div className="mt-2 p-3 bg-orange-50 border border-orange-200 rounded-lg space-y-2">
          <p className="text-xs font-medium text-orange-800">{t('pwResetTitle')}</p>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            minLength={8}
            className="w-full border border-orange-300 rounded-lg px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePwReset}
              disabled={saving || newPassword.length < 8}
              className="text-xs bg-orange-600 text-white px-3 py-1.5 rounded-lg hover:bg-orange-700 disabled:opacity-50 font-medium"
            >
              {t('pwResetConfirm')}
            </button>
            <button
              type="button"
              onClick={() => { setShowPwReset(false); setNewPassword('') }}
              className="text-xs bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-200"
            >
              {t('cancelButton')}
            </button>
          </div>
        </div>
      )}

      {/* 비밀번호 변경 폼 */}
      {showPwChange && (
        <div className="mt-2 p-3 bg-indigo-50 border border-indigo-200 rounded-lg space-y-2">
          <p className="text-xs font-medium text-indigo-800">{t('pwChangeTitle')}</p>
          <input
            type="password"
            value={changePw}
            onChange={(e) => setChangePw(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            minLength={8}
            className="w-full border border-indigo-300 rounded-lg px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePwChange}
              disabled={saving || changePw.length < 8}
              className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium"
            >
              {t('pwChangeConfirm')}
            </button>
            <button
              type="button"
              onClick={() => { setShowPwChange(false); setChangePw('') }}
              className="text-xs bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-200"
            >
              {t('cancelButton')}
            </button>
          </div>
        </div>
      )}

      <div aria-live="polite">
        {error && (
          <p className="text-xs text-red-600 mt-2">{error}</p>
        )}
        {successMsg && (
          <p className="text-xs text-green-600 mt-2">{successMsg}</p>
        )}
      </div>

      {showCustomers && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          {loadingCustomers ? (
            <p className="text-xs text-gray-400 text-center py-2">로딩 중…</p>
          ) : customers.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-2">담당 고객이 없습니다.</p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {customers.map((c) => (
                <Link
                  key={c.id}
                  href={`/dashboard/customers/${c.id}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-blue-50 transition-colors group"
                >
                  <span className="text-sm text-gray-800 group-hover:text-blue-700 font-medium">{c.name}</span>
                  <span className="text-xs text-gray-400">{c.phone ?? ''}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── 조교 생성 폼 ─────────────────────────────────────────────────────────────

function CreateConsultantForm({ onCreated }: { onCreated: () => void }) {
  const t = useTranslations('consultants')
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/consultants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    })
    setLoading(false)

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? t('createFailed'))
      return
    }

    setName('')
    setEmail('')
    setPassword('')
    setOpen(false)
    onCreated()
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        {t('addButton')}
      </button>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-blue-200 p-5 space-y-3"
    >
      <p className="text-sm font-semibold text-gray-900">{t('newTitle')}</p>

      <div>
        <label htmlFor="create-consultant-name" className="block text-xs text-gray-600 mb-1">{t('nameLabel')}</label>
        <input
          id="create-consultant-name"
          type="text"
          name="name"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('namePlaceholder')}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label htmlFor="create-consultant-email" className="block text-xs text-gray-600 mb-1">{t('emailLabel')}</label>
        <input
          id="create-consultant-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('emailPlaceholder')}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label htmlFor="create-consultant-pw" className="block text-xs text-gray-600 mb-1">{t('passwordLabel')}</label>
        <input
          id="create-consultant-pw"
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t('passwordPlaceholder')}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div aria-live="polite">
        {error && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium py-2 rounded-lg transition-colors"
        >
          {loading ? t('creating') : t('createButton')}
        </button>
        <button
          type="button"
          onClick={() => { setOpen(false); setError(null) }}
          className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium py-2 rounded-lg transition-colors"
        >
          {t('cancelButton')}
        </button>
      </div>
    </form>
  )
}

// ─── 메인 내보내기 ────────────────────────────────────────────────────────────

export default function ConsultantList({ initialConsultants }: { initialConsultants: Consultant[] }) {
  const router = useRouter()
  const t = useTranslations('consultants')

  return (
    <div>
      <div className="mb-6">
        <CreateConsultantForm onCreated={() => router.refresh()} />
      </div>

      {initialConsultants.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">{t('noConsultants')}</p>
          <p className="text-sm mt-1">{t('noConsultantsHint')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {initialConsultants.map((c) => (
            <ConsultantCard key={c.id} consultant={c} />
          ))}
        </div>
      )}
    </div>
  )
}

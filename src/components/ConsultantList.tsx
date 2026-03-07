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
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(consultant.name)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCustomers, setShowCustomers] = useState(false)
  const [customers, setCustomers] = useState<{ id: string; name: string; phone: string | null }[]>([])
  const [loadingCustomers, setLoadingCustomers] = useState(false)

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

  async function patch(fields: Partial<Pick<Consultant, 'isActive' | 'isAssignable'> & { name: string }>) {
    setSaving(true)
    setError(null)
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
      return
    }
    router.refresh()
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
                  {t('createButton')}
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
          <p className="text-xs text-gray-400 mt-0.5 truncate">{consultant.email}</p>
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

      <div aria-live="polite">
        {error && (
          <p className="text-xs text-red-600 mt-2">{error}</p>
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

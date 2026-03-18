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
      className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 disabled:opacity-40 disabled:cursor-not-allowed"
      style={{
        background: checked ? 'var(--aurora-primary)' : 'var(--aurora-surface-4)',
        '--tw-ring-color': 'var(--aurora-primary)',
      } as any}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow ring-0 transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
        style={{ background: checked ? '#fff' : 'var(--aurora-text-muted)' }}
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
  const [mustChangePw, setMustChangePw] = useState(consultant.mustChangePassword)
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(t('invalidEmail' as any) ?? '올바른 이메일 형식이 아닙니다.')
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
    const ok = await patch({ password: newPassword, mustChangePassword: true })
    if (ok) {
      setMustChangePw(true)
      setShowPwReset(false)
      setNewPassword('')
      setSuccessMsg(t('pwResetSuccess'))
    }
  }

  async function handlePwChange() {
    const ok = await patch({ password: changePw, mustChangePassword: false })
    if (ok) {
      setMustChangePw(false)
      setShowPwChange(false)
      setChangePw('')
      setSuccessMsg(t('pwChangeSuccess'))
    }
  }

  const inputStyle = {
    background: 'var(--aurora-surface-3)',
    border: '1px solid var(--aurora-border-strong)',
    color: 'var(--aurora-text)',
    '--tw-ring-color': 'var(--aurora-primary)',
  } as any

  return (
    <div
      className={`glass-card p-5 transition-opacity ${!isActive ? 'opacity-50' : ''}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {editingName ? (
              <div
                className="flex items-center gap-1.5 w-full"
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) cancelNameEdit() }}
              >
                <input
                  type="text"
                  name="consultant-name"
                  autoComplete="name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={handleNameKeyDown}
                  autoFocus
                  className="text-sm font-semibold rounded-lg px-2 py-0.5 flex-1 focus:outline-none focus:ring-2"
                  style={inputStyle}
                  aria-label={t('editName')}
                />
                <button
                  type="button"
                  onClick={saveNameEdit}
                  disabled={saving}
                  className="text-xs px-2 py-1 rounded-lg font-medium disabled:opacity-50 transition-colors"
                  style={{ background: 'var(--aurora-primary)', color: '#fff' }}
                >
                  {t('changeButton')}
                </button>
                <button
                  type="button"
                  onClick={cancelNameEdit}
                  className="text-xs px-2 py-1 rounded-lg transition-colors"
                  style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
                >
                  {t('cancelButton')}
                </button>
              </div>
            ) : (
              <p
                role="button"
                tabIndex={0}
                className="text-sm font-semibold truncate cursor-pointer transition-colors focus:outline-none focus:ring-2 rounded"
                style={{ color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
                title={t('editName')}
                aria-label={t('editName')}
                onClick={() => { setNameInput(name); setEditingName(true) }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') { setNameInput(name); setEditingName(true) }
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text)' }}
              >
                {name}
              </p>
            )}
            {mustChangePw && (
              <span className="shrink-0 text-xs px-1.5 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}>
                {t('initialPwBadge')}
              </span>
            )}
          </div>

          {/* 이메일 (편집 가능) */}
          {editingEmail ? (
            <div
              className="flex items-center gap-1.5 mt-1"
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) cancelEmailEdit() }}
            >
              <input
                type="email"
                name="consultant-email"
                autoComplete="email"
                spellCheck={false}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') cancelEmailEdit() }}
                autoFocus
                className="text-xs rounded-lg px-2 py-0.5 flex-1 focus:outline-none focus:ring-2"
                style={inputStyle}
                aria-label={t('editEmail')}
              />
              <button
                type="button"
                onClick={saveEmailEdit}
                disabled={saving}
                className="text-xs px-2 py-0.5 rounded-lg font-medium disabled:opacity-50 transition-colors"
                style={{ background: 'var(--aurora-primary)', color: '#fff' }}
              >
                {t('changeButton')}
              </button>
              <button
                type="button"
                onClick={cancelEmailEdit}
                className="text-xs px-2 py-0.5 rounded-lg transition-colors"
                style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
              >
                {t('cancelButton')}
              </button>
            </div>
          ) : (
            <p
              role="button"
              tabIndex={0}
              aria-label={t('editEmail')}
              className="text-xs mt-0.5 truncate cursor-pointer transition-colors focus:outline-none focus:ring-2 rounded"
              style={{ color: 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
              title={t('editEmail')}
              onClick={() => { setEmailInput(email); setEditingEmail(true) }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') { setEmailInput(email); setEditingEmail(true) }
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-muted)' }}
            >
              {email}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={loadCustomers}
          aria-label={t('managedCustomers')}
          className="shrink-0 text-right rounded-lg px-2 py-1 transition-colors"
          style={{ color: 'var(--aurora-primary-light)' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(129,140,248,0.1)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
        >
          <p className="text-xl font-bold tabular-nums" style={{ color: 'var(--aurora-primary-light)' }}>
            {consultant._count.assignments}
          </p>
          <p className="text-xs" style={{ color: 'var(--aurora-text-muted)' }}>{t('managedCustomers')}</p>
        </button>
      </div>

      <div className="mt-4 pt-4 flex items-center gap-6" style={{ borderTop: '1px solid var(--aurora-border)' }}>
        <div className="flex items-center gap-2 select-none">
          <Toggle
            checked={isActive}
            onChange={handleActiveToggle}
            label={t('toggleActive')}
            disabled={saving}
          />
          <span className="text-xs" style={{ color: 'var(--aurora-text-secondary)' }}>{t('active')}</span>
        </div>

        <div className="flex items-center gap-2 select-none">
          <Toggle
            checked={isAssignable}
            onChange={handleAssignableToggle}
            label={t('toggleAssignable')}
            disabled={saving || !isActive}
          />
          <span className="text-xs" style={{ color: 'var(--aurora-text-secondary)' }}>{t('assignable')}</span>
        </div>

        {saving && (
          <span className="text-xs ml-auto" style={{ color: 'var(--aurora-text-muted)' }}>{t('saving')}</span>
        )}
      </div>

      {/* 비밀번호 관리 버튼 */}
      <div className="mt-3 pt-3 flex flex-wrap gap-2" style={{ borderTop: '1px solid var(--aurora-border)' }}>
        <button
          type="button"
          onClick={() => { setShowPwReset(true); setShowPwChange(false) }}
          className="text-xs px-2.5 py-1 rounded-lg transition-colors font-medium"
          style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}
        >
          {t('pwResetButton')}
        </button>
        <button
          type="button"
          onClick={() => { setShowPwChange(true); setShowPwReset(false) }}
          className="text-xs px-2.5 py-1 rounded-lg transition-colors font-medium"
          style={{ background: 'rgba(129,140,248,0.15)', color: 'var(--aurora-primary-light)' }}
        >
          {t('pwChangeButton')}
        </button>
        <span className="text-xs self-center ml-auto font-medium"
          style={{ color: mustChangePw ? 'var(--aurora-amber)' : 'var(--aurora-emerald)' }}>
          {mustChangePw ? t('pwStatusInitial') : t('pwStatusChanged')}
        </span>
      </div>

      {/* 비밀번호 초기화 폼 */}
      {showPwReset && (
        <div className="mt-2 p-3 rounded-lg space-y-2"
          style={{ background: 'var(--aurora-amber-glow)', border: '1px solid rgba(251,191,36,0.2)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--aurora-amber)' }}>{t('pwResetTitle')}</p>
          <input
            type="password"
            name="reset-password"
            autoComplete="new-password"
            spellCheck={false}
            aria-label={t('pwResetTitle')}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            minLength={8}
            className="w-full rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2"
            style={inputStyle}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePwReset}
              disabled={saving || newPassword.length < 8}
              className="text-xs px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-amber)', color: '#000' }}
            >
              {t('pwResetConfirm')}
            </button>
            <button
              type="button"
              onClick={() => { setShowPwReset(false); setNewPassword('') }}
              className="text-xs px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
            >
              {t('cancelButton')}
            </button>
          </div>
        </div>
      )}

      {/* 비밀번호 변경 폼 */}
      {showPwChange && (
        <div className="mt-2 p-3 rounded-lg space-y-2"
          style={{ background: 'rgba(129,140,248,0.08)', border: '1px solid rgba(129,140,248,0.2)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--aurora-primary-light)' }}>{t('pwChangeTitle')}</p>
          <input
            type="password"
            name="change-password"
            autoComplete="new-password"
            spellCheck={false}
            aria-label={t('pwChangeTitle')}
            value={changePw}
            onChange={(e) => setChangePw(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            minLength={8}
            className="w-full rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2"
            style={inputStyle}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePwChange}
              disabled={saving || changePw.length < 8}
              className="text-xs px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-primary)', color: '#fff' }}
            >
              {t('pwChangeConfirm')}
            </button>
            <button
              type="button"
              onClick={() => { setShowPwChange(false); setChangePw('') }}
              className="text-xs px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
            >
              {t('cancelButton')}
            </button>
          </div>
        </div>
      )}

      <div aria-live="polite">
        {error && (
          <p className="text-xs mt-2 px-2 py-1 rounded-lg"
            style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' }}>{error}</p>
        )}
        {successMsg && (
          <p className="text-xs mt-2 px-2 py-1 rounded-lg"
            style={{ background: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' }}>{successMsg}</p>
        )}
      </div>

      {showCustomers && (
        <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--aurora-border)' }}>
          {loadingCustomers ? (
            <p className="text-xs text-center py-2" style={{ color: 'var(--aurora-text-muted)' }}>로딩 중…</p>
          ) : customers.length === 0 ? (
            <p className="text-xs text-center py-2" style={{ color: 'var(--aurora-text-muted)' }}>담당 고객이 없습니다.</p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {customers.map((c) => (
                <Link
                  key={c.id}
                  href={`/dashboard/customers/${c.id}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg transition-colors group"
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(129,140,248,0.08)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                >
                  <span className="text-sm font-medium transition-colors"
                    style={{ color: 'var(--aurora-text-secondary)' }}>{c.name}</span>
                  <span className="text-xs" style={{ color: 'var(--aurora-text-muted)' }}>{c.phone ?? ''}</span>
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('invalidEmail' as any) ?? '올바른 이메일 형식이 아닙니다.')
      return
    }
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

  const inputStyle = {
    background: 'var(--aurora-surface-3)',
    border: '1px solid var(--aurora-border-strong)',
    color: 'var(--aurora-text)',
    '--tw-ring-color': 'var(--aurora-primary)',
  } as any

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        style={{
          background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))',
          color: '#fff',
          boxShadow: '0 2px 12px rgba(99,102,241,0.3)',
        }}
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
      className="glass-card p-5 space-y-3"
    >
      <p className="text-sm font-semibold" style={{ color: 'var(--aurora-text)' }}>{t('newTitle')}</p>

      <div>
        <label htmlFor="create-consultant-name" className="block text-xs mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('nameLabel')}</label>
        <input
          id="create-consultant-name"
          type="text"
          name="name"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('namePlaceholder')}
          className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
          style={inputStyle}
        />
      </div>

      <div>
        <label htmlFor="create-consultant-email" className="block text-xs mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('emailLabel')}</label>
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
          className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
          style={inputStyle}
        />
      </div>

      <div>
        <label htmlFor="create-consultant-pw" className="block text-xs mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('passwordLabel')}</label>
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
          className="w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
          style={inputStyle}
        />
      </div>

      <div aria-live="polite">
        {error && (
          <p className="text-xs rounded-lg px-3 py-2"
            style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)', border: '1px solid rgba(251,113,133,0.2)' }}>
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 text-sm font-medium py-2 rounded-lg transition-colors disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
        >
          {loading ? t('creating') : t('createButton')}
        </button>
        <button
          type="button"
          onClick={() => { setOpen(false); setError(null) }}
          className="flex-1 text-sm font-medium py-2 rounded-lg transition-colors"
          style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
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
        <div className="text-center py-16" style={{ color: 'var(--aurora-text-muted)' }}>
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

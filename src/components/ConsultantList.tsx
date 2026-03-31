'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import DynamicCustomerDetailModal from '@/components/DynamicCustomerDetailModal'
import ConsultantCard from '@/components/ConsultantCard'
import type { Consultant } from '@/components/ConsultantCard'

// ─── 조교 생성 폼 ─────────────────────────────────────────────────────────────

function CreateConsultantForm({ onCreated }: { onCreated: () => void }) {
  const t = useTranslations('consultants')
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const DEFAULT_PASSWORD = 'whry1234!' // 초기 패스워드 설정
  const [password, setPassword] = useState(DEFAULT_PASSWORD)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('invalidEmail' as any) ?? '올바른 이메일 형식이 아닙니다.')
      return
    }
    if (phone && !/^(010|011|016|017|018|019)[-\s]?\d{3,4}[-\s]?\d{4}$/.test(phone.trim())) {
      setError('올바른 휴대전화 형식이 아닙니다.')
      return
    }
    setLoading(true)
    setError(null)

    const res = await fetch('/api/consultants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone: phone || null, password }),
    })
    setLoading(false)

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? t('createFailed'))
      return
    }

    setName('')
    setEmail('')
    setPhone('')
    setPassword(DEFAULT_PASSWORD)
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
        className="w-full flex items-center justify-center gap-2 text-[15px] font-medium px-4 py-2.5 rounded-xl transition-colors"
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
      <p className="text-[15px] font-semibold" style={{ color: 'var(--aurora-text)' }}>{t('newTitle')}</p>

      <div>
        <label htmlFor="create-consultant-name" className="block text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('nameLabel')}</label>
        <input
          id="create-consultant-name"
          type="text"
          name="name"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('namePlaceholder')}
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
          style={inputStyle}
        />
      </div>

      <div>
        <label htmlFor="create-consultant-email" className="block text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('emailLabel')}</label>
        <input
          id="create-consultant-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          spellCheck={false}
          value={email}
          onChange={(e) => {
            // 한글 및 특수문자 필터링 - 이메일에 허용된 문자만
            const filteredValue = e.target.value.replace(/[^a-zA-Z0-9@.\-_+]/g, '').toLowerCase()
            setEmail(filteredValue)
          }}
          onKeyDown={(e) => {
            // 한글 입력 방지
            if (e.nativeEvent.isComposing || e.keyCode === 229) {
              e.preventDefault()
            }
          }}
          onCompositionStart={(e) => e.preventDefault()}
          placeholder={t('emailPlaceholder') ?? 'example@email.com'}
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
          style={inputStyle}
          pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
        />
      </div>

      <div>
        <label htmlFor="create-consultant-phone" className="block text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>휴대전화 (선택)</label>
        <input
          id="create-consultant-phone"
          type="tel"
          name="phone"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="010-0000-0000"
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
          style={inputStyle}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="create-consultant-pw" className="block text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>초기 비밀번호</label>
          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
            style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}>
            {DEFAULT_PASSWORD}
          </span>
        </div>
        <input
          id="create-consultant-pw"
          type="text"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          readOnly
          placeholder="초기 비밀번호"
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none"
          style={{ ...inputStyle, background: 'var(--aurora-surface-4)', cursor: 'not-allowed' }}
        />
      </div>

      <div aria-live="polite">
        {error && (
          <p className="text-[15px] rounded-lg px-3 py-2"
            style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)', border: '1px solid rgba(251,113,133,0.2)' }}>
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 text-[15px] font-medium py-2 rounded-lg transition-colors disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
        >
          {loading ? t('creating') : t('createButton')}
        </button>
        <button
          type="button"
          onClick={() => { setOpen(false); setError(null) }}
          className="flex-1 text-[15px] font-medium py-2 rounded-lg transition-colors"
          style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
        >
          {t('cancelButton')}
        </button>
      </div>
    </form>
  )
}

// ─── 메인 내보내기 ────────────────────────────────────────────────────────────

export default function ConsultantList({ initialConsultants, detailTranslations }: { initialConsultants: Consultant[]; detailTranslations?: Record<string, string> }) {
  const router = useRouter()
  const t = useTranslations('consultants')
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)

  return (
    <div>
      <div className="mb-6">
        <CreateConsultantForm onCreated={() => router.refresh()} />
      </div>

      {initialConsultants.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--aurora-text-muted)' }}>
          <p className="text-lg">{t('noConsultants')}</p>
          <p className="text-[15px] mt-1">{t('noConsultantsHint')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {initialConsultants.map((c) => (
            <ConsultantCard key={c.id} consultant={c} detailTranslations={detailTranslations} onSelectCustomer={setSelectedCustomerId} />
          ))}
        </div>
      )}

      {detailTranslations && (
        <DynamicCustomerDetailModal
          customerId={selectedCustomerId}
          isAdmin={true}
          detailTranslations={detailTranslations}
          onClose={() => setSelectedCustomerId(null)}
        />
      )}
    </div>
  )
}

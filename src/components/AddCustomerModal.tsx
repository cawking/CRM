'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { validateEmail, validatePhoneNumber, sanitizeText } from '@/lib/sanitization'

type Consultant = { id: string; name: string; email: string }

export default function AddCustomerModal() {
  const t = useTranslations('addCustomer')
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [consultantId, setConsultantId] = useState('')
  const [seminarPaid, setSeminarPaid] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [consultants, setConsultants] = useState<Consultant[]>([])

  // 필드별 에러 상태
  const [nameError, setNameError] = useState<string | null>(null)
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)

  useEffect(() => {
    if (open && consultants.length === 0) {
      fetch('/api/users?role=CONSULTANT')
        .then((r) => r.json())
        .then((data) => setConsultants(Array.isArray(data) ? data : []))
        .catch(() => {})
    }
  }, [open, consultants.length])

  function formatPhone(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 11)
    if (digits.length <= 3) return digits
    if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`
    return `${digits.slice(0, 3)}-${digits.slice(3, digits.length - 4)}-${digits.slice(digits.length - 4)}`
  }

  function reset() {
    setName(''); setPhone(''); setEmail(''); setConsultantId(''); setSeminarPaid(false)
    setError(null); setNameError(null); setPhoneError(null); setEmailError(null)
  }

  function handleClose() { reset(); setOpen(false) }

  // 실시간 검증 함수들
  function validateName(value: string) {
    if (!value.trim()) {
      setNameError('이름을 입력해주세요.')
      return false
    }
    if (value.trim().length < 2) {
      setNameError('이름은 2자 이상이어야 합니다.')
      return false
    }
    if (value.length > 50) {
      setNameError('이름은 50자 이내여야 합니다.')
      return false
    }
    setNameError(null)
    return true
  }

  function validatePhoneField(value: string) {
    if (value && !validatePhoneNumber(value)) {
      setPhoneError('올바른 전화번호 형식이 아닙니다.')
      return false
    }
    setPhoneError(null)
    return true
  }

  function validateEmailField(value: string) {
    if (value && !validateEmail(value)) {
      setEmailError('올바른 이메일 형식이 아닙니다.')
      return false
    }
    setEmailError(null)
    return true
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // 모든 필드 검증
    const isNameValid = validateName(name)
    const isPhoneValid = validatePhoneField(phone)
    const isEmailValid = validateEmailField(email)

    if (!isNameValid || !isPhoneValid || !isEmailValid) {
      return
    }

    setLoading(true)

    // 데이터 sanitization
    const sanitizedData = {
      name: sanitizeText(name, 50),
      phone: phone || undefined,
      email: email || undefined,
      consultantId: consultantId || undefined,
      seminarPaid
    }

    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedData),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? t('createFailed'))
        setLoading(false)
        return
      }

      reset()
      setOpen(false)
      router.refresh()
    } catch (err) {
      setError('네트워크 오류가 발생했습니다. 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }

  const getInputStyle = (hasError: boolean) => ({
    background: 'var(--aurora-surface-3)',
    border: hasError ? '1px solid var(--aurora-rose)' : '1px solid var(--aurora-border)',
    color: 'var(--aurora-text)',
    '--tw-ring-color': 'var(--aurora-primary)',
  } as any)

  const inputCls = 'w-full rounded-xl px-3 py-2.5 text-[15px] transition focus:outline-none focus-visible:ring-2'

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[15px] font-medium px-3.5 py-2 rounded-xl transition"
        style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff', boxShadow: '0 2px 12px rgba(99,102,241,0.3)' }}
        aria-label="새 고객 추가"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        {t('addButton')}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', overscrollBehavior: 'contain' } as any}
          onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-customer-title"
          aria-describedby="add-customer-desc"
        >
          <div className="glass-card w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 id="add-customer-title" className="text-base font-semibold" style={{ color: 'var(--aurora-text)' }}>
                {t('title')}
              </h2>
              <button
                type="button"
                onClick={handleClose}
                className="transition-colors"
                style={{ color: 'var(--aurora-text-muted)' }}
                aria-label={t('close' as any) ?? '닫기'}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-text)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-muted)' }}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p id="add-customer-desc" className="sr-only">새로운 고객 정보를 입력하여 추가합니다.</p>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="add-cust-name" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>
                  {t('nameLabel')} <span aria-label="필수 항목" style={{ color: 'var(--aurora-rose)' }}>*</span>
                </label>
                <input
                  id="add-cust-name"
                  type="text"
                  name="name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (nameError) validateName(e.target.value)
                  }}
                  onBlur={(e) => validateName(e.target.value)}
                  placeholder={t('namePlaceholder')}
                  className={inputCls}
                  style={getInputStyle(!!nameError)}
                  aria-required="true"
                  aria-invalid={nameError ? 'true' : 'false'}
                  aria-describedby={nameError ? 'name-error' : undefined}
                  maxLength={50}
                />
                {nameError && (
                  <p id="name-error" role="alert" className="text-[15px] mt-1" style={{ color: 'var(--aurora-rose)' }}>
                    {nameError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="add-cust-phone" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>
                  {t('phoneLabel')}
                </label>
                <input
                  id="add-cust-phone"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    const formatted = formatPhone(e.target.value)
                    setPhone(formatted)
                    if (phoneError && formatted) validatePhoneField(formatted)
                  }}
                  onBlur={(e) => {
                    if (e.target.value) validatePhoneField(e.target.value)
                  }}
                  placeholder="010-0000-0000"
                  className={inputCls}
                  style={getInputStyle(!!phoneError)}
                  aria-invalid={phoneError ? 'true' : 'false'}
                  aria-describedby={phoneError ? 'phone-error' : undefined}
                />
                {phoneError && (
                  <p id="phone-error" role="alert" className="text-[15px] mt-1" style={{ color: 'var(--aurora-rose)' }}>
                    {phoneError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="add-cust-email" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>
                  {t('emailLabel')}
                </label>
                <input
                  id="add-cust-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (emailError && e.target.value) validateEmailField(e.target.value)
                  }}
                  onBlur={(e) => {
                    if (e.target.value) validateEmailField(e.target.value)
                  }}
                  placeholder={t('emailPlaceholder')}
                  className={inputCls}
                  style={getInputStyle(!!emailError)}
                  aria-invalid={emailError ? 'true' : 'false'}
                  aria-describedby={emailError ? 'email-error' : undefined}
                />
                {emailError && (
                  <p id="email-error" role="alert" className="text-[15px] mt-1" style={{ color: 'var(--aurora-rose)' }}>
                    {emailError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="consultant-select" className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>
                  {t('consultantLabel' as any) ?? '담당조교'}
                </label>
                <select
                  id="consultant-select"
                  value={consultantId}
                  onChange={(e) => setConsultantId(e.target.value)}
                  className={inputCls}
                  style={getInputStyle(false)}
                  aria-describedby="consultant-desc"
                >
                  <option value="">{t('noConsultant' as any) ?? '미배정'}</option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                  ))}
                </select>
                <p id="consultant-desc" className="sr-only">담당조교를 선택하면 고객이 자동으로 배정됩니다.</p>
              </div>

              <fieldset>
                <legend className="block text-[15px] font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>
                  {t('seminarPaidLabel' as any) ?? '세미나결제'}
                </legend>
                <div className="flex gap-4 mt-1" role="radiogroup" aria-describedby="seminar-desc">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="seminarPaid"
                      checked={!seminarPaid}
                      onChange={() => setSeminarPaid(false)}
                      className="w-4 h-4 accent-[var(--aurora-primary)]"
                      aria-label="세미나 미결제"
                    />
                    <span className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>
                      {t('unpaid' as any) ?? '미결제'}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="seminarPaid"
                      checked={seminarPaid}
                      onChange={() => setSeminarPaid(true)}
                      className="w-4 h-4 accent-[var(--aurora-emerald)]"
                      aria-label="세미나 결제완료"
                    />
                    <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-emerald)' }}>
                      {t('paid' as any) ?? '결제완료'}
                    </span>
                  </label>
                </div>
                <p id="seminar-desc" className="sr-only">세미나 결제 상태를 선택합니다.</p>
              </fieldset>

              {error && (
                <div role="alert" aria-live="assertive">
                  <p className="text-[15px] rounded-lg px-3 py-2" style={{
                    background: 'var(--aurora-rose-glow)',
                    color: 'var(--aurora-rose)',
                    border: '1px solid rgba(251,113,133,0.2)'
                  }}>
                    {error}
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={loading || !!nameError || !!phoneError || !!emailError}
                  className="flex-1 text-[15px] font-medium py-2.5 rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                  style={{
                    background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))',
                    color: '#fff'
                  }}
                  aria-busy={loading ? 'true' : 'false'}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {t('creating')}
                    </span>
                  ) : (
                    t('createButton')
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 text-[15px] font-medium py-2.5 rounded-xl transition-colors hover:opacity-80"
                  style={{
                    background: 'var(--aurora-surface-4)',
                    color: 'var(--aurora-text-secondary)'
                  }}
                >
                  {t('cancelButton')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
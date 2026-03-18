'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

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

  useEffect(() => {
    if (open && consultants.length === 0) {
      fetch('/api/users?role=CONSULTANT')
        .then((r) => r.json())
        .then((data) => setConsultants(Array.isArray(data) ? data : []))
        .catch(() => {})
    }
  }, [open, consultants.length])

  function formatPhone(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 12)
    if (digits.length <= 4) return digits
    if (digits.length <= 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`
    return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`
  }

  function reset() { setName(''); setPhone(''); setEmail(''); setConsultantId(''); setSeminarPaid(false); setError(null) }
  function handleClose() { reset(); setOpen(false) }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(null)
    const res = await fetch('/api/customers', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, email, consultantId: consultantId || undefined, seminarPaid }),
    })
    setLoading(false)
    if (!res.ok) { const data = await res.json().catch(() => ({})); setError(data.error ?? t('createFailed')); return }
    reset(); setOpen(false); router.refresh()
  }

  const inputCls = 'w-full rounded-xl px-3 py-2.5 text-sm transition-all focus:outline-none focus:ring-2'
  const inputStyle = { background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)', color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-xl transition-all"
        style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff', boxShadow: '0 2px 12px rgba(99,102,241,0.3)' }}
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
          role="dialog" aria-modal="true" aria-labelledby="add-customer-title"
        >
          <div className="glass-card w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 id="add-customer-title" className="text-base font-semibold" style={{ color: 'var(--aurora-text)' }}>{t('title')}</h2>
              <button type="button" onClick={handleClose} className="transition-colors" style={{ color: 'var(--aurora-text-muted)' }} aria-label="닫기"
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-text)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text-muted)' }}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="add-cust-name" className="block text-xs font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>
                  {t('nameLabel')} <span style={{ color: 'var(--aurora-rose)' }}>*</span>
                </label>
                <input id="add-cust-name" type="text" name="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('namePlaceholder')} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label htmlFor="add-cust-phone" className="block text-xs font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('phoneLabel')}</label>
                <input id="add-cust-phone" type="tel" name="phone" autoComplete="tel" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="0000-0000-0000" className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label htmlFor="add-cust-email" className="block text-xs font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('emailLabel')}</label>
                <input id="add-cust-email" type="email" name="email" autoComplete="email" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('emailPlaceholder')} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label htmlFor="consultant-select" className="block text-xs font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('consultantLabel' as any) ?? '담당조교'}</label>
                <select id="consultant-select" value={consultantId} onChange={(e) => setConsultantId(e.target.value)} className={inputCls} style={inputStyle}>
                  <option value="">{t('noConsultant' as any) ?? '미배정'}</option>
                  {consultants.map((c) => (<option key={c.id} value={c.id}>{c.name} ({c.email})</option>))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('seminarPaidLabel' as any) ?? '세미나결제'}</label>
                <div className="flex gap-4 mt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="seminarPaid" checked={!seminarPaid} onChange={() => setSeminarPaid(false)} className="w-4 h-4 accent-[var(--aurora-primary)]" />
                    <span className="text-sm" style={{ color: 'var(--aurora-text-secondary)' }}>{t('unpaid' as any) ?? '미결제'}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="seminarPaid" checked={seminarPaid} onChange={() => setSeminarPaid(true)} className="w-4 h-4 accent-[var(--aurora-emerald)]" />
                    <span className="text-sm font-medium" style={{ color: 'var(--aurora-emerald)' }}>{t('paid' as any) ?? '결제완료'}</span>
                  </label>
                </div>
              </div>

              <div aria-live="polite">
                {error && (<p className="text-xs rounded-lg px-3 py-2" style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)', border: '1px solid rgba(251,113,133,0.2)' }}>{error}</p>)}
              </div>

              <div className="flex gap-2 pt-1">
                <button type="submit" disabled={loading} className="flex-1 text-sm font-medium py-2.5 rounded-xl transition-all disabled:opacity-50" style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}>
                  {loading ? t('creating') : t('createButton')}
                </button>
                <button type="button" onClick={handleClose} className="flex-1 text-sm font-medium py-2.5 rounded-xl transition-colors" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}>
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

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

  function reset() {
    setName('')
    setPhone('')
    setEmail('')
    setConsultantId('')
    setSeminarPaid(false)
    setError(null)
  }

  function handleClose() {
    reset()
    setOpen(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        email,
        consultantId: consultantId || undefined,
        seminarPaid,
      }),
    })
    setLoading(false)

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? t('createFailed'))
      return
    }

    reset()
    setOpen(false)
    router.refresh()
  }

  const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500'

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3.5 py-2 rounded-lg transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        {t('addButton')}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          style={{ overscrollBehavior: 'contain' }}
          onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-customer-title"
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 id="add-customer-title" className="text-base font-semibold text-gray-900">{t('title')}</h2>
              <button
                type="button"
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="닫기"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="add-cust-name" className="block text-xs font-medium text-gray-600 mb-1">
                  {t('nameLabel')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="add-cust-name"
                  type="text"
                  name="name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('namePlaceholder')}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="add-cust-phone" className="block text-xs font-medium text-gray-600 mb-1">{t('phoneLabel')}</label>
                <input
                  id="add-cust-phone"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('phonePlaceholder')}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="add-cust-email" className="block text-xs font-medium text-gray-600 mb-1">{t('emailLabel')}</label>
                <input
                  id="add-cust-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('emailPlaceholder')}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="consultant-select" className="block text-xs font-medium text-gray-600 mb-1">
                  {t('consultantLabel' as any) ?? '담당조교'}
                </label>
                <select
                  id="consultant-select"
                  value={consultantId}
                  onChange={(e) => setConsultantId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">{t('noConsultant' as any) ?? '미배정'}</option>
                  {consultants.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  {t('seminarPaidLabel' as any) ?? '세미나결제'}
                </label>
                <div className="flex gap-4 mt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="seminarPaid"
                      checked={!seminarPaid}
                      onChange={() => setSeminarPaid(false)}
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-600">{t('unpaid' as any) ?? '미결제'}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="seminarPaid"
                      checked={seminarPaid}
                      onChange={() => setSeminarPaid(true)}
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-green-600 font-medium">{t('paid' as any) ?? '결제완료'}</span>
                  </label>
                </div>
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
                  onClick={handleClose}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium py-2 rounded-lg transition-colors"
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

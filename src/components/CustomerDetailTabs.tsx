'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CheckboxGroup from '@/components/CheckboxGroup'

type Props = {
  customer: Record<string, any>
  customerId: string
  isAdmin: boolean
  logs: any[]
  t: Record<string, string>
  onLogAdded?: () => void
}

const CALL_OPTIONS = ['', '성공(3분 이상)', '부재', '거절', '재통화', 'DCA/결번', '세미나결제']
const TRADING_OPTIONS = ['', '해외선물', '암호화폐', '주식,현물']
const TRADING_CHECKBOX = ['해외선물', '암호화폐', '주식/현물']
const INDICATOR_CHECKBOX = ['MACD', '볼린저밴드', '이동평균선', 'RSI', '스토캐스틱']
const MEMBERSHIP_OPTIONS = ['', 'FIRST_PAYMENT', 'ACTIVE', 'EXPIRED']
const EXP_OPTIONS = ['', '있음', '없음']
const SEED_OPTIONS = ['', 'A(3천 이상)', 'B(1천 이상)', 'C(1천 이하)']
const STYLE_OPTIONS = ['', '데이트레이더', '스윙트레이더', '주식/장투']
const YES_NO = ['NO', 'YES']
const LECTURE_OPTIONS = ['NO', 'YES', '1주차', '2주차 완료']
const LOG_TYPES = ['통화성공', '부재', '거절', '재통화', '메모', '기타']

export default function CustomerDetailTabs({ customer, customerId, isAdmin, logs, t, onLogAdded }: Props) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState(0)
  const [form, setForm] = useState(() => ({ ...customer }))
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [logType, setLogType] = useState('메모')
  const [logContent, setLogContent] = useState('')
  const [logSaving, setLogSaving] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  function set(field: string, value: any) {
    setForm((prev: any) => ({ ...prev, [field]: value }))
  }

  function formatPhone(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 12)
    if (digits.length <= 4) return digits
    if (digits.length <= 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`
    return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`
  }

  function getChangedFields(): { field: string; from: any; to: any }[] {
    const changes: { field: string; from: any; to: any }[] = []
    for (const key of Object.keys(form)) {
      if (key.startsWith('_')) continue
      const oldVal = customer[key]
      const newVal = form[key]
      const oldStr = oldVal instanceof Date ? oldVal.toISOString() : oldVal
      const newStr = newVal instanceof Date ? newVal.toISOString() : newVal
      if (String(oldStr ?? '') !== String(newStr ?? '') && !(oldStr == null && newStr === '')) {
        changes.push({ field: key, from: oldVal, to: newVal })
      }
    }
    return changes
  }

  function handleSaveClick() {
    const changes = getChangedFields()
    if (changes.length === 0) {
      setSaveMsg(t.noChanges ?? '변경 사항이 없습니다.')
      return
    }
    setShowConfirm(true)
  }

  async function handleSave() {
    setShowConfirm(false)
    setSaving(true)
    setSaveMsg(null)
    const res = await fetch(`/api/customers/${customerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    if (res.ok) {
      setSaveMsg(t.saveSuccess ?? '저장되었습니다.')
      router.refresh()
    } else {
      const data = await res.json().catch(() => ({}))
      setSaveMsg(data.error ?? t.saveFailed ?? '저장 실패')
    }
  }

  async function handleAddLog() {
    if (!logContent.trim()) return
    setLogSaving(true)
    const res = await fetch(`/api/customers/${customerId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: logContent.trim(), logType }),
    })
    setLogSaving(false)
    if (res.ok) {
      setLogContent('')
      onLogAdded ? onLogAdded() : router.refresh()
    }
  }

  const tabs = [
    { label: t.tabBasic ?? '기본 정보', icon: '📋', color: 'var(--aurora-primary-light)' },
    { label: t.tabConsultation ?? '고객 상담 정보', icon: '📞', color: 'var(--aurora-emerald)' },
    { label: t.tabPreparation ?? '준비사항', icon: '✅', color: 'var(--aurora-amber)' },
    { label: t.tabSpecial ?? '특이사항', icon: '💬', color: 'var(--aurora-rose)' },
    { label: t.tabNote ?? '비고', icon: '⚙️', color: 'var(--aurora-text-secondary)' },
    { label: t.tabHistory ?? '상담 이력', icon: '📋', color: 'var(--aurora-sky)' },
  ]

  const inputCls = 'rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 transition-colors'
  const inputStyle = {
    background: 'var(--aurora-surface-3)',
    border: '1px solid var(--aurora-border-strong)',
    color: 'var(--aurora-text)',
    '--tw-ring-color': 'var(--aurora-primary)',
  } as any
  const readonlyStyle = {
    background: 'var(--aurora-surface-4)',
    border: '1px solid var(--aurora-border)',
    color: 'var(--aurora-text-muted)',
    cursor: 'not-allowed',
  } as any
  const labelCls = 'block text-xs font-semibold mb-1'
  const labelStyle = { color: 'var(--aurora-text-secondary)' }

  const LOG_TYPE_COLORS: Record<string, { bg: string; color: string }> = {
    '통화성공': { bg: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' },
    '부재': { bg: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' },
    '거절': { bg: 'rgba(251,113,133,0.2)', color: 'var(--aurora-rose)' },
    '재통화': { bg: 'rgba(56,189,248,0.15)', color: 'var(--aurora-sky)' },
    '메모': { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' },
    '기타': { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' },
  }

  const selectPlaceholder = t.selectPlaceholder ?? '선택'

  return (
    <div className="glass-card overflow-hidden">
      {/* 탭 헤더 */}
      <div role="tablist" className="flex overflow-x-auto" style={{ borderBottom: '1px solid var(--aurora-border)' }}>
        {tabs.map((tab, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={activeTab === i}
            aria-controls={`tabpanel-${i}`}
            id={`tab-${i}`}
            onClick={() => setActiveTab(i)}
            className="px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-inset"
            style={{
              color: activeTab === i ? tab.color : 'var(--aurora-text-muted)',
              borderBottom: activeTab === i ? `2px solid ${tab.color}` : '2px solid transparent',
              background: activeTab === i ? 'rgba(129,140,248,0.05)' : 'transparent',
              '--tw-ring-color': 'var(--aurora-primary)',
            } as any}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <div className="p-6" role="tabpanel" id={`tabpanel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
        {/* 탭 0: 기본 정보 */}
        {activeTab === 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="cd-customerId" className={labelCls} style={labelStyle}>{t.fieldCustomerId ?? '고객ID'}</label>
              <input id="cd-customerId" className={inputCls} style={readonlyStyle} value={customer.id?.slice(-8) ?? ''} readOnly />
            </div>
            <div>
              <label htmlFor="cd-consultant" className={labelCls} style={labelStyle}>{t.fieldConsultant ?? '담당조교'}</label>
              <input id="cd-consultant" className={inputCls} style={readonlyStyle} value={customer._consultantName ?? '-'} readOnly />
            </div>
            <div>
              <label htmlFor="cd-version" className={labelCls} style={labelStyle}>{t.fieldVersion ?? '버전'}</label>
              <input id="cd-version" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.version ?? ''} readOnly={!isAdmin} onChange={(e) => set('version', e.target.value)} />
            </div>
            <div>
              <label htmlFor="cd-name" className={labelCls} style={labelStyle}>{t.fieldName ?? '고객명'}</label>
              <input id="cd-name" name="name" autoComplete="name" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.name ?? ''} readOnly={!isAdmin} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div>
              <label htmlFor="cd-phone" className={labelCls} style={labelStyle}>{t.fieldPhone ?? '연락처'}</label>
              <input id="cd-phone" type="tel" name="phone" autoComplete="tel" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.phone ?? ''} readOnly={!isAdmin} onChange={(e) => set('phone', formatPhone(e.target.value))} />
            </div>
            <div>
              <label className={labelCls} style={labelStyle}>{t.fieldSeminarPaid ?? '세미나결제'}</label>
              <label className="flex items-center gap-2 mt-1">
                <input
                  type="checkbox"
                  checked={form.seminarPaid ?? false}
                  disabled={!isAdmin}
                  onChange={(e) => set('seminarPaid', e.target.checked)}
                  className="w-5 h-5 rounded accent-[var(--aurora-primary)]"
                />
                <span className="text-sm font-medium" style={{ color: form.seminarPaid ? 'var(--aurora-emerald)' : 'var(--aurora-rose)' }}>
                  {form.seminarPaid ? (t.fieldPaid ?? '결제완료') : (t.fieldUnpaid ?? '미결제')}
                </span>
              </label>
            </div>
            <div>
              <label htmlFor="cd-membershipStatus" className={labelCls} style={labelStyle}>
                {t.fieldMembershipStatus ?? '멤버십 상태'} {!isAdmin && <span className="text-xs" style={{ color: 'var(--aurora-text-muted)' }}>{t.adminOnlyField ?? '(관리자 전용)'}</span>}
              </label>
              <select
                id="cd-membershipStatus"
                className={inputCls}
                style={isAdmin ? inputStyle : readonlyStyle}
                value={form.membershipStatus ?? ''}
                disabled={!isAdmin}
                onChange={(e) => set('membershipStatus', e.target.value || null)}
              >
                {MEMBERSHIP_OPTIONS.map((o) => (
                  <option key={o} value={o}>{o || selectPlaceholder}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cd-membershipStartDate" className={labelCls} style={labelStyle}>
                {t.fieldMembershipStartDate ?? '멤버십 시작일'} {!isAdmin && <span className="text-xs" style={{ color: 'var(--aurora-text-muted)' }}>{t.adminOnlyField ?? '(관리자 전용)'}</span>}
              </label>
              <input
                id="cd-membershipStartDate"
                type="date"
                className={inputCls}
                style={isAdmin ? inputStyle : readonlyStyle}
                value={form.membershipStartDate ? new Date(form.membershipStartDate).toISOString().split('T')[0] : ''}
                readOnly={!isAdmin}
                onChange={(e) => set('membershipStartDate', e.target.value || null)}
              />
            </div>
            <div>
              <label htmlFor="cd-membershipExpireDate" className={labelCls} style={labelStyle}>
                {t.fieldMembershipExpireDate ?? '멤버십 만료일'} {!isAdmin && <span className="text-xs" style={{ color: 'var(--aurora-text-muted)' }}>{t.adminOnlyField ?? '(관리자 전용)'}</span>}
              </label>
              <input
                id="cd-membershipExpireDate"
                type="date"
                className={inputCls}
                style={isAdmin ? inputStyle : readonlyStyle}
                value={form.membershipExpireDate ? new Date(form.membershipExpireDate).toISOString().split('T')[0] : ''}
                readOnly={!isAdmin}
                onChange={(e) => set('membershipExpireDate', e.target.value || null)}
              />
            </div>
          </div>
        )}

        {/* 탭 1: 고객 상담 정보 */}
        {activeTab === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cd-callStatus" className={labelCls} style={labelStyle}>{t.fieldCallStatus ?? '통화상태'}</label>
              <select id="cd-callStatus" className={inputCls} style={inputStyle} value={form.callStatus ?? ''} onChange={(e) => set('callStatus', e.target.value || null)}>
                {CALL_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cd-seminarDate" className={labelCls} style={labelStyle}>{t.fieldSeminarDate ?? '세미나 희망일'}</label>
              <input id="cd-seminarDate" type="date" className={inputCls} style={inputStyle} value={form.seminarDate ? new Date(form.seminarDate).toISOString().split('T')[0] : ''} onChange={(e) => set('seminarDate', e.target.value || null)} />
            </div>
            <div>
              <label className={labelCls} style={labelStyle}>{t.fieldTradingItem ?? '거래종목'}</label>
              <CheckboxGroup
                options={TRADING_CHECKBOX}
                value={form.tradingItem ?? ''}
                onChange={(v) => set('tradingItem', v || null)}
                hasOther
                otherLabel={t.otherLabel ?? '기타'}
              />
            </div>
            <div>
              <label htmlFor="cd-futuresExperience" className={labelCls} style={labelStyle}>{t.fieldFuturesExperience ?? '선물경험'}</label>
              <select id="cd-futuresExperience" className={inputCls} style={inputStyle} value={form.futuresExperience ?? ''} onChange={(e) => set('futuresExperience', e.target.value || null)}>
                {EXP_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cd-seed" className={labelCls} style={labelStyle}>{t.fieldSeed ?? '시드'}</label>
              <select id="cd-seed" className={inputCls} style={inputStyle} value={form.seed ?? ''} onChange={(e) => set('seed', e.target.value || null)}>
                {SEED_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cd-investmentStyle" className={labelCls} style={labelStyle}>{t.fieldInvestmentStyle ?? '투자성향'}</label>
              <select id="cd-investmentStyle" className={inputCls} style={inputStyle} value={form.investmentStyle ?? ''} onChange={(e) => set('investmentStyle', e.target.value || null)}>
                {STYLE_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cd-currentConcern" className={labelCls} style={labelStyle}>{t.fieldCurrentConcern ?? '현재 고민'}</label>
              <textarea id="cd-currentConcern" className={`${inputCls} min-h-[80px]`} style={inputStyle} value={form.currentConcern ?? ''} onChange={(e) => set('currentConcern', e.target.value)} rows={2} />
            </div>
            <div>
              <label className={labelCls} style={labelStyle}>{t.fieldInvestmentIndicator ?? '투자지표'}</label>
              <CheckboxGroup
                options={INDICATOR_CHECKBOX}
                value={form.investmentIndicator ?? ''}
                onChange={(v) => set('investmentIndicator', v || null)}
                hasOther
                otherLabel={t.otherLabel ?? '기타'}
              />
            </div>
            <div>
              <label htmlFor="cd-age" className={labelCls} style={labelStyle}>{t.fieldAge ?? '나이'}</label>
              <input id="cd-age" type="number" className={inputCls} style={inputStyle} value={form.age ?? ''} min={1} max={99}
                onChange={(e) => {
                  const v = e.target.value.slice(0, 2)
                  set('age', v ? parseInt(v) : null)
                }}
                onKeyDown={(e) => { if (form.age != null && String(form.age).length >= 2 && /^\d$/.test(e.key)) e.preventDefault() }}
              />
            </div>
            <div>
              <label htmlFor="cd-consultAvailDate" className={labelCls} style={labelStyle}>{t.fieldConsultAvailDate ?? '상담가능일정'}</label>
              <input id="cd-consultAvailDate" className={inputCls} style={inputStyle} value={form.consultAvailDate ?? ''} onChange={(e) => set('consultAvailDate', e.target.value)} />
            </div>
            <div>
              <label htmlFor="cd-consultAvailTime" className={labelCls} style={labelStyle}>{t.fieldConsultAvailTime ?? '상담가능시간'}</label>
              <input id="cd-consultAvailTime" className={inputCls} style={inputStyle} value={form.consultAvailTime ?? ''} onChange={(e) => set('consultAvailTime', e.target.value)} />
            </div>
            <div>
              <label htmlFor="cd-consultAvailSlot" className={labelCls} style={labelStyle}>{t.fieldConsultAvailSlot ?? '상담가능 시간대'}</label>
              <input id="cd-consultAvailSlot" className={inputCls} style={inputStyle} value={form.consultAvailSlot ?? ''} onChange={(e) => set('consultAvailSlot', e.target.value)} />
            </div>
            <div>
              <label htmlFor="cd-acquisitionChannel" className={labelCls} style={labelStyle}>{t.fieldAcquisitionChannel ?? '유입경로'}</label>
              <input id="cd-acquisitionChannel" className={inputCls} style={inputStyle} value={form.acquisitionChannel ?? ''} onChange={(e) => set('acquisitionChannel', e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="cd-consultNote" className={labelCls} style={labelStyle}>{t.fieldConsultNote ?? '상담 관련 비고'}</label>
              <textarea id="cd-consultNote" className={`${inputCls} min-h-[80px]`} style={inputStyle} value={form.consultNote ?? ''} onChange={(e) => set('consultNote', e.target.value)} rows={2} />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="cd-consultMemo" className={labelCls} style={{ color: 'var(--aurora-amber)' }}>{t.fieldConsultMemo ?? '상담 메모'}</label>
              <textarea id="cd-consultMemo" className={`${inputCls} min-h-[80px]`} style={{ ...inputStyle, background: 'rgba(251,191,36,0.06)', borderColor: 'rgba(251,191,36,0.15)' }} value={form.consultMemo ?? ''} onChange={(e) => set('consultMemo', e.target.value)} rows={4} />
            </div>
          </div>
        )}

        {/* 탭 2: 준비사항 */}
        {activeTab === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg p-4 flex items-center gap-3"
              style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }}>
              <button
                type="button"
                role="switch"
                aria-checked={form.attendanceConfirmed ?? false}
                aria-label={t.fieldAttendanceConfirmed ?? '참석 재확인'}
                onClick={() => set('attendanceConfirmed', !(form.attendanceConfirmed ?? false))}
                className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2"
                style={{
                  background: form.attendanceConfirmed ? 'var(--aurora-primary)' : 'var(--aurora-rose)',
                  '--tw-ring-color': 'var(--aurora-primary)',
                } as any}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition-transform duration-200 ease-in-out ${
                    form.attendanceConfirmed ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className="text-base font-bold" style={{ color: form.attendanceConfirmed ? 'var(--aurora-primary-light)' : 'var(--aurora-rose)' }}>
                {t.fieldAttendanceConfirmed ?? '참석 재확인 (세미나 안내 완료)'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cd-exchangeEmail" className={labelCls} style={labelStyle}>{t.fieldExchangeEmail ?? '거래소 이메일'}</label>
                <input id="cd-exchangeEmail" type="email" className={inputCls} style={inputStyle} value={form.exchangeEmail ?? ''} onChange={(e) => set('exchangeEmail', e.target.value)} />
              </div>
              <div>
                <label htmlFor="cd-linkcellId" className={labelCls} style={labelStyle}>{t.fieldLinkcellId ?? '링크셀 아이디'}</label>
                <input id="cd-linkcellId" className={inputCls} style={inputStyle} value={form.linkcellId ?? ''} onChange={(e) => set('linkcellId', e.target.value)} />
              </div>
              <div>
                <label htmlFor="cd-discordNickname" className={labelCls} style={labelStyle}>{t.fieldDiscordNickname ?? '디스코드 닉네임'}</label>
                <input id="cd-discordNickname" className={inputCls} style={inputStyle} value={form.discordNickname ?? ''} onChange={(e) => set('discordNickname', e.target.value)} />
              </div>
              <div>
                <label htmlFor="cd-cafeNickname" className={labelCls} style={labelStyle}>{t.fieldCafeNickname ?? '카페 닉네임'}</label>
                <input id="cd-cafeNickname" className={inputCls} style={inputStyle} value={form.cafeNickname ?? ''} onChange={(e) => set('cafeNickname', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* 탭 3: 특이사항 */}
        {activeTab === 3 && (
          <div className="space-y-4">
            {isAdmin && (
              <div>
                <label htmlFor="cd-adminMemo" className={labelCls} style={{ color: 'var(--aurora-sky)' }}>
                  📢 {t.fieldAdminMemoLabel ?? '관리자 메모'}
                </label>
                <textarea
                  id="cd-adminMemo"
                  className={`${inputCls} min-h-[80px]`}
                  style={{ ...inputStyle, background: 'rgba(56,189,248,0.06)', borderColor: 'rgba(56,189,248,0.15)' }}
                  value={form.adminMemo ?? ''}
                  onChange={(e) => set('adminMemo', e.target.value)}
                  rows={4}
                />
              </div>
            )}
            <div>
              <label htmlFor="cd-suggestion" className={labelCls} style={{ color: 'var(--aurora-emerald)' }}>🙋‍♂️ {t.fieldSuggestion ?? '조교단 건의'}</label>
              <textarea
                id="cd-suggestion"
                className={`${inputCls} min-h-[80px]`}
                style={{ ...inputStyle, background: 'rgba(52,211,153,0.06)', borderColor: 'rgba(52,211,153,0.15)' }}
                value={form.suggestion ?? ''}
                onChange={(e) => set('suggestion', e.target.value)}
                rows={4}
              />
            </div>
          </div>
        )}

        {/* 탭 4: 비고 */}
        {activeTab === 4 && (
          <div className="space-y-4">
            {!isAdmin && <p className="text-sm font-medium" style={{ color: 'var(--aurora-rose)' }}>{t.adminOnly ?? '관리자 전용 항목입니다.'}</p>}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: t.fieldExchangeJoined ?? '거래소 가입', field: 'exchangeJoined', options: YES_NO },
                { label: t.fieldDepositStatus ?? '입금여부', field: 'depositStatus', options: YES_NO },
                { label: t.fieldLectureAccess ?? '강의개방 여부', field: 'lectureAccess', options: LECTURE_OPTIONS },
                { label: t.fieldAlumniJoined ?? '동문회 가입', field: 'alumniJoined', options: YES_NO },
                { label: t.fieldClubAssigned ?? '동아리편성', field: 'clubAssigned', options: YES_NO },
                { label: t.fieldDiscordAuthorized ?? '디스코드 권한', field: 'discordAuthorized', options: YES_NO },
                { label: t.fieldCafeUpgraded ?? '카페 등업', field: 'cafeUpgraded', options: YES_NO },
              ].map(({ label, field, options }) => (
                <div key={field}>
                  <label htmlFor={`cd-${field}`} className={labelCls} style={labelStyle}>{label}</label>
                  <select id={`cd-${field}`} className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={(form as any)[field] ?? 'NO'} disabled={!isAdmin} onChange={(e) => set(field, e.target.value)}>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              <div>
                <label htmlFor="cd-marketingConsent" className={labelCls} style={labelStyle}>{t.fieldMarketingConsent ?? '마케팅동의'}</label>
                <input id="cd-marketingConsent" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.marketingConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('marketingConsent', e.target.value)} />
              </div>
              <div>
                <label htmlFor="cd-utmSource" className={labelCls} style={labelStyle}>{t.fieldUtmSource ?? 'UTM 소스'}</label>
                <input id="cd-utmSource" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.utmSource ?? ''} readOnly={!isAdmin} onChange={(e) => set('utmSource', e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="cd-note" className={labelCls} style={labelStyle}>{t.fieldNote ?? '참고사항'}</label>
                <input id="cd-note" className={inputCls} style={inputStyle} value={form.note ?? ''} onChange={(e) => set('note', e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="cd-remarks" className={labelCls} style={labelStyle}>{t.fieldRemarks ?? '비고'}</label>
                <input id="cd-remarks" className={inputCls} style={inputStyle} value={form.remarks ?? ''} onChange={(e) => set('remarks', e.target.value)} />
              </div>
              <div>
                <label htmlFor="cd-email" className={labelCls} style={labelStyle}>{t.fieldEmail ?? '이메일'}</label>
                <input id="cd-email" type="email" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.email ?? ''} readOnly={!isAdmin} onChange={(e) => set('email', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* 탭 5: 상담 이력 */}
        {activeTab === 5 && (
          <div>
            <div className="mb-4 space-y-2">
              <select className={`${inputCls} w-auto`} style={inputStyle} value={logType} onChange={(e) => setLogType(e.target.value)} aria-label={t.logTypeLabel ?? '이력 유형'}>
                {LOG_TYPES.map((lt) => <option key={lt} value={lt}>{lt}</option>)}
              </select>
              <div className="flex gap-2 items-stretch">
                <textarea
                  name="logContent"
                  className={`${inputCls} flex-1 resize-none`}
                  style={{ ...inputStyle, minHeight: '80px', color: 'var(--aurora-text)' }}
                  aria-label={t.logPlaceholder ?? '이력 내용 입력'}
                  placeholder={t.logPlaceholder ?? '이력 내용을 입력하세요…'}
                  value={logContent}
                  rows={3}
                  onChange={(e) => setLogContent(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && e.ctrlKey) handleAddLog() }}
                />
                <button
                  onClick={handleAddLog}
                  disabled={logSaving}
                  className="text-sm px-4 rounded-lg disabled:opacity-50 whitespace-nowrap font-medium transition-colors self-stretch"
                  style={{ background: 'var(--aurora-primary)', color: '#fff', minWidth: '64px' }}
                >
                  {logSaving ? (t.logSaving ?? '저장…') : (t.logAdd ?? '+ 추가')}
                </button>
              </div>
              <p className="text-xs" style={{ color: 'var(--aurora-text-muted)' }}>Ctrl+Enter로 빠르게 추가</p>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-center py-8 text-sm" style={{ color: 'var(--aurora-text-muted)' }}>
                  {t.noHistory ?? '상담 이력이 없습니다.'}<br />{t.noHistoryHint ?? '위에서 새 이력을 추가해 보세요.'}
                </div>
              ) : (
                logs.map((log) => {
                  const logColor = LOG_TYPE_COLORS[log.logType] ?? { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }
                  return (
                    <div key={log.id} className="rounded-lg p-3"
                      style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          {log.logType && (
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{ background: logColor.bg, color: logColor.color }}>
                              {log.logType}
                            </span>
                          )}
                        </div>
                        <span className="text-xs" style={{ color: 'var(--aurora-text-muted)' }}>
                          {new Date(log.createdAt).toLocaleString('ko-KR')} | {log.author?.name}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap" style={{ color: 'var(--aurora-text-secondary)' }}>{log.content}</p>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}

        {/* 저장 버튼 (이력 탭 제외) */}
        {activeTab !== 5 && (
          <div className="mt-6 flex items-center gap-3 pt-4" style={{ borderTop: '1px solid var(--aurora-border)' }}>
            <button
              onClick={handleSaveClick}
              disabled={saving}
              className="text-sm px-6 py-2.5 rounded-lg disabled:opacity-50 font-bold transition-colors"
              style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff', boxShadow: '0 2px 12px rgba(99,102,241,0.3)' }}
            >
              {saving ? (t.saving ?? '저장 중…') : (t.save ?? '💾 변경내용 저장')}
            </button>
            <span className="text-sm" style={{ color: 'var(--aurora-text-secondary)' }} aria-live="polite">{saveMsg}</span>
          </div>
        )}
      </div>

      {/* 변경 확인 다이얼로그 */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', overscrollBehavior: 'contain' } as any}
          onClick={(e) => { if (e.target === e.currentTarget) setShowConfirm(false) }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="glass-card w-full max-w-lg mx-4 p-6">
            <h3 id="confirm-dialog-title" className="text-base font-bold mb-4" style={{ color: 'var(--aurora-text)' }}>
              {t.confirmTitle ?? '변경 사항 확인'}
            </h3>
            <p className="text-sm mb-3" style={{ color: 'var(--aurora-text-secondary)' }}>
              {t.confirmDesc ?? '아래 항목이 변경됩니다. 저장하시겠습니까?'}
            </p>
            <div className="max-h-64 overflow-y-auto space-y-2 mb-4">
              {getChangedFields().map(({ field, from, to }) => (
                <div key={field} className="rounded-lg p-3 flex items-center gap-2 text-sm"
                  style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }}>
                  <span className="font-medium min-w-[100px]" style={{ color: 'var(--aurora-text-muted)' }}>
                    {t[`field${field.charAt(0).toUpperCase()}${field.slice(1)}`] ?? field}
                  </span>
                  <span className="line-through truncate max-w-[120px]" style={{ color: 'var(--aurora-rose)' }}>
                    {from === null || from === undefined || from === '' ? '(없음)' :
                     from === true ? 'YES' : from === false ? 'NO' : String(from)}
                  </span>
                  <span style={{ color: 'var(--aurora-text-muted)' }}>→</span>
                  <span className="font-medium truncate max-w-[120px]" style={{ color: 'var(--aurora-emerald)' }}>
                    {to === null || to === undefined || to === '' ? '(없음)' :
                     to === true ? 'YES' : to === false ? 'NO' : String(to)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="flex-1 text-sm font-medium py-2.5 rounded-lg transition-colors"
                style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
              >
                {t.confirmSave ?? '저장'}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 text-sm font-medium py-2.5 rounded-lg transition-colors"
                style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
              >
                {t.confirmCancel ?? '취소'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

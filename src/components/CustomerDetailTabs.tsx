'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import CheckboxGroup from '@/components/CheckboxGroup'

type MemoHistoryItem = {
  id: string
  content: string
  createdAt: string
  author?: { id: string, name: string, role: string }
}

type Props = {
  customer: Record<string, any>
  customerId: string
  isAdmin: boolean
  t: Record<string, string>
  onClose?: () => void
}

const CALL_OPTIONS = ['', '성공(3분 이상)', '부재', '거절', '재통화', 'DCA/결번', '세미나결제', '세미나 안내 문자 발송']
const TRADING_CHECKBOX = ['국내주식', '해외주식', '암호화폐', '해외선물', 'ETF/외환', '주식/현물']
const INDICATOR_CHECKBOX = ['엘리어트파동', 'RSI', 'MACD', '볼린저밴드', '이동평균선']
const STYLE_CHECKBOX = ['공격투자형', '중립투자형', '안정추구형', '데이트레이더', '스윙트레이더', '주식/장투']
const MEMBERSHIP_OPTIONS = ['', 'FIRST_PAYMENT', 'ACTIVE', 'EXPIRED']
const MEMBERSHIP_MAP: Record<string, string> = { FIRST_PAYMENT: '첫 결제', ACTIVE: '유지 중', EXPIRED: '만료/환불' }
const EXP_OPTIONS = ['', '있음', '없음']
const SEED_OPTIONS = ['', 'A(3천 이상)', 'B(1천 이상)', 'C(1천 이하)']
const CONSULT_DATE_OPTIONS = ['', '평일', '주말']
const CONSULT_TIME_OPTIONS = ['', '오전 10~12시', '오전 12~3시', '오후 3~7시', '기타 원하는 시간대']
const YES_NO = ['NO', 'YES']
const LECTURE_OPTIONS = ['NO', 'YES', '1주차', '2주차 완료']

const FIELD_LABELS: Record<string, string> = {
  name: '고객명', phone: '연락처', email: '이메일', status: '상태', version: '버전',
  callStatus: '통화상태', seminarPaid: '세미나결제', seminarDate: '세미나 참석일', seminarSmsSent: '문자발송',
  attendanceConfirmed: '참석재확인', consultMemo: '상담 메모', adminMemo: '관리자 메모',
  suggestion: '조교단 건의', tradingItem: '거래종목', futuresExperience: '선물경험 (V1)',
  seed: '시드', investmentStyle: '투자성향', currentConcern: '현재 고민',
  investmentIndicator: '사용지표', investPeriod: '투자기간 (V2)', age: '나이',
  consultAvailDate: '상담가능일정', consultAvailTime: '상담가능시간', consultAvailSlot: '상담가능 시간대',
  consultNote: '상담 관련 비고', acquisitionChannel: '유입경로',
  exchangeEmail: '거래소 이메일', linkcellId: '링크셀 아이디',
  discordNickname: '디스코드 닉네임', cafeNickname: '카페 닉네임',
  exchangeJoined: '거래소 가입', depositStatus: '입금여부', lectureAccess: '강의개방',
  alumniJoined: '동문회 가입', clubAssigned: '동아리편성',
  discordAuthorized: '디스코드 권한', cafeUpgraded: '카페 등업',
  marketingConsent: '마케팅동의', termsConsent: '이용약관동의', privacyConsent: '개인정보동의',
  utmSource: 'UTM 소스', note: '참고사항', remarks: '비고',
  membershipStatus: '멤버십 상태', membershipStartDate: '멤버십 시작일', membershipExpireDate: '멤버십 만료일',
  _consultantName: '담당조교', '신규 상담이력 등록': '상담 이력 메모'
}

export default function CustomerDetailTabs({ customer, customerId, isAdmin, t, onClose }: Props) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState(0)
  const [form, setForm] = useState(() => ({ ...customer }))
  const [newConsultMemo, setNewConsultMemo] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const [memoHistory, setMemoHistory] = useState<MemoHistoryItem[]>([])
  const [showMemoHistory, setShowMemoHistory] = useState(false)
  const memoHistoryFetched = useRef(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  // 저장 성공 후 기준값으로 사용할 스냅샷 (customer prop는 router.refresh() 전까지 갱신 안 됨)
  const savedSnapshot = useRef<Record<string, any>>({ ...customer })
  const [consultants, setConsultants] = useState<Array<{ id: string; name: string; email: string }>>([])
  const [selectedConsultantId, setSelectedConsultantId] = useState<string>(customer._consultantId ?? '')
  const [showConsultantModal, setShowConsultantModal] = useState(false)
  const [consultantSearchTerm, setConsultantSearchTerm] = useState('')

  // 조교 목록 로드
  useEffect(() => {
    if (isAdmin) {
      fetch('/api/consultants')
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setConsultants(data.filter((c: any) => c.isActive))
          }
        })
        .catch(() => {})
    }
  }, [isAdmin])

  useEffect(() => {
    if (activeTab === 0 && !memoHistoryFetched.current) {
      memoHistoryFetched.current = true
      fetch(`/api/customers/${customerId}/logs`)
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data)) {
            const logs = [...data]
            if (customer.consultMemo) {
              logs.unshift({
                id: 'legacy-memo',
                content: customer.consultMemo,
                createdAt: customer.updatedAt || customer.createdAt || new Date().toISOString(),
                author: { id: 'legacy', name: '기존 데이터 (마이그레이션)', role: 'SYSTEM' }
              })
            }
            setMemoHistory(logs)
          }
        })
        .catch(() => {})
    }
  }, [activeTab, customerId, customer.consultMemo, customer.updatedAt, customer.createdAt])

  function set(field: string, value: any) {
    setForm((prev: any) => ({ ...prev, [field]: value }))
  }

  function formatPhone(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 12)
    if (digits.length <= 4) return digits
    if (digits.length <= 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`
    return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`
  }

  async function handleConsultantChange(newConsultantId: string) {
    if (!isAdmin || !newConsultantId) return

    setSaving(true)
    setShowConsultantModal(false)
    setConsultantSearchTerm('')

    try {
      const res = await fetch(`/api/customers/${customerId}/assign`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consultantId: newConsultantId }),
      })

      if (res.ok) {
        setSelectedConsultantId(newConsultantId)
        setSaveMsg('담당조교가 변경되었습니다.')
        setTimeout(() => setSaveMsg(null), 3000)
        router.refresh()
      } else {
        const data = await res.json().catch(() => ({}))
        setSaveMsg(data.error ?? '담당조교 변경 실패')
      }
    } catch (err) {
      setSaveMsg('담당조교 변경 중 오류 발생')
    } finally {
      setSaving(false)
    }
  }

  const filteredConsultants = consultants.filter((c) => {
    const searchLower = consultantSearchTerm.toLowerCase()
    return (
      c.name.toLowerCase().includes(searchLower) ||
      c.email.toLowerCase().includes(searchLower)
    )
  })

  function getChangedFields(): { field: string; from: any; to: any }[] {
    const changes: { field: string; from: any; to: any }[] = []
    const base = savedSnapshot.current  // ← 저장 성공 시마다 갱신된 기준값
    for (const key of Object.keys(form)) {
      if (key.startsWith('_') || key === 'consultMemo') continue
      const oldVal = base[key]
      const newVal = form[key]
      const oldStr = oldVal instanceof Date ? oldVal.toISOString() : (Array.isArray(oldVal) ? oldVal.join(', ') : oldVal)
      const newStr = newVal instanceof Date ? newVal.toISOString() : (Array.isArray(newVal) ? newVal.join(', ') : newVal)
      if (String(oldStr ?? '') !== String(newStr ?? '') && !(oldStr == null && newStr === '')) {
        changes.push({ 
          field: key, 
          from: Array.isArray(oldVal) ? oldVal.join(', ') : oldVal, 
          to: Array.isArray(newVal) ? newVal.join(', ') : newVal 
        })
      }
    }
    if (newConsultMemo.trim()) {
      changes.push({ field: '신규 상담이력 등록', from: '(없음)', to: newConsultMemo.trim() })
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

    // 상담 이력 신규 등록 (DB 별도 관리)
    let logCreated = false
    if (newConsultMemo.trim()) {
      const logRes = await fetch(`/api/customers/${customerId}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newConsultMemo.trim() })
      })
      if (logRes.ok) logCreated = true
    }

    // 기본 폼 정보 업데이트 (상담메모는 분리했으므로 폼에서 별도로 강제 주입하지 않음)
    const payload = { ...form }
    const res = await fetch(`/api/customers/${customerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    setSaving(false)

    if (res.ok || logCreated) {
      if (logCreated) setNewConsultMemo('')
      // ✅ 저장 성공 후 스냅샷을 현재 form 값으로 갱신
      savedSnapshot.current = { ...form }
      setSaveMsg(t.saveSuccess ?? '저장되었습니다.')
      
      // 메모 이력 재조회
      memoHistoryFetched.current = false
      fetch(`/api/customers/${customerId}/logs`)
        .then((r) => r.json())
        .then((data) => { 
          if (Array.isArray(data)) {
            const logs = [...data]
            if (customer.consultMemo) {
              logs.unshift({
                id: 'legacy-memo',
                content: customer.consultMemo,
                createdAt: customer.updatedAt || customer.createdAt || new Date().toISOString(),
                author: { id: 'legacy', name: '기존 데이터 (마이그레이션)', role: 'SYSTEM' }
              })
            }
            setMemoHistory(logs)
            memoHistoryFetched.current = true 
          } 
        })
        .catch(() => { memoHistoryFetched.current = true })
      
      router.refresh()
    } else {
      const data = await res.json().catch(() => ({}))
      setSaveMsg(data.error ?? t.saveFailed ?? '저장 실패')
    }
  }

  const tabs = [
    { label: t.tabConsultation ?? '고객 상담 정보', icon: '📞', color: 'var(--aurora-emerald)' },
    { label: t.tabPreparation ?? '준비사항', icon: '✅', color: 'var(--aurora-amber)' },
    { label: t.tabSpecial ?? '특이사항', icon: '💬', color: 'var(--aurora-rose)' },
    { label: t.tabNote ?? '비고', icon: '⚙️', color: 'var(--aurora-text-secondary)' },
  ]

  const inputCls = 'rounded-lg px-3 py-2 text-[15px] w-full focus:outline-none focus-visible:ring-2 transition-colors'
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
  const labelCls = 'block text-[15px] font-semibold mb-1'
  const labelStyle = { color: 'var(--aurora-text-secondary)' }

  const selectPlaceholder = t.selectPlaceholder ?? '선택'

  return (
    <div className="flex flex-col h-full bg-inherit overflow-hidden">
      {/* 고정 상단: 제목, 기본 정보 및 탭 헤더 */}
      <div className="px-6 pt-5 shrink-0" style={{ background: 'var(--aurora-surface-1)' }}>
        {/* 기본 정보 */}
        <div className="p-4 mb-4 rounded-xl shadow-sm border" style={{ background: 'var(--aurora-surface-3)', borderColor: 'var(--aurora-border)' }}>
          <div className="flex items-center gap-4 mb-3">
            <h2 className="text-lg font-bold" style={{ color: 'var(--aurora-primary)' }}>
              📝 고객 상세 정보
            </h2>
            <h6 className="font-bold text-[15px]" style={{ color: 'var(--aurora-primary)' }}>
              {isAdmin ? '🔒 기본 정보 (관리자 수정 가능)' : '🔒 기본 정보 (관리자만 수정 가능)'}
            </h6>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-7 gap-3 items-center">
            <div className="col-span-1">
              <label htmlFor="cd-customer-id" className={labelCls} style={labelStyle}>고객 ID</label>
              <input id="cd-customer-id" className="rounded-lg px-2 py-1.5 text-[15px] w-full focus:outline-none" style={readonlyStyle} value={customerId.substring(0, 8)} readOnly aria-label="고객 ID (읽기 전용)" />
            </div>
            <div className="col-span-1">
              <label className={labelCls} style={labelStyle}>{t.fieldVersion ?? '버전'}</label>
              <input className="rounded-lg px-2 py-1.5 text-[15px] w-full focus:outline-none" style={isAdmin ? inputStyle : readonlyStyle} value={form.version ?? ''} readOnly={!isAdmin} onChange={(e) => set('version', e.target.value)} />
            </div>
            <div className="col-span-1">
              <label className={labelCls} style={labelStyle}>{t.fieldName ?? '고객명'}</label>
              <input className="rounded-lg px-2 py-1.5 text-[15px] w-full focus:outline-none" style={isAdmin ? inputStyle : readonlyStyle} value={form.name ?? ''} readOnly={!isAdmin} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="col-span-1">
              <label className={labelCls} style={labelStyle}>{t.fieldPhone ?? '연락처'}</label>
              <input className="rounded-lg px-2 py-1.5 text-[15px] w-full focus:outline-none" style={isAdmin ? inputStyle : readonlyStyle} value={form.phone ?? ''} readOnly={!isAdmin} onChange={(e) => set('phone', formatPhone(e.target.value))} />
            </div>
            <div className="col-span-1">
              <label className={labelCls} style={labelStyle}>{t.fieldSeminarPaid ?? '세미나결제'}</label>
              <div className="flex items-center gap-2 mt-1.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.seminarPaid ?? false}
                  aria-label="세미나 결제 토글"
                  disabled={!isAdmin}
                  onClick={() => set('seminarPaid', !(form.seminarPaid ?? false))}
                  className="relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: form.seminarPaid ? 'var(--aurora-primary)' : 'var(--aurora-surface-4)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
                >
                  <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform duration-200 ease-in-out ${form.seminarPaid ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
                <span className="text-[15px] font-bold" style={{ color: form.seminarPaid ? 'var(--aurora-emerald)' : 'var(--aurora-rose)' }}>
                  {form.seminarPaid ? (t.fieldPaid ?? '결제완료') : (t.fieldUnpaid ?? '미결제')}
                </span>
              </div>
            </div>
            <div className="col-span-1">
              <label className={labelCls} style={{ color: 'var(--aurora-emerald)' }}>
                {t.fieldMembershipStatus ?? '멤버십 상태'}
              </label>
              <select className="rounded-lg px-2 py-1.5 text-[15px] w-full focus:outline-none" style={isAdmin ? inputStyle : readonlyStyle} value={form.membershipStatus ?? ''} disabled={!isAdmin} onChange={(e) => set('membershipStatus', e.target.value || null)}>
                {MEMBERSHIP_OPTIONS.map((o) => <option key={o} value={o}>{o ? (MEMBERSHIP_MAP[o] || o) : selectPlaceholder}</option>)}
              </select>
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className={labelCls} style={{ color: 'var(--aurora-rose)' }}>
                {t.fieldMembershipExpireDate ?? '멤버십 만료일'}
              </label>
              <input type="date" className="rounded-lg px-2 py-1.5 text-[15px] w-full focus:outline-none" style={isAdmin ? inputStyle : readonlyStyle} value={form.membershipExpireDate ? new Date(form.membershipExpireDate).toISOString().split('T')[0] : ''} readOnly={!isAdmin} onChange={(e) => set('membershipExpireDate', e.target.value || null)} />
            </div>
          </div>
        </div>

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
              className="px-4 py-3 text-[15px] font-bold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset rounded-t-lg mx-1"
              style={{
                color: activeTab === i ? tab.color : 'var(--aurora-text-muted)',
                borderTop: activeTab === i ? `1px solid var(--aurora-border)` : '1px solid transparent',
                borderLeft: activeTab === i ? `1px solid var(--aurora-border)` : '1px solid transparent',
                borderRight: activeTab === i ? `1px solid var(--aurora-border)` : '1px solid transparent',
                borderBottom: 'none',
                background: activeTab === i ? 'var(--aurora-surface-2)' : 'var(--aurora-surface-3)',
                '--tw-ring-color': 'var(--aurora-primary)',
              } as any}
            >
              <span className="flex items-center gap-1.5">
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 스크롤 가능한 본문 영역 */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="p-5 border rounded-xl shadow-sm" 
             style={{ background: 'var(--aurora-surface-2)', borderColor: 'var(--aurora-border)' }} 
             role="tabpanel" id={`tabpanel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
        {/* 탭 0: 고객 상담 정보 */}
        {activeTab === 0 && (
          <div className="space-y-4">
            {/* 상담 일정 / 시간 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-12 mb-1">
                <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-primary)', color: '#fff' }}>
                  ⏰ 상담 가능 일정/시간 (V2)
                </span>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldConsultAvailDate ?? '상담가능일정'}</label>
                <select className={inputCls} style={inputStyle} value={form.consultAvailDate ?? ''} onChange={(e) => set('consultAvailDate', e.target.value || null)}>
                  {CONSULT_DATE_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldConsultAvailTime ?? '상담가능시간'}</label>
                <select
                  className={inputCls}
                  style={inputStyle}
                  value={form.consultAvailTime ?? ''}
                  onChange={(e) => set('consultAvailTime', e.target.value || null)}
                >
                  {CONSULT_TIME_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldConsultAvailSlot ?? '기타 시간대 (입력)'}</label>
                <input 
                  className={inputCls} 
                  style={inputStyle} 
                  value={form.consultAvailSlot ?? ''} 
                  onChange={(e) => set('consultAvailSlot', e.target.value)} 
                  placeholder="원하는 시간대 입력" 
                />
              </div>

              {/* 세미나 안내 문자 발송 완료 토글 */}
              <div className="md:col-span-12 mt-1">
                <div
                  className="flex items-center gap-3 px-4 py-3 rounded-lg border-2"
                  style={{ borderColor: 'var(--aurora-info, #38BDF8)', background: 'var(--aurora-surface-2)' }}
                >
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!form.seminarSmsSent}
                    aria-label="세미나 안내 문자 발송 완료"
                    className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                    style={{
                      backgroundColor: form.seminarSmsSent ? 'var(--aurora-primary, #6366F1)' : 'var(--aurora-border, #374151)',
                      focusRingColor: 'var(--aurora-primary)',
                    }}
                    onClick={() => set('seminarSmsSent', !form.seminarSmsSent)}
                  >
                    <span
                      className="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
                      style={{ transform: form.seminarSmsSent ? 'translateX(1.25rem)' : 'translateX(0)' }}
                    />
                  </button>
                  <span className="flex items-center gap-2 text-[15px] font-medium" style={{ color: 'var(--aurora-text-primary, #E5E7EB)' }}>
                    <span>📁</span>
                    세미나 안내 문자 발송 완료
                  </span>
                </div>
              </div>

              <div className="md:col-span-12 my-2"><hr style={{ borderColor: 'var(--aurora-border)' }} /></div>

              <div className="md:col-span-6">
                <label className={labelCls} style={labelStyle}>{t.fieldCallStatus ?? '통화상태'}</label>
                <select className={inputCls} style={inputStyle} value={form.callStatus ?? ''} onChange={(e) => set('callStatus', e.target.value || null)}>
                  {CALL_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
                </select>
              </div>
              <div className="md:col-span-6">
                <label className={labelCls} style={{ color: 'var(--aurora-rose)' }}>{t.fieldSeminarDate ?? '세미나 참석일'}</label>
                <input type="date" className={inputCls} style={inputStyle} value={form.seminarDate ? new Date(form.seminarDate).toISOString().split('T')[0] : ''} onChange={(e) => set('seminarDate', e.target.value || null)} />
              </div>
              <div className="md:col-span-6">
                <label className={labelCls} style={labelStyle}>{t.fieldAge ?? '나이'}</label>
                <input type="text" className={inputCls} style={inputStyle} value={form.age ?? ''} placeholder="예: 35" onChange={(e) => set('age', e.target.value ? parseInt(e.target.value) : null)} />
              </div>
              <div className="md:col-span-6">
                <label className={labelCls} style={{ color: 'var(--aurora-primary)' }}>{t.fieldNote ?? '참고사항 (V1 문의내용 등)'}</label>
                <input type="text" className={inputCls} style={inputStyle} value={form.note ?? ''} onChange={(e) => set('note', e.target.value)} placeholder="고객 참고사항" />
              </div>
              <div className="md:col-span-6">
                <label className={labelCls} style={{ color: 'var(--aurora-emerald)' }}>{t.fieldMembershipStartDate ?? '멤버십 가입일'}</label>
                <input type="date" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.membershipStartDate ? new Date(form.membershipStartDate).toISOString().split('T')[0] : ''} readOnly={!isAdmin} onChange={(e) => set('membershipStartDate', e.target.value || null)} />
              </div>

              <div className="md:col-span-12 mt-2 mb-1"><hr style={{ borderTop: '2px dashed var(--aurora-border)' }} /></div>
              
              <div className="md:col-span-12 mb-1">
                <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-amber)', color: '#fff' }}>
                  트레이딩 성향
                </span>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldSeed ?? '시드'}</label>
                <select className={inputCls} style={inputStyle} value={form.seed ?? ''} onChange={(e) => set('seed', e.target.value || null)}>
                  {SEED_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldFuturesExperience ?? '선물경험 (V1)'}</label>
                <select className={inputCls} style={inputStyle} value={form.futuresExperience ?? ''} onChange={(e) => set('futuresExperience', e.target.value || null)}>
                  {EXP_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldInvestPeriod ?? '투자기간 (V2)'}</label>
                <select className={inputCls} style={inputStyle} value={form.investPeriod ?? ''} onChange={(e) => set('investPeriod', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option>
                  <option value="3개월 미만">3개월 미만</option>
                  <option value="6개월~1년">6개월~1년</option>
                  <option value="3년~5년">3년~5년</option>
                  <option value="10년 이상">10년 이상</option>
                </select>
              </div>

              <div className="md:col-span-12 mt-2">
                <label className={labelCls} style={{ color: 'var(--aurora-primary)' }}>{t.fieldInvestmentStyle ?? '투자성향'} (중복 선택 가능)</label>
                <div className="p-2 border rounded-lg bg-opacity-40" style={{ background: 'var(--aurora-surface-3)', borderColor: 'var(--aurora-border-strong)' }}>
                  <CheckboxGroup options={STYLE_CHECKBOX} value={form.investmentStyle ?? ''} onChange={(v) => set('investmentStyle', v || null)} horizontal />
                </div>
              </div>

              <div className="md:col-span-12 mt-2">
                <label className={labelCls} style={{ color: 'var(--aurora-primary)' }}>{t.fieldTradingItem ?? '거래종목'} (중복 선택 가능)</label>
                <div className="p-2 border rounded-lg bg-opacity-40" style={{ background: 'var(--aurora-surface-3)', borderColor: 'var(--aurora-border-strong)' }}>
                  <CheckboxGroup options={TRADING_CHECKBOX} value={form.tradingItem ?? ''} onChange={(v) => set('tradingItem', v || null)} horizontal />
                </div>
              </div>

              <div className="md:col-span-12 mt-2">
                <label className={labelCls} style={{ color: 'var(--aurora-primary)' }}>{t.fieldInvestmentIndicator ?? '사용지표'} (중복 선택 가능)</label>
                <div className="p-2 border rounded-lg bg-opacity-40" style={{ background: 'var(--aurora-surface-3)', borderColor: 'var(--aurora-border-strong)' }}>
                  <CheckboxGroup options={INDICATOR_CHECKBOX} value={form.investmentIndicator ?? ''} onChange={(v) => set('investmentIndicator', v || null)} hasOther otherLabel="기타" horizontal />
                </div>
              </div>


            {/* 행 10: 상담 이력 */}
            <div className="md:col-span-12 mt-4">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="cd-consultMemo" className={`${labelCls} mb-0`} style={{ color: 'var(--aurora-amber)' }}>
                  {t.fieldConsultMemo ?? '상담 이력 및 메모'}
                </label>
                <div className="flex items-center gap-3 relative">
                  <button
                    type="button"
                    onClick={() => setShowMemoHistory((v) => !v)}
                    className="text-[15px] px-2.5 py-1 rounded-full transition-colors font-bold shadow-sm z-20"
                    style={showMemoHistory
                      ? { background: 'var(--aurora-primary)', color: '#fff' }
                      : { background: 'var(--aurora-surface-4)', color: 'var(--aurora-amber)', border: '1px solid var(--aurora-border)' }}
                  >
                    {showMemoHistory ? '이력 닫기' : '상담메모 전체 이력 표기'}
                  </button>
                  
                  {/* 3) 별도 버튼 누르면 버튼 바로 아래에 팝오버 띄움 */}
                  {showMemoHistory && (
                    <div 
                      className="absolute right-0 top-full mt-2 w-screen max-w-lg z-50 glass-card p-4 rounded-xl shadow-2xl" 
                      style={{ background: 'var(--aurora-surface-1)', border: '1px solid var(--aurora-border)' }}
                    >
                      <div className="flex items-center justify-between mb-3 border-b pb-2" style={{ borderColor: 'var(--aurora-border)' }}>
                        <h3 className="text-[15px] font-bold" style={{ color: 'var(--aurora-text)' }}>
                          📝 전체 상담이력 확인
                        </h3>
                        <button 
                          onClick={() => setShowMemoHistory(false)}
                          className="text-[15px] w-6 h-6 rounded-full font-bold hover:bg-opacity-50 transition-colors"
                          style={{ background: 'var(--aurora-surface-3)' }}
                        >✕</button>
                      </div>
                      <div className="max-h-[350px] overflow-y-auto space-y-3 pr-1">
                        {memoHistory.length > 0 ? (
                          [...memoHistory].reverse().map((item, idx) => (
                            <div key={idx} className="rounded-lg p-3 shadow-sm" style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }}>
                              <div className="flex flex-wrap items-center justify-between mb-2">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ background: 'rgba(251,191,36,0.15)', color: 'var(--aurora-amber)' }}>
                                  {idx === 0 ? '가장 최근 저장된 이력' : `${idx + 1}번째 역순 이력`}
                                </span>
                                <span className="text-[10px] font-mono" style={{ color: 'var(--aurora-text-muted)' }}>
                                  {new Date(item.createdAt).toLocaleString('ko-KR', {
                                    year: 'numeric', month: '2-digit', day: '2-digit',
                                    hour: '2-digit', minute: '2-digit', second: '2-digit',
                                  })} | 작성: {item.author?.name ?? '시스템'}
                                </span>
                              </div>
                              <p className="text-[15px] whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--aurora-text)' }}>
                                {item.content ?? '(내용 없음)'}
                              </p>
                            </div>
                          ))
                        ) : (
                          <div className="py-6 text-[15px] text-center font-medium" style={{ color: 'var(--aurora-text-muted)' }}>
                            저장된 상담 이력이 아직 없습니다.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 1) 상담메모 화면 (최종 수정한것만 보여주고 수정한 년월일,시,분초 표기) */}
              {memoHistory.length > 0 ? (
                <div className="mb-4 bg-amber-50/10 p-3.5 rounded-xl border border-amber-500/30 relative z-10">
                  <div className="text-[15px] font-bold mb-2 tracking-wide font-mono inline-flex items-center px-2 py-1 rounded-md" style={{ color: 'var(--aurora-amber)', background: 'var(--aurora-amber-glow)' }}>
                    최종 이력: {new Date(memoHistory[memoHistory.length - 1].createdAt).toLocaleString('ko-KR', {
                        year: 'numeric', month: '2-digit', day: '2-digit',
                        hour: '2-digit', minute: '2-digit', second: '2-digit',
                      })}
                  </div>
                  <div className="text-[15px] whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--aurora-text)' }}>
                    {memoHistory[memoHistory.length - 1].content}
                  </div>
                </div>
              ) : (
                /* 2) 최초 입력시에는 날짜 정보 불필요 */
                <div className="mb-4 text-[15px] text-center py-4 rounded-xl border border-dashed relative z-10" style={{ background: 'var(--aurora-surface-3)', borderColor: 'var(--aurora-border-strong)', color: 'var(--aurora-text-muted)' }}>
                  등록된 상담 이력이 없습니다. 하단에서 최초 메모를 입력하세요.
                </div>
              )}

              {/* 4) 상담내용 신규 입력/수정란 */}
              <div className="relative">
                <div className="absolute top-[-8px] left-3 bg-opacity-90 px-1 text-[10px] font-bold z-10" style={{ color: 'var(--aurora-amber)', background: 'var(--aurora-surface-2)' }}>수정 및 신규 입력 (저장 시 기존 내역은 별도 이력으로 보관됩니다)</div>
                <textarea
                  id="cd-consultMemo"
                  className={`${inputCls} min-h-[140px] pt-4`}
                  style={{ ...inputStyle, background: 'rgba(251,191,36,0.04)', borderColor: 'rgba(251,191,36,0.25)' }}
                  value={newConsultMemo}
                  onChange={(e) => setNewConsultMemo(e.target.value)}
                  placeholder="추가 변경할 상담내용을 입력하세요..."
                  rows={5}
                />
              </div>
            </div>
          </div>
        </div>
      )}

        {/* 탭 1: 준비사항 */}
        {activeTab === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-12 mb-1">
                <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-rose)', color: '#fff' }}>
                  관리자 전용 항목
                </span>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldExchangeJoined ?? '거래소 가입'}</label>
                <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.exchangeJoined ?? ''} disabled={!isAdmin} onChange={(e) => set('exchangeJoined', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
                </select>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldDepositStatus ?? '입금여부'}</label>
                <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.depositStatus ?? ''} disabled={!isAdmin} onChange={(e) => set('depositStatus', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
                </select>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldLectureAccess ?? '강의개방 여부'}</label>
                <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.lectureAccess ?? ''} disabled={!isAdmin} onChange={(e) => set('lectureAccess', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option><option value="1주차">1주차</option><option value="2주차 완료">2주차 완료</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className={labelCls} style={labelStyle}>{t.fieldAlumniJoined ?? '동문회 가입'}</label>
                <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.alumniJoined ?? ''} disabled={!isAdmin} onChange={(e) => set('alumniJoined', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <label className={labelCls} style={labelStyle}>{t.fieldClubAssigned ?? '동아리편성'}</label>
                <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.clubAssigned ?? ''} disabled={!isAdmin} onChange={(e) => set('clubAssigned', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <label className={labelCls} style={labelStyle}>{t.fieldDiscordAuthorized ?? '디스코드 권한'}</label>
                <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.discordAuthorized ?? ''} disabled={!isAdmin} onChange={(e) => set('discordAuthorized', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <label className={labelCls} style={labelStyle}>{t.fieldCafeUpgraded ?? '카페 등업'}</label>
                <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.cafeUpgraded ?? ''} disabled={!isAdmin} onChange={(e) => set('cafeUpgraded', e.target.value || null)}>
                  <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
                </select>
              </div>

              <div className="md:col-span-12 my-2"><hr style={{ borderColor: 'var(--aurora-border)' }} /></div>

              <div className="md:col-span-12">
                <div className="p-3 rounded-lg flex items-center shadow-sm" style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.attendanceConfirmed ?? false}
                    onClick={() => set('attendanceConfirmed', !(form.attendanceConfirmed ?? false))}
                    className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
                    style={{ background: form.attendanceConfirmed ? 'var(--aurora-primary)' : 'var(--aurora-surface-4)' }}
                  >
                    <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform duration-200 ease-in-out ${form.attendanceConfirmed ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                  <label className="ml-3 font-bold text-[15px] mb-0 cursor-pointer" style={{ color: 'var(--aurora-primary)' }} onClick={() => set('attendanceConfirmed', !(form.attendanceConfirmed ?? false))}>
                    {t.fieldAttendanceConfirmed ?? '참석 재확인 (세미나 안내 완료)'}
                  </label>
                </div>
              </div>

              <div className="md:col-span-6">
                <label className={labelCls} style={labelStyle}>{t.fieldExchangeEmail ?? '거래소 이메일'}</label>
                <input type="text" className={inputCls} style={inputStyle} value={form.exchangeEmail ?? ''} onChange={(e) => set('exchangeEmail', e.target.value)} />
              </div>
              <div className="md:col-span-6">
                <label className={labelCls} style={labelStyle}>{t.fieldLinkcellId ?? '링크셀 아이디'}</label>
                <input type="text" className={inputCls} style={inputStyle} value={form.linkcellId ?? ''} onChange={(e) => set('linkcellId', e.target.value)} />
              </div>
              <div className="md:col-span-6">
                <label className={labelCls} style={labelStyle}>{t.fieldDiscordNickname ?? '디스코드 닉네임'}</label>
                <input type="text" className={inputCls} style={inputStyle} value={form.discordNickname ?? ''} onChange={(e) => set('discordNickname', e.target.value)} />
              </div>
              <div className="md:col-span-6">
                <label className={labelCls} style={labelStyle}>{t.fieldCafeNickname ?? '카페 닉네임'}</label>
                <input type="text" className={inputCls} style={inputStyle} value={form.cafeNickname ?? ''} onChange={(e) => set('cafeNickname', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* 탭 2: 특이사항 */}
        {activeTab === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className={labelCls} style={{ color: isAdmin ? 'var(--aurora-primary)' : 'var(--aurora-text-muted)', fontWeight: 'bold' }}>
                  📢 {t.fieldAdminMemo ?? '관리자 메모 (관리자 전용)'} {!isAdmin && <span className="text-[15px] font-normal" style={{ color: 'var(--aurora-rose)' }}>{t.adminOnlyField ?? '(읽기 전용 - 관리자만 수정 가능)'}</span>}
                </label>
                <textarea
                  className={`${inputCls} min-h-[100px] ${!isAdmin ? 'cursor-not-allowed' : ''} ${isAdmin ? 'font-medium' : ''}`}
                  style={{
                    ...inputStyle,
                    background: isAdmin ? 'rgba(99,102,241,0.08)' : 'rgba(156,163,175,0.1)',
                    borderColor: isAdmin ? 'rgba(99,102,241,0.3)' : 'rgba(156,163,175,0.3)',
                    border: '1px solid currentColor',
                    opacity: isAdmin ? 1 : 0.7,
                    color: isAdmin ? 'inherit' : 'var(--aurora-text-muted)'
                  }}
                  value={form.adminMemo ?? ''}
                  readOnly={!isAdmin}
                  disabled={!isAdmin}
                  onChange={(e) => isAdmin && set('adminMemo', e.target.value)}
                  rows={4}
                  placeholder={isAdmin ? '관리자 메모 입력...' : '관리자만 수정 가능합니다'}
                  title={!isAdmin ? '이 필드는 관리자만 수정할 수 있습니다' : ''}
                />
              </div>
              <div>
                <label className={labelCls} style={{ color: 'var(--aurora-emerald)', fontWeight: 'bold' }}>
                  🙋‍♂️ {t.fieldSuggestion ?? '조교단 건의'}
                </label>
                <textarea
                  className={`${inputCls} min-h-[100px]`}
                  style={{ ...inputStyle, background: 'rgba(16,185,129,0.08)', borderColor: 'rgba(16,185,129,0.3)', border: '1px solid currentColor' }}
                  value={form.suggestion ?? ''}
                  onChange={(e) => set('suggestion', e.target.value)}
                  rows={4}
                />
              </div>
            </div>
          </div>
        )}

        {/* 탭 3: 비고 */}
        {activeTab === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-12 mb-1">
                <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text)' }}>
                  기타 시스템 정보
                </span>
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={{ color: 'var(--aurora-primary)', fontWeight: 'bold' }}>{t.fieldConsultant ?? '담당조교'}</label>
                {isAdmin ? (
                  <div className="flex gap-2">
                    <select
                      className={inputCls}
                      style={inputStyle}
                      value={selectedConsultantId}
                      onChange={(e) => handleConsultantChange(e.target.value)}
                      disabled={saving}
                    >
                      <option value="">미배정</option>
                      {consultants.slice(0, 10).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.email})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowConsultantModal(true)}
                      className="px-3 py-2 rounded-lg text-[15px] font-bold transition-colors whitespace-nowrap"
                      style={{ background: 'var(--aurora-primary)', color: '#fff' }}
                    >
                      🔍 검색
                    </button>
                  </div>
                ) : (
                  <input type="text" className={inputCls} style={readonlyStyle} value={customer._consultantName ?? ''} readOnly />
                )}
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldUtmSource ?? 'UTM 소스'}</label>
                <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.utmSource ?? ''} readOnly={!isAdmin} onChange={(e) => set('utmSource', e.target.value)} />
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldAcquisitionChannel ?? '유입경로'}</label>
                <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.acquisitionChannel ?? ''} readOnly={!isAdmin} onChange={(e) => set('acquisitionChannel', e.target.value)} />
              </div>

              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldMarketingConsent ?? '마케팅동의'}</label>
                <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.marketingConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('marketingConsent', e.target.value)} />
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldTermsConsent ?? '이용약관동의'}</label>
                <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.termsConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('termsConsent', e.target.value)} />
              </div>
              <div className="md:col-span-4">
                <label className={labelCls} style={labelStyle}>{t.fieldPrivacyConsent ?? '개인정보동의'}</label>
                <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.privacyConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('privacyConsent', e.target.value)} />
              </div>
              
              <div className="md:col-span-12">
                <label className={labelCls} style={labelStyle}>{t.fieldRemarks ?? '비고'}</label>
                <input type="text" className={inputCls} style={inputStyle} value={form.remarks ?? ''} onChange={(e) => set('remarks', e.target.value)} />
              </div>
              <div className="md:col-span-12">
                <label htmlFor="cd-email" className={labelCls} style={labelStyle}>{t.fieldEmail ?? '이메일'}</label>
                <input id="cd-email" type="email" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.email ?? ''} readOnly={!isAdmin} onChange={(e) => set('email', e.target.value)} />
              </div>
            </div>
          </div>
        )}
      </div></div>

      {/* 고정 하단: 확인 및 저장 버튼 */}
      <div className="p-4 px-6 border-t shrink-0 flex items-center justify-end gap-3"
           style={{ background: 'var(--aurora-surface-3)', borderColor: 'var(--aurora-border)' }}>

        {saveMsg && (
          <span className="text-[15px] font-bold animate-pulse mr-auto" style={{ color: 'var(--aurora-rose)' }}>
            {saveMsg}
          </span>
        )}

        {!showConfirm && onClose && (
          <button
            onClick={onClose}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl text-[15px] font-bold transition hover:bg-opacity-80 active:scale-95 disabled:opacity-50"
            style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text)' }}
          >
            {t.confirmCancel ?? '닫기'}
          </button>
        )}

        {showConfirm ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowConfirm(false)}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-[15px] font-bold transition hover:bg-opacity-80 active:scale-95"
              style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text)' }}
            >
              {t.confirmCancel ?? '취소'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-[15px] font-bold transition hover:scale-105 active:scale-95 shadow-lg flex items-center gap-2"
              style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
            >
              {saving ? (t.saving ?? '저장 중…') : '✅ 저장 확정'}
            </button>
          </div>
        ) : (
          <button
            onClick={handleSaveClick}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl text-[15px] font-bold transition hover:scale-105 hover:shadow-xl active:scale-95 shadow-md flex items-center gap-2"
            style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
          >
            <span>💾</span>
            {saving ? (t.saving ?? '저장 중…') : (t.save ?? '변경내용 저장')}
          </button>
        )}
      </div>

      {/* 변경 내역 팝업 */}
      {showConfirm && (
        <div className="absolute inset-x-0 bottom-[72px] px-6 z-50 animate-slide-up pointer-events-none">
          <div className="glass-card p-4 rounded-2xl border shadow-2xl w-full max-w-[420px] ml-auto pointer-events-auto"
               style={{ background: 'var(--aurora-surface-2)', borderColor: 'var(--aurora-primary)', backdropFilter: 'blur(12px)' }}>
            <h3 className="text-[15px] font-extrabold mb-3" style={{ color: 'var(--aurora-primary)' }}>
              ⚠️ {t.confirmTitle ?? '변경 사항 확인'}
            </h3>
            <div className="max-h-[45vh] overflow-y-auto space-y-1.5 p-2.5 rounded-xl shadow-inner scrollbar-hide" style={{ background: 'var(--aurora-surface-1)' }}>
              {getChangedFields().map(({ field, from, to }) => (
                <div key={field} className="flex flex-col gap-0.5 p-1.5 rounded-lg" style={{ background: 'var(--aurora-surface-3)' }}>
                  <span className="font-extrabold text-[11px] mb-0.5" style={{ color: 'var(--aurora-text)' }}>
                    {FIELD_LABELS[field] ?? t[`field${field.charAt(0).toUpperCase()}${field.slice(1)}`] ?? field}
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-2 text-[15px]">
                    <div className="flex-1 text-rose-400 line-through break-words whitespace-pre-wrap opacity-80 pl-1 border-l-2 border-rose-400/30">
                      {from === null || from === undefined || from === '' ? '(없음)' : String(from)}
                    </div>
                    <div className="hidden sm:block text-[10px] opacity-40 self-center">➔</div>
                    <div className="flex-1 font-bold text-emerald-400 break-words whitespace-pre-wrap pl-1 border-l-2 border-emerald-400/50">
                      {to === null || to === undefined || to === '' ? '(없음)' : String(to)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 조교 검색 모달 */}
      {showConsultantModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center"
          style={{ background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)' }}
          onClick={() => {
            setShowConsultantModal(false)
            setConsultantSearchTerm('')
          }}
        >
          <div
            className="glass-card p-6 rounded-2xl border shadow-2xl w-full max-w-2xl mx-4"
            style={{ background: 'var(--aurora-surface-1)', borderColor: 'var(--aurora-primary)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b pb-3" style={{ borderColor: 'var(--aurora-border)' }}>
              <h3 className="text-lg font-bold" style={{ color: 'var(--aurora-primary)' }}>
                🔍 담당조교 검색 및 선택
              </h3>
              <button
                onClick={() => {
                  setShowConsultantModal(false)
                  setConsultantSearchTerm('')
                }}
                className="text-xl w-8 h-8 rounded-full font-bold hover:bg-opacity-50 transition-colors"
                style={{ background: 'var(--aurora-surface-3)', color: 'var(--aurora-text)' }}
              >
                ✕
              </button>
            </div>

            {/* 검색 입력 */}
            <div className="mb-4">
              <label htmlFor="consultant-search" className="sr-only">담당조교 검색</label>
              <input
                id="consultant-search"
                type="text"
                placeholder="조교 이름 또는 이메일로 검색..."
                className="w-full px-4 py-3 rounded-lg text-[15px] focus:outline-none focus-visible:ring-2"
                style={{
                  background: 'var(--aurora-surface-3)',
                  border: '1px solid var(--aurora-border-strong)',
                  color: 'var(--aurora-text)',
                  '--tw-ring-color': 'var(--aurora-primary)',
                } as any}
                value={consultantSearchTerm}
                onChange={(e) => setConsultantSearchTerm(e.target.value)}
                autoFocus
                aria-label="담당조교 검색"
              />
            </div>

            {/* 조교 목록 */}
            <div className="max-h-[400px] overflow-y-auto space-y-2">
              {filteredConsultants.length > 0 ? (
                filteredConsultants.map((consultant) => (
                  <button
                    key={consultant.id}
                    onClick={() => handleConsultantChange(consultant.id)}
                    className="w-full p-3 rounded-lg text-left transition hover:scale-[1.02] active:scale-[0.98]"
                    style={{
                      background: selectedConsultantId === consultant.id ? 'var(--aurora-primary-glow)' : 'var(--aurora-surface-3)',
                      border: selectedConsultantId === consultant.id ? '2px solid var(--aurora-primary)' : '1px solid var(--aurora-border)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[15px]" style={{ color: selectedConsultantId === consultant.id ? 'var(--aurora-primary)' : 'var(--aurora-text)' }}>
                          {consultant.name}
                        </div>
                        <div className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>
                          {consultant.email}
                        </div>
                      </div>
                      {selectedConsultantId === consultant.id && (
                        <span className="text-xl">✓</span>
                      )}
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-center py-8 text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>
                  {consultantSearchTerm ? '검색 결과가 없습니다.' : '조교 목록이 없습니다.'}
                </div>
              )}
            </div>

            {/* 하단 버튼 */}
            <div className="mt-4 pt-3 border-t flex justify-end" style={{ borderColor: 'var(--aurora-border)' }}>
              <button
                onClick={() => {
                  setShowConsultantModal(false)
                  setConsultantSearchTerm('')
                }}
                className="px-6 py-2 rounded-lg text-[15px] font-bold transition-colors"
                style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text)' }}
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

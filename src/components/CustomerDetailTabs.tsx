'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import ConsultationTab from './tabs/ConsultationTab'
import PreparationTab from './tabs/PreparationTab'
import NotesTab from './tabs/NotesTab'
import SettingsTab from './tabs/SettingsTab'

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

const MEMBERSHIP_OPTIONS = ['', 'FIRST_PAYMENT', 'ACTIVE', 'EXPIRED']
const MEMBERSHIP_MAP: Record<string, string> = { FIRST_PAYMENT: '첫 결제', ACTIVE: '유지 중', EXPIRED: '만료/환불' }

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
    const digits = value.replace(/\D/g, '').slice(0, 11)
    if (digits.length <= 3) return digits
    if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`
    return `${digits.slice(0, 3)}-${digits.slice(3, digits.length - 4)}-${digits.slice(digits.length - 4)}`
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
      // 저장 성공 후 스냅샷을 현재 form 값으로 갱신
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
          {tabs.map((tab, i) => {
            const isActive = activeTab === i
            return (
              <button
                key={i}
                role="tab"
                aria-selected={isActive}
                aria-controls={`tabpanel-${i}`}
                id={`tab-${i}`}
                onClick={() => setActiveTab(i)}
                className="px-4 py-3 text-[15px] font-bold whitespace-nowrap transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset rounded-t-lg mx-1"
                style={{
                  color: isActive ? tab.color : 'var(--aurora-text-muted)',
                  borderTop: isActive ? `1px solid var(--aurora-border)` : '1px solid transparent',
                  borderLeft: isActive ? `1px solid var(--aurora-border)` : '1px solid transparent',
                  borderRight: isActive ? `1px solid var(--aurora-border)` : '1px solid transparent',
                  borderBottom: 'none',
                  background: isActive ? 'var(--aurora-surface-2)' : 'var(--aurora-surface-3)',
                  cursor: 'pointer',
                  '--tw-ring-color': 'var(--aurora-primary)',
                } as any}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'var(--aurora-surface-4)'
                    e.currentTarget.style.color = tab.color
                    e.currentTarget.style.transform = 'translateY(-1px)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'var(--aurora-surface-3)'
                    e.currentTarget.style.color = 'var(--aurora-text-muted)'
                    e.currentTarget.style.transform = ''
                  }
                }}
              >
                <span className="flex items-center gap-1.5">
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 스크롤 가능한 본문 영역 */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {/* 탭 0: 고객 상담 정보 */}
        <div className="p-5 border rounded-xl shadow-sm"
             style={{ background: 'var(--aurora-surface-2)', borderColor: 'var(--aurora-border)', display: activeTab === 0 ? 'block' : 'none' }}
             role="tabpanel" id="tabpanel-0" aria-labelledby="tab-0">
          <ConsultationTab
            form={form}
            set={set}
            isAdmin={isAdmin}
            t={t}
            inputCls={inputCls}
            inputStyle={inputStyle}
            readonlyStyle={readonlyStyle}
            labelCls={labelCls}
            labelStyle={labelStyle}
            selectPlaceholder={selectPlaceholder}
            newConsultMemo={newConsultMemo}
            setNewConsultMemo={setNewConsultMemo}
            memoHistory={memoHistory}
            showMemoHistory={showMemoHistory}
            setShowMemoHistory={setShowMemoHistory}
          />
        </div>

        {/* 탭 1: 준비사항 */}
        <div className="p-5 border rounded-xl shadow-sm"
             style={{ background: 'var(--aurora-surface-2)', borderColor: 'var(--aurora-border)', display: activeTab === 1 ? 'block' : 'none' }}
             role="tabpanel" id="tabpanel-1" aria-labelledby="tab-1">
          <PreparationTab
            form={form}
            set={set}
            isAdmin={isAdmin}
            t={t}
            inputCls={inputCls}
            inputStyle={inputStyle}
            readonlyStyle={readonlyStyle}
            labelCls={labelCls}
            labelStyle={labelStyle}
            selectPlaceholder={selectPlaceholder}
          />
        </div>

        {/* 탭 2: 특이사항 */}
        <div className="p-5 border rounded-xl shadow-sm"
             style={{ background: 'var(--aurora-surface-2)', borderColor: 'var(--aurora-border)', display: activeTab === 2 ? 'block' : 'none' }}
             role="tabpanel" id="tabpanel-2" aria-labelledby="tab-2">
          <NotesTab
            form={form}
            set={set}
            isAdmin={isAdmin}
            t={t}
            inputCls={inputCls}
            inputStyle={inputStyle}
            labelCls={labelCls}
          />
        </div>

        {/* 탭 3: 비고 */}
        <div className="p-5 border rounded-xl shadow-sm"
             style={{ background: 'var(--aurora-surface-2)', borderColor: 'var(--aurora-border)', display: activeTab === 3 ? 'block' : 'none' }}
             role="tabpanel" id="tabpanel-3" aria-labelledby="tab-3">
          <SettingsTab
            form={form}
            set={set}
            customer={customer}
            isAdmin={isAdmin}
            t={t}
            inputCls={inputCls}
            inputStyle={inputStyle}
            readonlyStyle={readonlyStyle}
            labelCls={labelCls}
            labelStyle={labelStyle}
            saving={saving}
            consultants={consultants}
            selectedConsultantId={selectedConsultantId}
            handleConsultantChange={handleConsultantChange}
            showConsultantModal={showConsultantModal}
            setShowConsultantModal={setShowConsultantModal}
            consultantSearchTerm={consultantSearchTerm}
            setConsultantSearchTerm={setConsultantSearchTerm}
            filteredConsultants={filteredConsultants}
          />
        </div>
      </div>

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
    </div>
  )
}

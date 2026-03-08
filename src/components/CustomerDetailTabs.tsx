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

export default function CustomerDetailTabs({ customer, customerId, isAdmin, logs, t }: Props) {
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

  // 변경된 필드 감지
  function getChangedFields(): { field: string; from: any; to: any }[] {
    const changes: { field: string; from: any; to: any }[] = []
    for (const key of Object.keys(form)) {
      if (key.startsWith('_')) continue
      const oldVal = customer[key]
      const newVal = form[key]
      // Date 비교 정규화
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
    await fetch(`/api/customers/${customerId}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: logContent.trim(), logType }),
    })
    setLogSaving(false)
    setLogContent('')
    router.refresh()
  }

  const tabs = [
    { label: t.tabBasic ?? '기본 정보', icon: '📋', active: 'border-blue-500 text-blue-700 bg-blue-50/60', hover: 'hover:bg-blue-50/40' },
    { label: t.tabConsultation ?? '고객 상담 정보', icon: '📞', active: 'border-emerald-500 text-emerald-700 bg-emerald-50/60', hover: 'hover:bg-emerald-50/40' },
    { label: t.tabPreparation ?? '준비사항', icon: '✅', active: 'border-amber-500 text-amber-700 bg-amber-50/60', hover: 'hover:bg-amber-50/40' },
    { label: t.tabSpecial ?? '특이사항', icon: '💬', active: 'border-rose-500 text-rose-700 bg-rose-50/60', hover: 'hover:bg-rose-50/40' },
    { label: t.tabNote ?? '비고', icon: '⚙️', active: 'border-slate-500 text-slate-700 bg-slate-50/60', hover: 'hover:bg-slate-50/40' },
    { label: t.tabHistory ?? '상담 이력', icon: '📋', active: 'border-violet-500 text-violet-700 bg-violet-50/60', hover: 'hover:bg-violet-50/40' },
  ]

  const inputCls = 'border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 w-full focus:outline-none focus:ring-2 focus:ring-blue-500'
  const readonlyCls = 'bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 text-sm w-full cursor-not-allowed text-gray-600 font-medium'
  const labelCls = 'block text-xs font-semibold text-gray-500 mb-1'
  const selectCls = 'border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 w-full focus:outline-none focus:ring-2 focus:ring-blue-500'
  const textareaCls = 'border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 w-full focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px]'

  const LOG_TYPE_COLORS: Record<string, string> = {
    '통화성공': 'bg-green-100 text-green-700',
    '부재': 'bg-red-100 text-red-600',
    '거절': 'bg-red-200 text-red-800',
    '재통화': 'bg-blue-100 text-blue-700',
    '메모': 'bg-gray-100 text-gray-600',
    '기타': 'bg-gray-100 text-gray-600',
  }

  const selectPlaceholder = t.selectPlaceholder ?? '선택'

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* 탭 헤더 */}
      <div role="tablist" className="flex border-b border-gray-200 overflow-x-auto">
        {tabs.map((tab, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={activeTab === i}
            aria-controls={`tabpanel-${i}`}
            id={`tab-${i}`}
            onClick={() => setActiveTab(i)}
            className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 ${
              activeTab === i
                ? `border-b-2 ${tab.active}`
                : `text-gray-500 hover:text-gray-900 ${tab.hover}`
            }`}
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
              <label className={labelCls}>{t.fieldCustomerId ?? '고객ID'}</label>
              <input className={readonlyCls} value={customer.id?.slice(-8) ?? ''} readOnly />
            </div>
            <div>
              <label className={labelCls}>{t.fieldConsultant ?? '담당조교'}</label>
              <input className={readonlyCls} value={customer._consultantName ?? '-'} readOnly />
            </div>
            <div>
              <label className={labelCls}>{t.fieldVersion ?? '버전'}</label>
              <input className={isAdmin ? inputCls : readonlyCls} value={form.version ?? ''} readOnly={!isAdmin} onChange={(e) => set('version', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldName ?? '고객명'}</label>
              <input className={isAdmin ? inputCls : readonlyCls} value={form.name ?? ''} readOnly={!isAdmin} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldPhone ?? '연락처'}</label>
              <input className={isAdmin ? inputCls : readonlyCls} value={form.phone ?? ''} readOnly={!isAdmin} onChange={(e) => set('phone', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldSeminarPaid ?? '세미나결제'}</label>
              <label className="flex items-center gap-2 mt-1">
                <input
                  type="checkbox"
                  checked={form.seminarPaid ?? false}
                  disabled={!isAdmin}
                  onChange={(e) => set('seminarPaid', e.target.checked)}
                  className="w-5 h-5 rounded"
                />
                <span className="text-sm font-medium">
                  {form.seminarPaid ? (t.fieldPaid ?? '결제완료') : (t.fieldUnpaid ?? '미결제')}
                </span>
              </label>
            </div>
            {/* 멤버십 정보 (관리자 전용) */}
            <div>
              <label className={labelCls}>
                {t.fieldMembershipStatus ?? '멤버십 상태'} {!isAdmin && (t.adminOnlyField ?? '(관리자 전용)')}
              </label>
              <select
                className={isAdmin ? selectCls : readonlyCls}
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
              <label className={labelCls}>
                {t.fieldMembershipStartDate ?? '멤버십 시작일'} {!isAdmin && (t.adminOnlyField ?? '(관리자 전용)')}
              </label>
              <input
                type="date"
                className={isAdmin ? inputCls : readonlyCls}
                value={form.membershipStartDate ? new Date(form.membershipStartDate).toISOString().split('T')[0] : ''}
                readOnly={!isAdmin}
                onChange={(e) => set('membershipStartDate', e.target.value || null)}
              />
            </div>
            <div>
              <label className={labelCls}>
                {t.fieldMembershipExpireDate ?? '멤버십 만료일'} {!isAdmin && (t.adminOnlyField ?? '(관리자 전용)')}
              </label>
              <input
                type="date"
                className={isAdmin ? inputCls : readonlyCls}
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
              <label className={labelCls}>{t.fieldCallStatus ?? '통화상태'}</label>
              <select className={selectCls} value={form.callStatus ?? ''} onChange={(e) => set('callStatus', e.target.value || null)}>
                {CALL_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>{t.fieldSeminarDate ?? '세미나 희망일'}</label>
              <input type="date" className={inputCls} value={form.seminarDate ? new Date(form.seminarDate).toISOString().split('T')[0] : ''} onChange={(e) => set('seminarDate', e.target.value || null)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldTradingItem ?? '거래종목'}</label>
              <CheckboxGroup
                options={TRADING_CHECKBOX}
                value={form.tradingItem ?? ''}
                onChange={(v) => set('tradingItem', v || null)}
                hasOther
                otherLabel={t.otherLabel ?? '기타'}
              />
            </div>
            <div>
              <label className={labelCls}>{t.fieldFuturesExperience ?? '선물경험'}</label>
              <select className={selectCls} value={form.futuresExperience ?? ''} onChange={(e) => set('futuresExperience', e.target.value || null)}>
                {EXP_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>{t.fieldSeed ?? '시드'}</label>
              <select className={selectCls} value={form.seed ?? ''} onChange={(e) => set('seed', e.target.value || null)}>
                {SEED_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>{t.fieldInvestmentStyle ?? '투자성향'}</label>
              <select className={selectCls} value={form.investmentStyle ?? ''} onChange={(e) => set('investmentStyle', e.target.value || null)}>
                {STYLE_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>{t.fieldCurrentConcern ?? '현재 고민'}</label>
              <textarea className={textareaCls} value={form.currentConcern ?? ''} onChange={(e) => set('currentConcern', e.target.value)} rows={2} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldInvestmentIndicator ?? '투자지표'}</label>
              <CheckboxGroup
                options={INDICATOR_CHECKBOX}
                value={form.investmentIndicator ?? ''}
                onChange={(v) => set('investmentIndicator', v || null)}
                hasOther
                otherLabel={t.otherLabel ?? '기타'}
              />
            </div>
            <div>
              <label className={labelCls}>{t.fieldAge ?? '나이'}</label>
              <input type="number" className={inputCls} value={form.age ?? ''} onChange={(e) => set('age', e.target.value ? parseInt(e.target.value) : null)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldConsultAvailDate ?? '상담가능일정'}</label>
              <input className={inputCls} value={form.consultAvailDate ?? ''} onChange={(e) => set('consultAvailDate', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldConsultAvailTime ?? '상담가능시간'}</label>
              <input className={inputCls} value={form.consultAvailTime ?? ''} onChange={(e) => set('consultAvailTime', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldConsultAvailSlot ?? '상담가능 시간대'}</label>
              <input className={inputCls} value={form.consultAvailSlot ?? ''} onChange={(e) => set('consultAvailSlot', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>{t.fieldAcquisitionChannel ?? '유입경로'}</label>
              <input className={inputCls} value={form.acquisitionChannel ?? ''} onChange={(e) => set('acquisitionChannel', e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>{t.fieldConsultNote ?? '상담 관련 비고'}</label>
              <textarea className={textareaCls} value={form.consultNote ?? ''} onChange={(e) => set('consultNote', e.target.value)} rows={2} />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>{t.fieldConsultMemo ?? '상담 메모'}</label>
              <textarea className={`${textareaCls} bg-yellow-50`} value={form.consultMemo ?? ''} onChange={(e) => set('consultMemo', e.target.value)} rows={4} />
            </div>
          </div>
        )}

        {/* 탭 2: 준비사항 */}
        {activeTab === 2 && (
          <div className="space-y-4">
            <div className="bg-gray-50 border rounded-lg p-4 flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={form.attendanceConfirmed ?? false}
                onClick={() => set('attendanceConfirmed', !(form.attendanceConfirmed ?? false))}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
                  form.attendanceConfirmed ? 'bg-indigo-600' : 'bg-rose-400'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    form.attendanceConfirmed ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className={`text-base font-bold ${form.attendanceConfirmed ? 'text-indigo-600' : 'text-rose-600'}`}>
                {t.fieldAttendanceConfirmed ?? '참석 재확인 (세미나 안내 완료)'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>{t.fieldExchangeEmail ?? '거래소 이메일'}</label>
                <input className={inputCls} value={form.exchangeEmail ?? ''} onChange={(e) => set('exchangeEmail', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>{t.fieldLinkcellId ?? '링크셀 아이디'}</label>
                <input className={inputCls} value={form.linkcellId ?? ''} onChange={(e) => set('linkcellId', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>{t.fieldDiscordNickname ?? '디스코드 닉네임'}</label>
                <input className={inputCls} value={form.discordNickname ?? ''} onChange={(e) => set('discordNickname', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>{t.fieldCafeNickname ?? '카페 닉네임'}</label>
                <input className={inputCls} value={form.cafeNickname ?? ''} onChange={(e) => set('cafeNickname', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* 탭 3: 특이사항 */}
        {activeTab === 3 && (
          <div className="space-y-4">
            <div>
              <label className={`${labelCls} text-blue-600`}>
                📢 {t.fieldAdminMemoLabel ?? '관리자 메모'} {!isAdmin && (t.adminOnlyField ?? '(관리자 전용)')}
              </label>
              <textarea
                className={`${isAdmin ? textareaCls : readonlyCls} ${isAdmin ? 'bg-blue-50 border-blue-200' : ''} min-h-[80px]`}
                value={form.adminMemo ?? ''}
                readOnly={!isAdmin}
                onChange={(e) => set('adminMemo', e.target.value)}
                rows={4}
              />
            </div>
            <div>
              <label className={`${labelCls} text-green-600`}>🙋‍♂️ {t.fieldSuggestion ?? '조교단 건의'}</label>
              <textarea
                className={`${textareaCls} bg-green-50 border-green-200`}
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
            {!isAdmin && <p className="text-sm text-red-500 font-medium">{t.adminOnly ?? '관리자 전용 항목입니다.'}</p>}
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
                  <label className={labelCls}>{label}</label>
                  <select className={isAdmin ? selectCls : readonlyCls} value={(form as any)[field] ?? 'NO'} disabled={!isAdmin} onChange={(e) => set(field, e.target.value)}>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              <div>
                <label className={labelCls}>{t.fieldMarketingConsent ?? '마케팅동의'}</label>
                <input className={isAdmin ? inputCls : readonlyCls} value={form.marketingConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('marketingConsent', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>{t.fieldUtmSource ?? 'UTM 소스'}</label>
                <input className={isAdmin ? inputCls : readonlyCls} value={form.utmSource ?? ''} readOnly={!isAdmin} onChange={(e) => set('utmSource', e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>{t.fieldNote ?? '참고사항'}</label>
                <input className={inputCls} value={form.note ?? ''} onChange={(e) => set('note', e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>{t.fieldRemarks ?? '비고'}</label>
                <input className={inputCls} value={form.remarks ?? ''} onChange={(e) => set('remarks', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>{t.fieldEmail ?? '이메일'}</label>
                <input className={isAdmin ? inputCls : readonlyCls} value={form.email ?? ''} readOnly={!isAdmin} onChange={(e) => set('email', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* 탭 5: 상담 이력 */}
        {activeTab === 5 && (
          <div>
            <div className="flex gap-2 mb-4">
              <select className={`${selectCls} w-auto`} value={logType} onChange={(e) => setLogType(e.target.value)} aria-label={t.logTypeLabel ?? '이력 유형'}>
                {LOG_TYPES.map((lt) => <option key={lt} value={lt}>{lt}</option>)}
              </select>
              <input
                className={`${inputCls} flex-1`}
                aria-label={t.logPlaceholder ?? '이력 내용 입력'}
                placeholder={t.logPlaceholder ?? '이력 내용을 입력하세요…'}
                value={logContent}
                onChange={(e) => setLogContent(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddLog()}
              />
              <button
                onClick={handleAddLog}
                disabled={logSaving}
                className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap font-medium"
              >
                {logSaving ? (t.logSaving ?? '저장…') : (t.logAdd ?? '+ 추가')}
              </button>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {logs.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  {t.noHistory ?? '상담 이력이 없습니다.'}<br />{t.noHistoryHint ?? '위에서 새 이력을 추가해 보세요.'}
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="border rounded-lg p-3 bg-gray-50">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        {log.logType && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${LOG_TYPE_COLORS[log.logType] ?? 'bg-gray-100 text-gray-600'}`}>
                            {log.logType}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-400">
                        {new Date(log.createdAt).toLocaleString('ko-KR')} | {log.author?.name}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{log.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 저장 버튼 (이력 탭 제외) */}
        {activeTab !== 5 && (
          <div className="mt-6 flex items-center gap-3 pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveClick}
              disabled={saving}
              className="bg-blue-600 text-white text-sm px-6 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-bold"
            >
              {saving ? (t.saving ?? '저장 중…') : (t.save ?? '💾 변경내용 저장')}
            </button>
            <span className="text-sm text-gray-600" aria-live="polite">{saveMsg}</span>
          </div>
        )}
      </div>

      {/* 변경 확인 다이얼로그 */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          style={{ overscrollBehavior: 'contain' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowConfirm(false) }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 p-6">
            <h3 id="confirm-dialog-title" className="text-base font-bold text-gray-900 mb-4">
              {t.confirmTitle ?? '변경 사항 확인'}
            </h3>
            <p className="text-sm text-gray-500 mb-3">
              {t.confirmDesc ?? '아래 항목이 변경됩니다. 저장하시겠습니까?'}
            </p>
            <div className="max-h-64 overflow-y-auto space-y-2 mb-4">
              {getChangedFields().map(({ field, from, to }) => (
                <div key={field} className="bg-gray-50 rounded-lg p-3 flex items-center gap-2 text-sm">
                  <span className="text-gray-500 font-medium min-w-[100px]">
                    {t[`field${field.charAt(0).toUpperCase()}${field.slice(1)}`] ?? field}
                  </span>
                  <span className="text-red-500 line-through truncate max-w-[120px]">
                    {from === null || from === undefined || from === '' ? '(없음)' :
                     from === true ? 'YES' : from === false ? 'NO' : String(from)}
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="text-green-600 font-medium truncate max-w-[120px]">
                    {to === null || to === undefined || to === '' ? '(없음)' :
                     to === true ? 'YES' : to === false ? 'NO' : String(to)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 rounded-lg"
              >
                {t.confirmSave ?? '저장'}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium py-2.5 rounded-lg"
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

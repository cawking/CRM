'use client'

import React from 'react'
import CheckboxGroup from '@/components/CheckboxGroup'

const hoverProps = {
  style: { padding: '6px 8px', borderRadius: '8px', transition: 'background-color 0.15s, box-shadow 0.15s', cursor: 'pointer' } as React.CSSProperties,
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.backgroundColor = 'rgba(129,140,248,0.12)'
    e.currentTarget.style.boxShadow = 'inset 0 0 0 1px rgba(129,140,248,0.25)'
  },
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.backgroundColor = ''
    e.currentTarget.style.boxShadow = ''
  },
}

const CALL_OPTIONS = ['', '성공(3분 이상)', '부재', '거절', '재통화', 'DCA/결번', '세미나결제', '세미나 안내 문자 발송']
const TRADING_CHECKBOX = ['국내주식', '해외주식', '암호화폐', '해외선물', 'ETF/외환', '주식/현물']
const INDICATOR_CHECKBOX = ['엘리어트파동', 'RSI', 'MACD', '볼린저밴드', '이동평균선']
const STYLE_CHECKBOX = ['공격투자형', '중립투자형', '안정추구형', '데이트레이더', '스윙트레이더', '주식/장투']
const EXP_OPTIONS = ['', '있음', '없음']
const SEED_OPTIONS = ['', 'A(3천 이상)', 'B(1천 이상)', 'C(1천 이하)']
const CONSULT_DATE_OPTIONS = ['', '평일', '주말']
const CONSULT_TIME_OPTIONS = ['', '오전 10~12시', '오전 12~3시', '오후 3~7시', '기타 원하는 시간대']

type MemoHistoryItem = {
  id: string
  content: string
  createdAt: string
  author?: { id: string; name: string; role: string }
}

type ConsultationTabProps = {
  form: Record<string, any>
  set: (field: string, value: any) => void
  isAdmin: boolean
  t: Record<string, string>
  inputCls: string
  inputStyle: any
  readonlyStyle: any
  labelCls: string
  labelStyle: any
  selectPlaceholder: string
  newConsultMemo: string
  setNewConsultMemo: (v: string) => void
  memoHistory: MemoHistoryItem[]
  showMemoHistory: boolean
  setShowMemoHistory: (v: boolean | ((prev: boolean) => boolean)) => void
}

export default function ConsultationTab({
  form,
  set,
  isAdmin,
  t,
  inputCls,
  inputStyle,
  readonlyStyle,
  labelCls,
  labelStyle,
  selectPlaceholder,
  newConsultMemo,
  setNewConsultMemo,
  memoHistory,
  showMemoHistory,
  setShowMemoHistory,
}: ConsultationTabProps) {
  return (
    <div className="space-y-4">
      {/* 상담 일정 / 시간 */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-12 mb-1">
          <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-primary)', color: '#fff' }}>
            ⏰ 상담 가능 일정/시간 (V2)
          </span>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldConsultAvailDate ?? '상담가능일정'}</label>
          <select className={inputCls} style={inputStyle} value={form.consultAvailDate ?? ''} onChange={(e) => set('consultAvailDate', e.target.value || null)}>
            {CONSULT_DATE_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
          </select>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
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
        <div className="md:col-span-4" {...hoverProps}>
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

        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldCallStatus ?? '통화상태'}</label>
          <select className={inputCls} style={inputStyle} value={form.callStatus ?? ''} onChange={(e) => set('callStatus', e.target.value || null)}>
            {CALL_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
          </select>
        </div>
        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={{ color: 'var(--aurora-rose)' }}>{t.fieldSeminarDate ?? '세미나 참석일'}</label>
          <input type="date" className={inputCls} style={inputStyle} value={form.seminarDate ? new Date(form.seminarDate).toISOString().split('T')[0] : ''} onChange={(e) => set('seminarDate', e.target.value || null)} />
        </div>
        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldAge ?? '나이'}</label>
          <input type="text" className={inputCls} style={inputStyle} value={form.age ?? ''} placeholder="예: 35" onChange={(e) => set('age', e.target.value ? parseInt(e.target.value) : null)} />
        </div>
        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={{ color: 'var(--aurora-primary)' }}>{t.fieldNote ?? '참고사항 (V1 문의내용 등)'}</label>
          <input type="text" className={inputCls} style={inputStyle} value={form.note ?? ''} onChange={(e) => set('note', e.target.value)} placeholder="고객 참고사항" />
        </div>
        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={{ color: 'var(--aurora-emerald)' }}>{t.fieldMembershipStartDate ?? '멤버십 가입일'}</label>
          <input type="date" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.membershipStartDate ? new Date(form.membershipStartDate).toISOString().split('T')[0] : ''} readOnly={!isAdmin} onChange={(e) => set('membershipStartDate', e.target.value || null)} />
        </div>

        <div className="md:col-span-12 mt-2 mb-1"><hr style={{ borderTop: '2px dashed var(--aurora-border)' }} /></div>

        <div className="md:col-span-12 mb-1">
          <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-amber)', color: '#fff' }}>
            트레이딩 성향
          </span>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldSeed ?? '시드'}</label>
          <select className={inputCls} style={inputStyle} value={form.seed ?? ''} onChange={(e) => set('seed', e.target.value || null)}>
            {SEED_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
          </select>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldFuturesExperience ?? '선물경험 (V1)'}</label>
          <select className={inputCls} style={inputStyle} value={form.futuresExperience ?? ''} onChange={(e) => set('futuresExperience', e.target.value || null)}>
            {EXP_OPTIONS.map((o) => <option key={o} value={o}>{o || selectPlaceholder}</option>)}
          </select>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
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
              onClick={() => setShowMemoHistory((v: boolean) => !v)}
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
  )
}

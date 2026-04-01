'use client'

import React from 'react'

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

type SettingsTabProps = {
  form: Record<string, any>
  set: (field: string, value: any) => void
  customer: Record<string, any>
  isAdmin: boolean
  t: Record<string, string>
  inputCls: string
  inputStyle: any
  readonlyStyle: any
  labelCls: string
  labelStyle: any
  saving: boolean
  consultants: Array<{ id: string; name: string; email: string }>
  selectedConsultantId: string
  handleConsultantChange: (id: string) => void
  showConsultantModal: boolean
  setShowConsultantModal: (v: boolean) => void
  consultantSearchTerm: string
  setConsultantSearchTerm: (v: string) => void
  filteredConsultants: Array<{ id: string; name: string; email: string }>
}

export default function SettingsTab({
  form,
  set,
  customer,
  isAdmin,
  t,
  inputCls,
  inputStyle,
  readonlyStyle,
  labelCls,
  labelStyle,
  saving,
  consultants,
  selectedConsultantId,
  handleConsultantChange,
  showConsultantModal,
  setShowConsultantModal,
  consultantSearchTerm,
  setConsultantSearchTerm,
  filteredConsultants,
}: SettingsTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-12 mb-1">
          <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text)' }}>
            기타 시스템 정보
          </span>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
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
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldUtmSource ?? 'UTM 소스'}</label>
          <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.utmSource ?? ''} readOnly={!isAdmin} onChange={(e) => set('utmSource', e.target.value)} />
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldAcquisitionChannel ?? '유입경로'}</label>
          <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.acquisitionChannel ?? ''} readOnly={!isAdmin} onChange={(e) => set('acquisitionChannel', e.target.value)} />
        </div>

        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldMarketingConsent ?? '마케팅동의'}</label>
          <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.marketingConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('marketingConsent', e.target.value)} />
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldTermsConsent ?? '이용약관동의'}</label>
          <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.termsConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('termsConsent', e.target.value)} />
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldPrivacyConsent ?? '개인정보동의'}</label>
          <input type="text" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.privacyConsent ?? ''} readOnly={!isAdmin} onChange={(e) => set('privacyConsent', e.target.value)} />
        </div>

        <div className="md:col-span-12" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldRemarks ?? '비고'}</label>
          <input type="text" className={inputCls} style={inputStyle} value={form.remarks ?? ''} onChange={(e) => set('remarks', e.target.value)} />
        </div>
        <div className="md:col-span-12" {...hoverProps}>
          <label htmlFor="cd-email" className={labelCls} style={labelStyle}>{t.fieldEmail ?? '이메일'}</label>
          <input id="cd-email" type="email" className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.email ?? ''} readOnly={!isAdmin} onChange={(e) => set('email', e.target.value)} />
        </div>
      </div>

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

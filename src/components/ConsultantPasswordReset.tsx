'use client'

import React from 'react'

type ConsultantPasswordResetProps = {
  // 비밀번호 초기화
  showPwReset: boolean
  newPassword: string
  defaultPassword: string
  onNewPasswordChange: (value: string) => void
  onPwResetConfirm: () => void
  onPwResetCancel: () => void
  // 비밀번호 변경
  showPwChange: boolean
  changePw: string
  onChangePwChange: (value: string) => void
  onPwChangeConfirm: () => void
  onPwChangeCancel: () => void
  // 공통
  saving: boolean
  inputStyle: React.CSSProperties
}

function ConsultantPasswordReset({
  showPwReset,
  newPassword,
  defaultPassword,
  onNewPasswordChange,
  onPwResetConfirm,
  onPwResetCancel,
  showPwChange,
  changePw,
  onChangePwChange,
  onPwChangeConfirm,
  onPwChangeCancel,
  saving,
  inputStyle,
}: ConsultantPasswordResetProps) {
  return (
    <>
      {/* 비밀번호 초기화 폼 */}
      {showPwReset && (
        <div className="mt-2 p-3 rounded-lg space-y-2"
          style={{ background: 'var(--aurora-amber-glow)', border: '1px solid rgba(251,191,36,0.2)' }}>
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-amber)' }}>비밀번호 초기화</p>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
              style={{ background: 'rgba(251,191,36,0.2)', color: 'var(--aurora-amber)' }}>
              초기PW: {defaultPassword}
            </span>
          </div>
          <input
            type="text"
            name="reset-password"
            autoComplete="new-password"
            spellCheck={false}
            aria-label="초기화 비밀번호"
            value={newPassword}
            onChange={(e) => onNewPasswordChange(e.target.value)}
            placeholder="초기 비밀번호"
            minLength={8}
            readOnly
            className="w-full rounded-lg px-3 py-1.5 text-[15px] focus:outline-none"
            style={{ ...inputStyle, background: 'var(--aurora-surface-4)', cursor: 'not-allowed' }}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onPwResetConfirm}
              disabled={saving || newPassword.length < 8}
              className="text-[15px] px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-amber)', color: '#000' }}
            >
              초기화 확정
            </button>
            <button
              type="button"
              onClick={onPwResetCancel}
              className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* 비밀번호 변경 폼 */}
      {showPwChange && (
        <div className="mt-2 p-3 rounded-lg space-y-2"
          style={{ background: 'rgba(129,140,248,0.08)', border: '1px solid rgba(129,140,248,0.2)' }}>
          <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-primary-light)' }}>새 비밀번호 설정</p>
          <input
            type="password"
            name="change-password"
            autoComplete="new-password"
            spellCheck={false}
            aria-label="새 비밀번호"
            value={changePw}
            onChange={(e) => onChangePwChange(e.target.value)}
            placeholder="새 비밀번호 (8자 이상)"
            minLength={8}
            className="w-full rounded-lg px-3 py-1.5 text-[15px] focus:outline-none focus-visible:ring-2"
            style={inputStyle}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onPwChangeConfirm}
              disabled={saving || changePw.length < 8}
              className="text-[15px] px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-primary)', color: '#fff' }}
            >
              변경 확정
            </button>
            <button
              type="button"
              onClick={onPwChangeCancel}
              className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
            >
              취소
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default React.memo(ConsultantPasswordReset)

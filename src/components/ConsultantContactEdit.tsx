'use client'

import React from 'react'

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length > 7) return `${digits.slice(0, 3)}-${digits.slice(3, digits.length - 4)}-${digits.slice(digits.length - 4)}`
  if (digits.length > 3) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return digits
}

type Props = {
  phone: string
  bankName: string
  bankAccount: string
  isEditingPhone: boolean
  isEditingBank: boolean
  phoneInput: string
  bankNameInput: string
  bankAccountInput: string
  saving: boolean
  inputStyle: React.CSSProperties
  onDispatch: (action: { type: string; value?: string }) => void
  onSavePhone: () => void
  onSaveBank: () => void
  onPhoneKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onBankKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
}

function ConsultantContactEdit({
  phone, bankName, bankAccount,
  isEditingPhone, isEditingBank,
  phoneInput, bankNameInput, bankAccountInput,
  saving, inputStyle,
  onDispatch, onSavePhone, onSaveBank,
  onPhoneKeyDown, onBankKeyDown,
}: Props) {
  return (
    <div className="mt-3 pt-3 space-y-2" style={{ borderTop: '1px solid var(--aurora-border)' }}>
      {/* 휴대전화 */}
      <div className="flex items-center gap-2">
        <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-muted)', minWidth: '70px' }}>휴대전화:</span>
        {isEditingPhone ? (
          <div className="flex items-center gap-1.5 flex-1"
            onBlur={(e) => { if (!e.relatedTarget || !e.currentTarget.contains(e.relatedTarget as Node)) onDispatch({ type: 'CANCEL_EDIT_PHONE' }) }}>
            <input
              type="tel"
              name="consultant-phone"
              autoComplete="tel"
              value={phoneInput}
              onChange={(e) => onDispatch({ type: 'SET_PHONE_INPUT', value: formatPhone(e.target.value) })}
              onKeyDown={onPhoneKeyDown}
              autoFocus
              placeholder="010-0000-0000"
              maxLength={13}
              className="text-[15px] rounded-lg px-2 py-1 flex-1 focus:outline-none focus-visible:ring-2"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => phoneInput.trim() === phone ? onDispatch({ type: 'CANCEL_EDIT_PHONE' }) : onSavePhone()}
              disabled={saving}
              className="text-[15px] px-2 py-1 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-primary)', color: '#fff' }}
            >
              {phoneInput.trim() === phone ? '취소' : '변경'}
            </button>
          </div>
        ) : (
          <p
            role="button" tabIndex={0}
            className="text-[15px] font-medium cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 rounded hover:brightness-110"
            style={{ color: phone ? 'var(--aurora-text)' : 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            title="휴대전화 편집"
            onClick={() => onDispatch({ type: 'START_EDIT_PHONE' })}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onDispatch({ type: 'START_EDIT_PHONE' }) }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = phone ? 'var(--aurora-text)' : 'var(--aurora-text-muted)' }}
          >
            {phone || '미입력'}
          </p>
        )}
      </div>

      {/* 은행 정보 */}
      <div className="flex items-center gap-2">
        <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-muted)', minWidth: '70px' }}>은행정보:</span>
        {isEditingBank ? (
          <div className="flex items-center gap-1.5 flex-1"
            onBlur={(e) => { if (!e.relatedTarget || !e.currentTarget.contains(e.relatedTarget as Node)) onDispatch({ type: 'CANCEL_EDIT_BANK' }) }}>
            <input type="text" name="consultant-bank-name" value={bankNameInput}
              onChange={(e) => onDispatch({ type: 'SET_BANK_NAME_INPUT', value: e.target.value.replace(/[0-9]/g, '') })}
              onKeyDown={onBankKeyDown} autoFocus placeholder="은행명"
              className="text-[15px] rounded-lg px-2 py-1 w-24 focus:outline-none focus-visible:ring-2" style={inputStyle} />
            <input type="text" name="consultant-bank-account" value={bankAccountInput}
              onChange={(e) => onDispatch({ type: 'SET_BANK_ACCOUNT_INPUT', value: e.target.value })}
              onKeyDown={onBankKeyDown} placeholder="계좌번호"
              className="text-[15px] rounded-lg px-2 py-1 flex-1 focus:outline-none focus-visible:ring-2" style={inputStyle} />
            <button type="button"
              onClick={() => (bankNameInput.trim() === bankName && bankAccountInput.trim() === bankAccount) ? onDispatch({ type: 'CANCEL_EDIT_BANK' }) : onSaveBank()}
              disabled={saving}
              className="text-[15px] px-2 py-1 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-primary)', color: '#fff' }}>
              {(bankNameInput.trim() === bankName && bankAccountInput.trim() === bankAccount) ? '취소' : '변경'}
            </button>
          </div>
        ) : (
          <p role="button" tabIndex={0}
            className="text-[15px] font-medium cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 rounded hover:brightness-110"
            style={{ color: (bankName && bankAccount) ? 'var(--aurora-text)' : 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
            title="은행정보 편집"
            onClick={() => onDispatch({ type: 'START_EDIT_BANK' })}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onDispatch({ type: 'START_EDIT_BANK' }) }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = (bankName && bankAccount) ? 'var(--aurora-text)' : 'var(--aurora-text-muted)' }}>
            {(bankName && bankAccount) ? `${bankName} ${bankAccount}` : '미입력'}
          </p>
        )}
      </div>
    </div>
  )
}

export default React.memo(ConsultantContactEdit)

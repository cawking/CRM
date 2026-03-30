'use client'

import { useState, useReducer, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import DynamicCustomerDetailModal from '@/components/DynamicCustomerDetailModal'

type Consultant = {
  id: string
  name: string
  email: string
  phone: string | null
  bankName: string | null
  bankAccount: string | null
  isActive: boolean
  isAssignable: boolean
  mustChangePassword: boolean
  createdAt: string
  _count: { assignments: number }
}

// ─── State Types ────────────────────────────────────────────────────────────

type ConsultantCardState = {
  // 조교 기본 정보
  isActive: boolean
  isAssignable: boolean
  name: string
  email: string
  phone: string
  bankName: string
  bankAccount: string
  mustChangePw: boolean

  // 편집 상태
  isEditingName: boolean
  isEditingEmail: boolean
  isEditingPhone: boolean
  isEditingBank: boolean
  nameInput: string
  emailInput: string
  phoneInput: string
  bankNameInput: string
  bankAccountInput: string

  // 비밀번호 관련
  showPwReset: boolean
  newPassword: string
  showPwChange: boolean
  changePw: string

  // 고객 목록
  showCustomers: boolean
  customers: { id: string; name: string; phone: string | null }[]
  loadingCustomers: boolean

  // UI 상태
  saving: boolean
  error: string | null
  successMsg: string | null
}

type ConsultantCardAction =
  | { type: 'SET_ACTIVE'; value: boolean }
  | { type: 'SET_ASSIGNABLE'; value: boolean }
  | { type: 'SET_NAME'; value: string }
  | { type: 'SET_EMAIL'; value: string }
  | { type: 'SET_PHONE'; value: string }
  | { type: 'SET_BANK_NAME'; value: string }
  | { type: 'SET_BANK_ACCOUNT'; value: string }
  | { type: 'SET_MUST_CHANGE_PW'; value: boolean }
  | { type: 'START_EDIT_NAME' }
  | { type: 'CANCEL_EDIT_NAME' }
  | { type: 'START_EDIT_EMAIL' }
  | { type: 'CANCEL_EDIT_EMAIL' }
  | { type: 'START_EDIT_PHONE' }
  | { type: 'CANCEL_EDIT_PHONE' }
  | { type: 'START_EDIT_BANK' }
  | { type: 'CANCEL_EDIT_BANK' }
  | { type: 'SET_NAME_INPUT'; value: string }
  | { type: 'SET_EMAIL_INPUT'; value: string }
  | { type: 'SET_PHONE_INPUT'; value: string }
  | { type: 'SET_BANK_NAME_INPUT'; value: string }
  | { type: 'SET_BANK_ACCOUNT_INPUT'; value: string }
  | { type: 'TOGGLE_PW_RESET' }
  | { type: 'SET_NEW_PASSWORD'; value: string }
  | { type: 'TOGGLE_PW_CHANGE' }
  | { type: 'SET_CHANGE_PW'; value: string }
  | { type: 'TOGGLE_CUSTOMERS' }
  | { type: 'SET_CUSTOMERS'; value: { id: string; name: string; phone: string | null }[] }
  | { type: 'SET_LOADING_CUSTOMERS'; value: boolean }
  | { type: 'SET_SAVING'; value: boolean }
  | { type: 'SET_ERROR'; value: string | null }
  | { type: 'SET_SUCCESS_MSG'; value: string | null }
  | { type: 'RESET_MESSAGES' }

function consultantCardReducer(state: ConsultantCardState, action: ConsultantCardAction): ConsultantCardState {
  switch (action.type) {
    case 'SET_ACTIVE':
      return { ...state, isActive: action.value }
    case 'SET_ASSIGNABLE':
      return { ...state, isAssignable: action.value }
    case 'SET_NAME':
      return { ...state, name: action.value }
    case 'SET_EMAIL':
      return { ...state, email: action.value }
    case 'SET_PHONE':
      return { ...state, phone: action.value }
    case 'SET_BANK_NAME':
      return { ...state, bankName: action.value }
    case 'SET_BANK_ACCOUNT':
      return { ...state, bankAccount: action.value }
    case 'SET_MUST_CHANGE_PW':
      return { ...state, mustChangePw: action.value }

    case 'START_EDIT_NAME':
      return { ...state, isEditingName: true, nameInput: state.name }
    case 'CANCEL_EDIT_NAME':
      return { ...state, isEditingName: false, nameInput: state.name }
    case 'START_EDIT_EMAIL':
      return { ...state, isEditingEmail: true, emailInput: state.email }
    case 'CANCEL_EDIT_EMAIL':
      return { ...state, isEditingEmail: false, emailInput: state.email }
    case 'START_EDIT_PHONE':
      return { ...state, isEditingPhone: true, phoneInput: state.phone }
    case 'CANCEL_EDIT_PHONE':
      return { ...state, isEditingPhone: false, phoneInput: state.phone }
    case 'START_EDIT_BANK':
      return { ...state, isEditingBank: true, bankNameInput: state.bankName, bankAccountInput: state.bankAccount }
    case 'CANCEL_EDIT_BANK':
      return { ...state, isEditingBank: false, bankNameInput: state.bankName, bankAccountInput: state.bankAccount }
    case 'SET_NAME_INPUT':
      return { ...state, nameInput: action.value }
    case 'SET_EMAIL_INPUT':
      return { ...state, emailInput: action.value }
    case 'SET_PHONE_INPUT':
      return { ...state, phoneInput: action.value }
    case 'SET_BANK_NAME_INPUT':
      return { ...state, bankNameInput: action.value }
    case 'SET_BANK_ACCOUNT_INPUT':
      return { ...state, bankAccountInput: action.value }

    case 'TOGGLE_PW_RESET':
      return { ...state, showPwReset: !state.showPwReset, newPassword: state.showPwReset ? 'whry1234!' : state.newPassword }
    case 'SET_NEW_PASSWORD':
      return { ...state, newPassword: action.value }
    case 'TOGGLE_PW_CHANGE':
      return { ...state, showPwChange: !state.showPwChange, changePw: '' }
    case 'SET_CHANGE_PW':
      return { ...state, changePw: action.value }

    case 'TOGGLE_CUSTOMERS':
      return { ...state, showCustomers: !state.showCustomers }
    case 'SET_CUSTOMERS':
      return { ...state, customers: action.value }
    case 'SET_LOADING_CUSTOMERS':
      return { ...state, loadingCustomers: action.value }

    case 'SET_SAVING':
      return { ...state, saving: action.value }
    case 'SET_ERROR':
      return { ...state, error: action.value }
    case 'SET_SUCCESS_MSG':
      return { ...state, successMsg: action.value }
    case 'RESET_MESSAGES':
      return { ...state, error: null, successMsg: null }

    default:
      return state
  }
}

// ─── 토글 버튼 ────────────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || '토글'}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 disabled:opacity-40 disabled:cursor-not-allowed"
      style={{
        background: checked ? 'var(--aurora-primary)' : 'var(--aurora-surface-4)',
        '--tw-ring-color': 'var(--aurora-primary)',
      } as any}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow ring-0 transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
        style={{ background: checked ? '#fff' : 'var(--aurora-text-muted)' }}
      />
    </button>
  )
}

// ─── 조교 카드 ────────────────────────────────────────────────────────────────

function ConsultantCard({ consultant, detailTranslations, onSelectCustomer }: { consultant: Consultant; detailTranslations?: Record<string, string>; onSelectCustomer?: (id: string) => void }) {
  const router = useRouter()
  const t = useTranslations('consultants')
  const DEFAULT_PASSWORD = 'whry1234!' // 초기 패스워드 설정

  // useReducer로 모든 상태 통합
  const [state, dispatch] = useReducer(consultantCardReducer, {
    // 조교 기본 정보
    isActive: consultant.isActive,
    isAssignable: consultant.isAssignable,
    name: consultant.name,
    email: consultant.email,
    phone: consultant.phone || '',
    bankName: consultant.bankName || '',
    bankAccount: consultant.bankAccount || '',
    mustChangePw: consultant.mustChangePassword,

    // 편집 상태
    isEditingName: false,
    isEditingEmail: false,
    isEditingPhone: false,
    isEditingBank: false,
    nameInput: consultant.name,
    emailInput: consultant.email,
    phoneInput: consultant.phone || '',
    bankNameInput: consultant.bankName || '',
    bankAccountInput: consultant.bankAccount || '',

    // 비밀번호 관련
    showPwReset: false,
    newPassword: DEFAULT_PASSWORD,
    showPwChange: false,
    changePw: '',

    // 고객 목록
    showCustomers: false,
    customers: [],
    loadingCustomers: false,

    // UI 상태
    saving: false,
    error: null,
    successMsg: null,
  })

  // Vercel Best Practice: rerender-functional-setstate - dispatch는 안정적이므로 의존성에서 제거
  const loadCustomers = useCallback(async () => {
    if (state.showCustomers) {
      dispatch({ type: 'TOGGLE_CUSTOMERS' })
      return
    }
    dispatch({ type: 'TOGGLE_CUSTOMERS' })
    dispatch({ type: 'SET_LOADING_CUSTOMERS', value: true })
    try {
      const res = await fetch(`/api/consultants/${consultant.id}/customers`)
      if (res.ok) {
        const data = await res.json()
        dispatch({ type: 'SET_CUSTOMERS', value: data })
      }
    } catch { /* ignore */ }
    dispatch({ type: 'SET_LOADING_CUSTOMERS', value: false })
  }, [consultant.id, state.showCustomers, dispatch])

  const patch = useCallback(async (fields: Record<string, unknown>) => {
    dispatch({ type: 'SET_SAVING', value: true })
    dispatch({ type: 'RESET_MESSAGES' })
    const res = await fetch(`/api/consultants/${consultant.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    })
    dispatch({ type: 'SET_SAVING', value: false })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      dispatch({ type: 'SET_ERROR', value: data.error ?? t('saveFailed') })
      // 실패 시 원래 값으로 복원
      dispatch({ type: 'SET_ACTIVE', value: consultant.isActive })
      dispatch({ type: 'SET_ASSIGNABLE', value: consultant.isAssignable })
      dispatch({ type: 'SET_NAME', value: consultant.name })
      dispatch({ type: 'SET_EMAIL', value: consultant.email })
      return false
    }
    router.refresh()
    return true
  }, [consultant.id, consultant.isActive, consultant.isAssignable, consultant.name, consultant.email, router, t])

  const handleActiveToggle = useCallback((v: boolean) => {
    dispatch({ type: 'SET_ACTIVE', value: v })
    if (!v) dispatch({ type: 'SET_ASSIGNABLE', value: false })
    patch({ isActive: v, ...(v === false ? { isAssignable: false } : {}) })
  }, [patch])

  const handleAssignableToggle = useCallback((v: boolean) => {
    dispatch({ type: 'SET_ASSIGNABLE', value: v })
    patch({ isAssignable: v })
  }, [patch])

  const saveName = useCallback(async () => {
    const trimmedName = state.nameInput.trim()

    if (!trimmedName) return // Prevent empty name
    if (trimmedName === state.name) {
      dispatch({ type: 'CANCEL_EDIT_NAME' })
      return
    }

    const ok = await patch({ name: trimmedName })
    if (ok) {
      dispatch({ type: 'SET_NAME', value: trimmedName })
      dispatch({ type: 'CANCEL_EDIT_NAME' })
      dispatch({ type: 'SET_SUCCESS_MSG', value: '담당자명이 변경되었습니다.' })
    }
  }, [state.nameInput, state.name, patch])

  const saveEmail = useCallback(async () => {
    const trimmedEmail = state.emailInput.trim().toLowerCase()

    if (trimmedEmail === state.email) {
      dispatch({ type: 'CANCEL_EDIT_EMAIL' })
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      dispatch({ type: 'SET_ERROR', value: t('invalidEmail' as any) ?? '올바른 이메일 형식이 아닙니다.' })
      return
    }

    const ok = await patch({ email: trimmedEmail })
    if (ok) {
      dispatch({ type: 'SET_EMAIL', value: trimmedEmail })
      dispatch({ type: 'CANCEL_EDIT_EMAIL' })
      dispatch({ type: 'SET_SUCCESS_MSG', value: '이메일이 변경되었습니다.' })
    }
  }, [state.emailInput, state.email, patch, t])

  const savePhone = useCallback(async () => {
    const trimmedPhone = state.phoneInput.trim()

    if (trimmedPhone === state.phone) {
      dispatch({ type: 'CANCEL_EDIT_PHONE' })
      return
    }

    if (trimmedPhone && !/^(010|011|016|017|018|019)[-\s]?\d{3,4}[-\s]?\d{4}$/.test(trimmedPhone)) {
      dispatch({ type: 'SET_ERROR', value: '올바른 휴대전화 형식이 아닙니다.' })
      return
    }

    const ok = await patch({ phone: trimmedPhone || null })
    if (ok) {
      dispatch({ type: 'SET_PHONE', value: trimmedPhone })
      dispatch({ type: 'CANCEL_EDIT_PHONE' })
      dispatch({ type: 'SET_SUCCESS_MSG', value: '휴대전화가 변경되었습니다.' })
    }
  }, [state.phoneInput, state.phone, patch])

  const saveBank = useCallback(async () => {
    const trimmedBankName = state.bankNameInput.trim()
    const trimmedBankAccount = state.bankAccountInput.trim()

    if (trimmedBankName === state.bankName && trimmedBankAccount === state.bankAccount) {
      dispatch({ type: 'CANCEL_EDIT_BANK' })
      return
    }

    const ok = await patch({
      bankName: trimmedBankName || null,
      bankAccount: trimmedBankAccount || null
    })
    if (ok) {
      dispatch({ type: 'SET_BANK_NAME', value: trimmedBankName })
      dispatch({ type: 'SET_BANK_ACCOUNT', value: trimmedBankAccount })
      dispatch({ type: 'CANCEL_EDIT_BANK' })
      dispatch({ type: 'SET_SUCCESS_MSG', value: '은행정보가 변경되었습니다.' })
    }
  }, [state.bankNameInput, state.bankAccountInput, state.bankName, state.bankAccount, patch])

  const cancelNameEdit = useCallback(() => {
    dispatch({ type: 'CANCEL_EDIT_NAME' })
  }, [])

  const cancelEmailEdit = useCallback(() => {
    dispatch({ type: 'CANCEL_EDIT_EMAIL' })
  }, [])

  const handleNameKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') cancelNameEdit()
    if (e.key === 'Enter') saveName()
  }, [cancelNameEdit, saveName])

  const handleEmailKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') cancelEmailEdit()
    if (e.key === 'Enter') saveEmail()
  }, [cancelEmailEdit, saveEmail])

  const handlePhoneKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') dispatch({ type: 'CANCEL_EDIT_PHONE' })
    if (e.key === 'Enter') savePhone()
  }, [savePhone])

  const handleBankKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') dispatch({ type: 'CANCEL_EDIT_BANK' })
    if (e.key === 'Enter') saveBank()
  }, [saveBank])

  const handlePwReset = useCallback(async () => {
    const ok = await patch({ password: state.newPassword, mustChangePassword: true })
    if (ok) {
      dispatch({ type: 'SET_MUST_CHANGE_PW', value: true })
      dispatch({ type: 'TOGGLE_PW_RESET' })
      dispatch({ type: 'SET_NEW_PASSWORD', value: DEFAULT_PASSWORD })
      dispatch({ type: 'SET_SUCCESS_MSG', value: `비밀번호가 초기화되었습니다. (${DEFAULT_PASSWORD})` })
    }
  }, [state.newPassword, patch, DEFAULT_PASSWORD])

  const handlePwChange = useCallback(async () => {
    const ok = await patch({ password: state.changePw, mustChangePassword: false })
    if (ok) {
      dispatch({ type: 'SET_MUST_CHANGE_PW', value: false })
      dispatch({ type: 'TOGGLE_PW_CHANGE' })
      dispatch({ type: 'SET_CHANGE_PW', value: '' })
      dispatch({ type: 'SET_SUCCESS_MSG', value: '비밀번호가 성공적으로 변경되었습니다.' })
    }
  }, [state.changePw, patch])

  const inputStyle = {
    background: 'var(--aurora-surface-3)',
    border: '1px solid var(--aurora-border-strong)',
    color: 'var(--aurora-text)',
    '--tw-ring-color': 'var(--aurora-primary)',
  } as any

  return (
    <div
      className={`glass-card p-5 transition-opacity ${!state.isActive ? 'opacity-50' : ''}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 pr-4">
          {/* 이름과 이메일 편집 - 한 줄로 표시 */}
          {(state.isEditingName || state.isEditingEmail) ? (
            <div className="flex items-center gap-1.5"
              onBlur={(e) => {
                // 클릭한 대상이 자식 요소가 아닌 경우에만 취소
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  if (state.isEditingName) cancelNameEdit()
                  if (state.isEditingEmail) cancelEmailEdit()
                }
              }}
            >
              {state.isEditingName ? (
                <input
                  type="text"
                  name="consultant-name"
                  autoComplete="name"
                  value={state.nameInput}
                  onChange={(e) => dispatch({ type: 'SET_NAME_INPUT', value: e.target.value })}
                  onKeyDown={handleNameKeyDown}
                  autoFocus
                  className="text-[15px] font-semibold rounded-lg px-2 py-1 flex-1 focus:outline-none focus-visible:ring-2"
                  style={inputStyle}
                  placeholder={t('editName') ?? 'ID 입력'}
                />
              ) : (
                <input
                  type="email"
                  name="consultant-email"
                  autoComplete="email"
                  spellCheck={false}
                  value={state.emailInput}
                  onChange={(e) => {
                    // 한글 및 특수문자 필터링 - 이메일에 허용된 문자만
                    const filteredValue = e.target.value.replace(/[^a-zA-Z0-9@.\-_+]/g, '').toLowerCase()
                    dispatch({ type: 'SET_EMAIL_INPUT', value: filteredValue })
                  }}
                  onKeyDown={(e) => {
                    // 한글 입력 방지
                    if (e.nativeEvent.isComposing || e.keyCode === 229) {
                      e.preventDefault()
                      return
                    }
                    handleEmailKeyDown(e)
                  }}
                  onCompositionStart={(e) => e.preventDefault()}
                  autoFocus
                  className="text-[15px] rounded-lg px-2 py-1 flex-1 focus:outline-none focus-visible:ring-2"
                  style={inputStyle}
                  placeholder={t('editEmail') ?? 'example@email.com'}
                  pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  if (state.isEditingName) {
                    if (state.nameInput.trim() === state.name) {
                      cancelNameEdit()
                    } else {
                      saveName()
                    }
                  } else {
                    if (state.emailInput.trim() === state.email) {
                      cancelEmailEdit()
                    } else {
                      saveEmail()
                    }
                  }
                }}
                disabled={state.saving}
                className="text-[15px] px-3 py-1 rounded-lg font-medium disabled:opacity-50 transition-colors"
                style={{ background: 'var(--aurora-primary)', color: '#fff' }}
              >
                {state.isEditingName ?
                  (state.nameInput.trim() === state.name ? '취소' : '변경') :
                  (state.emailInput.trim() === state.email ? '취소' : '변경')
                }
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <p
                role="button"
                tabIndex={0}
                className="text-[15px] font-semibold cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 rounded hover:brightness-110"
                style={{ color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
                title={t('editName')}
                onClick={() => dispatch({ type: 'START_EDIT_NAME' })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') dispatch({ type: 'START_EDIT_NAME' })
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text)' }}
              >
                {state.name}
              </p>
              <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>•</span>
              <p
                role="button"
                tabIndex={0}
                className="text-[15px] font-medium cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 rounded hover:brightness-110"
                style={{ color: 'var(--aurora-text)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
                title={t('editEmail')}
                onClick={() => dispatch({ type: 'START_EDIT_EMAIL' })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') dispatch({ type: 'START_EDIT_EMAIL' })
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--aurora-text)' }}
              >
                {state.email}
              </p>
              {state.mustChangePw && (
                <span className="shrink-0 text-[15px] px-1.5 py-0.5 rounded-full font-medium"
                  style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}>
                  초기PW
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={loadCustomers}
          aria-label={t('managedCustomers')}
          className="shrink-0 flex items-center gap-2 rounded-lg px-2 py-1 transition-colors"
          style={{ color: 'var(--aurora-primary-light)' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(129,140,248,0.1)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
        >
          <span className="text-xl font-bold tabular-nums" style={{ color: 'var(--aurora-primary-light)' }}>
            {consultant._count.assignments}
          </span>
          <span className="text-[15px] whitespace-nowrap" style={{ color: 'var(--aurora-text-muted)' }}>{t('managedCustomers')}</span>
        </button>
      </div>

      {/* 휴대전화 및 은행 정보 */}
      <div className="mt-3 pt-3 space-y-2" style={{ borderTop: '1px solid var(--aurora-border)' }}>
        {/* 휴대전화 */}
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-muted)', minWidth: '70px' }}>휴대전화:</span>
          {state.isEditingPhone ? (
            <div className="flex items-center gap-1.5 flex-1"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  dispatch({ type: 'CANCEL_EDIT_PHONE' })
                }
              }}
            >
              <input
                type="tel"
                name="consultant-phone"
                autoComplete="tel"
                value={state.phoneInput}
                onChange={(e) => dispatch({ type: 'SET_PHONE_INPUT', value: e.target.value })}
                onKeyDown={handlePhoneKeyDown}
                autoFocus
                placeholder="010-0000-0000"
                className="text-[15px] rounded-lg px-2 py-1 flex-1 focus:outline-none focus-visible:ring-2"
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => {
                  if (state.phoneInput.trim() === state.phone) {
                    dispatch({ type: 'CANCEL_EDIT_PHONE' })
                  } else {
                    savePhone()
                  }
                }}
                disabled={state.saving}
                className="text-[15px] px-2 py-1 rounded-lg font-medium disabled:opacity-50 transition-colors"
                style={{ background: 'var(--aurora-primary)', color: '#fff' }}
              >
                {state.phoneInput.trim() === state.phone ? '취소' : '변경'}
              </button>
            </div>
          ) : (
            <p
              role="button"
              tabIndex={0}
              className="text-[15px] font-medium cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 rounded hover:brightness-110"
              style={{ color: state.phone ? 'var(--aurora-text)' : 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
              title="휴대전화 편집"
              onClick={() => dispatch({ type: 'START_EDIT_PHONE' })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') dispatch({ type: 'START_EDIT_PHONE' })
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
              onMouseLeave={(e) => { e.currentTarget.style.color = state.phone ? 'var(--aurora-text)' : 'var(--aurora-text-muted)' }}
            >
              {state.phone || '미입력'}
            </p>
          )}
        </div>

        {/* 은행 정보 */}
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-muted)', minWidth: '70px' }}>은행정보:</span>
          {state.isEditingBank ? (
            <div className="flex items-center gap-1.5 flex-1"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  dispatch({ type: 'CANCEL_EDIT_BANK' })
                }
              }}
            >
              <input
                type="text"
                name="consultant-bank-name"
                value={state.bankNameInput}
                onChange={(e) => dispatch({ type: 'SET_BANK_NAME_INPUT', value: e.target.value })}
                onKeyDown={handleBankKeyDown}
                autoFocus
                placeholder="은행명"
                className="text-[15px] rounded-lg px-2 py-1 w-24 focus:outline-none focus-visible:ring-2"
                style={inputStyle}
              />
              <input
                type="text"
                name="consultant-bank-account"
                value={state.bankAccountInput}
                onChange={(e) => dispatch({ type: 'SET_BANK_ACCOUNT_INPUT', value: e.target.value })}
                onKeyDown={handleBankKeyDown}
                placeholder="계좌번호"
                className="text-[15px] rounded-lg px-2 py-1 flex-1 focus:outline-none focus-visible:ring-2"
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => {
                  if (state.bankNameInput.trim() === state.bankName && state.bankAccountInput.trim() === state.bankAccount) {
                    dispatch({ type: 'CANCEL_EDIT_BANK' })
                  } else {
                    saveBank()
                  }
                }}
                disabled={state.saving}
                className="text-[15px] px-2 py-1 rounded-lg font-medium disabled:opacity-50 transition-colors"
                style={{ background: 'var(--aurora-primary)', color: '#fff' }}
              >
                {(state.bankNameInput.trim() === state.bankName && state.bankAccountInput.trim() === state.bankAccount) ? '취소' : '변경'}
              </button>
            </div>
          ) : (
            <p
              role="button"
              tabIndex={0}
              className="text-[15px] font-medium cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 rounded hover:brightness-110"
              style={{ color: (state.bankName && state.bankAccount) ? 'var(--aurora-text)' : 'var(--aurora-text-muted)', '--tw-ring-color': 'var(--aurora-primary)' } as any}
              title="은행정보 편집"
              onClick={() => dispatch({ type: 'START_EDIT_BANK' })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') dispatch({ type: 'START_EDIT_BANK' })
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--aurora-primary-light)' }}
              onMouseLeave={(e) => { e.currentTarget.style.color = (state.bankName && state.bankAccount) ? 'var(--aurora-text)' : 'var(--aurora-text-muted)' }}
            >
              {(state.bankName && state.bankAccount) ? `${state.bankName} ${state.bankAccount}` : '미입력'}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 pt-4 flex items-center gap-6" style={{ borderTop: '1px solid var(--aurora-border)' }}>
        <div className="flex items-center gap-2 select-none">
          <Toggle
            checked={state.isActive}
            onChange={handleActiveToggle}
            label={t('toggleActive')}
            disabled={state.saving}
          />
          <span className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{t('active')}</span>
        </div>

        <div className="flex items-center gap-2 select-none">
          <Toggle
            checked={state.isAssignable}
            onChange={handleAssignableToggle}
            label={t('toggleAssignable')}
            disabled={state.saving || !state.isActive}
          />
          <span className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{t('assignable')}</span>
        </div>

        {state.saving && (
          <span className="text-[15px] ml-auto" style={{ color: 'var(--aurora-text-muted)' }}>{t('saving')}</span>
        )}
      </div>

      {/* 비밀번호 관리 버튼 */}
      <div className="mt-3 pt-3 flex flex-wrap gap-2" style={{ borderTop: '1px solid var(--aurora-border)' }}>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'SET_NEW_PASSWORD', value: DEFAULT_PASSWORD }); // 초기화 시 기본 패스워드 자동 입력
            dispatch({ type: 'TOGGLE_PW_RESET' });
            if (state.showPwChange) dispatch({ type: 'TOGGLE_PW_CHANGE' });
          }}
          className="text-[15px] px-2.5 py-1 rounded-lg transition-colors font-medium"
          style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}
        >
          비밀번호 초기화
        </button>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: 'TOGGLE_PW_CHANGE' });
            if (state.showPwReset) dispatch({ type: 'TOGGLE_PW_RESET' });
          }}
          className="text-[15px] px-2.5 py-1 rounded-lg transition-colors font-medium"
          style={{ background: 'rgba(129,140,248,0.15)', color: 'var(--aurora-primary-light)' }}
        >
          비밀번호 변경
        </button>
        <span className="text-[15px] self-center ml-auto font-medium"
          style={{ color: state.mustChangePw ? 'var(--aurora-amber)' : 'var(--aurora-emerald)' }}>
          {state.mustChangePw ? '초기PW 사용중' : '변경완료'}
        </span>
      </div>

      {/* 비밀번호 초기화 폼 */}
      {state.showPwReset && (
        <div className="mt-2 p-3 rounded-lg space-y-2"
          style={{ background: 'var(--aurora-amber-glow)', border: '1px solid rgba(251,191,36,0.2)' }}>
          <div className="flex items-center justify-between">
            <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-amber)' }}>비밀번호 초기화</p>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
              style={{ background: 'rgba(251,191,36,0.2)', color: 'var(--aurora-amber)' }}>
              초기PW: {DEFAULT_PASSWORD}
            </span>
          </div>
          <input
            type="text"
            name="reset-password"
            autoComplete="new-password"
            spellCheck={false}
            aria-label="초기화 비밀번호"
            value={state.newPassword}
            onChange={(e) => dispatch({ type: 'SET_NEW_PASSWORD', value: e.target.value })}
            placeholder="초기 비밀번호"
            minLength={8}
            readOnly
            className="w-full rounded-lg px-3 py-1.5 text-[15px] focus:outline-none"
            style={{ ...inputStyle, background: 'var(--aurora-surface-4)', cursor: 'not-allowed' }}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePwReset}
              disabled={state.saving || state.newPassword.length < 8}
              className="text-[15px] px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-amber)', color: '#000' }}
            >
              초기화 확정
            </button>
            <button
              type="button"
              onClick={() => { dispatch({ type: 'TOGGLE_PW_RESET' }); dispatch({ type: 'SET_NEW_PASSWORD', value: DEFAULT_PASSWORD }) }}
              className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* 비밀번호 변경 폼 */}
      {state.showPwChange && (
        <div className="mt-2 p-3 rounded-lg space-y-2"
          style={{ background: 'rgba(129,140,248,0.08)', border: '1px solid rgba(129,140,248,0.2)' }}>
          <p className="text-[15px] font-medium" style={{ color: 'var(--aurora-primary-light)' }}>새 비밀번호 설정</p>
          <input
            type="password"
            name="change-password"
            autoComplete="new-password"
            spellCheck={false}
            aria-label="새 비밀번호"
            value={state.changePw}
            onChange={(e) => dispatch({ type: 'SET_CHANGE_PW', value: e.target.value })}
            placeholder="새 비밀번호 (8자 이상)"
            minLength={8}
            className="w-full rounded-lg px-3 py-1.5 text-[15px] focus:outline-none focus-visible:ring-2"
            style={inputStyle}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePwChange}
              disabled={state.saving || state.changePw.length < 8}
              className="text-[15px] px-3 py-1.5 rounded-lg font-medium disabled:opacity-50 transition-colors"
              style={{ background: 'var(--aurora-primary)', color: '#fff' }}
            >
              변경 확정
            </button>
            <button
              type="button"
              onClick={() => { dispatch({ type: 'TOGGLE_PW_CHANGE' }); dispatch({ type: 'SET_CHANGE_PW', value: '' }) }}
              className="text-[15px] px-3 py-1.5 rounded-lg transition-colors"
              style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
            >
              취소
            </button>
          </div>
        </div>
      )}

      <div aria-live="polite">
        {state.error && (
          <p className="text-[15px] mt-2 px-2 py-1 rounded-lg"
            style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' }}>{state.error}</p>
        )}
        {state.successMsg && (
          <p className="text-[15px] mt-2 px-2 py-1 rounded-lg"
            style={{ background: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' }}>{state.successMsg}</p>
        )}
      </div>

      {state.showCustomers && (
        <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--aurora-border)' }}>
          {state.loadingCustomers ? (
            <p className="text-[15px] text-center py-2" style={{ color: 'var(--aurora-text-muted)' }}>로딩 중…</p>
          ) : state.customers.length === 0 ? (
            <p className="text-[15px] text-center py-2" style={{ color: 'var(--aurora-text-muted)' }}>담당 고객이 없습니다.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {state.customers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCustomer?.(c.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors text-[15px] cursor-pointer"
                  style={{
                    background: 'rgba(129,140,248,0.08)',
                    border: '1px solid rgba(129,140,248,0.15)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(129,140,248,0.15)'
                    e.currentTarget.style.borderColor = 'rgba(129,140,248,0.3)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(129,140,248,0.08)'
                    e.currentTarget.style.borderColor = 'rgba(129,140,248,0.15)'
                  }}
                >
                  <span className="font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>
                    {c.name}
                  </span>
                  {c.phone && (
                    <span style={{ color: 'var(--aurora-text-muted)' }}>
                      {c.phone}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  )
}

// ─── 조교 생성 폼 ─────────────────────────────────────────────────────────────

function CreateConsultantForm({ onCreated }: { onCreated: () => void }) {
  const t = useTranslations('consultants')
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const DEFAULT_PASSWORD = 'whry1234!' // 초기 패스워드 설정
  const [password, setPassword] = useState(DEFAULT_PASSWORD)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('invalidEmail' as any) ?? '올바른 이메일 형식이 아닙니다.')
      return
    }
    if (phone && !/^(010|011|016|017|018|019)[-\s]?\d{3,4}[-\s]?\d{4}$/.test(phone.trim())) {
      setError('올바른 휴대전화 형식이 아닙니다.')
      return
    }
    setLoading(true)
    setError(null)

    const res = await fetch('/api/consultants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone: phone || null, password }),
    })
    setLoading(false)

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? t('createFailed'))
      return
    }

    setName('')
    setEmail('')
    setPhone('')
    setPassword(DEFAULT_PASSWORD)
    setOpen(false)
    onCreated()
  }

  const inputStyle = {
    background: 'var(--aurora-surface-3)',
    border: '1px solid var(--aurora-border-strong)',
    color: 'var(--aurora-text)',
    '--tw-ring-color': 'var(--aurora-primary)',
  } as any

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 text-[15px] font-medium px-4 py-2.5 rounded-xl transition-colors"
        style={{
          background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))',
          color: '#fff',
          boxShadow: '0 2px 12px rgba(99,102,241,0.3)',
        }}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        {t('addButton')}
      </button>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card p-5 space-y-3"
    >
      <p className="text-[15px] font-semibold" style={{ color: 'var(--aurora-text)' }}>{t('newTitle')}</p>

      <div>
        <label htmlFor="create-consultant-name" className="block text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('nameLabel')}</label>
        <input
          id="create-consultant-name"
          type="text"
          name="name"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('namePlaceholder')}
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
          style={inputStyle}
        />
      </div>

      <div>
        <label htmlFor="create-consultant-email" className="block text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>{t('emailLabel')}</label>
        <input
          id="create-consultant-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          spellCheck={false}
          value={email}
          onChange={(e) => {
            // 한글 및 특수문자 필터링 - 이메일에 허용된 문자만
            const filteredValue = e.target.value.replace(/[^a-zA-Z0-9@.\-_+]/g, '').toLowerCase()
            setEmail(filteredValue)
          }}
          onKeyDown={(e) => {
            // 한글 입력 방지
            if (e.nativeEvent.isComposing || e.keyCode === 229) {
              e.preventDefault()
            }
          }}
          onCompositionStart={(e) => e.preventDefault()}
          placeholder={t('emailPlaceholder') ?? 'example@email.com'}
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
          style={inputStyle}
          pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
        />
      </div>

      <div>
        <label htmlFor="create-consultant-phone" className="block text-[15px] mb-1" style={{ color: 'var(--aurora-text-secondary)' }}>휴대전화 (선택)</label>
        <input
          id="create-consultant-phone"
          type="tel"
          name="phone"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="010-0000-0000"
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none focus-visible:ring-2"
          style={inputStyle}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="create-consultant-pw" className="block text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>초기 비밀번호</label>
          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
            style={{ background: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' }}>
            {DEFAULT_PASSWORD}
          </span>
        </div>
        <input
          id="create-consultant-pw"
          type="text"
          name="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          readOnly
          placeholder="초기 비밀번호"
          className="w-full rounded-lg px-3 py-2 text-[15px] focus:outline-none"
          style={{ ...inputStyle, background: 'var(--aurora-surface-4)', cursor: 'not-allowed' }}
        />
      </div>

      <div aria-live="polite">
        {error && (
          <p className="text-[15px] rounded-lg px-3 py-2"
            style={{ background: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)', border: '1px solid rgba(251,113,133,0.2)' }}>
            {error}
          </p>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 text-[15px] font-medium py-2 rounded-lg transition-colors disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }}
        >
          {loading ? t('creating') : t('createButton')}
        </button>
        <button
          type="button"
          onClick={() => { setOpen(false); setError(null) }}
          className="flex-1 text-[15px] font-medium py-2 rounded-lg transition-colors"
          style={{ background: 'var(--aurora-surface-4)', color: 'var(--aurora-text-secondary)' }}
        >
          {t('cancelButton')}
        </button>
      </div>
    </form>
  )
}

// ─── 메인 내보내기 ────────────────────────────────────────────────────────────

export default function ConsultantList({ initialConsultants, detailTranslations }: { initialConsultants: Consultant[]; detailTranslations?: Record<string, string> }) {
  const router = useRouter()
  const t = useTranslations('consultants')
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)

  return (
    <div>
      <div className="mb-6">
        <CreateConsultantForm onCreated={() => router.refresh()} />
      </div>

      {initialConsultants.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--aurora-text-muted)' }}>
          <p className="text-lg">{t('noConsultants')}</p>
          <p className="text-[15px] mt-1">{t('noConsultantsHint')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {initialConsultants.map((c) => (
            <ConsultantCard key={c.id} consultant={c} detailTranslations={detailTranslations} onSelectCustomer={setSelectedCustomerId} />
          ))}
        </div>
      )}

      {detailTranslations && (
        <DynamicCustomerDetailModal
          customerId={selectedCustomerId}
          isAdmin={true}
          detailTranslations={detailTranslations}
          onClose={() => setSelectedCustomerId(null)}
        />
      )}
    </div>
  )
}

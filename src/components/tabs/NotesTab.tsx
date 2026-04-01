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

type NotesTabProps = {
  form: Record<string, any>
  set: (field: string, value: any) => void
  isAdmin: boolean
  t: Record<string, string>
  inputCls: string
  inputStyle: any
  labelCls: string
}

export default function NotesTab({
  form,
  set,
  isAdmin,
  t,
  inputCls,
  inputStyle,
  labelCls,
}: NotesTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        <div {...hoverProps}>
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
        <div {...hoverProps}>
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
  )
}

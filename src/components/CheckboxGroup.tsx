'use client'

import { useState } from 'react'

type Props = {
  options: string[]
  value: string
  onChange: (value: string) => void
  hasOther?: boolean
  otherLabel?: string
  disabled?: boolean
  horizontal?: boolean
}

export default function CheckboxGroup({
  options,
  value,
  onChange,
  hasOther = false,
  otherLabel = '기타',
  disabled,
  horizontal = false,
}: Props) {
  const parts = value ? value.split(',').map((s) => s.trim()).filter(Boolean) : []
  const knownParts = parts.filter((p) => options.includes(p))
  const otherText = parts.find((p) => !options.includes(p)) ?? ''
  const [otherActive, setOtherActive] = useState(!!otherText)

  function rebuild(known: string[], other: string) {
    const all = [...known]
    if (other.trim()) all.push(other.trim())
    onChange(all.join(', '))
  }

  function toggleOption(opt: string) {
    if (disabled) return
    const next = knownParts.includes(opt)
      ? knownParts.filter((p) => p !== opt)
      : [...knownParts, opt]
    rebuild(next, otherActive ? otherText : '')
  }

  function toggleOther() {
    if (disabled) return
    const nextActive = !otherActive
    setOtherActive(nextActive)
    if (!nextActive) {
      rebuild(knownParts, '')
    }
  }

  function setOtherValue(text: string) {
    rebuild(knownParts, text)
  }

  return (
    <div className={horizontal ? 'flex flex-wrap gap-x-3 gap-y-1' : 'space-y-1'}>
      {options.map((opt) => (
        <label
          key={opt}
          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
            disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
          }`}
          onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.background = 'rgba(129,140,248,0.08)' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
        >
          <input
            type="checkbox"
            checked={knownParts.includes(opt)}
            onChange={() => toggleOption(opt)}
            disabled={disabled}
            className="w-4 h-4 rounded accent-[var(--aurora-primary)]"
          />
          <span className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{opt}</span>
        </label>
      ))}
      {hasOther && (
        <div className="flex items-center gap-2">
          <label
            className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
              disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
            }`}
            onMouseEnter={(e) => { if (!disabled) e.currentTarget.style.background = 'rgba(129,140,248,0.08)' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
          >
            <input
              type="checkbox"
              checked={otherActive}
              onChange={toggleOther}
              disabled={disabled}
              className="w-4 h-4 rounded accent-[var(--aurora-primary)]"
            />
            <span className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{otherLabel}</span>
          </label>
          {otherActive && (
            <input
              type="text"
              value={otherText}
              onChange={(e) => setOtherValue(e.target.value)}
              disabled={disabled}
              placeholder="직접 입력..."
              className="rounded-md px-2 py-1 text-[15px] w-32 md:w-48 focus:outline-none focus-visible:ring-2"
              style={{
                background: 'var(--aurora-surface-3)',
                border: '1px solid var(--aurora-border-strong)',
                color: 'var(--aurora-text)',
                '--tw-ring-color': 'var(--aurora-primary)',
              } as any}
            />
          )}
        </div>
      )}
    </div>
  )
}

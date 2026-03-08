'use client'

import { useState } from 'react'

type Props = {
  options: string[]
  value: string
  onChange: (value: string) => void
  hasOther?: boolean
  otherLabel?: string
  disabled?: boolean
}

export default function CheckboxGroup({
  options,
  value,
  onChange,
  hasOther = false,
  otherLabel = '기타',
  disabled,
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
    <div className="space-y-1">
      {options.map((opt) => (
        <label
          key={opt}
          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
            disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50'
          }`}
        >
          <input
            type="checkbox"
            checked={knownParts.includes(opt)}
            onChange={() => toggleOption(opt)}
            disabled={disabled}
            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm text-slate-700">{opt}</span>
        </label>
      ))}
      {hasOther && (
        <div>
          <label
            className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
              disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50'
            }`}
          >
            <input
              type="checkbox"
              checked={otherActive}
              onChange={toggleOther}
              disabled={disabled}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-sm text-slate-700">{otherLabel}</span>
          </label>
          {otherActive && (
            <input
              type="text"
              value={otherText}
              onChange={(e) => setOtherValue(e.target.value)}
              disabled={disabled}
              placeholder="직접 입력..."
              className="ml-8 mt-1 border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-900 w-[calc(100%-2rem)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          )}
        </div>
      )}
    </div>
  )
}

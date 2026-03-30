'use client'

import { useState } from 'react'

type Props = {
  children: React.ReactNode
  label?: string
  showLabel?: string
  hideLabel?: string
}

export default function IncentiveToggle({
  children,
  label = '금액',
  showLabel = '표시',
  hideLabel = '숨김',
}: Props) {
  const [visible, setVisible] = useState(true)

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={visible}
          onClick={() => setVisible(!visible)}
          className="relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2"
          style={{
            background: visible ? 'var(--aurora-primary)' : 'var(--aurora-surface-4)',
            '--tw-ring-color': 'var(--aurora-primary)',
          } as any}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow-lg ring-0 transition duration-200 ease-in-out ${
              visible ? 'translate-x-4' : 'translate-x-0.5'
            }`}
            style={{ background: visible ? '#fff' : 'var(--aurora-text-muted)' }}
          />
        </button>
        <span className="text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{visible ? showLabel : hideLabel}</span>
      </div>
      <div className={visible ? '' : '[&_.incentive-amount]:invisible'}>
        {children}
      </div>
    </div>
  )
}

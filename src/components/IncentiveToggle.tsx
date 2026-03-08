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
        <span className="text-xs text-gray-500">{label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={visible}
          onClick={() => setVisible(!visible)}
          className={`relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
            visible ? 'bg-indigo-600' : 'bg-gray-300'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
              visible ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
        <span className="text-xs text-gray-400">{visible ? showLabel : hideLabel}</span>
      </div>
      <div className={visible ? '' : '[&_.incentive-amount]:invisible'}>
        {children}
      </div>
    </div>
  )
}

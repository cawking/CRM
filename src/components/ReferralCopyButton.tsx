'use client'

import { useState } from 'react'

export default function ReferralCopyButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      const el = document.createElement('textarea')
      el.value = url
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <button
      onClick={handleCopy}
      aria-label={copied ? '링크 복사됨' : '링크 복사'}
      className="shrink-0 text-[15px] font-medium px-4 py-2 rounded-lg transition"
      style={copied
        ? { background: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' }
        : { background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff' }
      }
    >
      {copied ? '복사됨!' : '링크 복사'}
    </button>
  )
}

'use client'

import { useEffect, useRef } from 'react'
import '@/styles/data-orchestra.css'

interface OrchestraLayoutProps {
  children: React.ReactNode
}

export default function OrchestraLayout({ children }: OrchestraLayoutProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const wavesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // 마우스 움직임에 따른 사운드 웨이브 생성
    const handleMouseMove = (e: MouseEvent) => {
      if (!wavesRef.current) return

      // 10번 움직일 때마다 한 번씩만 웨이브 생성
      if (Math.random() > 0.1) return

      const wave = document.createElement('div')
      wave.className = 'sound-wave'
      wave.style.left = `${e.clientX}px`
      wave.style.top = `${e.clientY}px`

      // 랜덤 음표 색상 선택
      const notes = ['var(--note-c)', 'var(--note-d)', 'var(--note-e)', 'var(--note-f)', 'var(--note-g)', 'var(--note-a)', 'var(--note-b)']
      wave.style.borderColor = notes[Math.floor(Math.random() * notes.length)]

      wavesRef.current.appendChild(wave)

      // 애니메이션 완료 후 제거
      setTimeout(() => wave.remove(), 2000)
    }

    // 키보드 입력에 따른 음악적 피드백
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!stageRef.current) return

      // 특수 키는 무시
      if (e.ctrlKey || e.metaKey || e.altKey) return

      // 키보드 위치에 따른 음표 매핑
      const keyToNote: Record<string, string> = {
        'q': 'var(--note-c)', 'w': 'var(--note-d)', 'e': 'var(--note-e)',
        'r': 'var(--note-f)', 't': 'var(--note-g)', 'y': 'var(--note-a)',
        'u': 'var(--note-b)', 'i': 'var(--note-c)', 'o': 'var(--note-d)',
        'p': 'var(--note-e)', 'a': 'var(--note-f)', 's': 'var(--note-g)',
        'd': 'var(--note-a)', 'f': 'var(--note-b)', 'g': 'var(--note-c)',
        'h': 'var(--note-d)', 'j': 'var(--note-e)', 'k': 'var(--note-f)',
        'l': 'var(--note-g)', 'z': 'var(--note-a)', 'x': 'var(--note-b)',
        'c': 'var(--note-c)', 'v': 'var(--note-d)', 'b': 'var(--note-e)',
        'n': 'var(--note-f)', 'm': 'var(--note-g)'
      }

      const noteColor = keyToNote[e.key.toLowerCase()] || 'var(--note-c)'

      // 시각적 피드백 플래시
      const flash = document.createElement('div')
      flash.style.position = 'fixed'
      flash.style.top = '0'
      flash.style.left = '0'
      flash.style.right = '0'
      flash.style.bottom = '0'
      flash.style.background = `radial-gradient(circle at center, ${noteColor}20, transparent)`
      flash.style.pointerEvents = 'none'
      flash.style.zIndex = '9999'
      flash.style.animation = 'flash 300ms ease-out'

      document.body.appendChild(flash)
      setTimeout(() => flash.remove(), 300)
    }

    // 스크롤에 따른 패럴랙스 효과
    const handleScroll = () => {
      if (!stageRef.current) return
      const scrollY = window.scrollY
      stageRef.current.style.transform = `translateY(${scrollY * 0.5}px)`
    }

    // 이벤트 리스너 등록
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('keydown', handleKeyPress)
    window.addEventListener('scroll', handleScroll)

    // 초기 애니메이션 스타일 추가
    const style = document.createElement('style')
    style.innerHTML = `
      @keyframes flash {
        0% { opacity: 0; }
        50% { opacity: 1; }
        100% { opacity: 0; }
      }
    `
    document.head.appendChild(style)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('keydown', handleKeyPress)
      window.removeEventListener('scroll', handleScroll)
      style.remove()
    }
  }, [])

  return (
    <>
      <div ref={stageRef} className="orchestra-stage" aria-hidden="true" />
      <div ref={wavesRef} className="sound-waves" aria-hidden="true" />
      <div className="relative z-10">
        {children}
      </div>
    </>
  )
}
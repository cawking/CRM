'use client'

import { useEffect, useRef } from 'react'
import '@/styles/quantum-particles.css'

interface QuantumFieldProps {
  particleCount?: number
  children: React.ReactNode
}

export default function QuantumField({ particleCount = 50, children }: QuantumFieldProps) {
  const fieldRef = useRef<HTMLDivElement>(null)
  const particlesRef = useRef<HTMLDivElement[]>([])

  useEffect(() => {
    if (!fieldRef.current) return

    // 양자 입자 생성
    const particles: HTMLDivElement[] = []
    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div')
      particle.className = 'quantum-particle'
      particle.style.left = `${Math.random() * 100}%`
      particle.style.top = `${Math.random() * 100}%`
      particle.style.animationDelay = `${Math.random() * 20}s`
      particle.style.animationDuration = `${20 + Math.random() * 10}s`

      fieldRef.current.appendChild(particle)
      particles.push(particle)
    }
    particlesRef.current = particles

    // 마우스 인터랙션 - 입자들이 마우스를 피함
    const handleMouseMove = (e: MouseEvent) => {
      const mouseX = e.clientX
      const mouseY = e.clientY
      const influenceRadius = 100

      particlesRef.current.forEach((particle) => {
        const rect = particle.getBoundingClientRect()
        const particleX = rect.left + rect.width / 2
        const particleY = rect.top + rect.height / 2

        const distance = Math.sqrt(
          Math.pow(mouseX - particleX, 2) + Math.pow(mouseY - particleY, 2)
        )

        if (distance < influenceRadius) {
          const angle = Math.atan2(particleY - mouseY, particleX - mouseX)
          const force = (influenceRadius - distance) / influenceRadius
          const offsetX = Math.cos(angle) * force * 50
          const offsetY = Math.sin(angle) * force * 50

          particle.style.transform = `translate(${offsetX}px, ${offsetY}px)`
        } else {
          particle.style.transform = ''
        }
      })
    }

    // 클릭 시 파동 효과
    const handleClick = (e: MouseEvent) => {
      const ripple = document.createElement('div')
      ripple.style.position = 'fixed'
      ripple.style.left = `${e.clientX}px`
      ripple.style.top = `${e.clientY}px`
      ripple.style.width = '0'
      ripple.style.height = '0'
      ripple.style.borderRadius = '50%'
      ripple.style.border = '2px solid'
      ripple.style.borderColor = 'var(--quantum-cyan)'
      ripple.style.transform = 'translate(-50%, -50%)'
      ripple.style.pointerEvents = 'none'
      ripple.style.animation = 'quantum-ripple 1s ease-out'
      ripple.style.zIndex = '9999'

      document.body.appendChild(ripple)

      // 애니메이션 스타일 추가
      if (!document.getElementById('quantum-ripple-style')) {
        const style = document.createElement('style')
        style.id = 'quantum-ripple-style'
        style.innerHTML = `
          @keyframes quantum-ripple {
            0% {
              width: 0;
              height: 0;
              opacity: 1;
              box-shadow: 0 0 20px var(--quantum-cyan);
            }
            100% {
              width: 400px;
              height: 400px;
              opacity: 0;
              box-shadow: 0 0 60px transparent;
            }
          }
        `
        document.head.appendChild(style)
      }

      setTimeout(() => ripple.remove(), 1000)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('click', handleClick)

    return () => {
      particles.forEach(p => p.remove())
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('click', handleClick)
    }
  }, [particleCount])

  return (
    <>
      <div ref={fieldRef} className="quantum-field" aria-hidden="true" />
      <div className="relative z-10">
        {children}
      </div>
    </>
  )
}
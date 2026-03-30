'use client'

import { useState, useRef } from 'react'

interface QuantumButtonProps {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'danger' | 'success' | 'quantum'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}

export default function QuantumButton({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false
}: QuantumButtonProps) {
  const [isActivated, setIsActivated] = useState(false)
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([])
  const buttonRef = useRef<HTMLButtonElement>(null)

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return

    // 파티클 생성
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) {
      const newParticles = Array.from({ length: 12 }).map((_, i) => ({
        id: Date.now() + i,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      }))
      setParticles(prev => [...prev, ...newParticles])

      // 파티클 제거
      setTimeout(() => {
        setParticles(prev => prev.filter(p => !newParticles.some(np => np.id === p.id)))
      }, 1000)
    }

    // 활성화 애니메이션
    setIsActivated(true)
    setTimeout(() => setIsActivated(false), 600)

    onClick?.()
  }

  const sizeClasses = {
    sm: 'quantum-btn-sm',
    md: 'quantum-btn-md',
    lg: 'quantum-btn-lg'
  }

  const variantStyles = {
    primary: '--btn-color: #00ffff',
    danger: '--btn-color: #ff00ff',
    success: '--btn-color: #00ff00',
    quantum: '--btn-color: #fff'
  }

  return (
    <button
      ref={buttonRef}
      className={`quantum-button ${sizeClasses[size]} ${isActivated ? 'activated' : ''} ${disabled ? 'disabled' : ''}`}
      onClick={handleClick}
      disabled={disabled}
      style={{ [variantStyles[variant].split(':')[0]]: variantStyles[variant].split(':')[1].trim() } as React.CSSProperties}
    >
      {/* 배경 레이어 */}
      <div className="quantum-bg-layer" />
      <div className="quantum-bg-layer-2" />

      {/* 코너 장식 */}
      <span className="quantum-corner quantum-corner-1" />
      <span className="quantum-corner quantum-corner-2" />
      <span className="quantum-corner quantum-corner-3" />
      <span className="quantum-corner quantum-corner-4" />

      {/* 텍스트 */}
      <span className="quantum-text">{children}</span>

      {/* 글리치 텍스트 */}
      <span className="quantum-glitch-1" aria-hidden="true">{children}</span>
      <span className="quantum-glitch-2" aria-hidden="true">{children}</span>

      {/* 파티클 */}
      {particles.map(particle => (
        <span
          key={particle.id}
          className="quantum-particle"
          style={{
            left: particle.x,
            top: particle.y
          }}
        />
      ))}

      <style jsx>{`
        .quantum-button {
          position: relative;
          background: transparent;
          border: none;
          cursor: pointer;
          overflow: hidden;
          isolation: isolate;
          font-family: 'Orbitron', monospace;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }

        .quantum-btn-sm {
          padding: 0.5rem 1.5rem;
          font-size: 0.875rem;
        }

        .quantum-btn-md {
          padding: 0.75rem 2rem;
          font-size: 1rem;
        }

        .quantum-btn-lg {
          padding: 1rem 3rem;
          font-size: 1.25rem;
        }

        .quantum-bg-layer {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            45deg,
            transparent 30%,
            var(--btn-color) 50%,
            transparent 70%
          );
          background-size: 200% 200%;
          opacity: 0.1;
          transition: transform 0.3s ease;
          animation: quantum-flow 3s linear infinite;
        }

        @keyframes quantum-flow {
          0% { background-position: 200% 200%; }
          100% { background-position: -200% -200%; }
        }

        .quantum-bg-layer-2 {
          position: absolute;
          inset: 0;
          background: var(--btn-color);
          opacity: 0;
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .quantum-button:hover .quantum-bg-layer {
          opacity: 0.2;
        }

        .quantum-button:hover .quantum-bg-layer-2 {
          opacity: 0.1;
          transform: scaleX(1);
        }

        .quantum-corner {
          position: absolute;
          width: 10px;
          height: 10px;
          border: 2px solid var(--btn-color);
          transition: transform 0.3s ease, opacity 0.3s ease;
        }

        .quantum-corner-1 {
          top: 0;
          left: 0;
          border-right: none;
          border-bottom: none;
        }

        .quantum-corner-2 {
          top: 0;
          right: 0;
          border-left: none;
          border-bottom: none;
        }

        .quantum-corner-3 {
          bottom: 0;
          left: 0;
          border-right: none;
          border-top: none;
        }

        .quantum-corner-4 {
          bottom: 0;
          right: 0;
          border-left: none;
          border-top: none;
        }

        .quantum-button:hover .quantum-corner {
          width: 20px;
          height: 20px;
        }

        .quantum-text {
          position: relative;
          z-index: 2;
          color: var(--btn-color);
          transition: transform 0.3s ease, opacity 0.3s ease;
        }

        .quantum-glitch-1,
        .quantum-glitch-2 {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          color: var(--btn-color);
          opacity: 0;
          pointer-events: none;
        }

        .quantum-button:hover .quantum-glitch-1 {
          animation: glitch-1 0.3s ease-in-out infinite;
        }

        .quantum-button:hover .quantum-glitch-2 {
          animation: glitch-2 0.3s ease-in-out infinite;
        }

        @keyframes glitch-1 {
          0%, 100% { opacity: 0; }
          33% {
            opacity: 0.5;
            transform: translate(-50%, -50%) translateX(-2px);
            color: #ff00ff;
          }
        }

        @keyframes glitch-2 {
          0%, 100% { opacity: 0; }
          66% {
            opacity: 0.5;
            transform: translate(-50%, -50%) translateX(2px);
            color: #ffff00;
          }
        }

        .quantum-button.activated {
          animation: quantum-activate 0.6s ease;
        }

        @keyframes quantum-activate {
          0% { transform: scale(1) rotate(0deg); }
          50% { transform: scale(1.1) rotate(5deg); }
          100% { transform: scale(1) rotate(0deg); }
        }

        .quantum-particle {
          position: absolute;
          width: 4px;
          height: 4px;
          background: var(--btn-color);
          border-radius: 50%;
          pointer-events: none;
          animation: particle-burst 1s ease-out forwards;
        }

        @keyframes particle-burst {
          0% {
            transform: translate(-50%, -50%) scale(0);
            opacity: 1;
          }
          100% {
            transform: translate(
              calc(-50% + ${Math.random() * 200 - 100}px),
              calc(-50% + ${Math.random() * 200 - 100}px)
            ) scale(1.5);
            opacity: 0;
          }
        }

        .quantum-button.disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .quantum-button.disabled .quantum-bg-layer {
          animation: none;
        }

        .quantum-button::before {
          content: '';
          position: absolute;
          inset: -2px;
          background: linear-gradient(
            45deg,
            var(--btn-color),
            transparent,
            var(--btn-color)
          );
          border-radius: inherit;
          opacity: 0;
          z-index: -1;
          transition: opacity 0.3s ease;
        }

        .quantum-button:hover::before {
          opacity: 0.5;
          animation: border-spin 2s linear infinite;
        }

        @keyframes border-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </button>
  )
}
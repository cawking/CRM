'use client'

import { useState, useRef, useEffect } from 'react'

interface CyberCardProps {
  title: string
  content: React.ReactNode
  glowColor?: string
  children?: React.ReactNode
}

export default function CyberCard({
  title,
  content,
  glowColor = '#00ffff',
  children
}: CyberCardProps) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [isHovered, setIsHovered] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (cardRef.current && isHovered) {
        const rect = cardRef.current.getBoundingClientRect()
        setMousePos({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        })
      }
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [isHovered])

  return (
    <div
      ref={cardRef}
      className="cyber-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        '--glow-color': glowColor,
        '--mouse-x': `${mousePos.x}px`,
        '--mouse-y': `${mousePos.y}px`
      } as React.CSSProperties}
    >
      {/* 홀로그래픽 오버레이 */}
      <div className="cyber-card-hologram" />

      {/* 스캔라인 효과 */}
      <div className="cyber-card-scanlines" />

      {/* 코너 장식 */}
      <div className="cyber-corner cyber-corner-tl">◆</div>
      <div className="cyber-corner cyber-corner-tr">◆</div>
      <div className="cyber-corner cyber-corner-bl">◆</div>
      <div className="cyber-corner cyber-corner-br">◆</div>

      {/* 헤더 */}
      <div className="cyber-card-header">
        <div className="cyber-card-title">
          <span className="cyber-title-text">{title}</span>
          <span className="cyber-title-glitch" data-text={title}>{title}</span>
        </div>
        <div className="cyber-card-status">
          <span className="cyber-status-dot" aria-hidden="true" />
          <span className="cyber-status-text">ACTIVE</span>
        </div>
      </div>

      {/* 컨텐츠 */}
      <div className="cyber-card-content">
        {content}
        {children}
      </div>

      {/* 하단 데이터 스트림 */}
      <div className="cyber-card-footer">
        <div className="cyber-data-stream">
          {Array.from({ length: 20 }).map((_, i) => (
            <span key={i} className="cyber-data-bit">
              {Math.random() > 0.5 ? '1' : '0'}
            </span>
          ))}
        </div>
      </div>

      {/* 마우스 추적 글로우 */}
      {isHovered && (
        <div
          className="cyber-mouse-glow"
          style={{
            left: mousePos.x,
            top: mousePos.y
          }}
        />
      )}

      <style jsx>{`
        .cyber-card {
          position: relative;
          background: linear-gradient(
            135deg,
            rgba(0, 0, 0, 0.9) 0%,
            rgba(10, 10, 20, 0.9) 50%,
            rgba(0, 0, 0, 0.9) 100%
          );
          border: 1px solid var(--glow-color);
          border-radius: 0;
          padding: 2rem;
          overflow: hidden;
          clip-path: polygon(
            0 10px,
            10px 0,
            calc(100% - 10px) 0,
            100% 10px,
            100% calc(100% - 10px),
            calc(100% - 10px) 100%,
            10px 100%,
            0 calc(100% - 10px)
          );
          transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
        }

        .cyber-card:hover {
          transform: translateY(-5px);
          box-shadow:
            0 10px 40px rgba(0, 255, 255, 0.3),
            inset 0 0 60px rgba(0, 255, 255, 0.1);
        }

        .cyber-card-hologram {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            45deg,
            transparent 30%,
            rgba(0, 255, 255, 0.1) 50%,
            transparent 70%
          );
          background-size: 200% 200%;
          animation: hologram-scan 3s linear infinite;
          pointer-events: none;
        }

        @keyframes hologram-scan {
          0% { background-position: 200% 200%; }
          100% { background-position: -200% -200%; }
        }

        .cyber-card-scanlines {
          position: absolute;
          inset: 0;
          background-image: repeating-linear-gradient(
            0deg,
            transparent,
            transparent 2px,
            rgba(0, 255, 255, 0.03) 2px,
            rgba(0, 255, 255, 0.03) 4px
          );
          pointer-events: none;
          animation: scanlines-move 8s linear infinite;
        }

        @keyframes scanlines-move {
          0% { transform: translateY(0); }
          100% { transform: translateY(10px); }
        }

        .cyber-corner {
          position: absolute;
          font-size: 1.5rem;
          color: var(--glow-color);
          animation: corner-pulse 2s ease-in-out infinite;
        }

        .cyber-corner-tl { top: 0; left: 0; }
        .cyber-corner-tr { top: 0; right: 0; }
        .cyber-corner-bl { bottom: 0; left: 0; }
        .cyber-corner-br { bottom: 0; right: 0; }

        @keyframes corner-pulse {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }

        .cyber-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid rgba(0, 255, 255, 0.3);
        }

        .cyber-card-title {
          position: relative;
        }

        .cyber-title-text {
          font-family: 'Orbitron', monospace;
          font-weight: 700;
          font-size: 1.5rem;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--glow-color);
        }

        .cyber-title-glitch {
          position: absolute;
          top: 0;
          left: 0;
          font-family: 'Orbitron', monospace;
          font-weight: 700;
          font-size: 1.5rem;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--glow-color);
          opacity: 0;
          pointer-events: none;
        }

        .cyber-card:hover .cyber-title-glitch {
          animation: title-glitch 0.3s ease-in-out infinite;
        }

        @keyframes title-glitch {
          0%, 100% { opacity: 0; }
          33% {
            opacity: 1;
            transform: translateX(-2px);
            color: #ff00ff;
          }
          66% {
            opacity: 1;
            transform: translateX(2px);
            color: #ffff00;
          }
        }

        .cyber-card-status {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .cyber-status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--glow-color);
          box-shadow: 0 0 10px var(--glow-color);
          animation: status-blink 2s ease-in-out infinite;
        }

        @keyframes status-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        .cyber-status-text {
          font-family: 'Major Mono Display', monospace;
          font-size: 0.8rem;
          color: var(--glow-color);
          opacity: 0.7;
        }

        .cyber-card-content {
          position: relative;
          z-index: 1;
          min-height: 100px;
        }

        .cyber-card-footer {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 30px;
          overflow: hidden;
          opacity: 0.3;
        }

        .cyber-data-stream {
          display: flex;
          animation: data-flow 10s linear infinite;
        }

        @keyframes data-flow {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        .cyber-data-bit {
          font-family: 'Silkscreen', monospace;
          font-size: 0.7rem;
          color: var(--glow-color);
          padding: 0 2px;
        }

        .cyber-mouse-glow {
          position: absolute;
          width: 100px;
          height: 100px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(0, 255, 255, 0.3) 0%,
            transparent 70%
          );
          transform: translate(-50%, -50%);
          pointer-events: none;
          filter: blur(20px);
        }
      `}</style>
    </div>
  )
}
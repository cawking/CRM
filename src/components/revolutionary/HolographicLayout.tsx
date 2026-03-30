'use client'

import { useEffect, useRef, useState } from 'react'

interface HolographicLayoutProps {
  children: React.ReactNode
  title?: string
  variant?: 'matrix' | 'hexagon' | 'circuit'
}

export default function HolographicLayout({
  children,
  title,
  variant = 'matrix'
}: HolographicLayoutProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [gridPattern, setGridPattern] = useState<string[]>([])

  useEffect(() => {
    // 그리드 패턴 생성
    const patterns = {
      matrix: generateMatrixPattern(),
      hexagon: generateHexagonPattern(),
      circuit: generateCircuitPattern()
    }
    setGridPattern(patterns[variant])
  }, [variant])

  function generateMatrixPattern() {
    return Array.from({ length: 50 }).map(() =>
      Array.from({ length: 20 }).map(() =>
        Math.random() > 0.5 ? '1' : '0'
      ).join('')
    )
  }

  function generateHexagonPattern() {
    return Array.from({ length: 30 }).map(() => '⬡')
  }

  function generateCircuitPattern() {
    const circuits = ['━', '┃', '┏', '┓', '┗', '┛', '┣', '┫', '┳', '┻', '╋', '●']
    return Array.from({ length: 100 }).map(() =>
      circuits[Math.floor(Math.random() * circuits.length)]
    )
  }

  return (
    <div ref={containerRef} className="holographic-layout">
      {/* 배경 그리드 패턴 */}
      <div className="holo-grid-bg" aria-hidden="true">
        {variant === 'matrix' && (
          <div className="matrix-rain">
            {gridPattern.map((line, i) => (
              <div key={i} className="matrix-line">
                {line}
              </div>
            ))}
          </div>
        )}
        {variant === 'hexagon' && (
          <div className="hexagon-grid">
            {gridPattern.map((hex, i) => (
              <span key={i} className="hex-cell">{hex}</span>
            ))}
          </div>
        )}
        {variant === 'circuit' && (
          <div className="circuit-board">
            {gridPattern.map((circuit, i) => (
              <span key={i} className="circuit-piece">{circuit}</span>
            ))}
          </div>
        )}
      </div>

      {/* 홀로그래픽 오버레이 */}
      <div className="holo-overlay">
        <div className="holo-scan-line" />
        <div className="holo-glitch-layer" />
      </div>

      {/* 플로팅 파티클 */}
      <div className="floating-particles">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              '--delay': `${i * 0.5}s`,
              '--duration': `${10 + Math.random() * 10}s`,
              '--x': `${Math.random() * 100}%`,
              '--y': `${Math.random() * 100}%`
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* 타이틀 */}
      {title && (
        <div className="holo-title-container">
          <h1 className="holo-title">
            <span className="title-main">{title}</span>
            <span className="title-shadow">{title}</span>
            <span className="title-glitch">{title}</span>
          </h1>
          <div className="title-underline">
            <div className="underline-glow" />
          </div>
        </div>
      )}

      {/* 메인 컨텐츠 */}
      <div className="holo-content">
        <div className="content-frame">
          <div className="frame-corner frame-tl" />
          <div className="frame-corner frame-tr" />
          <div className="frame-corner frame-bl" />
          <div className="frame-corner frame-br" />

          <div className="content-inner">
            {children}
          </div>
        </div>
      </div>

      <style jsx>{`
        .holographic-layout {
          position: relative;
          min-height: 100vh;
          overflow: hidden;
          background: linear-gradient(
            135deg,
            #000 0%,
            #0a0a0f 25%,
            #000 50%,
            #05050a 75%,
            #000 100%
          );
        }

        /* 매트릭스 패턴 */
        .matrix-rain {
          position: absolute;
          inset: 0;
          font-family: 'Silkscreen', monospace;
          font-size: 0.8rem;
          color: #00ff00;
          opacity: 0.1;
          overflow: hidden;
          animation: matrix-fall 20s linear infinite;
        }

        @keyframes matrix-fall {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }

        .matrix-line {
          white-space: pre;
          letter-spacing: 0.5em;
          line-height: 1.2;
        }

        /* 헥사곤 그리드 */
        .hexagon-grid {
          position: absolute;
          inset: 0;
          display: grid;
          grid-template-columns: repeat(auto-fill, 50px);
          gap: 5px;
          opacity: 0.1;
          animation: hex-pulse 4s ease-in-out infinite;
        }

        @keyframes hex-pulse {
          0%, 100% { opacity: 0.1; }
          50% { opacity: 0.2; }
        }

        .hex-cell {
          font-size: 2rem;
          color: #00ffff;
          animation: hex-rotate 10s linear infinite;
        }

        @keyframes hex-rotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        /* 회로 패턴 */
        .circuit-board {
          position: absolute;
          inset: 0;
          display: flex;
          flex-wrap: wrap;
          font-family: monospace;
          font-size: 1.5rem;
          color: #ff00ff;
          opacity: 0.1;
        }

        .circuit-piece {
          animation: circuit-glow 3s ease-in-out infinite;
          animation-delay: calc(var(--i, 0) * 0.1s);
        }

        @keyframes circuit-glow {
          0%, 100% { opacity: 0.1; }
          50% { opacity: 0.3; color: #00ffff; }
        }

        /* 홀로그래픽 오버레이 */
        .holo-overlay {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .holo-scan-line {
          position: absolute;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(
            90deg,
            transparent,
            #00ffff,
            transparent
          );
          animation: scan-vertical 4s linear infinite;
        }

        @keyframes scan-vertical {
          0% { top: -2px; }
          100% { top: 100%; }
        }

        .holo-glitch-layer {
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            0deg,
            transparent 0,
            rgba(255, 0, 255, 0.03) 1px,
            transparent 2px,
            transparent 5px
          );
          animation: glitch-shift 0.5s infinite;
        }

        @keyframes glitch-shift {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-2px); }
          40% { transform: translateX(2px); }
        }

        /* 플로팅 파티클 */
        .floating-particles {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .particle {
          position: absolute;
          width: 2px;
          height: 2px;
          background: #00ffff;
          border-radius: 50%;
          left: var(--x);
          top: var(--y);
          animation:
            float-particle var(--duration) ease-in-out infinite,
            glow-particle 2s ease-in-out infinite;
          animation-delay: var(--delay);
        }

        @keyframes float-particle {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(30px, -30px) scale(1.5);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.8);
          }
        }

        @keyframes glow-particle {
          0%, 100% {
            box-shadow: 0 0 5px #00ffff;
          }
          50% {
            box-shadow: 0 0 20px #00ffff, 0 0 40px #00ffff;
          }
        }

        /* 타이틀 */
        .holo-title-container {
          position: relative;
          text-align: center;
          padding: 3rem 0;
          z-index: 10;
        }

        .holo-title {
          position: relative;
          display: inline-block;
          margin: 0;
        }

        .title-main {
          font-family: 'Climate Crisis', 'Orbitron', sans-serif;
          font-size: clamp(3rem, 10vw, 8rem);
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          background: linear-gradient(
            45deg,
            #00ffff 0%,
            #ff00ff 25%,
            #ffff00 50%,
            #00ffff 75%,
            #ff00ff 100%
          );
          background-size: 200% 200%;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: gradient-shift 3s ease-in-out infinite;
        }

        @keyframes gradient-shift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }

        .title-shadow,
        .title-glitch {
          position: absolute;
          top: 0;
          left: 0;
          font-family: 'Climate Crisis', 'Orbitron', sans-serif;
          font-size: clamp(3rem, 10vw, 8rem);
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          pointer-events: none;
        }

        .title-shadow {
          color: #000;
          transform: translate(3px, 3px);
          opacity: 0.5;
          filter: blur(5px);
        }

        .title-glitch {
          color: #ff00ff;
          opacity: 0;
          animation: title-glitch-effect 3s infinite;
        }

        @keyframes title-glitch-effect {
          0%, 100% { opacity: 0; }
          5% {
            opacity: 0.5;
            transform: translateX(-3px);
          }
          10% {
            opacity: 0.5;
            transform: translateX(3px);
          }
          15% { opacity: 0; }
        }

        .title-underline {
          position: relative;
          width: 300px;
          height: 2px;
          margin: 1rem auto;
          background: linear-gradient(
            90deg,
            transparent,
            #00ffff,
            transparent
          );
        }

        .underline-glow {
          position: absolute;
          inset: 0;
          background: #00ffff;
          filter: blur(10px);
          animation: pulse-glow 2s ease-in-out infinite;
        }

        /* 컨텐츠 프레임 */
        .holo-content {
          position: relative;
          padding: 2rem;
          z-index: 10;
        }

        .content-frame {
          position: relative;
          padding: 2rem;
          background: linear-gradient(
            135deg,
            rgba(0, 0, 0, 0.8),
            rgba(10, 10, 20, 0.8)
          );
          backdrop-filter: blur(10px);
        }

        .frame-corner {
          position: absolute;
          width: 30px;
          height: 30px;
          border: 2px solid #00ffff;
        }

        .frame-tl {
          top: 0;
          left: 0;
          border-right: none;
          border-bottom: none;
        }

        .frame-tr {
          top: 0;
          right: 0;
          border-left: none;
          border-bottom: none;
        }

        .frame-bl {
          bottom: 0;
          left: 0;
          border-right: none;
          border-top: none;
        }

        .frame-br {
          bottom: 0;
          right: 0;
          border-left: none;
          border-top: none;
        }

        .content-inner {
          position: relative;
          z-index: 1;
        }
      `}</style>
    </div>
  )
}
export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 hero-gradient">
      <div className="glass-card rounded-2xl p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: 'var(--aurora-emerald-glow)', border: '1px solid rgba(52,211,153,0.2)' }}>
          <svg className="w-8 h-8" style={{ color: 'var(--aurora-emerald)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--aurora-text)' }}>결제 완료!</h1>
        <p className="mb-6" style={{ color: 'var(--aurora-text-secondary)' }}>
          멤버십 가입이 완료되었습니다.<br />
          담당 조교가 곧 연락드릴 예정입니다.
        </p>
        <a
          href="/"
          className="inline-block font-medium py-2.5 px-6 rounded-xl transition text-sm hover:opacity-80"
          style={{ background: 'linear-gradient(135deg, var(--aurora-primary-dark), var(--aurora-primary))', color: '#fff', boxShadow: '0 2px 12px rgba(99,102,241,0.3)' }}
        >
          홈으로 이동
        </a>
      </div>
    </div>
  )
}

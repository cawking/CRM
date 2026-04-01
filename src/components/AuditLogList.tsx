'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'

type AuditLog = {
  id: string
  action: string
  targetType: string
  targetId: string
  meta: Record<string, any> | null
  createdAt: string
  actor: { id: string; name: string; email: string }
}

const ACTION_COLORS: Record<string, { bg: string; color: string }> = {
  CUSTOMER_CREATED: { bg: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' },
  CUSTOMER_STATUS_CHANGED: { bg: 'rgba(56,189,248,0.15)', color: 'var(--aurora-sky)' },
  CUSTOMER_UPDATED: { bg: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' },
  CUSTOMER_DELETED: { bg: 'var(--aurora-rose-glow)', color: 'var(--aurora-rose)' },
  CUSTOMER_ASSIGNED: { bg: 'rgba(129,140,248,0.15)', color: 'var(--aurora-primary-light)' },
  CONSULTANT_CREATED: { bg: 'var(--aurora-emerald-glow)', color: 'var(--aurora-emerald)' },
  CONSULTANT_UPDATED: { bg: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' },
  CONSULTATION_LOG_ADDED: { bg: 'rgba(129,140,248,0.15)', color: 'var(--aurora-primary-light)' },
  CONSULTANT_PASSWORD_RESET: { bg: 'var(--aurora-amber-glow)', color: 'var(--aurora-amber)' },
  CONSULTANT_EMAIL_CHANGED: { bg: 'var(--aurora-teal-glow)', color: 'var(--aurora-teal)' },
  CONSULTANT_PHONE_CHANGED: { bg: 'var(--aurora-teal-glow)', color: 'var(--aurora-teal)' },
  CONSULTANT_BANK_CHANGED: { bg: 'var(--aurora-teal-glow)', color: 'var(--aurora-teal)' },
}

const FIELD_LABELS: Record<string, string> = {
  name: '고객명', phone: '연락처', email: '이메일', status: '상태',
  callStatus: '통화상태', seminarPaid: '세미나결제', seminarDate: '세미나 참석일', seminarSmsSent: '문자발송',
  attendanceConfirmed: '참석재확인', consultMemo: '상담 메모', adminMemo: '관리자 메모',
  suggestion: '조교단 건의', tradingItem: '거래종목', futuresExperience: '선물경험',
  seed: '시드', investmentStyle: '투자성향', currentConcern: '현재 고민',
  investmentIndicator: '투자지표', age: '나이', consultAvailDate: '상담가능일정',
  consultAvailTime: '상담가능시간', consultAvailSlot: '상담가능 시간대',
  consultNote: '상담 관련 비고', acquisitionChannel: '유입경로',
  exchangeEmail: '거래소 이메일', linkcellId: '링크셀 아이디',
  discordNickname: '디스코드 닉네임', cafeNickname: '카페 닉네임',
  exchangeJoined: '거래소 가입', depositStatus: '입금여부', lectureAccess: '강의개방',
  alumniJoined: '동문회 가입', clubAssigned: '동아리편성',
  discordAuthorized: '디스코드 권한', cafeUpgraded: '카페 등업',
  marketingConsent: '마케팅동의', termsConsent: '이용약관동의', privacyConsent: '개인정보동의',
  utmSource: 'UTM 소스', note: '참고사항', remarks: '비고', version: '버전',
  investPeriod: '투자기간',
  membershipStatus: '멤버십 상태', membershipStartDate: '멤버십 시작일', membershipExpireDate: '멤버십 만료일',
  oldStatus: '이전 상태', newStatus: '변경 상태', customerName: '고객명',
  source: '등록 경로', isActive: '활성 상태', isAssignable: '배정 가능',
  consultantName: '조교명', logType: '이력 유형', contentPreview: '내용 미리보기',
  mustChangePassword: '초기 비밀번호 여부',
  // 이메일 변경 관련
  oldemail: '이전 이메일', newemail: '새 이메일',
  oldEmail: '이전 이메일', newEmail: '새 이메일',
  // 휴대폰/은행계좌 변경 관련
  oldPhone: '이전 휴대폰', newPhone: '새 휴대폰',
  oldBankName: '이전 은행', newBankName: '새 은행',
  oldBankAccount: '이전 계좌', newBankAccount: '새 계좌',
  // 필드명 관련
  field: '변경 필드', oldValue: '이전 값', newValue: '새 값',
  // 조교 관련
  consultantEmail: '조교 이메일',
  // 조교 관련 추가
  consultantId: '조교 ID', reason: '사유',
  // 로그 관련
  logId: '이력 ID', fields: '변경 항목', changes: '변경 내역',
  // 기타
  targetId: '대상 ID', targetType: '대상 유형', action: '작업',
  createdAt: '생성일시', updatedAt: '수정일시',
  userId: '사용자 ID', actorId: '실행자 ID',
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: '대기', ACTIVE: '상담 중', UNASSIGNED: '미배정', CLOSED: '종료',
}

const REASON_LABELS: Record<string, string> = {
  MANUAL_OVERRIDE: '수동 배정', AUTO_ASSIGN: '자동 배정', REASSIGN: '재배정',
}

const SOURCE_LABELS: Record<string, string> = {
  manual: '수동', webhook: '웹훅', stripe: '스트라이프', linkcell: '링크셀', import: '가져오기',
}

const CALL_STATUS_LABELS: Record<string, string> = {
  PENDING: '대기', CONTACTED: '연락완료', NO_ANSWER: '부재중', CALLBACK: '콜백예정', COMPLETED: '완료',
}

function formatValue(key: string, value: any): string {
  if (value === null || value === undefined || value === '') return '(없음)'
  if (value === true) return '예'
  if (value === false) return '아니오'
  if (key === 'oldStatus' || key === 'newStatus' || key === 'status') return STATUS_LABELS[value] ?? value
  if (key === 'reason') return REASON_LABELS[value] ?? value
  if (key === 'source') return SOURCE_LABELS[value] ?? value
  if (key === 'callStatus') return CALL_STATUS_LABELS[value] ?? value
  if (key === 'seminarPaid') return value ? '결제완료' : '미결제'
  if (key === 'seminarSmsSent') return value ? '발송완료' : '미발송'
  if (key === 'attendanceConfirmed') return value ? '확인' : '미확인'
  if (key === 'exchangeJoined' || key === 'depositStatus' || key === 'alumniJoined' || key === 'clubAssigned' || key === 'discordAuthorized' || key === 'cafeUpgraded' || key === 'lectureAccess') return value ? '완료' : '미완료'
  if (key === 'marketingConsent' || key === 'termsConsent' || key === 'privacyConsent') return value ? '동의' : '미동의'
  if (key === 'isActive') return value ? '활성' : '비활성'
  if (key === 'isAssignable') return value ? '가능' : '불가'
  if (key === 'membershipStatus') {
    const ms: Record<string, string> = { NONE: '없음', FIRST_PAYMENT: '첫결제', ACTIVE: '활성', EXPIRED: '만료' }
    return ms[value] ?? value
  }
  if (key === 'mustChangePassword') return value ? '예' : '아니오'
  if (key === 'fields' && Array.isArray(value)) {
    return value.map((f: string) => FIELD_LABELS[f] ?? f).join(', ')
  }
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function describeMeta(action: string, meta: Record<string, any> | null): string {
  if (!meta) return ''
  switch (action) {
    case 'CUSTOMER_CREATED':
      return `${meta.name ?? ''}님을 ${meta.source === 'manual' ? '수동' : ''} 등록`
    case 'CUSTOMER_STATUS_CHANGED':
      return `상태: ${STATUS_LABELS[meta.oldStatus] ?? meta.oldStatus} → ${STATUS_LABELS[meta.newStatus] ?? meta.newStatus}`
    case 'CUSTOMER_DELETED':
      return `${meta.customerName ?? ''}님 삭제`
    case 'CUSTOMER_ASSIGNED':
      return meta.consultantName ? `${meta.consultantName}에게 배정` : '배정 변경'
    case 'CUSTOMER_UPDATED': {
      const changes = meta.changes as Record<string, { from: any; to: any }> | undefined
      if (!changes) return '정보 수정'
      const fields = Object.keys(changes).map((k) => FIELD_LABELS[k] ?? k)
      return `${fields.join(', ')} 수정`
    }
    case 'CONSULTANT_CREATED':
      return meta.name ? `${meta.name} 생성` : '조교 생성'
    case 'CONSULTANT_UPDATED':
      return meta.name ? `${meta.name} 수정` : '조교 수정'
    case 'CONSULTATION_LOG_ADDED':
      return `${meta.logType ? `[${meta.logType}] ` : ''}${meta.contentPreview ?? '상담 이력 추가'}`
    case 'CONSULTANT_PASSWORD_RESET':
      return meta.consultantName ? `${meta.consultantName} 비밀번호 초기화` : '비밀번호 초기화'
    case 'CONSULTANT_EMAIL_CHANGED':
      return meta.consultantName ? `${meta.consultantName} 이메일 변경` : '이메일 변경'
    case 'CONSULTANT_PHONE_CHANGED':
      return meta.consultantName ? `${meta.consultantName} 휴대폰 변경` : '휴대폰 변경'
    case 'CONSULTANT_BANK_CHANGED':
      return meta.consultantName ? `${meta.consultantName} 은행계좌 변경` : '은행계좌 변경'
    default:
      return ''
  }
}

export default function AuditLogList({ logs }: { logs: AuditLog[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const t = useTranslations('audit')

  const ACTION_LABELS: Record<string, string> = {
    CUSTOMER_CREATED: t('actionCustomerCreated'),
    CUSTOMER_STATUS_CHANGED: t('actionCustomerStatusChanged'),
    CUSTOMER_UPDATED: t('actionCustomerUpdated'),
    CUSTOMER_DELETED: t('actionCustomerDeleted'),
    CUSTOMER_ASSIGNED: t('actionCustomerAssigned'),
    CONSULTANT_CREATED: t('actionConsultantCreated'),
    CONSULTANT_UPDATED: t('actionConsultantUpdated'),
    CONSULTATION_LOG_ADDED: t('actionConsultationLogAdded'),
    CONSULTANT_PASSWORD_RESET: t('actionConsultantPasswordReset'),
    CONSULTANT_EMAIL_CHANGED: t('actionConsultantEmailChanged'),
    CONSULTANT_PHONE_CHANGED: t('actionConsultantPhoneChanged'),
    CONSULTANT_BANK_CHANGED: t('actionConsultantBankChanged'),
  }

  return (
    <div className="glass-card overflow-hidden">
      <table className="w-full text-[15px]">
        <thead>
          <tr style={{ background: 'var(--aurora-surface-3)', borderBottom: '1px solid var(--aurora-border-strong)' }}>
            <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colTime')}</th>
            <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colType')}</th>
            <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colActor')}</th>
            <th className="text-left px-4 py-3 text-[15px] font-semibold" style={{ color: 'var(--aurora-text-secondary)' }}>{t('colContent')}</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => {
            const isExpanded = expandedId === log.id
            const description = describeMeta(log.action, log.meta)
            const actionColor = ACTION_COLORS[log.action] ?? { bg: 'var(--aurora-surface-4)', color: 'var(--aurora-text-muted)' }
            const changes = log.action === 'CUSTOMER_UPDATED' && log.meta?.changes
              ? (log.meta.changes as Record<string, { from: any; to: any }>)
              : null

            return (
              <tr
                key={log.id}
                onClick={() => setExpandedId(isExpanded ? null : log.id)}
                role="button"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedId(isExpanded ? null : log.id) }
                }}
                tabIndex={0}
                className="cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset"
                style={{
                  borderBottom: '1px solid var(--aurora-border)',
                  '--tw-ring-color': 'var(--aurora-primary)',
                } as any}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--aurora-surface-3)' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
              >
                <td className="px-4 py-3 text-[15px] tabular-nums whitespace-nowrap align-top" style={{ color: 'var(--aurora-text-muted)' }}>
                  {new Date(log.createdAt).toLocaleString('ko-KR', {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
                  })}
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="text-[15px] font-medium px-2 py-0.5 rounded-full"
                    style={{ background: actionColor.bg, color: actionColor.color }}>
                    {ACTION_LABELS[log.action] ?? log.action}
                  </span>
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="text-[15px] font-medium" style={{ color: 'var(--aurora-text-secondary)' }}>{log.actor.name}</span>
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="text-[15px]" style={{ color: 'var(--aurora-text-secondary)' }}>{description || '—'}</div>

                  {changes && (
                    <div className="mt-2 space-y-1">
                      {Object.entries(changes).map(([field, { from, to }]) => (
                        <div key={field} className="flex items-center gap-2 text-[15px]">
                          <span className="font-medium min-w-[80px]" style={{ color: 'var(--aurora-text-muted)' }}>{FIELD_LABELS[field] ?? field}</span>
                          <span className="line-through" style={{ color: 'var(--aurora-rose)' }}>{formatValue(field, from)}</span>
                          <span style={{ color: 'var(--aurora-text-muted)' }}>→</span>
                          <span className="font-medium" style={{ color: 'var(--aurora-emerald)' }}>{formatValue(field, to)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {isExpanded && log.meta && !changes && (
                    <div className="mt-2 p-3 rounded-lg" style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }}>
                      <div className="space-y-1">
                        {Object.entries(log.meta).map(([key, value]) => (
                          <div key={key} className="flex gap-2 text-[15px]">
                            <span className="font-medium min-w-[80px]" style={{ color: 'var(--aurora-text-muted)' }}>{FIELD_LABELS[key] ?? key}</span>
                            <span style={{ color: 'var(--aurora-text-secondary)' }}>{formatValue(key, value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {isExpanded && !log.meta && (
                    <p className="mt-2 text-[15px]" style={{ color: 'var(--aurora-text-muted)' }}>{t('noDetail')}</p>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

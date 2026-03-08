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

const ACTION_COLORS: Record<string, string> = {
  CUSTOMER_CREATED: 'bg-green-100 text-green-700',
  CUSTOMER_STATUS_CHANGED: 'bg-blue-100 text-blue-700',
  CUSTOMER_UPDATED: 'bg-yellow-100 text-yellow-700',
  CUSTOMER_DELETED: 'bg-red-100 text-red-700',
  CUSTOMER_ASSIGNED: 'bg-purple-100 text-purple-700',
  CONSULTANT_CREATED: 'bg-green-100 text-green-700',
  CONSULTANT_UPDATED: 'bg-yellow-100 text-yellow-700',
  CONSULTATION_LOG_ADDED: 'bg-indigo-100 text-indigo-700',
  CONSULTANT_PASSWORD_RESET: 'bg-orange-100 text-orange-700',
  CONSULTANT_EMAIL_CHANGED: 'bg-cyan-100 text-cyan-700',
}

const FIELD_LABELS: Record<string, string> = {
  name: '고객명', phone: '연락처', email: '이메일', status: '상태',
  callStatus: '통화상태', seminarPaid: '세미나결제', seminarDate: '세미나 희망일',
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
  marketingConsent: '마케팅동의', utmSource: 'UTM 소스',
  note: '참고사항', remarks: '비고', version: '버전',
  oldStatus: '이전 상태', newStatus: '변경 상태', customerName: '고객명',
  source: '등록 경로', isActive: '활성 상태', isAssignable: '배정 가능',
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: '대기', ACTIVE: '상담 중', UNASSIGNED: '미배정', CLOSED: '종료',
}

function formatValue(key: string, value: any): string {
  if (value === null || value === undefined || value === '') return '(없음)'
  if (value === true) return 'YES'
  if (value === false) return 'NO'
  if (key === 'oldStatus' || key === 'newStatus' || key === 'status') return STATUS_LABELS[value] ?? value
  if (key === 'seminarPaid') return value ? '결제완료' : '미결제'
  if (key === 'attendanceConfirmed') return value ? '확인' : '미확인'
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
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50">
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colTime')}</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colType')}</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colActor')}</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500">{t('colContent')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {logs.map((log) => {
            const isExpanded = expandedId === log.id
            const description = describeMeta(log.action, log.meta)
            const actionColor = ACTION_COLORS[log.action] ?? 'bg-gray-100 text-gray-600'
            const changes = log.action === 'CUSTOMER_UPDATED' && log.meta?.changes
              ? (log.meta.changes as Record<string, { from: any; to: any }>)
              : null

            return (
              <tr
                key={log.id}
                onClick={() => setExpandedId(isExpanded ? null : log.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setExpandedId(isExpanded ? null : log.id)
                }}
                tabIndex={0}
                className="hover:bg-gray-50 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
              >
                <td className="px-4 py-3 text-xs text-gray-400 tabular-nums whitespace-nowrap align-top">
                  {new Date(log.createdAt).toLocaleString('ko-KR', {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
                  })}
                </td>
                <td className="px-4 py-3 align-top">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${actionColor}`}>
                    {ACTION_LABELS[log.action] ?? log.action}
                  </span>
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="text-xs text-gray-700 font-medium">{log.actor.name}</span>
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="text-xs text-gray-700">{description || '—'}</div>

                  {/* 변경 전/후 값 항상 표시 */}
                  {changes && (
                    <div className="mt-2 space-y-1">
                      {Object.entries(changes).map(([field, { from, to }]) => (
                        <div key={field} className="flex items-center gap-2 text-xs">
                          <span className="text-gray-500 font-medium min-w-[80px]">{FIELD_LABELS[field] ?? field}</span>
                          <span className="text-red-500 line-through">{formatValue(field, from)}</span>
                          <span className="text-gray-400">→</span>
                          <span className="text-green-600 font-medium">{formatValue(field, to)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 확장 시 기타 메타 표시 */}
                  {isExpanded && log.meta && !changes && (
                    <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                      <div className="space-y-1">
                        {Object.entries(log.meta).map(([key, value]) => (
                          <div key={key} className="flex gap-2 text-xs">
                            <span className="text-gray-500 font-medium min-w-[80px]">{FIELD_LABELS[key] ?? key}</span>
                            <span className="text-gray-700">{formatValue(key, value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {isExpanded && !log.meta && (
                    <p className="mt-2 text-xs text-gray-400">{t('noDetail')}</p>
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

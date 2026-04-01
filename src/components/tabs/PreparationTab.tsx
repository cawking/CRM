'use client'

import React from 'react'

const hoverProps = {
  style: { padding: '6px 8px', borderRadius: '8px', transition: 'background-color 0.15s, box-shadow 0.15s', cursor: 'pointer' } as React.CSSProperties,
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.backgroundColor = 'rgba(129,140,248,0.12)'
    e.currentTarget.style.boxShadow = 'inset 0 0 0 1px rgba(129,140,248,0.25)'
  },
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.backgroundColor = ''
    e.currentTarget.style.boxShadow = ''
  },
}

type PreparationTabProps = {
  form: Record<string, any>
  set: (field: string, value: any) => void
  isAdmin: boolean
  t: Record<string, string>
  inputCls: string
  inputStyle: any
  readonlyStyle: any
  labelCls: string
  labelStyle: any
  selectPlaceholder: string
}

export default function PreparationTab({
  form,
  set,
  isAdmin,
  t,
  inputCls,
  inputStyle,
  readonlyStyle,
  labelCls,
  labelStyle,
  selectPlaceholder,
}: PreparationTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-12 mb-1">
          <span className="text-[15px] font-extrabold px-3 py-1.5 rounded-md shadow-sm tracking-wide" style={{ background: 'var(--aurora-rose)', color: '#fff' }}>
            관리자 전용 항목
          </span>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldExchangeJoined ?? '거래소 가입'}</label>
          <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.exchangeJoined ?? ''} disabled={!isAdmin} onChange={(e) => set('exchangeJoined', e.target.value || null)}>
            <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
          </select>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldDepositStatus ?? '입금여부'}</label>
          <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.depositStatus ?? ''} disabled={!isAdmin} onChange={(e) => set('depositStatus', e.target.value || null)}>
            <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
          </select>
        </div>
        <div className="md:col-span-4" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldLectureAccess ?? '강의개방 여부'}</label>
          <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.lectureAccess ?? ''} disabled={!isAdmin} onChange={(e) => set('lectureAccess', e.target.value || null)}>
            <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option><option value="1주차">1주차</option><option value="2주차 완료">2주차 완료</option>
          </select>
        </div>

        <div className="md:col-span-3" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldAlumniJoined ?? '동문회 가입'}</label>
          <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.alumniJoined ?? ''} disabled={!isAdmin} onChange={(e) => set('alumniJoined', e.target.value || null)}>
            <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
          </select>
        </div>
        <div className="md:col-span-3" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldClubAssigned ?? '동아리편성'}</label>
          <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.clubAssigned ?? ''} disabled={!isAdmin} onChange={(e) => set('clubAssigned', e.target.value || null)}>
            <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
          </select>
        </div>
        <div className="md:col-span-3" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldDiscordAuthorized ?? '디스코드 권한'}</label>
          <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.discordAuthorized ?? ''} disabled={!isAdmin} onChange={(e) => set('discordAuthorized', e.target.value || null)}>
            <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
          </select>
        </div>
        <div className="md:col-span-3" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldCafeUpgraded ?? '카페 등업'}</label>
          <select className={inputCls} style={isAdmin ? inputStyle : readonlyStyle} value={form.cafeUpgraded ?? ''} disabled={!isAdmin} onChange={(e) => set('cafeUpgraded', e.target.value || null)}>
            <option value="">{selectPlaceholder}</option><option value="NO">NO</option><option value="YES">YES</option>
          </select>
        </div>

        <div className="md:col-span-12 my-2"><hr style={{ borderColor: 'var(--aurora-border)' }} /></div>

        <div className="md:col-span-12">
          <div className="p-3 rounded-lg flex items-center shadow-sm" style={{ background: 'var(--aurora-surface-3)', border: '1px solid var(--aurora-border)' }}>
            <button
              type="button"
              role="switch"
              aria-checked={form.attendanceConfirmed ?? false}
              onClick={() => set('attendanceConfirmed', !(form.attendanceConfirmed ?? false))}
              className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
              style={{ background: form.attendanceConfirmed ? 'var(--aurora-primary)' : 'var(--aurora-surface-4)' }}
            >
              <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform duration-200 ease-in-out ${form.attendanceConfirmed ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
            <label className="ml-3 font-bold text-[15px] mb-0 cursor-pointer" style={{ color: 'var(--aurora-primary)' }} onClick={() => set('attendanceConfirmed', !(form.attendanceConfirmed ?? false))}>
              {t.fieldAttendanceConfirmed ?? '참석 재확인 (세미나 안내 완료)'}
            </label>
          </div>
        </div>

        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldExchangeEmail ?? '거래소 이메일'}</label>
          <input type="text" className={inputCls} style={inputStyle} value={form.exchangeEmail ?? ''} onChange={(e) => set('exchangeEmail', e.target.value)} />
        </div>
        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldLinkcellId ?? '링크셀 아이디'}</label>
          <input type="text" className={inputCls} style={inputStyle} value={form.linkcellId ?? ''} onChange={(e) => set('linkcellId', e.target.value)} />
        </div>
        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldDiscordNickname ?? '디스코드 닉네임'}</label>
          <input type="text" className={inputCls} style={inputStyle} value={form.discordNickname ?? ''} onChange={(e) => set('discordNickname', e.target.value)} />
        </div>
        <div className="md:col-span-6" {...hoverProps}>
          <label className={labelCls} style={labelStyle}>{t.fieldCafeNickname ?? '카페 닉네임'}</label>
          <input type="text" className={inputCls} style={inputStyle} value={form.cafeNickname ?? ''} onChange={(e) => set('cafeNickname', e.target.value)} />
        </div>
      </div>
    </div>
  )
}

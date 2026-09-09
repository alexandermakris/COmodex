// RecruitmentAssessment.jsx — five short commodity-desk judgement scenarios
// (engine/recruitment.js), presented one at a time. Deliberately short —
// roughly 60-90 seconds for a normal player, not a multiple-choice exam.

import React, { useState } from 'react'
import useFillScale, { CANVAS_W, CANVAS_H } from '../shared/useFillScale.js'
import { SCENARIOS } from '../../engine/recruitment.js'
import { sfx } from '../../utils/sound.js'

const SERIF = "'Playfair Display', Georgia, serif"
const GOLD = '#C9A063'
const GOLD_BRIGHT = '#E4C078'
const INK = {
  ground: '#0A0908', cardTop: '#14110D', cardBot: '#0D0B09',
  edgeA: '#2A241C', edgeB: '#2E2921', edgeC: '#3A3226',
  txtHi: '#F1ECE2', txtBody: '#EDE8DE', txtDim: '#B4B4B2', txtFaint: '#8E8B86', txtGhost: '#6E6B66',
}

export default function RecruitmentAssessment({ onComplete }) {
  const [fitRef, scale] = useFillScale()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState([])
  const [picked, setPicked] = useState(null)

  const scenario = SCENARIOS[step]
  const isLast = step === SCENARIOS.length - 1

  const choose = (optId) => {
    if (picked) return
    sfx.click()
    setPicked(optId)
    setTimeout(() => {
      const next = [...answers, optId]
      if (isLast) { onComplete(next); return }
      setAnswers(next)
      setPicked(null)
      setStep(s => s + 1)
    }, 420)
  }

  return (
    <div ref={fitRef} className="h-screen w-full overflow-hidden flex flex-col justify-center" style={{ background: INK.ground }}>
      <div style={{ height: CANVAS_H * scale, width: CANVAS_W * scale, margin: '0 auto' }}>
        <div className="relative" style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${scale})`, transformOrigin: 'top left', background: INK.ground }}>

          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 58, borderBottom: `1px solid ${INK.edgeB}`,
            display: 'flex', alignItems: 'center', padding: '0 30px', gap: 20 }}>
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: INK.txtGhost }}>CAREER</span>
            <span style={{ fontSize: 10, color: INK.edgeC }}>❯</span>
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD_BRIGHT }}>RECRUITMENT ASSESSMENT</span>
            <div style={{ flex: 1, textAlign: 'center', fontFamily: SERIF, fontSize: 17, fontWeight: 600, letterSpacing: '0.3em', color: INK.txtBody }}>COMMODEX</div>
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, letterSpacing: '0.14em', color: INK.txtGhost }}>
              {step + 1} / {SCENARIOS.length}
            </span>
          </div>

          <div style={{ position: 'absolute', left: 0, right: 0, top: 58, height: 3, background: INK.edgeB }}>
            <div style={{ height: '100%', width: `${((step + (picked ? 1 : 0)) / SCENARIOS.length) * 100}%`,
              background: `linear-gradient(90deg,${GOLD},${GOLD_BRIGHT})`, transition: 'width 0.4s ease' }} />
          </div>

          <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 900 }} key={scenario.id}>
            <div style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, letterSpacing: '0.3em', color: '#9A7A4C', marginBottom: 18 }}>
              {scenario.kicker}
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 27, fontWeight: 500, color: INK.txtHi, textAlign: 'center', lineHeight: 1.4, marginBottom: 40 }}>
              {scenario.prompt}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {scenario.options.map(opt => {
                const isPicked = picked === opt.id
                return (
                  <button key={opt.id} onClick={() => choose(opt.id)} disabled={!!picked}
                    style={{ textAlign: 'left', padding: '18px 24px', cursor: picked ? 'default' : 'pointer',
                      background: isPicked ? 'linear-gradient(180deg,rgba(228,192,120,0.16),rgba(228,192,120,0.05))' : `linear-gradient(180deg,${INK.cardTop},${INK.cardBot})`,
                      border: `1px solid ${isPicked ? GOLD_BRIGHT : INK.edgeA}`, transition: 'border-color 0.2s, background 0.2s',
                      opacity: picked && !isPicked ? 0.4 : 1 }}>
                    <span style={{ fontFamily: SERIF, fontSize: 16, color: isPicked ? GOLD_BRIGHT : INK.txtBody, lineHeight: 1.5 }}>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

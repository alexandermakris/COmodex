// InboxPage.jsx — the email client, per the approved design: a two-level
// header (INBOX | DESK CHAT, then INBOX | ARCHIVE), letter rows with
// circular glyphs and unread dots, and a wide reading pane.
//
// Mail derives from real career state (engine/mailbox.js): INBOX is every
// current letter, ARCHIVE the ones already read. DESK CHAT is the desk's
// journal — the running log of closes, situations, and desk life — as a
// feed. Opening a letter marks it read, which clears the OFFICE badge.

import React, { useEffect, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { buildMailbox } from '../../engine/mailbox.js'
import { SERIF, SANS, INK, careerDate } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

// A stable desk-hours timestamp per letter (presentation only).
function timeFor(id = '') {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const hour = 7 + (h % 10)
  const minute = (h >> 4) % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

// Internal memos (desk leadership) read as documents; the rest as letters.
const isMemo = (m) => /head of desk|human capital|chief|risk|compliance/i.test(m.from || '')

function RowGlyph({ memo, unread }) {
  const s = { stroke: INK.gold, strokeWidth: 1.5, fill: 'none' }
  return (
    <span className="relative inline-block" style={{ width: 46, height: 46 }}>
      <span className="absolute inset-0 rounded-full" style={{ border: `1.5px solid ${INK.gold}`,
        opacity: 0.85 }} />
      <svg className="absolute" style={{ left: 12, top: 12 }} width="22" height="22"
        viewBox="0 0 22 22" aria-hidden="true">
        {memo ? <>
          <path d="M5.5 2.5h8l3 3v14h-11z" {...s} />
          <path d="M8 9h6M8 12.5h6M8 16h4" {...s} />
        </> : <>
          <rect x="3" y="5" width="16" height="12" {...s} />
          <path d="M3.5 5.8L11 12l7.5-6.2" {...s} />
        </>}
      </svg>
      {unread && <span className="absolute rounded-full" style={{ left: -1, top: -1, width: 9,
        height: 9, background: INK.goldBright }} />}
    </span>
  )
}

export default function InboxPage({ onNav }) {
  const { state, dispatch } = useStore()
  const mail = buildMailbox(state)
  const read = new Set(state.mailRead || [])

  const [mode, setMode] = useState('inbox')       // inbox | chat
  const [folder, setFolder] = useState('inbox')   // inbox | archive
  const [openId, setOpenId] = useState(mail[0]?.id || null)
  const [chatId, setChatId] = useState(null)

  const letters = folder === 'archive' ? mail.filter(m => read.has(m.id)) : mail
  const open = mail.find(m => m.id === openId) || letters[0]

  // The desk's running log, newest first.
  const journal = [...(state.journal || [])].reverse().slice(0, 40)
    .map((j, i) => ({ ...j, _id: `${i}-${j.day}` }))
  const chat = chatId != null ? journal.find(j => j._id === chatId) : journal[0]

  // Whatever sits in the reading pane counts as read — including the letter
  // shown automatically on arrival. This is what clears the OFFICE badge.
  useEffect(() => {
    if (mode === 'inbox' && open && !read.has(open.id)) {
      dispatch({ type: 'MARK_MAIL_READ', id: open.id })
    }
  }, [mode, open?.id])  // eslint-disable-line react-hooks/exhaustive-deps

  const topTab = (key, label) => (
    <button key={key} onClick={() => { sfx.click(); setMode(key) }}
      className="relative" style={{ fontFamily: SERIF, fontSize: 17, letterSpacing: '0.12em',
        color: mode === key ? INK.goldBright : INK.body, background: 'transparent', border: 'none',
        padding: '0 6px 14px', cursor: 'pointer' }}>
      {label}
      {mode === key && <span className="absolute" style={{ left: 0, right: 0, bottom: -1,
        height: 2, background: INK.gold }} />}
    </button>
  )

  return (
    <>
      {/* ── letter list ── */}
      <Tile x={62} y={228} w={570} h={680}>
        <div className="flex" style={{ padding: '24px 30px 0', gap: 40,
          borderBottom: `1px solid ${INK.rule}` }}>
          {topTab('inbox', 'INBOX')}
          {topTab('chat', 'DESK CHAT')}
        </div>

        {mode === 'inbox' && (
          <>
            <div className="flex items-center" style={{ padding: '14px 36px 12px', gap: 18,
              borderBottom: `1px solid ${INK.rule}` }}>
              {[['inbox', 'INBOX'], ['archive', 'ARCHIVE']].map(([k, label], i) => (
                <React.Fragment key={k}>
                  {i > 0 && <span style={{ width: 1, height: 13, background: INK.rule }} />}
                  <button onClick={() => { sfx.click(); setFolder(k) }}
                    style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 600,
                      letterSpacing: '0.2em', color: folder === k ? INK.goldBright : INK.dim,
                      background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}>
                    {label}
                  </button>
                </React.Fragment>
              ))}
            </div>
            <div className="absolute overflow-y-auto" style={{ left: 0, right: 0, top: 128, bottom: 0 }}>
              {letters.map(m => {
                const unread = !read.has(m.id)
                const on = open?.id === m.id
                return (
                  <button key={m.id} onClick={() => { sfx.click(); setOpenId(m.id) }}
                    className="w-full text-left relative"
                    style={{ padding: '19px 30px 19px 26px',
                      background: on ? 'rgba(201,160,99,0.10)' : 'transparent',
                      borderLeft: on ? `3px solid ${INK.gold}` : '3px solid transparent',
                      borderBottom: `1px solid ${INK.rule}`, cursor: 'pointer' }}>
                    <div className="flex items-center" style={{ gap: 20 }}>
                      <RowGlyph memo={isMemo(m)} unread={unread} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex items-baseline justify-between">
                          <span style={{ fontFamily: SERIF, fontSize: 18.5,
                            color: unread ? '#EDE8DE' : INK.body, whiteSpace: 'nowrap',
                            overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 330 }}>
                            {m.from}
                          </span>
                          <span style={{ fontFamily: SANS, fontSize: 12, color: INK.faint }}>
                            {careerDate(state, m.day).split(',')[0]}
                          </span>
                        </div>
                        <div style={{ fontFamily: SANS, fontSize: 13.5, marginTop: 5,
                          color: unread ? '#CFCBC4' : INK.dim, whiteSpace: 'nowrap',
                          overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {m.subject}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
              {!letters.length && (
                <div style={{ padding: '30px 36px', fontFamily: SANS, fontSize: 13, color: INK.dim }}>
                  {folder === 'archive' ? 'Nothing filed yet.' : 'No letters.'}
                </div>
              )}
            </div>
          </>
        )}

        {mode === 'chat' && (
          <div className="absolute overflow-y-auto" style={{ left: 0, right: 0, top: 62, bottom: 0 }}>
            {journal.map(j => {
              const on = chat && chat._id === j._id
              return (
                <button key={j._id} onClick={() => { sfx.click(); setChatId(j._id) }}
                  className="w-full text-left"
                  style={{ padding: '15px 30px', background: on ? 'rgba(201,160,99,0.10)' : 'transparent',
                    borderLeft: on ? `3px solid ${INK.gold}` : '3px solid transparent',
                    borderBottom: `1px solid ${INK.rule}`, cursor: 'pointer' }}>
                  <div className="flex items-baseline justify-between">
                    <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                      letterSpacing: '0.18em', color: INK.gold }}>
                      {(j.kind || 'desk').toUpperCase()}
                    </span>
                    <span style={{ fontFamily: SANS, fontSize: 11.5, color: INK.faint }}>
                      {careerDate(state, j.day).split(',')[0]}
                    </span>
                  </div>
                  <div style={{ fontFamily: SERIF, fontSize: 15.5, color: '#CFC9BF', marginTop: 6,
                    lineHeight: '23px', maxHeight: 46, overflow: 'hidden' }}>
                    {j.text}
                  </div>
                </button>
              )
            })}
            {!journal.length && (
              <div style={{ padding: '30px 36px', fontFamily: SANS, fontSize: 13, color: INK.dim }}>
                The desk is quiet. Chatter builds as you trade.
              </div>
            )}
          </div>
        )}
      </Tile>

      {/* ── reading pane ── */}
      <Tile x={648} y={228} w={968} h={680}>
        {mode === 'inbox' && open && (
          <div className="absolute inset-0 overflow-y-auto" style={{ padding: '42px 52px' }}>
            <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.24em',
              color: INK.gold }}>COMMODEX · INTERNAL</div>
            <div style={{ fontFamily: SERIF, fontSize: 34, color: '#EDE8DE', marginTop: 18,
              lineHeight: 1.2 }}>
              {open.subject.replace(/^\[|\]$/g, '')}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 13.5, color: INK.dim, marginTop: 12 }}>
              {open.from} <span style={{ color: INK.faint }}>•</span> {careerDate(state, open.day)}
              {' '}<span style={{ color: INK.faint }}>•</span> {timeFor(open.id)}
            </div>
            <div style={{ height: 1, background: INK.rule, margin: '26px 0 30px' }} />
            <div style={{ fontFamily: SANS, fontSize: 15.5, lineHeight: '27px', color: '#CFC9BF',
              whiteSpace: 'pre-line', maxWidth: 780 }}>
              {open.body}
            </div>
            {open.route && (
              <button onClick={() => { sfx.click(); onNav(open.route) }}
                style={{ marginTop: 34, fontFamily: SANS, fontSize: 12, fontWeight: 600,
                  letterSpacing: '0.18em', color: INK.goldBright, background: 'transparent',
                  border: `1px solid #6E5836`, padding: '11px 22px', cursor: 'pointer' }}>
                GO THERE →
              </button>
            )}
          </div>
        )}
        {mode === 'inbox' && !open && (
          <div style={{ padding: '42px 52px', fontFamily: SANS, fontSize: 13, color: INK.dim }}>
            Select a letter.
          </div>
        )}
        {mode === 'chat' && (
          <div className="absolute inset-0 overflow-y-auto" style={{ padding: '42px 52px' }}>
            <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.24em',
              color: INK.gold }}>THE DESK · CHATTER</div>
            {chat ? (
              <>
                <div style={{ fontFamily: SERIF, fontSize: 30, color: '#EDE8DE', marginTop: 18,
                  lineHeight: 1.25 }}>
                  {(chat.kind || 'Desk').charAt(0).toUpperCase() + (chat.kind || 'desk').slice(1)}
                  {' — '}{careerDate(state, chat.day)}
                </div>
                <div style={{ height: 1, background: INK.rule, margin: '26px 0 30px' }} />
                <div style={{ fontFamily: SERIF, fontSize: 18, lineHeight: '31px', color: '#CFC9BF',
                  maxWidth: 780 }}>
                  {chat.text}
                </div>
              </>
            ) : (
              <div style={{ marginTop: 20, fontFamily: SANS, fontSize: 13, color: INK.dim }}>
                Nothing logged yet — the journal fills as the desk trades.
              </div>
            )}
          </div>
        )}
      </Tile>
    </>
  )
}

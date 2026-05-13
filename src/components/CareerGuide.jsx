import React, { useState } from 'react'
import { CAREER_GUIDE } from '../data/careerGuide.js'

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'firmTypes', label: 'Firm Types' },
  { key: 'roles', label: 'Roles & Ladder' },
  { key: 'breakIn', label: 'How to Break In' },
  { key: 'interview', label: 'Interview Prep' },
  { key: 'resources', label: 'Resources' },
]

export default function CareerGuide() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="flex-1 overflow-y-auto bg-bg-primary max-w-4xl mx-auto w-full px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-h font-bold text-text-primary mb-1">Career Guide</h1>
        <p className="text-micro text-text-secondary">
          Everything you need to understand, enter, and advance in commodity trading.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-border pb-3">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-3 py-1.5 rounded-md text-data transition-colors ${
              activeTab === key
                ? 'bg-gold text-bg-primary font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'firmTypes' && <FirmTypesTab />}
        {activeTab === 'roles' && <RolesTab />}
        {activeTab === 'breakIn' && <BreakInTab />}
        {activeTab === 'interview' && <InterviewTab />}
        {activeTab === 'resources' && <ResourcesTab />}
      </div>
    </div>
  )
}

/* ── Overview ─────────────────────────────────────────────────────────────── */
function OverviewTab() {
  const { overview } = CAREER_GUIDE
  return (
    <div className="card">
      <h2 className="text-h font-bold text-gold mb-4">{overview.title}</h2>
      <div className="space-y-4">
        {overview.body.split('\n\n').map((para, i) => (
          <p key={i} className="text-data text-text-secondary leading-relaxed">
            {para}
          </p>
        ))}
      </div>
    </div>
  )
}

/* ── Firm Types ───────────────────────────────────────────────────────────── */
function FirmTypesTab() {
  return (
    <div className="grid gap-4 sm:grid-cols-1">
      {CAREER_GUIDE.firmTypes.map((firm) => (
        <div key={firm.name} className="card flex flex-col gap-3">
          <h2 className="text-h font-bold text-gold">{firm.name}</h2>
          <p className="text-data text-text-secondary leading-relaxed">{firm.description}</p>

          {firm.examples.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {firm.examples.map((ex) => (
                <span key={ex} className="chip border border-border text-micro text-text-secondary">
                  {ex}
                </span>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3 mt-1">
            <div>
              <p className="text-micro font-semibold text-profit uppercase tracking-wider mb-2">Pros</p>
              <ul className="space-y-1">
                {firm.pros.map((p, i) => (
                  <li key={i} className="text-micro text-text-secondary flex gap-2">
                    <span className="text-profit shrink-0">+</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-micro font-semibold text-loss uppercase tracking-wider mb-2">Cons</p>
              <ul className="space-y-1">
                {firm.cons.map((c, i) => (
                  <li key={i} className="text-micro text-text-secondary flex gap-2">
                    <span className="text-loss shrink-0">–</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ── Roles & Ladder ───────────────────────────────────────────────────────── */
function RolesTab() {
  return (
    <div className="relative">
      {/* Vertical timeline line */}
      <div className="absolute left-4 top-0 bottom-0 w-px bg-border hidden sm:block" />

      <div className="space-y-4">
        {CAREER_GUIDE.roles.map((role, i) => (
          <div key={role.title} className="sm:pl-12 relative">
            {/* Timeline dot */}
            <div
              className="absolute left-2.5 top-4 w-3 h-3 rounded-full border-2 border-gold bg-bg-primary hidden sm:block"
              style={{ transform: 'translateX(-50%)' }}
            />

            <div className="card flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <span className="text-micro text-text-secondary font-semibold uppercase tracking-wider">
                    Level {i + 1}
                  </span>
                  <h2 className="text-h font-bold text-gold">{role.title}</h2>
                </div>
                <span className="chip border border-gold text-gold text-micro shrink-0">
                  {role.salary.split('.')[0]}
                </span>
              </div>

              <p className="text-data text-text-secondary leading-relaxed">{role.description}</p>

              <div className="border-t border-border pt-3">
                <p className="text-micro font-semibold text-text-primary mb-1">Typical Day</p>
                <p className="text-micro text-text-secondary leading-relaxed">{role.typicalDay}</p>
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-micro font-semibold text-text-primary mb-1">Career Path</p>
                <p className="text-micro text-text-secondary leading-relaxed">{role.path}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── How to Break In ──────────────────────────────────────────────────────── */
function BreakInTab() {
  return (
    <div className="space-y-3">
      {CAREER_GUIDE.howToBreakIn.map(({ step, title, description }) => (
        <div key={step} className="card flex gap-4">
          <div
            className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-bg-primary text-data"
            style={{ background: '#C8A84B' }}
          >
            {step}
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-data font-semibold text-text-primary">{title}</p>
            <p className="text-micro text-text-secondary leading-relaxed">{description}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ── Interview Prep ───────────────────────────────────────────────────────── */
function InterviewTab() {
  const [openIndex, setOpenIndex] = useState(null)

  return (
    <div className="space-y-2">
      <p className="text-micro text-text-secondary mb-4">
        {CAREER_GUIDE.interviewQuestions.length} real interview questions with hints on what interviewers want to hear.
        Tap a question to reveal the hint.
      </p>
      {CAREER_GUIDE.interviewQuestions.map(({ question, hint }, i) => (
        <div key={i} className="card">
          <button
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            className="w-full text-left flex items-start justify-between gap-3"
          >
            <span className="text-data font-semibold text-text-primary leading-snug">{question}</span>
            <span className="text-gold text-data shrink-0 mt-0.5">
              {openIndex === i ? '▲' : '▼'}
            </span>
          </button>
          {openIndex === i && (
            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-micro font-semibold text-gold mb-1 uppercase tracking-wider">Interviewer hint</p>
              <p className="text-micro text-text-secondary leading-relaxed">{hint}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

/* ── Resources ────────────────────────────────────────────────────────────── */
function ResourcesTab() {
  return (
    <div className="space-y-6">
      {/* Books */}
      <section>
        <h2 className="text-h font-bold text-text-primary mb-3">Books & Reading</h2>
        <div className="grid gap-3 sm:grid-cols-1 md:grid-cols-2">
          {CAREER_GUIDE.booksAndResources.map(({ title, author, why }) => (
            <div key={title} className="card flex flex-col gap-2">
              <div>
                <p className="text-data font-bold text-gold leading-snug">{title}</p>
                <p className="text-micro text-text-secondary">{author}</p>
              </div>
              <p className="text-micro text-text-secondary leading-relaxed">{why}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications */}
      <section>
        <h2 className="text-h font-bold text-text-primary mb-3">Useful Certifications</h2>
        <div className="grid gap-3 sm:grid-cols-1 md:grid-cols-2">
          {CAREER_GUIDE.usefulCertifications.map(({ name, description, relevance }) => (
            <div key={name} className="card flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="chip border border-gold text-gold text-micro font-semibold">{name}</span>
              </div>
              <p className="text-micro text-text-secondary leading-relaxed">{description}</p>
              <div className="border-t border-border pt-2">
                <p className="text-micro font-semibold text-text-primary mb-1">Why it matters</p>
                <p className="text-micro text-text-secondary leading-relaxed">{relevance}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

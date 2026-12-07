import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2,
  ChevronRight, Circle, Clock3, Compass, MapPin, Menu, Plus, Search, Sparkles,
  Trash2, X
} from 'lucide-react'

type Task = {
  id: string
  title: string
  dueAt: string | null
  done: boolean
  createdAt: string
}

type Tab = 'today' | 'plan' | 'places'
const STORAGE_KEY = 'lifeapp.tasks.v1'

function readTasks(): Task[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) as Task[] : []
  } catch {
    return []
  }
}

function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function taskDate(task: Task) {
  return task.dueAt ? new Date(task.dueAt) : null
}

function isToday(task: Task) {
  const date = taskDate(task)
  return !date || dateKey(date) === dateKey(new Date())
}

function isOverdue(task: Task) {
  const date = taskDate(task)
  return !!date && date.getTime() < Date.now() && dateKey(date) !== dateKey(new Date()) && !task.done
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function formatDate(value: string) {
  const date = new Date(value)
  if (dateKey(date) === dateKey(new Date())) return 'Today'
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  if (dateKey(date) === dateKey(tomorrow)) return 'Tomorrow'
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
}

function escapeICS(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function exportCalendar(task: Task) {
  const start = task.dueAt ? new Date(task.dueAt) : new Date(Date.now() + 60 * 60 * 1000)
  const end = new Date(start.getTime() + 30 * 60 * 1000)
  const toUTC = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const alarm = [
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    'DESCRIPTION:LifeApp reminder',
    'END:VALARM'
  ].join('\r\n')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LifeApp//Personal Planner//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:' + task.id + '@lifeapp',
    'DTSTAMP:' + toUTC(new Date()),
    'DTSTART:' + toUTC(start),
    'DTEND:' + toUTC(end),
    'SUMMARY:' + escapeICS(task.title),
    alarm,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n')
  const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = task.title.trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() + '.ics'
  link.click()
  URL.revokeObjectURL(url)
}

function mapsUrl(query: string) {
  return 'https://maps.apple.com/?q=' + encodeURIComponent(query)
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function dateHeading() {
  return new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
}

function App() {
  const [tasks, setTasks] = useState<Task[]>(readTasks)
  const [tab, setTab] = useState<Tab>('today')
  const [showComposer, setShowComposer] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null)
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState('')
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  useEffect(() => {
    const online = () => setOffline(false)
    const offlineNow = () => setOffline(true)
    const promptInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    window.addEventListener('online', online)
    window.addEventListener('offline', offlineNow)
    window.addEventListener('beforeinstallprompt', promptInstall)
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offlineNow)
      window.removeEventListener('beforeinstallprompt', promptInstall)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const todayTasks = useMemo(() => tasks.filter(task => isToday(task) || isOverdue(task)), [tasks])
  const pendingToday = todayTasks.filter(task => !task.done).length
  const completedToday = todayTasks.filter(task => task.done).length
  const progress = todayTasks.length ? Math.round(completedToday / todayTasks.length * 100) : 0

  function addTask(title: string, dueAt: string | null) {
    const task: Task = {
      id: crypto.randomUUID(),
      title: title.trim(),
      dueAt: dueAt ? new Date(dueAt).toISOString() : null,
      done: false,
      createdAt: new Date().toISOString()
    }
    setTasks(current => [task, ...current])
    setShowComposer(false)
    setToast('Added to your plan')
  }

  function toggleTask(id: string) {
    setTasks(current => current.map(task => task.id === id ? { ...task, done: !task.done } : task))
  }

  function removeTask(id: string) {
    setTasks(current => current.filter(task => task.id !== id))
  }

  async function installApp() {
    if (installPrompt && 'prompt' in installPrompt) {
      const prompt = installPrompt as Event & { prompt: () => Promise<void> }
      await prompt.prompt()
      setInstallPrompt(null)
      return
    }
    setToast('In Safari, tap Share, then Add to Home Screen')
  }

  const tabTitle = tab === 'today' ? 'Today' : tab === 'plan' ? 'Plan' : 'Places'

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#today" onClick={() => setTab('today')} aria-label="LifeApp home">
          <span className="brand-mark"><span /></span>
          <span>life<span className="brand-light">app</span></span>
        </a>
        <div className="top-actions">
          {offline && <span className="offline-pill"><span /> Offline</span>}
          <button className="icon-button install-button" onClick={installApp} aria-label="Install LifeApp">
            <ArrowDownToLine size={18} />
          </button>
          <button className="avatar" onClick={() => setToast('Your planner stays on this device')} aria-label="Privacy information">K</button>
        </div>
      </header>

      <main className="main-content">
        {tab === 'today' && (
          <section className="page today-page">
            <div className="greeting-row">
              <div>
                <p className="eyebrow">{dateHeading()}</p>
                <h1>{greeting()}, Kiran<span className="wave">✳</span></h1>
                <p className="subheading">A little space to focus on what matters.</p>
              </div>
              <button className="primary-button desktop-add" onClick={() => setShowComposer(true)}><Plus size={18} /> New task</button>
            </div>

            <div className="hero-card">
              <div className="hero-copy">
                <div className="hero-kicker"><Sparkles size={15} /> YOUR DAY, YOUR PACE</div>
                <h2>{pendingToday === 0 ? 'You have room to breathe.' : 'Make today count.'}</h2>
                <p>{pendingToday === 0 ? 'Nothing urgent is waiting. Enjoy the breathing room.' : 'One thoughtful step at a time is enough.'}</p>
                <button className="hero-link" onClick={() => setTab('plan')}>See your plan <ArrowRight size={16} /></button>
              </div>
              <div className="progress-orb" aria-label={progress + '% complete'}>
                <svg viewBox="0 0 120 120" role="img" aria-hidden="true">
                  <circle className="orb-track" cx="60" cy="60" r="50" />
                  <circle className="orb-progress" cx="60" cy="60" r="50" style={{ strokeDashoffset: 314 - (314 * progress / 100) }} />
                </svg>
                <div className="orb-label"><strong>{progress}%</strong><span>done</span></div>
                <span className="orb-leaf">✳</span>
              </div>
            </div>

            <div className="section-heading">
              <div><p className="eyebrow">YOUR FOCUS</p><h2>Today’s tasks <span className="count-badge">{pendingToday}</span></h2></div>
              <button className="text-button" onClick={() => setTab('plan')}>View plan <ChevronRight size={16} /></button>
            </div>

            <TaskList tasks={todayTasks} onToggle={toggleTask} onDelete={removeTask} onCalendar={exportCalendar} emptyTitle="A clear start" emptyCopy="Add one thing you want to make time for today." />
            <div className="privacy-note"><span className="privacy-dot" /> Your tasks are saved privately on this device.</div>
          </section>
        )}

        {tab === 'plan' && (
          <section className="page plan-page">
            <div className="page-intro">
              <div className="eyebrow">YOUR PERSONAL SPACE</div>
              <h1>Your plan</h1>
              <p>Keep the next steps close and the rest in perspective.</p>
            </div>
            <div className="plan-tools">
              <div className="plan-summary"><CalendarDays size={18} /><span>{tasks.filter(task => !task.done).length} open items</span></div>
              <button className="primary-button" onClick={() => setShowComposer(true)}><Plus size={18} /> Add task</button>
            </div>
            {tasks.length === 0 ? (
              <EmptyState title="Nothing on the list yet" copy="Add a task when something deserves a place in your day." />
            ) : (
              <div className="plan-list">
                {groupTasks(tasks).map(group => (
                  <div className="plan-group" key={group.label}>
                    <div className="plan-date"><span>{group.label}</span><i /></div>
                    <TaskList tasks={group.tasks} onToggle={toggleTask} onDelete={removeTask} onCalendar={exportCalendar} compact />
                  </div>
                ))}
              </div>
            )}
            <div className="quiet-card"><div className="quiet-icon"><Sparkles size={18} /></div><div><strong>Keep it light</strong><p>A short list makes room for the unexpected.</p></div></div>
          </section>
        )}

        {tab === 'places' && (
          <section className="page places-page">
            <div className="page-intro">
              <div className="eyebrow">OUT AND ABOUT</div>
              <h1>Find your way</h1>
              <p>Search a place and continue in Apple Maps.</p>
            </div>
            <form className="search-card" onSubmit={event => { event.preventDefault(); if (query.trim()) window.open(mapsUrl(query.trim()), '_blank', 'noopener,noreferrer') }}>
              <Search size={20} />
              <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Coffee, pharmacy, a place…" aria-label="Search for a place" />
              <button className="search-submit" type="submit" disabled={!query.trim()} aria-label="Search Apple Maps"><ArrowRight size={20} /></button>
            </form>
            <div className="map-preview">
              <div className="map-surface">
                <div className="map-grid" />
                <div className="map-river" />
                <div className="map-road road-one" /><div className="map-road road-two" /><div className="map-road road-three" />
                <div className="map-place place-one"><span>H</span></div>
                <div className="map-place place-two"><span>☕</span></div>
                <div className="map-pin"><MapPin size={21} fill="currentColor" /></div>
                <div className="map-label">Hyderabad</div>
                <div className="map-caption"><Compass size={14} /> MAPS OPENS ON YOUR DEVICE</div>
              </div>
              <div className="map-footer">
                <div><strong>Explore nearby</strong><p>Directions open in Apple Maps.</p></div>
                <button className="map-open" onClick={() => window.open(mapsUrl(query.trim() || 'places near me Hyderabad'), '_blank', 'noopener,noreferrer')}>Open Maps <ArrowRight size={16} /></button>
              </div>
            </div>
            <div className="section-heading places-heading"><div><p className="eyebrow">QUICK SEARCH</p><h2>Find something nearby</h2></div></div>
            <div className="place-chips">
              {['Coffee', 'Pharmacy', 'Hospital', 'Groceries'].map((item, index) => (
                <button className="place-chip" key={item} onClick={() => { setQuery(item); window.open(mapsUrl(item + ' near me Hyderabad'), '_blank', 'noopener,noreferrer') }}>
                  <span className={'chip-icon chip-' + index}>{index === 0 ? '☕' : index === 1 ? '✚' : index === 2 ? '＋' : '◌'}</span>{item}<ArrowRight size={14} />
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <button className="floating-add" onClick={() => setShowComposer(true)} aria-label="Add a task"><Plus size={23} /></button>
      <nav className="bottom-nav" aria-label="Main navigation">
        <NavButton active={tab === 'today'} onClick={() => setTab('today')} icon={<CheckCircle2 size={19} />} label="Today" />
        <NavButton active={tab === 'plan'} onClick={() => setTab('plan')} icon={<CalendarDays size={19} />} label="Plan" />
        <NavButton active={tab === 'places'} onClick={() => setTab('places')} icon={<MapPin size={19} />} label="Places" />
      </nav>

      {showComposer && <TaskComposer onClose={() => setShowComposer(false)} onSave={addTask} />}
      {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
    </div>
  )
}

function groupTasks(tasks: Task[]) {
  const groups = new Map<string, Task[]>()
  const sorted = [...tasks].sort((a, b) => {
    if (!a.dueAt) return 1
    if (!b.dueAt) return -1
    return a.dueAt.localeCompare(b.dueAt)
  })
  sorted.forEach(task => {
    const due = taskDate(task)
    const label = due ? formatDate(task.dueAt!) : 'Anytime'
    groups.set(label, [...(groups.get(label) ?? []), task])
  })
  return [...groups.entries()].map(([label, groupTasks]) => ({ label, tasks: groupTasks }))
}

function TaskList({
  tasks, onToggle, onDelete, onCalendar, compact = false, emptyTitle, emptyCopy
}: {
  tasks: Task[]
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onCalendar: (task: Task) => void
  compact?: boolean
  emptyTitle?: string
  emptyCopy?: string
}) {
  if (!tasks.length) return <EmptyState title={emptyTitle ?? 'All caught up'} copy={emptyCopy ?? 'Your completed items will appear here.'} compact={compact} />
  return (
    <div className={'task-list' + (compact ? ' task-list-compact' : '')}>
      {tasks.map(task => (
        <article className={'task-row' + (task.done ? ' task-done' : '')} key={task.id}>
          <button className="task-check" onClick={() => onToggle(task.id)} aria-label={task.done ? 'Mark incomplete' : 'Mark complete'}>
            {task.done ? <CheckCircle2 size={21} /> : <Circle size={21} />}
          </button>
          <div className="task-copy">
            <strong>{task.title}</strong>
            <div className={'task-meta' + (isOverdue(task) ? ' overdue' : '')}>
              <Clock3 size={13} />
              <span>{task.dueAt ? (isOverdue(task) ? 'Overdue · ' : formatDate(task.dueAt) + ' · ') + formatTime(task.dueAt) : 'No time set'}</span>
            </div>
          </div>
          <div className="task-actions">
            <button className="task-action" onClick={() => onCalendar(task)} aria-label="Export to Apple Calendar"><CalendarDays size={17} /></button>
            <button className="task-action delete-action" onClick={() => onDelete(task.id)} aria-label="Delete task"><Trash2 size={16} /></button>
          </div>
        </article>
      ))}
    </div>
  )
}

function EmptyState({ title, copy, compact = false }: { title: string; copy: string; compact?: boolean }) {
  return (
    <div className={'empty-state' + (compact ? ' empty-compact' : '')}>
      <div className="empty-mark"><Sparkles size={18} /></div>
      <div><strong>{title}</strong><p>{copy}</p></div>
    </div>
  )
}

function NavButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return <button className={'nav-item' + (active ? ' nav-active' : '')} onClick={onClick}>{icon}<span>{label}</span></button>
}

function TaskComposer({ onClose, onSave }: { onClose: () => void; onSave: (title: string, dueAt: string | null) => void }) {
  const [title, setTitle] = useState('')
  const [dateTime, setDateTime] = useState('')
  const [error, setError] = useState('')
  const defaultDateTime = () => {
    const date = new Date(Date.now() + 60 * 60 * 1000)
    date.setMinutes(Math.ceil(date.getMinutes() / 15) * 15, 0, 0)
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  }
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={event => event.stopPropagation()}>
        <div className="modal-header"><div><div className="eyebrow">MAKE A LITTLE SPACE</div><h2 id="modal-title">Add to your day</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button></div>
        <form onSubmit={event => { event.preventDefault(); if (!title.trim()) { setError('Give your task a short name.'); return }; onSave(title, dateTime || null) }}>
          <label className="field-label" htmlFor="task-title">What would you like to do?</label>
          <input id="task-title" className="text-input" autoFocus value={title} onChange={event => { setTitle(event.target.value); setError('') }} placeholder="e.g. Take a walk" maxLength={100} />
          {error && <p className="field-error">{error}</p>}
          <label className="field-label date-label" htmlFor="task-date">When <span>Optional</span></label>
          <input id="task-date" className="text-input date-input" type="datetime-local" value={dateTime} onChange={event => setDateTime(event.target.value)} />
          <p className="field-hint">Export a task to Apple Calendar to add an optional 10-minute alert.</p>
          <div className="modal-buttons"><button type="button" className="secondary-button" onClick={() => setDateTime(defaultDateTime())}>Set a time</button><button className="primary-button" type="submit"><Plus size={17} /> Save task</button></div>
        </form>
      </section>
    </div>
  )
}

export default App
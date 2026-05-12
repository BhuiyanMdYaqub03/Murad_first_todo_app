import { FormEvent, useMemo, useState } from 'react'
import { TodoCharts } from './TodoCharts'
import type { Priority, PriorityFilter, StatusFilter, Todo } from './types'
import { useTheme } from './useTheme'
import { useTodos } from './useTodos'

const PRIORITY_ORDER: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

const PRIORITY_LABEL: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

function dueStatus(dueDate: string, completed: boolean): 'ok' | 'soon' | 'overdue' {
  if (completed) return 'ok'
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(dueDate + 'T12:00:00')
  due.setHours(0, 0, 0, 0)
  const diff = (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  if (diff < 0) return 'overdue'
  if (diff <= 2) return 'soon'
  return 'ok'
}

function sortTodos(list: Todo[]): Todo[] {
  return [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1
    const ad = new Date(a.dueDate).getTime()
    const bd = new Date(b.dueDate).getTime()
    if (ad !== bd) return ad - bd
    return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  })
}

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { todos, addTodo, toggleTodo, updateTodo, deleteTodo } = useTodos()

  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [priority, setPriority] = useState<Priority>('medium')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [editingId, setEditingId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return todos.filter((t) => {
      if (statusFilter === 'completed' && !t.completed) return false
      if (statusFilter === 'pending' && t.completed) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      return true
    })
  }, [todos, statusFilter, priorityFilter])

  const sorted = useMemo(() => sortTodos(filtered), [filtered])

  const stats = useMemo(() => {
    const total = todos.length
    const done = todos.filter((t) => t.completed).length
    return { total, done, pending: total - done }
  }, [todos])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    addTodo({ title, dueDate, priority })
    setTitle('')
  }

  const isDark = theme === 'dark'

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <span className="brand__mark" aria-hidden />
          <div>
            <h1 className="brand__title">Taskflow</h1>
            <p className="brand__tag">Plan, filter, and track what you finish.</p>
          </div>
        </div>
        <div className="top-bar__actions">
          <div className="stat-pills" aria-live="polite">
            <span className="pill">{stats.total} total</span>
            <span className="pill pill--success">{stats.done} done</span>
            <span className="pill pill--muted">{stats.pending} pending</span>
          </div>
          <button
            type="button"
            className="btn btn--theme"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </header>

      <main className="main">
        <section className="panel" aria-labelledby="add-heading">
          <h2 id="add-heading" className="sr-only">
            Add a task
          </h2>
          <form className="add-form" onSubmit={onSubmit}>
            <label className="field">
              <span>Title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs doing?"
                required
                maxLength={200}
              />
            </label>
            <label className="field">
              <span>Due date</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                <option value="high">{PRIORITY_LABEL.high}</option>
                <option value="medium">{PRIORITY_LABEL.medium}</option>
                <option value="low">{PRIORITY_LABEL.low}</option>
              </select>
            </label>
            <button type="submit" className="btn btn--primary">
              Add task
            </button>
          </form>
        </section>

        <section className="panel filters" aria-labelledby="filters-heading">
          <h2 id="filters-heading">Filters</h2>
          <div className="filters__row">
            <fieldset className="filter-group">
              <legend>Status</legend>
              <div className="segmented">
                {(
                  [
                    ['all', 'All'],
                    ['pending', 'Pending'],
                    ['completed', 'Done'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={
                      statusFilter === value ? 'seg seg--active' : 'seg'
                    }
                    onClick={() => setStatusFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="field field--inline">
              <span>Priority</span>
              <select
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as PriorityFilter)
                }
              >
                <option value="all">All priorities</option>
                <option value="high">{PRIORITY_LABEL.high}</option>
                <option value="medium">{PRIORITY_LABEL.medium}</option>
                <option value="low">{PRIORITY_LABEL.low}</option>
              </select>
            </label>
          </div>
        </section>

        <TodoCharts todos={todos} isDark={isDark} />

        <section className="panel list-panel" aria-labelledby="list-heading">
          <div className="list-panel__head">
            <h2 id="list-heading">Your tasks</h2>
            <p className="list-panel__hint">
              Showing {sorted.length} of {todos.length}
            </p>
          </div>
          {sorted.length === 0 ? (
            <p className="empty">No tasks match these filters.</p>
          ) : (
            <ul className="task-list">
              {sorted.map((todo) => (
                <li key={todo.id} className="task-card">
                  {editingId === todo.id ? (
                    <TaskEditForm
                      todo={todo}
                      onSave={(patch) => {
                        updateTodo(todo.id, patch)
                        setEditingId(null)
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <TaskRow
                      todo={todo}
                      onToggle={() => toggleTodo(todo.id)}
                      onDelete={() => deleteTodo(todo.id)}
                      onEdit={() => setEditingId(todo.id)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>Data stays in this browser (local storage).</p>
      </footer>
    </div>
  )
}

function TaskRow({
  todo,
  onToggle,
  onDelete,
  onEdit,
}: {
  todo: Todo
  onToggle: () => void
  onDelete: () => void
  onEdit: () => void
}) {
  const ds = dueStatus(todo.dueDate, todo.completed)
  return (
    <div className="task-row">
      <label className="task-check">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={onToggle}
          aria-label={todo.completed ? 'Mark pending' : 'Mark complete'}
        />
        <span className="task-check__ui" aria-hidden />
      </label>
      <div className="task-main">
        <p className={`task-title ${todo.completed ? 'task-title--done' : ''}`}>
          {todo.title}
        </p>
        <div className="task-meta">
          <span
            className={`due-chip due-chip--${ds}`}
            title={`Due ${todo.dueDate}`}
          >
            Due {todo.dueDate}
          </span>
          <span className={`prio prio--${todo.priority}`}>
            {PRIORITY_LABEL[todo.priority]}
          </span>
        </div>
      </div>
      <div className="task-actions">
        <button type="button" className="btn btn--ghost" onClick={onEdit}>
          Edit
        </button>
        <button type="button" className="btn btn--danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  )
}

function TaskEditForm({
  todo,
  onSave,
  onCancel,
}: {
  todo: Todo
  onSave: (patch: Partial<Pick<Todo, 'title' | 'dueDate' | 'priority'>>) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(todo.title)
  const [dueDate, setDueDate] = useState(todo.dueDate)
  const [priority, setPriority] = useState<Priority>(todo.priority)

  function submit(e: FormEvent) {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    onSave({ title: t, dueDate, priority })
  }

  return (
    <form className="task-edit" onSubmit={submit}>
      <label className="field">
        <span className="sr-only">Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <div className="task-edit__row">
        <label className="field">
          <span className="sr-only">Due</span>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span className="sr-only">Priority</span>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="high">{PRIORITY_LABEL.high}</option>
            <option value="medium">{PRIORITY_LABEL.medium}</option>
            <option value="low">{PRIORITY_LABEL.low}</option>
          </select>
        </label>
      </div>
      <div className="task-edit__actions">
        <button type="submit" className="btn btn--primary btn--sm">
          Save
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

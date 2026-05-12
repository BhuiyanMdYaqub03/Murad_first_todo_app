import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Todo } from './types'

function localDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function lastNDaysKeys(n: number): string[] {
  const keys: string[] = []
  const today = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    keys.push(localDateKey(d))
  }
  return keys
}

function formatShortLabel(isoDay: string): string {
  const [y, m, day] = isoDay.split('-').map(Number)
  const d = new Date(y, m - 1, day)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

type Props = {
  todos: Todo[]
  isDark: boolean
}

export function TodoCharts({ todos, isDark }: Props) {
  const palette = isDark
    ? {
        completed: '#34d399',
        pending: '#64748b',
        grid: '#334155',
        axis: '#94a3b8',
        tooltipBg: '#1e293b',
        bar: '#38bdf8',
      }
    : {
        completed: '#059669',
        pending: '#cbd5e1',
        grid: '#e2e8f0',
        axis: '#475569',
        tooltipBg: '#ffffff',
        bar: '#0284c7',
      }

  const { pieData, successPercent, deliveredData } = useMemo(() => {
    const completed = todos.filter((t) => t.completed).length
    const pending = todos.length - completed
    const pie = [
      { name: 'Completed', value: completed },
      { name: 'Pending', value: pending },
    ]
    const successPercent =
      todos.length === 0
        ? 0
        : Math.round((completed / todos.length) * 100)

    const dayKeys = lastNDaysKeys(14)
    const delivered = dayKeys.map((key) => {
      const count = todos.filter(
        (t) =>
          t.completed &&
          t.completedAt &&
          localDateKey(new Date(t.completedAt)) === key,
      ).length
      return {
        day: key,
        label: formatShortLabel(key),
        delivered: count,
      }
    })

    return { pieData: pie, successPercent, deliveredData: delivered }
  }, [todos])

  const pieColors = [palette.completed, palette.pending]

  return (
    <section className="charts" aria-labelledby="charts-heading">
      <h2 id="charts-heading">Insights</h2>
      <div className="charts-grid">
        <article className="chart-card">
          <header className="chart-card__head">
            <h3>Success ratio</h3>
            <p className="chart-card__meta">
              {todos.length === 0
                ? 'Add tasks to see completion mix.'
                : `${successPercent}% completed overall`}
            </p>
          </header>
          <div className="chart-card__body chart-card__body--pie">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={entry.name} fill={pieColors[i % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: palette.tooltipBg,
                    border: `1px solid ${palette.grid}`,
                    borderRadius: 8,
                    color: palette.axis,
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-card">
          <header className="chart-card__head">
            <h3>Tasks delivered</h3>
            <p className="chart-card__meta">
              Completed tasks per day (last 14 days)
            </p>
          </header>
          <div className="chart-card__body">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={deliveredData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: palette.axis, fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: palette.grid }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: palette.axis, fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: palette.grid }}
                  width={28}
                />
                <Tooltip
                  labelFormatter={(_, payload) => {
                    const p = payload?.[0]?.payload as { day?: string } | undefined
                    return p?.day ?? ''
                  }}
                  contentStyle={{
                    background: palette.tooltipBg,
                    border: `1px solid ${palette.grid}`,
                    borderRadius: 8,
                    color: palette.axis,
                  }}
                />
                <Bar dataKey="delivered" name="Delivered" fill={palette.bar} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>
    </section>
  )
}

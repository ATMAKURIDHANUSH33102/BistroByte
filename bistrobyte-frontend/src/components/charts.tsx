import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

/**
 * Chart chrome, validated with the dataviz palette checker: one series → one
 * colour (ember-500 #c2541b, ≥3:1 on the card surface), hairline solid grid,
 * bars ≤24px with 4px rounded data-ends, value labels at the tip, hover
 * tooltip, and a data table for every chart. Bars render without entry
 * animation so they appear immediately (also in print and background tabs).
 */
const SERIES = '#c2541b'
const GRID = '#eadfcd'
const AXIS_TEXT = '#6b645b'

export interface Datum {
  label: string
  value: number
}

interface TooltipBodyProps {
  active?: boolean
  payload?: Array<{ value?: number | string | Array<number | string> }>
  label?: string | number
  format: (value: number) => string
}

function TooltipBody({ active, payload, label, format }: TooltipBodyProps) {
  if (!active || !payload?.length) return null
  const raw = payload[0]?.value
  const value = typeof raw === 'number' ? raw : Number(raw)
  return (
    <div className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 shadow-lift">
      <p className="text-sm font-bold text-ink-900 tabular-nums">{format(value)}</p>
      <p className="text-xs text-ink-500">{label}</p>
    </div>
  )
}

export function ChartCard({
  title,
  description,
  data,
  format,
  children,
}: {
  title: string
  description?: string
  data: Datum[]
  format: (value: number) => string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col rounded-3xl border border-cream-300/80 bg-cream-50 p-5 shadow-card sm:p-6" aria-label={title}>
      <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-ink-500">{description}</p>}
      <div className="mt-4 flex-1">{children}</div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-ink-500 hover:text-ink-800">Show data table</summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead className="text-ink-500">
            <tr>
              <th scope="col" className="py-1 font-semibold">
                Category
              </th>
              <th scope="col" className="py-1 text-right font-semibold">
                Value
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {data.map((d) => (
              <tr key={d.label}>
                <td className="py-1.5 text-ink-700">{d.label}</td>
                <td className="py-1.5 text-right font-semibold text-ink-900 tabular-nums">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}

/** Horizontal bars for comparing a handful of named categories. */
export function HorizontalBars({ data, format }: { data: Datum[]; format: (value: number) => string }) {
  const height = data.length * 40 + 24
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }} barCategoryGap={8}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" hide allowDecimals={false} domain={[0, 'dataMax']} />
        <YAxis
          type="category"
          dataKey="label"
          width={128}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          tick={{ fill: AXIS_TEXT, fontSize: 12, fontWeight: 600 }}
        />
        <Tooltip cursor={{ fill: 'rgb(234 223 205 / 0.45)' }} content={<TooltipBody format={format} />} />
        <Bar dataKey="value" fill={SERIES} radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false}>
          <LabelList dataKey="value" position="right" formatter={(v: unknown) => format(Number(v))} fill="#34302b" fontSize={12} fontWeight={700} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Vertical columns over time (one series). */
export function TimeColumns({ data, format, compact }: { data: Datum[]; format: (value: number) => string; compact: (value: number) => string }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: GRID }} tick={{ fill: AXIS_TEXT, fontSize: 12 }} />
        <YAxis
          width={64}
          tickLine={false}
          axisLine={false}
          tick={{ fill: AXIS_TEXT, fontSize: 11 }}
          tickFormatter={(v: number) => compact(v)}
          allowDecimals={false}
        />
        <Tooltip cursor={{ fill: 'rgb(234 223 205 / 0.45)' }} content={<TooltipBody format={format} />} />
        <Bar dataKey="value" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}

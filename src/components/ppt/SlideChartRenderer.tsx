'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartElement } from '@/types/documents';

interface SlideChartRendererProps {
  element: ChartElement;
  animate?: boolean;
  compact?: boolean;
}

const DEFAULT_COLORS = ['#2563EB', '#0EA5E9', '#6366F1', '#14B8A6', '#F59E0B'];

function formatAxisTick(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(value);
}

export function SlideChartRenderer({
  element,
  animate = false,
  compact = false,
}: SlideChartRendererProps) {
  const colors = element.colors?.length ? element.colors : DEFAULT_COLORS;
  const textColor = element.textColor || '#0F172A';
  const bg = element.backgroundColor || 'rgba(241,245,249,0.7)';
  const hasSeries2 = element.data.some((d) => typeof d.series2 === 'number');
  const s1Name = element.seriesNames?.[0] || 'Value';
  const s2Name = element.seriesNames?.[1] || 'Series 2';

  return (
    <div
      className="flex h-full w-full flex-col rounded-xl p-3 overflow-hidden"
      style={{ backgroundColor: bg, color: textColor }}
    >
      {element.title && !compact && (
        <div className="mb-1.5 text-center text-xs font-semibold truncate">{element.title}</div>
      )}
      <div className="flex-1 min-h-0 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {element.chartType === 'bar' ? (
            <BarChart data={element.data} margin={{ top: 6, right: 12, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
              <XAxis dataKey="label" tick={{ fill: textColor, fontSize: compact ? 8 : 11 }} />
              <YAxis
                width={compact ? 28 : 48}
                tickFormatter={formatAxisTick}
                tick={{ fill: textColor, fontSize: compact ? 8 : 11 }}
              />
              {!compact && <Tooltip />}
              {element.showLegend && !compact && <Legend wrapperStyle={{ fontSize: 11 }} />}
              <Bar
                dataKey="value"
                name={s1Name}
                fill={colors[0]}
                radius={[4, 4, 0, 0]}
                isAnimationActive={animate}
              />
              {hasSeries2 && (
                <Bar
                  dataKey="series2"
                  name={s2Name}
                  fill={colors[1] || DEFAULT_COLORS[1]}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={animate}
                />
              )}
            </BarChart>
          ) : element.chartType === 'line' ? (
            <LineChart data={element.data} margin={{ top: 6, right: 12, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
              <XAxis dataKey="label" tick={{ fill: textColor, fontSize: compact ? 8 : 11 }} />
              <YAxis
                width={compact ? 28 : 48}
                tickFormatter={formatAxisTick}
                tick={{ fill: textColor, fontSize: compact ? 8 : 11 }}
              />
              {!compact && <Tooltip />}
              {element.showLegend && !compact && <Legend wrapperStyle={{ fontSize: 11 }} />}
              <Line
                type="monotone"
                dataKey="value"
                name={s1Name}
                stroke={colors[0]}
                strokeWidth={2.5}
                dot={{ r: compact ? 2 : 4 }}
                isAnimationActive={animate}
              />
              {hasSeries2 && (
                <Line
                  type="monotone"
                  dataKey="series2"
                  name={s2Name}
                  stroke={colors[1] || DEFAULT_COLORS[1]}
                  strokeWidth={2.5}
                  dot={{ r: compact ? 2 : 4 }}
                  isAnimationActive={animate}
                />
              )}
            </LineChart>
          ) : element.chartType === 'area' ? (
            <AreaChart data={element.data} margin={{ top: 6, right: 12, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
              <XAxis dataKey="label" tick={{ fill: textColor, fontSize: compact ? 8 : 11 }} />
              <YAxis
                width={compact ? 28 : 48}
                tickFormatter={formatAxisTick}
                tick={{ fill: textColor, fontSize: compact ? 8 : 11 }}
              />
              {!compact && <Tooltip />}
              <Area
                type="monotone"
                dataKey="value"
                name={s1Name}
                stroke={colors[0]}
                fill={colors[0]}
                fillOpacity={0.25}
                isAnimationActive={animate}
              />
            </AreaChart>
          ) : (
            <PieChart>
              {!compact && <Tooltip />}
              {element.showLegend && !compact && <Legend wrapperStyle={{ fontSize: 11 }} />}
              <Pie
                data={element.data}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                outerRadius="72%"
                isAnimationActive={animate}
              >
                {element.data.map((_, idx) => (
                  <Cell key={idx} fill={colors[idx % colors.length]} />
                ))}
              </Pie>
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

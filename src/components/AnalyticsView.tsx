import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { getTodayIso } from '../utils/calendar';
import { computeAnalytics } from '../utils/taskFilters';
import { EASE_OUT } from '../utils/motion';

export function AnalyticsView() {
  const { tasks, projects, pomodoroSessions, settings } = useAppStore();
  const t = getTranslations(settings.language);
  const todayIso = getTodayIso();

  const stats = useMemo(
    () =>
      computeAnalytics(
        tasks,
        projects,
        pomodoroSessions,
        todayIso,
        settings.language,
        false
      ),
    [tasks, projects, pomodoroSessions, todayIso, settings.language]
  );

  const focusHours = (stats.totalFocusMinutes / 60).toFixed(1);

  // Harmonized chart colors synced with the active accent & neutral carbon palette
  const primaryBarColor =
    settings.accent === 'amber'
      ? '#D97706'
      : settings.accent === 'mono'
        ? '#A1A1AA'
        : '#10B981';
  const secondaryBarColor = '#52525B';
  const overdueLineColor = '#E15B64';

  const tooltipStyle: React.CSSProperties = {
    borderRadius: '10px',
    border: '1px solid var(--border-strong)',
    backgroundColor: 'var(--bg-surface)',
    color: 'var(--text-primary)',
    fontSize: '12px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.28)',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 space-y-6">
      {/* KPI Summary Strip (Generous Whitespace, Neutral Carbon Cards, Strictly Latin Numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.0, ease: EASE_OUT }}
          className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <div className="text-xs font-medium text-[var(--text-muted)]">
            {t.completionRate}
          </div>
          <div className="mt-2.5 text-2xl font-display font-semibold font-mono-num text-[var(--text-primary)]">
            {stats.completionRate}%
          </div>
          <div className="mt-1.5 text-xs font-mono-num text-[var(--text-muted)]">
            {stats.totalCompleted} / {stats.totalCompleted + stats.totalActive}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.03, ease: EASE_OUT }}
          className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <div className="text-xs font-medium text-[var(--text-muted)]">
            {t.productivityStreak}
          </div>
          <div className="mt-2.5 text-2xl font-display font-semibold font-mono-num text-[var(--accent-text)]">
            {stats.currentStreakDays}{' '}
            <span className="text-sm font-normal text-[var(--text-muted)]">{t.days}</span>
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            {settings.language === 'fa' ? 'روزهای پیوسته فعالیت' : 'Consecutive active days'}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.06, ease: EASE_OUT }}
          className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <div className="text-xs font-medium text-[var(--text-muted)]">
            {t.focusTimeLogged}
          </div>
          <div className="mt-2.5 text-2xl font-display font-semibold font-mono-num text-[var(--text-primary)]">
            {focusHours}{' '}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              {settings.language === 'fa' ? 'ساعت' : 'hrs'}
            </span>
          </div>
          <div className="mt-1.5 text-xs font-mono-num text-[var(--text-muted)]">
            {stats.totalActualMinutes}m {t.actualLabel} / {stats.totalEstimatedMinutes}m {t.estimatedLabel}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.09, ease: EASE_OUT }}
          className="p-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <div className="text-xs font-medium text-[var(--text-muted)]">
            {t.overdueTasks}
          </div>
          <div
            className={`mt-2.5 text-2xl font-display font-semibold font-mono-num ${
              stats.overdueCount > 0
                ? 'text-[#E15B64] dark:text-[#F87171]/90'
                : 'text-[var(--text-primary)]'
            }`}
          >
            {stats.overdueCount}
          </div>
          <div className="mt-1.5 text-xs text-[var(--text-muted)]">
            {settings.language === 'fa' ? 'نیازمند رسیدگی' : 'Requires attention'}
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Completion & Overdue Trends */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.08, ease: EASE_OUT }}
          className="p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        >
          <h2 className="text-sm font-display font-semibold text-[var(--text-primary)] mb-5">
            {t.dailyCompletionsChart}
          </h2>
          <div className="h-[290px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={stats.dailyActivity} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(156, 163, 175, 0.12)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#71717A' }}
                  axisLine={{ stroke: 'rgba(156, 163, 175, 0.14)' }}
                  tickLine={false}
                  interval={2}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#71717A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#9CA3AF' }} />
                <Bar
                  dataKey="completed"
                  name={t.completedLabel}
                  fill={primaryBarColor}
                  fillOpacity={0.85}
                  radius={[4, 4, 0, 0]}
                  barSize={16}
                  animationDuration={450}
                  animationEasing="ease-out"
                />
                <Line
                  type="monotone"
                  dataKey="overdue"
                  name={t.overdueLabel}
                  stroke={overdueLineColor}
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: overdueLineColor }}
                  animationDuration={450}
                  animationEasing="ease-out"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* Time Spent vs Estimated per Project */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.12, ease: EASE_OUT }}
          className="p-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        >
          <h2 className="text-sm font-display font-semibold text-[var(--text-primary)] mb-5">
            {t.timeByProjectChart}
          </h2>
          <div className="h-[290px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.timeByProject} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(156, 163, 175, 0.12)" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={48}
                  tick={{ fontSize: 10, fill: '#71717A' }}
                  axisLine={{ stroke: 'rgba(156, 163, 175, 0.14)' }}
                  tickLine={false}
                  tickFormatter={(val: string) => (val.length > 13 ? `${val.slice(0, 12)}…` : val)}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#71717A' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#9CA3AF' }} />
                <Bar
                  dataKey="estimatedMinutes"
                  name={t.estimatedLabel}
                  fill={secondaryBarColor}
                  fillOpacity={0.75}
                  radius={[4, 4, 0, 0]}
                  barSize={16}
                  animationDuration={450}
                  animationEasing="ease-out"
                />
                <Bar
                  dataKey="actualMinutes"
                  name={t.actualLabel}
                  fill={primaryBarColor}
                  fillOpacity={0.9}
                  radius={[4, 4, 0, 0]}
                  barSize={16}
                  animationDuration={450}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </div>
    </div>
  );
}

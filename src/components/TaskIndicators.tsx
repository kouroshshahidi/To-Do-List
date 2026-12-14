import React from 'react';
import { motion } from 'motion/react';
import type { Priority } from '../types';
import { EASE_OUT, SPRING_CHECK } from '../utils/motion';

export const PRIORITY_STYLE: Record<
  Priority,
  { dot: string; text: string; hex: string }
> = {
  P1: {
    dot: 'bg-[#E15B64] dark:bg-[#F87171]/85',
    text: 'text-[#C94A53] dark:text-[#F87171]/85',
    hex: '#F87171',
  },
  P2: {
    dot: 'bg-[#D99B38] dark:bg-[#FBBF24]/85',
    text: 'text-[#B47A1F] dark:text-[#FBBF24]/85',
    hex: '#FBBF24',
  },
  P3: {
    dot: 'bg-[#6D7FA3] dark:bg-[#93A4C8]',
    text: 'text-[#5A6C91] dark:text-[#93A4C8]',
    hex: '#93A4C8',
  },
  P4: {
    dot: 'bg-[#9CA3AF] dark:bg-[#6B7280]',
    text: 'text-[var(--text-muted)]',
    hex: '#6B7280',
  },
};

/**
 * Tactile completion checkbox with crisp scale pop (0.85 -> 1.08 -> 1) and smooth SVG checkmark draw.
 */
export function AnimatedCheckbox({
  checked,
  onChange,
  ariaLabel,
  size = 'md',
  className = '',
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const dim = size === 'sm' ? 'w-4 h-4 rounded' : 'w-4.5 h-4.5 rounded-md';
  const iconSize = size === 'sm' ? 10 : 12;

  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      aria-label={ariaLabel}
      aria-checked={checked}
      role="checkbox"
      whileTap={{ scale: 0.88 }}
      animate={checked ? { scale: [0.85, 1.08, 1] } : { scale: 1 }}
      transition={SPRING_CHECK}
      className={`${dim} border flex items-center justify-center shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
        checked
          ? 'border-transparent'
          : 'border-[var(--border-strong)] hover:border-[var(--accent)] bg-transparent'
      } ${className}`}
      style={
        checked
          ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
          : undefined
      }
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M2.2 6.4L4.7 8.9L9.8 3.3"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            pathLength: checked ? 1 : 0,
            opacity: checked ? 1 : 0,
          }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
        />
      </svg>
    </motion.button>
  );
}

/**
 * Minimal, low-glare priority indicator: tiny desaturated dot + muted label, zero box fill.
 */
export function PriorityIndicator({
  priority,
  className = '',
}: {
  priority: Priority;
  className?: string;
}) {
  const style = PRIORITY_STYLE[priority];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-medium font-mono-num ${style.text} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      <span>{priority}</span>
    </span>
  );
}

/**
 * Compact inline circular SVG progress ring + fraction (e.g., 2/3) replacing heavy full-width bars.
 */
export function SubtaskRing({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  if (total === 0) return null;
  const radius = 5;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, Math.max(0, completed / total));
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-mono-num text-[var(--text-muted)]"
      title={`${completed}/${total}`}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        className="-rotate-90 shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="7"
          cy="7"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.75"
        />
        {completed > 0 && (
          <circle
            cx="7"
            cy="7"
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.75"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-200 ease-out"
          />
        )}
      </svg>
      <span>
        {completed}/{total}
      </span>
    </span>
  );
}

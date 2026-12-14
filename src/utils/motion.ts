import type { Transition, Variants } from 'motion/react';

/** Crisp, natural Apple/Linear-inspired ease-out curve */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Tight, well-damped spring for shared-element pills & interactive elements */
export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

/** Controlled spring for sliding drawers (Task Detail Drawer, mobile nav) */
export const SPRING_DRAWER: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 36,
  mass: 0.85,
};

/** Crisp micro-spring for checkbox pop & small tactile feedback */
export const SPRING_CHECK: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 26,
  mass: 0.65,
};

/** Standard fast UI transition (150ms) */
export const TRANSITION_FAST: Transition = {
  duration: 0.15,
  ease: EASE_OUT,
};

/** Standard view & panel transition (200ms) */
export const TRANSITION_VIEW: Transition = {
  duration: 0.2,
  ease: EASE_OUT,
};

/** Popover & dropdown crisp scale + fade */
export const popoverVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: -4 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.16, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: -3,
    transition: { duration: 0.12, ease: EASE_OUT },
  },
};

/** Centered modal / Command Palette scale + fade */
export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: -6 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.18, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: -4,
    transition: { duration: 0.13, ease: EASE_OUT },
  },
};

/** Backdrop fade */
export const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: EASE_OUT } },
};

/** Main workspace view cross-fade + subtle 6px vertical glide */
export const viewVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.13, ease: EASE_OUT },
  },
};

/** Fast staggered entrance for Matrix quadrants & Analytics KPI/chart cards */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03,
      delayChildren: 0.02,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: EASE_OUT },
  },
};

/** Filter chips crisp pop in / out */
export const chipVariants: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.15, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.9,
    transition: { duration: 0.12, ease: EASE_OUT },
  },
};

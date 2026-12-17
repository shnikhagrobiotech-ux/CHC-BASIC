import type { Variants } from "framer-motion";

/**
 * Centralized motion tokens — single ease-out curve and calm durations.
 */
export const MOTION_DURATION = {
  instant: 0.14,
  control: 0.16,
  cardHover: 0.16,
  dropdown: 0.18,
  reveal: 0.34,
  hero: 0.38,
} as const;

export const MOTION_EASE = {
  standard: [0.22, 1, 0.36, 1] as const,
  smooth: [0.22, 1, 0.36, 1] as const,
  exit: [0.22, 1, 0.36, 1] as const,
};

export const STAGGER = {
  tile: 0.045,
  partner: 0.045,
  menuCol: 0.04,
} as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.16,
} as const;

export const fadeUpVariant: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.reveal,
      ease: MOTION_EASE.standard,
      delay,
    },
  }),
};

export const staggerGridVariant: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: STAGGER.tile,
    },
  },
};

export const tileItemVariant: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.reveal,
      ease: MOTION_EASE.standard,
    },
  },
};

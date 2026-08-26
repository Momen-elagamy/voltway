import { motion, useReducedMotion } from 'framer-motion';

/**
 * Shared auth card: springy fade/rise on mount with staggered children,
 * and a gentle horizontal shake whenever `shakeSignal` increments
 * (e.g. after a failed submit). Motion is disabled under reduced-motion.
 */
export default function AuthCard({ children, shakeSignal = 0 }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="vw-auth-card"
      initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.96 }}
      animate={
        shakeSignal > 0 && !reduceMotion
          ? { opacity: 1, y: 0, scale: 1, x: [0, -9, 9, -6, 6, -2, 0] }
          : { opacity: 1, y: 0, scale: 1, x: 0 }
      }
      transition={
        shakeSignal > 0 && !reduceMotion
          ? {
              x: { duration: 0.42, ease: 'easeOut' },
              opacity: { duration: 0.25 },
              y: { type: 'spring', stiffness: 260, damping: 22 },
              scale: { type: 'spring', stiffness: 260, damping: 22 },
            }
          : { type: 'spring', stiffness: 230, damping: 24, delay: 0.05 }
      }
    >
      {children}
    </motion.div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { EASE, fadeUp } from './motionPresets';

export function Reveal({ children, delay = 0, as = 'div', className, ...props }) {
  const MotionTag = motion[as] || motion.div;
  return (
    <MotionTag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.18 }}
      variants={fadeUp}
      transition={{ duration: 0.5, ease: EASE, delay }}
      {...props}
    >
      {children}
    </MotionTag>
  );
}

export function PageFade({ children, className }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({
  value,
  duration = 1,
  decimals = 0,
  prefix = '',
  suffix = '',
  separator = ',',
}) {
  const numeric = Number(value);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!Number.isFinite(numeric) || !inView) return undefined;

    let raf;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(numeric * eased);
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, numeric, duration]);

  if (!Number.isFinite(numeric)) return <span ref={ref}>{value}</span>;

  const formatted = Number(display)
    .toFixed(decimals)
    .replace(/\B(?=(\d{3})+(?!\d))/g, separator);

  return (
    <span ref={ref}>
      {prefix}{formatted}{suffix}
    </span>
  );
}

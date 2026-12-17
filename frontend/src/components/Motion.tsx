import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView, type Variants } from 'framer-motion';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.02,
    },
  },
};

const fadeUpVariant: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: EASE_OUT,
    },
  },
};

/** Wraps a page so its direct RevealItem children stagger in from below. */
export function PageReveal({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Staggered child block inside PageReveal, sliding up from below. */
export function RevealItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div variants={fadeUpVariant} className={className}>
      {children}
    </motion.div>
  );
}

/** Standalone bottom-to-up reveal, optionally triggered on scroll into view. */
export function FadeUp({
  children,
  delay = 0,
  y = 24,
  inView = false,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  inView?: boolean;
  className?: string;
}) {
  if (inView) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, delay, ease: EASE_OUT }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Typewriter effect with a subtle blinking caret. Supports mount delay or scroll-in-view. */
export function TypewriterText({
  text,
  startDelay = 0,
  speed = 48,
  triggerOnView = false,
  className = '',
  cursorClassName = 'bg-gold',
  hideCursorWhenDone = false,
}: {
  text: string;
  startDelay?: number;
  speed?: number;
  triggerOnView?: boolean;
  className?: string;
  cursorClassName?: string;
  hideCursorWhenDone?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const shouldStart = triggerOnView ? inView : true;
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!shouldStart) return;
    let intervalId: number | undefined;
    const timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setCount((c) => {
          if (c >= text.length) {
            if (intervalId !== undefined) window.clearInterval(intervalId);
            return c;
          }
          return c + 1;
        });
      }, speed);
    }, startDelay);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [shouldStart, text, startDelay, speed]);

  const done = count >= text.length;

  return (
    <span ref={ref} className={className} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, count)}</span>
      {(!done || !hideCursorWhenDone) && (
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [1, 1, 0, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
          className={`inline-block align-baseline w-[2.5px] h-[0.88em] ml-0.5 rounded-full translate-y-[0.06em] ${cursorClassName}`}
        />
      )}
    </span>
  );
}

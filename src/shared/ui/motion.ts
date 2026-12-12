import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Follows the phone's "reduce motion" setting. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduce(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduce;
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
// Tests compare final values; animating there only adds timing noise.
const animationsOff = process.env.NODE_ENV === 'test';

/**
 * A number that glides to `target` (from 0 the first time, then from where it was), for charts
 * that fill up and figures that count up. Jumps straight to the target with reduced motion.
 */
export function useTween(target: number, duration = 800): number {
  const reduce = useReduceMotion();
  const [value, setValue] = useState(animationsOff ? target : 0);
  const from = useRef(animationsOff ? target : 0);

  useEffect(() => {
    if (animationsOff || reduce || typeof requestAnimationFrame === 'undefined') {
      from.current = target;
      return;
    }
    const start = from.current;
    let frame = 0;
    let startedAt: number | null = null;
    const step = (now: number) => {
      startedAt ??= now;
      const t = Math.min(1, (now - startedAt) / duration);
      const current = start + (target - start) * easeOutCubic(t);
      from.current = current;
      setValue(current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduce]);

  return animationsOff || reduce || typeof requestAnimationFrame === 'undefined' ? target : value;
}

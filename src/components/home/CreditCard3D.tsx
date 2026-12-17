"use client";

import React, { useRef, useSyncExternalStore } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ShieldCheck, Wifi } from "lucide-react";

const subscribePointer = (cb: () => void) => {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(pointer: fine)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getPointerSnapshot = () =>
  typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: fine)").matches);

/**
 * Physical Credit Help Center card object with restrained desktop pointer perspective.
 * Zero continuous floating animation and zero third-party bank branding.
 */
export default function CreditCard3D({
  className = "",
  baseRotateDeg = 0,
}: {
  className?: string;
  baseRotateDeg?: number;
  floating?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const finePointer = useSyncExternalStore(subscribePointer, getPointerSnapshot, () => false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5, -5]), {
    stiffness: 240,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-5, 5]), {
    stiffness: 240,
    damping: 26,
  });
  const glareX = useSpring(useTransform(pointerX, [-0.5, 0.5], [20, 80]), {
    stiffness: 220,
    damping: 26,
  });
  const glareY = useSpring(useTransform(pointerY, [-0.5, 0.5], [20, 80]), {
    stiffness: 220,
    damping: 26,
  });

  const canTilt = finePointer && !reducedMotion;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const glareBg = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 45%, rgba(255,255,255,0) 72%)`
  );

  return (
    <div style={{ perspective: 1000 }} className={className}>
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        initial={false}
        animate={{ rotate: baseRotateDeg }}
        transition={{ duration: 0.2 }}
        style={canTilt ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}
        className="relative w-full max-w-[320px] aspect-[1.62/1] rounded-2xl p-5 text-[#EEF0F5] overflow-hidden select-none bg-[#11141C] border border-white/15 shadow-[0_12px_28px_rgba(17,24,39,0.22)]"
        aria-label="Illustrative Credit Help Center card artwork"
      >
        {canTilt && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            className="absolute inset-0 pointer-events-none"
          />
        )}

        <div className="relative z-10 h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#4CC38A]" strokeWidth={1.5} />
              <span className="text-sm font-medium tracking-tight text-white">Credit Help Center</span>
            </div>
            <Wifi className="w-4 h-4 text-[#A3A9B8] rotate-90" strokeWidth={1.5} />
          </div>

          <div className="flex items-center gap-3">
            <svg width="36" height="26" viewBox="0 0 36 26" aria-hidden="true" className="shrink-0">
              <rect
                x="0.5"
                y="0.5"
                width="35"
                height="25"
                rx="4"
                fill="#D4DBE6"
                stroke="rgba(255,255,255,0.35)"
              />
              <path
                d="M12 1v24M24 1v24M1 9h11M24 9h11M1 17h11M24 17h11"
                stroke="rgba(17,24,39,0.35)"
                strokeWidth="1"
              />
            </svg>
            <span className="text-xs text-[#A3A9B8]">Soft pull · Zero score impact</span>
          </div>

          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-xs text-white/90 tabular-nums">
                •••• •••• •••• 4821
              </p>
              <p className="text-[11px] text-[#A3A9B8] mt-1">Illustrative card</p>
            </div>
            <span className="text-xs font-mono text-[#A3A9B8]">12/29</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

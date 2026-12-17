"use client";

import React, { useEffect, useState } from "react";
import { Info } from "lucide-react";
import type { BureauType } from "@/lib/types";

interface ScoreInfoMeterProps {
  score: number;
  previousScore: number;
  scoreBand: string;
  bureau: BureauType;
  blurred?: boolean;
  onOpenModal?: () => void;
}

function getBandColor(band: string) {
  const b = band.toLowerCase();
  if (b === "excellent") return "#16A34A";
  if (b === "good") return "#0968D5";
  if (b === "fair") return "#D97706";
  return "#DC2626";
}

export default function ScoreInfoMeter({
  score,
  previousScore,
  scoreBand,
  bureau,
  blurred = false,
  onOpenModal,
}: ScoreInfoMeterProps) {
  const [displayScore, setDisplayScore] = useState(score);

  useEffect(() => {
    const start = Math.max(300, score - 48);
    const totalFrames = 24;
    let frame = 0;
    const timer = setInterval(() => {
      frame++;
      const t = frame / totalFrames;
      const eased = t * (2 - t);
      setDisplayScore(Math.round(start + (score - start) * eased));
      if (frame >= totalFrames) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [score]);

  const clamped = Math.max(300, Math.min(900, score));
  const ratio = (clamped - 300) / 600;
  const deg = Math.round(ratio * 225);
  const delta = score - previousScore;
  const bandColor = getBandColor(scoreBand);

  const radius = 64;
  const cx = 85;
  const cy = 85;
  const startAngle = -202.5;
  const currentAngle = startAngle + deg;
  const rad = (currentAngle * Math.PI) / 180;
  const dotX = cx + radius * Math.cos(rad);
  const dotY = cy + radius * Math.sin(rad);

  const describeArc = (startDeg: number, endDeg: number) => {
    const sRad = (startDeg * Math.PI) / 180;
    const eRad = (endDeg * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(sRad);
    const y1 = cy + radius * Math.sin(sRad);
    const x2 = cx + radius * Math.cos(eRad);
    const y2 = cy + radius * Math.sin(eRad);
    const largeArc = endDeg - startDeg <= 180 ? "0" : "1";
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
  };

  return (
    <div className="flex flex-col items-center select-none">
      <div
        onClick={blurred ? undefined : onOpenModal}
        className={`relative w-[170px] h-[145px] flex items-center justify-center ${
          blurred ? "cursor-default" : "cursor-pointer"
        }`}
      >
        <svg width="170" height="145" viewBox="0 0 170 145" className="overflow-visible">
          <path
            d={describeArc(-202.5, 22.5)}
            fill="none"
            stroke="#E5E9F0"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={describeArc(-202.5, currentAngle)}
            fill="none"
            stroke={bandColor}
            strokeWidth="10"
            strokeLinecap="round"
          />
          {!blurred && (
            <circle
              cx={dotX}
              cy={dotY}
              r="5.5"
              fill={bandColor}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          )}
        </svg>

        <div
          className={`absolute inset-0 flex flex-col items-center justify-center pt-5 transition-[filter] duration-150 ${
            blurred ? "blur-[6px]" : ""
          }`}
        >
          <span className="text-xs text-[#525B6C]">{bureau}</span>
          <span className="text-[32px] leading-tight font-medium text-[#111827] tabular-nums">
            {displayScore}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!blurred) onOpenModal?.();
            }}
            className="inline-flex items-center gap-1 text-xs font-medium capitalize mt-0.5 cursor-pointer"
            style={{ color: bandColor }}
          >
            <span>{scoreBand}</span>
            <Info className="w-3.5 h-3.5 text-[#525B6C]" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between w-full max-w-[160px] text-[11px] text-[#525B6C] -mt-2 px-2 tabular-nums">
        <span>300</span>
        {delta !== 0 && (
          <span className={`font-mono ${delta > 0 ? "text-[#15803D]" : "text-[#DC2626]"}`}>
            {delta > 0 ? `+${delta} pts` : `${delta} pts`}
          </span>
        )}
        <span>900</span>
      </div>
    </div>
  );
}

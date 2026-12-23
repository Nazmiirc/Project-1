"use client";

import { useEffect, useState } from "react";

/**
 * Server-synchronized countdown timer.
 * Uses server_now offset so device clock tampering does not affect countdown.
 */
export default function CountdownTimer({ serverNowIso, targetClockOutIso, onReachedZero }) {
  const [remainingSec, setRemainingSec] = useState(0);

  useEffect(() => {
    if (!serverNowIso || !targetClockOutIso) return;

    const serverMs = new Date(serverNowIso).getTime();
    const targetMs = new Date(targetClockOutIso).getTime();
    const clientAtSyncMs = Date.now();
    const clockOffsetMs = serverMs - clientAtSyncMs;

    function tick() {
      const estimatedServerNow = Date.now() + clockOffsetMs;
      const diffSec = Math.max(0, Math.ceil((targetMs - estimatedServerNow) / 1000));
      setRemainingSec(diffSec);
      if (diffSec === 0 && onReachedZero) {
        onReachedZero();
      }
    }

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [serverNowIso, targetClockOutIso, onReachedZero]);

  const hours = Math.floor(remainingSec / 3600);
  const minutes = Math.floor((remainingSec % 3600) / 60);
  const seconds = remainingSec % 60;

  return (
    <div className="font-mono text-3xl sm:text-4xl font-bold tracking-wider text-slate-900">
      {String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:
      {String(seconds).padStart(2, "0")}
    </div>
  );
}

'use client';

import { useMemo } from 'react';
import { encode } from 'uqr';

/** A QR code of a UPI link, to scan from a computer's screen with any UPI app. */
export function UpiCode({ link }: { link: string }) {
  const { path, size } = useMemo(() => {
    const code = encode(link, { border: 2 });
    const squares = code.data.flatMap((row, y) =>
      row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : [])),
    );
    return { path: squares.join(''), size: code.size };
  }, [link]);
  return (
    // Always dark on white. Some scanners can't read it the other way round.
    <svg
      role="img"
      aria-label="QR code to pay by UPI"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="size-44 rounded-2xl bg-white"
    >
      <path d={path} fill="#111113" />
    </svg>
  );
}

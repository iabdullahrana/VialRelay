import './ui.css';

/**
 * Deterministic Swiss pharmaceutical barcode generated from any lot or reference code.
 */
export function Barcode({ value = 'VR-0000', height = 34, showLabel = true }) {
  const code = String(value);
  const bars = [];
  let cursor = 0;

  for (let i = 0; i < code.length; i++) {
    const ch = code.charCodeAt(i);
    for (let bit = 0; bit < 4; bit++) {
      const w = ((ch >> bit) & 1) === 1 ? 2.5 : 1;
      const gap = ((ch >> (bit + 2)) & 1) === 1 ? 2 : 1;
      bars.push({ x: cursor, w });
      cursor += w + gap;
    }
  }

  return (
    <div className="vr-barcode" aria-label={`Barcode ${code}`}>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${Math.max(cursor, 60)} ${height}`}
        preserveAspectRatio="none"
        role="img"
      >
        {bars.map((bar, idx) => (
          <rect key={idx} x={bar.x} y={0} width={bar.w} height={height} fill="currentColor" />
        ))}
      </svg>
      {showLabel && <span className="vr-barcode-caption">{code}</span>}
    </div>
  );
}

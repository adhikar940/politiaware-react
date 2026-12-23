import React from 'react';
import {
  OrganProfileItem,
  getDonationTimingMeta,
  normalizeOrganSlug,
} from './organTypes';

interface InteractiveBodySvgProps {
  organsBySlug: Map<string, OrganProfileItem>;
  selectedSlug: string | null;
  hoveredSlug: string | null;
  timingFilter: string;
  onHoverOrgan: (slug: string | null) => void;
  onSelectOrgan: (slug: string) => void;
}

const ORGAN_CALLOUT_ANCHORS: Record<string, { x: number; y: number; label: string }> = {
  cornea: { x: 180, y: 72, label: 'Corneas' },
  lung: { x: 126, y: 186, label: 'Lungs' },
  heart: { x: 190, y: 198, label: 'Heart' },
  liver: { x: 146, y: 260, label: 'Liver' },
  pancreas: { x: 196, y: 284, label: 'Pancreas' },
  kidney: { x: 226, y: 296, label: 'Kidneys' },
  intestine: { x: 180, y: 342, label: 'Intestine' },
  skin: { x: 82, y: 230, label: 'Skin' },
};

export const InteractiveBodySvg: React.FC<InteractiveBodySvgProps> = ({
  organsBySlug,
  selectedSlug,
  hoveredSlug,
  timingFilter,
  onHoverOrgan,
  onSelectOrgan,
}) => {
  const hoveredOrgan = hoveredSlug ? organsBySlug.get(hoveredSlug) : undefined;
  const hoveredTiming = hoveredOrgan
    ? getDonationTimingMeta(hoveredOrgan.donationTiming)
    : null;

  const isOrganMatch = (slug: string): boolean => {
    if (timingFilter === 'all') return true;
    const item = organsBySlug.get(slug);
    return item ? item.donationTiming === timingFilter : false;
  };

  const getOrganClassName = (slug: string): string => {
    const active = selectedSlug === slug;
    const hovered = hoveredSlug === slug;
    const matched = isOrganMatch(slug);
    return [
      'organ-svg-hotspot',
      `organ-slug-${slug}`,
      active ? 'is-selected' : '',
      hovered ? 'is-hovered' : '',
      !matched ? 'is-dimmed' : '',
    ]
      .filter(Boolean)
      .join(' ');
  };

  const bindOrganEvents = (slug: string, fallbackName: string) => {
    const organ = organsBySlug.get(slug);
    const label = organ ? `${organ.name}: ${organ.shortSummary}` : fallbackName;
    const normalized = normalizeOrganSlug(slug);

    return {
      role: 'button' as const,
      tabIndex: 0,
      'aria-label': label,
      'aria-pressed': selectedSlug === normalized,
      className: getOrganClassName(normalized),
      onPointerEnter: (e: React.PointerEvent<SVGGElement>) => {
        if (e.pointerType === 'mouse') {
          onHoverOrgan(normalized);
        }
      },
      onPointerLeave: (e: React.PointerEvent<SVGGElement>) => {
        if (e.pointerType === 'mouse') {
          onHoverOrgan(null);
        }
      },
      onFocus: () => onHoverOrgan(normalized),
      onBlur: () => onHoverOrgan(null),
      onClick: () => onSelectOrgan(normalized),
      onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectOrgan(normalized);
        }
      },
    };
  };

  return (
    <div className="organ-body-stage">
      {/* Desktop Hover Quick Preview Card */}
      {hoveredOrgan && hoveredTiming && (
        <div
          className="organ-hover-tooltip"
          role="status"
          aria-live="polite"
        >
          <div className="organ-hover-tooltip-top">
            <strong>{hoveredOrgan.name}</strong>
            <span className={`organ-timing-pill ${hoveredTiming.badgeClass}`}>
              {hoveredTiming.label}
            </span>
          </div>
          <p className="organ-hover-summary">{hoveredOrgan.shortSummary}</p>
          <div className="organ-hover-meta">
            <span>Waiting: {hoveredOrgan.waitingCount.toLocaleString()}+</span>
            <span className="organ-hover-cta">Click for details &amp; video</span>
          </div>
        </div>
      )}

      <svg
        viewBox="0 0 360 560"
        className="organ-body-svg"
        role="img"
        aria-label="Interactive human body diagram for organ donation awareness"
      >
        <defs>
          <linearGradient id="bodySilhouetteGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <filter id="organActiveGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#e11d48" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Clean Anatomical Human Silhouette */}
        <g className="organ-silhouette-layer" aria-hidden="true">
          {/* Head & Neck */}
          <ellipse cx="180" cy="70" rx="34" ry="42" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2.2" />
          <path
            d="M164 108 L164 130 Q140 136 106 150 Q86 160 76 195 L56 296 Q53 310 66 312 Q78 313 84 298 L104 206 L112 206 L114 316 L108 408 L116 534 Q118 546 136 546 Q150 546 152 532 L164 416 L180 398 L196 416 L208 532 Q210 546 224 546 Q242 546 244 534 L252 408 L246 316 L248 206 L256 206 L276 298 Q282 313 294 312 Q307 310 304 296 L284 195 Q274 160 254 150 Q220 136 196 130 L196 108 Z"
            fill="url(#bodySilhouetteGrad)"
            fillOpacity="0.42"
            stroke="#94a3b8"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Subtle Center Spine / Rib Guide */}
          <line x1="180" y1="136" x2="180" y2="375" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 4" />
        </g>

        {/* 1. Corneas (Eyes) */}
        <g {...bindOrganEvents('cornea', 'Corneas (Eyes)')}>
          <ellipse cx="165" cy="68" rx="9" ry="5.5" className="organ-shape" />
          <ellipse cx="195" cy="68" rx="9" ry="5.5" className="organ-shape" />
          <circle cx="165" cy="68" r="2.6" fill="#0f172a" fillOpacity="0.6" pointerEvents="none" />
          <circle cx="195" cy="68" r="2.6" fill="#0f172a" fillOpacity="0.6" pointerEvents="none" />
          {/* Generous Android touch target */}
          <rect x="140" y="46" width="80" height="44" rx="22" fill="transparent" />
        </g>

        {/* 2. Lungs */}
        <g {...bindOrganEvents('lung', 'Lungs')}>
          <path
            d="M172 154 C150 154 128 176 124 214 C122 232 132 240 152 238 C164 236 172 224 172 210 Z"
            className="organ-shape"
          />
          <path
            d="M188 154 C210 154 232 176 236 214 C238 232 228 240 208 238 C196 236 188 224 188 210 Z"
            className="organ-shape"
          />
        </g>

        {/* 3. Heart (rendered above lungs) */}
        <g {...bindOrganEvents('heart', 'Heart')}>
          <path
            d="M184 182 C178 174 166 176 165 190 C164 204 178 218 190 226 C202 218 212 204 210 190 C208 178 194 176 184 182 Z"
            className="organ-shape"
          />
          <circle cx="188" cy="198" r="24" fill="transparent" />
        </g>

        {/* 4. Liver */}
        <g {...bindOrganEvents('liver', 'Liver')}>
          <path
            d="M128 248 C142 240 182 242 192 254 C194 264 174 274 152 280 C134 284 122 272 124 256 Z"
            className="organ-shape"
          />
        </g>

        {/* 5. Pancreas */}
        <g {...bindOrganEvents('pancreas', 'Pancreas')}>
          <path
            d="M168 282 C180 274 206 272 220 278 C226 282 222 292 208 292 C192 292 174 296 166 290 Z"
            className="organ-shape"
          />
          <rect x="160" y="268" width="68" height="36" rx="14" fill="transparent" />
        </g>

        {/* 6. Kidneys */}
        <g {...bindOrganEvents('kidney', 'Kidneys')}>
          <path
            d="M144 286 C132 286 126 300 132 314 C136 324 148 324 152 314 C154 306 150 302 152 296 C154 290 150 286 144 286 Z"
            className="organ-shape"
          />
          <path
            d="M216 286 C228 286 234 300 228 314 C224 324 212 324 208 314 C206 306 210 302 208 296 C206 290 210 286 216 286 Z"
            className="organ-shape"
          />
          <circle cx="140" cy="304" r="22" fill="transparent" />
          <circle cx="220" cy="304" r="22" fill="transparent" />
        </g>

        {/* 7. Small Intestine */}
        <g {...bindOrganEvents('intestine', 'Small Intestine')}>
          <path
            d="M148 324 C146 314 166 312 180 316 C194 312 214 314 212 326 C214 338 206 346 196 346 C208 352 206 368 188 368 C176 368 170 362 166 366 C152 370 144 358 150 346 C142 340 142 330 148 324 Z"
            className="organ-shape"
          />
        </g>

        {/* 8. Skin Tissue (Arm Dermal Patch Hotspot) */}
        <g {...bindOrganEvents('skin', 'Skin Tissue')}>
          <path
            d="M74 204 L96 208 L88 260 L64 256 Z"
            className="organ-shape"
          />
          <circle cx="80" cy="232" r="24" fill="transparent" />
        </g>

        {/* Selected Organ Pulse Ring */}
        {selectedSlug && ORGAN_CALLOUT_ANCHORS[selectedSlug] && (
          <g className="organ-selected-indicator" pointerEvents="none">
            <circle
              cx={ORGAN_CALLOUT_ANCHORS[selectedSlug].x}
              cy={ORGAN_CALLOUT_ANCHORS[selectedSlug].y}
              r="22"
              className="organ-pulse-ring"
            />
          </g>
        )}
      </svg>

      <div className="organ-body-caption">
        Hover (desktop) to preview • Click or tap any organ for stats &amp; video
      </div>
    </div>
  );
};

export default InteractiveBodySvg;

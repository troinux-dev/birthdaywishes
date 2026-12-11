/**
 * The Wish Well logo as inline SVG. With `animate`, it plays once on load:
 * the star spins up, launches like a rocket out of the top of the tile,
 * then falls back into the well, which ripples. Reduced-motion users see it still.
 */
export default function LogoMark({ size = 56, animate = false, className = "" }: { size?: number; animate?: boolean; className?: string }) {
  return (
    <svg
      className={`logo-mark ${animate ? "is-launching" : ""} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      role="img"
      aria-label="Wish Well"
    >
      <rect width="512" height="512" rx="116" fill="#000" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g className="lm-trails">
          <path d="M196 98 V122" stroke="#4DA3FF" strokeWidth="13" />
          <path d="M256 70 V104" stroke="#FFC94A" strokeWidth="13" />
          <path d="M316 98 V122" stroke="#9B6BFF" strokeWidth="13" />
        </g>
        <g className="lm-well">
          <ellipse cx="256" cy="396" rx="166" ry="44" stroke="#9B6BFF" strokeWidth="18" />
          <ellipse className="lm-ripple" cx="256" cy="396" rx="96" ry="22" stroke="#4DA3FF" strokeWidth="11" />
        </g>
        <g className="lm-star">
          {/* rocket exhaust: rides under the star, only visible during the launch */}
          <path className="lm-exhaust" d="M232 336 V372 M256 342 V396 M280 336 V372" stroke="#FFC94A" strokeWidth="10" />
          <path
            d="M256 132 L283 198.8 L354.9 203.9 L299.7 250.2 L317.1 320.1 L256 282 L194.9 320.1 L212.3 250.2 L157.1 203.9 L229 198.8 Z"
            stroke="#FFC94A"
            strokeWidth="18"
          />
        </g>
      </g>
    </svg>
  );
}

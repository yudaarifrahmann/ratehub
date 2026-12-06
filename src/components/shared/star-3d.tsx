import { cn } from "cn";

interface Star3DProps {
  active?: boolean;
  darkSurface?: boolean;
  size?: number;
  className?: string;
}

/**
 * Ikon bintang 3D faceted berbasis warna solid (tanpa gradient)
 * dengan bevel, highlight, dan ketebalan dimensional.
 */
export function Star3D({
  active = false,
  darkSurface = false,
  size = 28,
  className,
}: Star3DProps) {
  const colors = active
    ? {
        rim: "#b45309",
        outline: "#b45309",
        fTopLeft: "#fef08a",
        fLeftTop: "#fde047",
        fTopRight: "#facc15",
        fLeftMid: "#facc15",
        fRightTop: "#fbbf24",
        fBottomLeft: "#f59e0b",
        fRightMid: "#f59e0b",
        fBottomMidL: "#d97706",
        fBottomMidR: "#d97706",
        fShadow: "#c26d06",
        specular: "#fef9c3",
      }
    : darkSurface
      ? {
          rim: "#1e293b",
          outline: "#475569",
          fTopLeft: "#64748b",
          fLeftTop: "#64748b",
          fTopRight: "#475569",
          fLeftMid: "#475569",
          fRightTop: "#475569",
          fBottomLeft: "#3f4c60",
          fRightMid: "#3b475a",
          fBottomMidL: "#334155",
          fBottomMidR: "#2b3648",
          fShadow: "#253041",
          specular: "#94a3b8",
        }
      : {
          rim: "#94a3b8",
          outline: "#94a3b8",
          fTopLeft: "#ffffff",
          fLeftTop: "#f8fafc",
          fTopRight: "#f1f5f9",
          fLeftMid: "#e2e8f0",
          fRightTop: "#e2e8f0",
          fBottomLeft: "#dbe4ee",
          fRightMid: "#cbd5e1",
          fBottomMidL: "#cbd5e1",
          fBottomMidR: "#bdc8d6",
          fShadow: "#b0bdd0",
          specular: "#ffffff",
        };

  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("block shrink-0", className)}
    >
      {/* Lapisan ketebalan 3D di bagian bawah */}
      <polygon
        points="14,2.3 16.82,9.62 24.65,10.04 18.56,14.98 20.58,22.56 14,18.3 7.42,22.56 9.44,14.98 3.35,10.04 11.18,9.62"
        transform="translate(0, 2.3)"
        fill={colors.rim}
      />
      {/* 10 faset permukaan 3D solid untuk efek bevel & pencahayaan */}
      <polygon points="14,13 14,2.3 11.18,9.62" fill={colors.fTopLeft} />
      <polygon points="14,13 3.35,10.04 11.18,9.62" fill={colors.fLeftTop} />
      <polygon points="14,13 14,2.3 16.82,9.62" fill={colors.fTopRight} />
      <polygon points="14,13 3.35,10.04 9.44,14.98" fill={colors.fLeftMid} />
      <polygon points="14,13 24.65,10.04 16.82,9.62" fill={colors.fRightTop} />
      <polygon points="14,13 7.42,22.56 9.44,14.98" fill={colors.fBottomLeft} />
      <polygon points="14,13 24.65,10.04 18.56,14.98" fill={colors.fRightMid} />
      <polygon points="14,13 7.42,22.56 14,18.3" fill={colors.fBottomMidL} />
      <polygon points="14,13 20.58,22.56 18.56,14.98" fill={colors.fBottomMidR} />
      <polygon points="14,13 20.58,22.56 14,18.3" fill={colors.fShadow} />
      {/* Garis tepi tajam & highlight bevel atas */}
      <polygon
        points="14,2.3 16.82,9.62 24.65,10.04 18.56,14.98 20.58,22.56 14,18.3 7.42,22.56 9.44,14.98 3.35,10.04 11.18,9.62"
        fill="none"
        stroke={colors.outline}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <polyline
        points="3.9,10.2 11.2,9.65 14,2.8"
        fill="none"
        stroke={colors.specular}
        strokeWidth="0.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

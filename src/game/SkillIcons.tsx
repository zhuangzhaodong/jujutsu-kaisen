import type { SVGProps } from 'react';

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

/**
 * Custom spread-wings eagle/hawk icon for Megumi's Nue (鵺) skill button,
 * replacing the generic small bird icon with a fierce outstretched-wing raptor silhouette.
 */
export function SpreadWingEagleIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Outstretched soaring eagle wings */}
      <path
        fill="currentColor"
        fillOpacity={0.22}
        d="M12 10.2C9.8 7.6 5.6 5.4 1.8 5.2c1.1 1.7 2.5 3.1 4.2 4-1.2.4-2.4.6-3.5.6 1.3 1.4 3 2.4 5 2.7-1 .6-2.1 1-3.2 1.1 1.6 1.1 3.7 1.4 5.7.9L12 19.6l2-5.1c2 .5 4.1.2 5.7-.9-1.1-.1-2.2-.5-3.2-1.1 2-.3 3.7-1.3 5-2.7-1.1 0-2.3-.2-3.5-.6 1.7-.9 3.1-2.3 4.2-4-3.8.2-8 2.4-10.2 5Z"
      />
      {/* Sharp raptor head & hooked beak */}
      <path d="M12 10.2V6.4l1.6-.9-.8-1.4-2 .5-.9 1.6" />
      {/* Fanned tail feathers */}
      <path d="M9.6 17.6 12 20.6l2.4-3" />
      <path d="M12 14.5v6.1" />
    </svg>
  );
}

/**
 * Iaido Sky-Rending Flash icon for Yuta's I skill (居合·断空斩).
 */
export function IaidoSlashIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Razor diagonal katana flash arc */}
      <path d="M3 18.5 20.5 4.5" />
      <path d="M5.5 20.5 17 11.5" strokeOpacity={0.55} />
      {/* Katana guard & hilt */}
      <path d="M4.2 14.5 8.5 19.2" />
      {/* Gleaming star glint */}
      <path d="M17.5 3v4M15.5 5h4" />
    </svg>
  );
}

/**
 * Falling Spectral Blade Rain icon for Yuta's O skill (咒言·万剑裁决).
 */
export function BladeRainIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Three descending spectral katanas */}
      <path d="M12 3v16M9.5 6.5h5" />
      <path d="M6 5v11.5M4.2 8h3.6" strokeOpacity={0.8} />
      <path d="M18 5v11.5M16.2 8h3.6" strokeOpacity={0.8} />
      {/* Impact shock arc */}
      <path d="M5 20.5c3.5-1.5 10.5-1.5 14 0" strokeOpacity={0.65} />
    </svg>
  );
}

/**
 * Raging Sword-Tempest icon for Yuta's P Ultimate (真赝相爱·狂风剑岚).
 */
export function SwordTempestIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {/* Wild swirling gale currents */}
      <path d="M3 9h12.5a2.5 2.5 0 1 0-2.5-2.5" />
      <path d="M2 13.5h16a2.5 2.5 0 1 1-2.5 2.5" />
      <path d="M5 18h7.5" strokeOpacity={0.75} />
      {/* Slashing katana cutting across the tempest */}
      <path d="M6.5 19.5 19.5 4.5" />
      <path d="M16 4.5h3.5V8" />
    </svg>
  );
}

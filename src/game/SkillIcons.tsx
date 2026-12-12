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

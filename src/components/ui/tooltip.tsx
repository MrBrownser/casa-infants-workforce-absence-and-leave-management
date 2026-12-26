'use client';

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';

/**
 * A short label on hover or keyboard focus (Base UI). Touch screens never show
 * it, so its text must also be somewhere else, and in the trigger's name.
 */
export function Tooltip({ label, children }: Readonly<{ label: string; children: React.ReactElement }>) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger delay={150} render={children} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner sideOffset={4} collisionPadding={8} className="pointer-events-none z-[90]">
          <TooltipPrimitive.Popup className="rounded-md bg-foreground px-2 py-1 text-[0.8125rem] font-medium text-background transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0">
            {label}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

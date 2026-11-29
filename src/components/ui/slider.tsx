"use client";

import * as React from "react";
import { Slider as SliderPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * Slider (spec 7.11). The root is 24px tall so the whole strip responds to
 * pointer and touch, not only the 4px track. Fill runs from the start to the
 * thumb; with `bipolar` (single value, range crossing zero) it runs from zero
 * to the thumb, so the sign reads from the side the fill grows to.
 */
function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  bipolar = false,
  onValueChange,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  bipolar?: boolean;
}) {
  const [inner, setInner] = React.useState<number[] | undefined>(defaultValue);
  const _values = React.useMemo(
    () =>
      Array.isArray(value) ? value : Array.isArray(inner) ? inner : [min, max],
    [value, inner, min, max]
  );

  const handleValueChange = (next: number[]) => {
    setInner(next);
    onValueChange?.(next);
  };

  const showBipolar = bipolar && _values.length === 1 && min < 0 && max > 0;
  const span = max - min;
  const zeroPct = showBipolar ? ((0 - min) / span) * 100 : 0;
  const valuePct = showBipolar ? ((_values[0] - min) / span) * 100 : 0;

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      onValueChange={handleValueChange}
      className={cn(
        "relative flex h-6 w-full touch-none items-center select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-6 data-[orientation=vertical]:flex-col",
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="bg-muted relative grow overflow-hidden rounded-xs data-[orientation=horizontal]:h-1 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1"
      >
        {showBipolar ? (
          <div
            data-slot="slider-range"
            aria-hidden="true"
            className="bg-primary absolute h-full"
            style={{
              left: `${Math.min(zeroPct, valuePct)}%`,
              width: `${Math.abs(valuePct - zeroPct)}%`,
            }}
          />
        ) : (
          <SliderPrimitive.Range
            data-slot="slider-range"
            className="bg-primary absolute data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
          />
        )}
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          className="border-card bg-primary focus-visible:outline-ring block size-4 shrink-0 rounded-full border-2 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none"
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };

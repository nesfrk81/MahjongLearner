import { useCallback, useLayoutEffect, useRef, useState } from 'react';

const VIEWPORT_MARGIN = 8;
const GAP = 8;

export interface TooltipCoords {
  top: number;
  left: number;
}

function clampPosition(
  anchor: DOMRect,
  tooltip: DOMRect,
  placement: 'top' | 'bottom',
): TooltipCoords {
  const maxLeft = window.innerWidth - tooltip.width - VIEWPORT_MARGIN;
  const maxTop = window.innerHeight - tooltip.height - VIEWPORT_MARGIN;

  let left = anchor.left + anchor.width / 2 - tooltip.width / 2;
  left = Math.max(VIEWPORT_MARGIN, Math.min(left, maxLeft));

  let top =
    placement === 'top' ? anchor.top - tooltip.height - GAP : anchor.bottom + GAP;

  if (top < VIEWPORT_MARGIN) {
    top = anchor.bottom + GAP;
  }
  if (top > maxTop) {
    top = anchor.top - tooltip.height - GAP;
  }
  top = Math.max(VIEWPORT_MARGIN, Math.min(top, maxTop));

  return { top, left };
}

export function useTileTooltip(placement: 'top' | 'bottom', enabled: boolean) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    const tooltip = tooltipRef.current;
    if (!anchor || !tooltip) return;

    setCoords(clampPosition(anchor.getBoundingClientRect(), tooltip.getBoundingClientRect(), placement));
  }, [placement]);

  useLayoutEffect(() => {
    if (!active || !enabled) return;

    updatePosition();

    const onScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [active, enabled, updatePosition]);

  const show = useCallback(() => {
    if (!enabled) return;
    setCoords(null);
    setActive(true);
  }, [enabled]);

  const hide = useCallback(() => {
    setActive(false);
    setCoords(null);
  }, []);

  return {
    anchorRef,
    tooltipRef,
    active,
    ready: active && coords !== null,
    coords,
    show,
    hide,
  };
}

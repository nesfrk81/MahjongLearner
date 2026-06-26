import type { FocusEvent, ReactNode } from 'react';
import type { Tile as TileType } from '@/engine/tiles';
import { tileAssetPath } from '@/engine/tiles';
import { describeTile } from '@/coach/terminology';
import { useTileTooltip } from '@/hooks/useTileTooltip';
import styles from './Tile.module.css';

interface Props {
  tile: TileType;
  theme?: 'regular' | 'black';
  faceDown?: boolean;
  selected?: boolean;
  recommended?: boolean;
  onClick?: () => void;
  small?: boolean;
  displayOnly?: boolean;
  showTooltip?: boolean;
  tooltipPlacement?: 'top' | 'bottom';
  /** Sideways riichi declaration discard */
  sideways?: boolean;
  /** Latest draw from the wall (shown when you can win or must discard it) */
  justDrawn?: boolean;
}

export function Tile({
  tile,
  theme = 'regular',
  faceDown = false,
  selected = false,
  recommended = false,
  onClick,
  small = false,
  displayOnly = false,
  showTooltip = false,
  tooltipPlacement = 'top',
  sideways = false,
  justDrawn = false,
}: Props) {
  const tooltipEnabled = showTooltip && !faceDown;
  const { anchorRef, tooltipRef, active, ready, coords, show, hide } = useTileTooltip(
    tooltipPlacement,
    tooltipEnabled,
  );

  const className = [
    styles.tile,
    small ? styles.small : '',
    selected ? styles.selected : '',
    recommended ? styles.recommended : '',
    justDrawn ? styles.justDrawn : '',
    sideways ? styles.sideways : '',
    onClick && !displayOnly ? styles.clickable : '',
    displayOnly ? styles.displayOnly : '',
  ]
    .filter(Boolean)
    .join(' ');

  const desc = describeTile(tile.id);
  const ariaLabel = `${desc.name}, ${desc.japanese}`;

  const inner = (
    <>
      <img
        src={tileAssetPath(tile.id, theme)}
        alt=""
        aria-hidden
        className={styles.image}
        onError={(e) => {
          const img = e.currentTarget;
          img.style.display = 'none';
          img.nextElementSibling?.classList.add(styles.fallbackVisible);
        }}
      />
      <span className={styles.fallback}>{tile.id}</span>
    </>
  );

  const wrapHandlers = tooltipEnabled
    ? {
        onMouseEnter: show,
        onMouseLeave: hide,
        onFocus: show,
        onBlur: (e: FocusEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) hide();
        },
        onTouchStart: show,
        onTouchEnd: hide,
      }
    : {};

  const tooltip =
    tooltipEnabled && active ? (
      <div
        ref={tooltipRef}
        className={`${styles.tooltip} ${ready ? styles.tooltipVisible : styles.tooltipMeasure}`}
        style={coords ? { top: coords.top, left: coords.left } : undefined}
        role="tooltip"
      >
        <span className={styles.tooltipName}>{desc.name}</span>
        <span className={styles.tooltipCategory}>{desc.category}</span>
        <span className={styles.tooltipJa}>{desc.japanese}</span>
      </div>
    ) : null;

  const wrap = (child: ReactNode) => (
    <div ref={anchorRef} className={styles.wrap} {...wrapHandlers}>
      {child}
      {tooltip}
    </div>
  );

  if (faceDown) {
    return wrap(
      <div className={className} aria-label="Hidden tile">
        <div className={styles.back}>
          <img
            src={`${import.meta.env.BASE_URL}tiles/regular/Back.svg`}
            alt=""
            className={styles.image}
          />
        </div>
      </div>,
    );
  }

  if (displayOnly || !onClick) {
    return wrap(
      <div
        className={className}
        aria-label={ariaLabel}
        role="img"
        tabIndex={tooltipEnabled ? 0 : undefined}
      >
        {inner}
      </div>,
    );
  }

  return wrap(
    <button type="button" className={className} onClick={onClick} aria-label={ariaLabel}>
      {inner}
    </button>,
  );
}

import { useId, type CSSProperties, type ReactNode } from "react";
import { Dumbbell } from "lucide-react";
import gorillaLogo from "@/assets/gorilla-logo.asset.json";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function BrandMark() {
  return <img className="brand-mark" src={gorillaLogo.url} width={40} height={40} alt="" />;
}

export function CoachLogo({ size = 32 }: { size?: number }) {
  return (
    <img
      src={gorillaLogo.url}
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: "contain", borderRadius: 8, flexShrink: 0 }}
      alt=""
    />
  );
}

export function Sticker({ src, className }: { src: string; className: string }) {
  return (
    <img
      src={src}
      alt=""
      width={384}
      height={384}
      loading="lazy"
      className={`shrink-0 ${className}`}
    />
  );
}

export function StickerCredit() {
  return (
    <p className="mt-2 text-center text-[11px] text-muted-foreground">
      <a
        className="underline underline-offset-2"
        href="https://www.flaticon.com/free-stickers/workout"
        target="_blank"
        rel="noopener noreferrer"
      >
        Workout stickers created by Stickers - Flaticon
      </a>
    </p>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <BrandMark />
      FitStake
    </span>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export function PageHeading({
  title,
  sub,
  action,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({
  title,
  caption,
  action,
}: {
  title: string;
  caption?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {caption && <p>{caption}</p>}
      </div>
      {action}
    </div>
  );
}

export function Pill({ children, kind = "green" }: { children: ReactNode; kind?: string }) {
  return <span className={`pill pill-${kind}`}>{children}</span>;
}

export function Meter({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.max(0, Math.min(100, value)));
  return (
    <div
      className="meter"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

export function FieldSelect({
  label,
  value,
  onChange,
  items,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: { value: string; label: string }[];
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder={`Choose ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
          {items.map((i) => (
            <SelectItem key={i.value} value={i.value}>
              {i.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function Empty({
  title,
  body,
  action,
  art,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  /** A sticker shown in place of the small dumbbell icon. */
  art?: string;
}) {
  return (
    <div className="empty-state">
      {art ? (
        <Sticker src={art} className="size-32" />
      ) : (
        <span>
          <Dumbbell size={24} />
        </span>
      )}
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}

export function LoadingCards({ label }: { label: string }) {
  return (
    <div className="page-stack" role="status" aria-label={label}>
      <div className="skeleton-card tall" />
      <div className="skeleton-card" />
      <div className="skeleton-card" />
    </div>
  );
}

/** The seven ring colours repeat across a week, like a set of coloured counters. */
const ringTints = ["var(--primary)", "var(--orange)", "var(--leaf)", "var(--lavender)"];

export type DayRing = {
  key: string;
  weekday: string;
  day: number;
  /** 0 to 1: how full the ring is. */
  ratio: number;
  label: string;
  selected: boolean;
};

export function WeekRings({
  days,
  label,
  onSelect,
}: {
  days: DayRing[];
  label: string;
  onSelect?: (key: string) => void;
}) {
  const circle = 2 * Math.PI * 17;
  return (
    <div className="week-rings" role="group" aria-label={label}>
      {days.map((d, i) => {
        const style = { "--tint": ringTints[i % ringTints.length] } as CSSProperties;
        const className = `day-ring ${d.selected ? "selected" : ""}`;
        const content = (
          <>
            <span aria-hidden="true">{d.weekday.slice(0, 1)}</span>
            <svg viewBox="0 0 42 42" aria-hidden="true">
              <circle cx="21" cy="21" r="17" className="track" />
              {d.ratio > 0 && (
                <circle
                  cx="21"
                  cy="21"
                  r="17"
                  className="arc"
                  strokeDasharray={`${Math.min(1, d.ratio) * circle} ${circle}`}
                  transform="rotate(-90 21 21)"
                />
              )}
              <text x="21" y="21.5">
                {d.day}
              </text>
            </svg>
          </>
        );
        return onSelect ? (
          <button
            type="button"
            key={d.key}
            className={className}
            style={style}
            aria-label={d.label}
            aria-pressed={d.selected}
            onClick={() => onSelect(d.key)}
          >
            {content}
          </button>
        ) : (
          <div key={d.key} className={className} style={style}>
            {content}
            <span className="sr-only">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Half-circle gauge: solid for what is done, hatched for what is left. */
export function Gauge({
  value,
  total,
  label,
  center,
  caption,
}: {
  value: number;
  total: number;
  label: string;
  center: ReactNode;
  caption: string;
}) {
  const hatch = useId();
  const percent = total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
  const arc = "M 30 130 A 100 100 0 0 1 230 130";
  return (
    <div
      className="gauge"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.round(Math.min(value, total))}
    >
      <svg viewBox="0 0 260 136" aria-hidden="true">
        <defs>
          <pattern
            id={hatch}
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <rect width="3" height="9" className="fill-foreground/15" />
          </pattern>
        </defs>
        <path d={arc} fill="none" stroke={`url(#${hatch})`} strokeWidth="56" />
        {percent > 0 && (
          <path
            d={arc}
            fill="none"
            className="stroke-primary"
            strokeWidth="56"
            pathLength={100}
            strokeDasharray={`${percent} 100`}
          />
        )}
      </svg>
      <div>
        <strong>{center}</strong>
        <small>{caption}</small>
      </div>
    </div>
  );
}

/** Seven thin strokes, one per day; a day with nothing recorded is a dot. */
export function MiniBars({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(1, ...values);
  return (
    <svg
      className={`mini-chart ${className ?? ""}`}
      viewBox="0 0 140 56"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {values.map((v, i) => {
        const half = (v / max) * 25;
        return (
          <line
            key={i}
            x1={6 + i * 21.3}
            x2={6 + i * 21.3}
            y1={28 - half}
            y2={28 + half + 0.01}
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            opacity={v > 0 ? 1 : 0.45}
          />
        );
      })}
    </svg>
  );
}

export function MiniLine({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(1, ...values);
  const points = values.map((v, i) => [4 + i * 22, 48 - (v / max) * 40] as const);
  const path = points
    .map(([x, y], i) => {
      const previous = points[i - 1];
      if (!previous) return `M ${x} ${y}`;
      const middle = (previous[0] + x) / 2;
      return `C ${middle} ${previous[1]} ${middle} ${y} ${x} ${y}`;
    })
    .join(" ");
  return (
    <svg
      className={`mini-chart ${className ?? ""}`}
      viewBox="0 0 140 56"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={path} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function ProgressCard({
  title,
  value,
  unit,
  ratio,
  tint,
  icon,
  children,
}: {
  title: string;
  value: ReactNode;
  unit: string;
  /** Omit when there is no target, so no bar is drawn. */
  ratio?: number | null;
  tint: string;
  icon: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="panel progress-card" style={{ "--tint": tint } as CSSProperties}>
      <div className="progress-card-head">
        <div>
          <h3>{title}</h3>
          <p className="value">
            {value}
            <small>{unit}</small>
          </p>
        </div>
        <span className="round-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      {ratio !== undefined && ratio !== null && (
        <Meter value={ratio * 100} label={`${title} progress`} />
      )}
      {children}
    </section>
  );
}

import type { ReactNode } from "react";
import { ArrowUpRight, ChevronRight, Flame, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-symbol">
        <Zap size={23} fill="currentColor" />
      </span>
      fitstake<span className="brand-dot">.</span>
    </span>
  );
}
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{children}</section>;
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
export function Pill({ children, kind = "lime" }: { children: ReactNode; kind?: string }) {
  return <span className={`pill pill-${kind}`}>{children}</span>;
}
export function Ring({
  value,
  total,
  size = 124,
  label,
}: {
  value: number;
  total: number;
  size?: number;
  label?: string;
}) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <div className="progress-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 108 108" aria-hidden="true">
        <circle cx="54" cy="54" r={radius} className="ring-track" />
        <circle
          cx="54"
          cy="54"
          r={radius}
          className="ring-value"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
        />
      </svg>
      <div>
        <strong>
          {value}
          <span>/{total}</span>
        </strong>
        {label && <small>{label}</small>}
      </div>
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
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span>
        <Flame size={25} />
      </span>
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}
export function TextAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <Button variant="ghost" className="text-primary text-xs" onClick={onClick}>
      {children}
      <ChevronRight size={14} />
    </Button>
  );
}
export function ArrowIcon() {
  return <ArrowUpRight size={16} />;
}

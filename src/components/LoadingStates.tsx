"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import "./loading-states.css";

export interface ProgressStep {
  label: string;
  state: "done" | "active" | "pending";
}

export function InlineSpinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      className="pet-spinner"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function OperationProgressModal({
  title,
  steps,
  done,
  total,
  inline = false,
}: {
  title: string;
  steps: ProgressStep[];
  done?: number;
  total?: number;
  inline?: boolean;
}) {
  const hasRatio = typeof done === "number" && typeof total === "number" && total > 0;
  const percent = hasRatio ? Math.min(100, Math.max(8, Math.round((done / total) * 100))) : 38;

  const content = (
    <div
      className={inline ? "operation-progress-inline" : "operation-progress-card"}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="operation-progress-head">
        <span className="operation-progress-title">
          <InlineSpinner size={18} />
          <span>{title}</span>
        </span>
        {hasRatio && (
          <span className="operation-progress-count">
            {done} de {total}
          </span>
        )}
      </div>
      <div
        className="operation-progress-track"
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={hasRatio ? total : 100}
        aria-valuenow={hasRatio ? done : undefined}
      >
        <div className="operation-progress-fill" style={{ width: `${percent}%` }} />
      </div>
      {steps.length > 0 && (
        <ol className="operation-progress-steps">
          {steps.map((step) => (
            <li key={step.label} className="operation-progress-step" data-state={step.state}>
              <span className="operation-step-dot" aria-hidden="true">
                {step.state === "done" ? (
                  <Check size={12} strokeWidth={2.75} />
                ) : step.state === "active" ? (
                  <InlineSpinner size={15} />
                ) : null}
              </span>
              <span>{step.label}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );

  if (inline) return content;
  return <div className="operation-progress-backdrop screen-only">{content}</div>;
}

type Size = number | string;

/** One placeholder block. Sizes follow the real element it stands for. */
function Bone({ w, h, shape, className }: { w?: Size; h?: Size; shape?: "pill" | "control" | "text"; className?: string }) {
  return <span className={className ? `sk ${className}` : "sk"} data-shape={shape} style={{ width: w, height: h }} aria-hidden="true" />;
}

/** Text placeholder: the bar is a little shorter than the line it replaces. */
function Line({ w, size = 16 }: { w: Size; size?: number }) {
  return <Bone w={w} h={Math.round(size * 0.85)} shape="text" />;
}

function WorkspaceShape() {
  return (
    <div className="workspace-skeleton" aria-hidden="true">
      <div className="workspace-skeleton-sidebar">
        <div className="sk-row">
          <Bone w={48} h={37} />
          <div className="sk-stack"><Line w={96} size={18} /><Line w={150} size={14} /></div>
        </div>
        <Line w={120} />
        <div className="workspace-skeleton-nav">
          {[0, 1, 2].map((item) => <Bone key={item} w="100%" h={48} shape="control" />)}
        </div>
        <div className="sk-row workspace-skeleton-profile">
          <Bone w={36} h={36} shape="pill" />
          <div className="sk-stack"><Line w={128} size={15} /><Line w={104} size={13} /></div>
        </div>
      </div>

      <div className="workspace-skeleton-top">
        <Bone className="workspace-skeleton-mobile" w={42} h={32} />
        <div className="sk-row workspace-skeleton-desktop">
          <Bone w={180} h={50} shape="control" />
          <Bone w={156} h={50} shape="control" />
          <Bone w={48} h={48} shape="control" />
        </div>
        <div className="sk-row workspace-skeleton-mobile">
          <Bone w={120} h={44} shape="control" />
          <Bone w={44} h={44} shape="control" />
          <Bone w={64} h={44} shape="control" />
        </div>
      </div>

      <div className="workspace-skeleton-main">
        <div className="workspace-skeleton-overview">
          <div className="sk-row">
            <div className="sk-stack"><Bone w={166} h={32} shape="text" /><Line w={140} /></div>
            <span className="sk-spacer" />
            <Bone className="workspace-skeleton-mobile" w={124} h={50} shape="control" />
          </div>
          <Bone w={250} h={54} shape="control" className="workspace-skeleton-desktop" />
          <Bone w="100%" h={54} shape="control" className="workspace-skeleton-mobile" />
        </div>

        <div className="sk-card">
          <div className="workspace-skeleton-summary-head">
            <Line w={160} size={20} />
            <Bone w={200} h={54} shape="control" />
          </div>
          <div className="workspace-skeleton-tiles">
            {[0, 1, 2].map((tile) => (
              <div key={tile} className="workspace-skeleton-tile">
                <Line w="44%" size={15} />
                <Bone w={tile === 2 ? "48%" : "34%"} h={tile === 2 ? 30 : 40} shape="text" />
                {tile < 2 && <Bone w="100%" h={8} shape="pill" />}
                <Line w="62%" size={14} />
              </div>
            ))}
          </div>
        </div>

        <div className="sk-card workspace-skeleton-composer">
          <div className="sk-row"><Line w={130} size={18} /><span className="sk-spacer" /><Line w={280} size={14} /></div>
          <div className="workspace-skeleton-fields">
            <div className="workspace-skeleton-field" data-size="template"><Line w={70} size={14} /><Bone w="100%" h={44} shape="control" /></div>
            <div className="workspace-skeleton-field" data-size="wide"><Line w={130} size={14} /><Bone w="100%" h={44} shape="control" /></div>
          </div>
          <div className="workspace-skeleton-fields">
            {[0, 1, 2, 3].map((field) => (
              <div key={field} className="workspace-skeleton-field"><Line w={64} size={14} /><Bone w="100%" h={44} shape="control" /></div>
            ))}
          </div>
        </div>

        <div className="sk-card">
          <div className="workspace-skeleton-list-head">
            <div className="sk-row">
              <div className="sk-stack"><Line w={170} size={18} /><Line w={120} size={14} /></div>
              <span className="sk-spacer" />
              <Bone className="workspace-skeleton-desktop" w={360} h={44} shape="control" />
            </div>
            <Bone className="workspace-skeleton-mobile" w="100%" h={44} shape="control" />
          </div>
          <div className="workspace-skeleton-records">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="workspace-skeleton-record">
                <div className="workspace-skeleton-date"><Line w={24} size={20} /><Line w={28} size={12} /></div>
                <div className="sk-stack"><Line w={row % 2 ? "58%" : "72%"} /><Line w="40%" size={14} /></div>
                <Line w={28} />
                <Bone w={96} h={36} shape="pill" />
                <Bone w={140} h={36} shape="control" />
              </div>
            ))}
          </div>
          <div className="workspace-skeleton-cards">
            {[0, 1, 2].map((card) => (
              <div key={card} className="workspace-skeleton-card">
                <div className="sk-row"><Line w={118} /><span className="sk-spacer" /><Line w={24} /></div>
                <Line w={card % 2 ? "64%" : "82%"} />
                <Line w="56%" size={14} />
                <div className="sk-row"><Bone w={120} h={44} shape="pill" /><Bone w={150} h={44} shape="control" /></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="workspace-skeleton-tabbar">
        {[0, 1, 2].map((tab) => (
          <div key={tab} className="workspace-skeleton-tab"><Bone w={22} h={22} shape="control" /><Line w={72} size={14} /></div>
        ))}
      </div>
    </div>
  );
}

function EntryShape() {
  return (
    <div className="entry-skeleton" aria-hidden="true">
      <div className="entry-skeleton-header">
        <div>
          <div className="sk-row">
            <Bone w={48} h={37} />
            <div className="sk-stack entry-skeleton-desktop"><Line w={96} size={18} /><Line w={150} size={14} /></div>
            <span className="entry-skeleton-mobile"><Line w={70} size={18} /></span>
          </div>
          <div className="sk-row">
            <Bone className="entry-skeleton-desktop" w={120} h={42} shape="control" />
            <Bone className="entry-skeleton-desktop" w={112} h={42} shape="control" />
            <Bone className="entry-skeleton-desktop" w={176} h={44} shape="control" />
            <Bone w={44} h={44} shape="control" />
            <Bone w={44} h={44} shape="control" />
          </div>
        </div>
      </div>
      <div className="entry-skeleton-hero">
        <div className="entry-skeleton-copy">
          <Bone w="96%" h={52} shape="text" />
          <Bone w="70%" h={52} shape="text" />
          <div className="entry-skeleton-lead">
            <Line w="90%" size={20} /><Line w="84%" size={20} /><Line w="52%" size={20} />
          </div>
          <div className="sk-row">
            <Bone w={210} h={56} shape="control" />
            <Bone w={190} h={56} shape="control" />
          </div>
          <Line w="72%" />
        </div>
        <div className="entry-skeleton-preview">
          <div className="sk-card">
            <div className="sk-row"><Line w={140} size={14} /><span className="sk-spacer" /><Line w={80} size={14} /></div>
            <Bone w="46%" h={32} shape="text" />
            <Bone w="100%" h={8} shape="pill" />
            {[0, 1].map((row) => (
              <div key={row} className="entry-skeleton-preview-row">
                <Bone w={40} h={40} shape="control" />
                <div className="sk-stack"><Line w={row ? "60%" : "78%"} size={14} /><Line w="44%" size={13} /></div>
                <Line w={28} size={14} />
              </div>
            ))}
          </div>
          <Bone className="entry-skeleton-note" w={304} h={69} />
        </div>
      </div>
    </div>
  );
}

function SkeletonScreen({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <main className={className ? `screen-only ${className}` : "screen-only"} aria-busy="true" aria-label={label}>
      <span className="sr-only" role="status">{label}…</span>
      {children}
    </main>
  );
}

/** Workspace placeholder while a known profile opens. */
export function WorkspaceSkeleton() {
  return <SkeletonScreen label="Abrindo sua folha"><WorkspaceShape /></SkeletonScreen>;
}

/**
 * First paint of the site. Both shapes come from the server; the head script marks
 * <html data-pet-start> from localStorage so returning people see the sheet and visitors the entry page.
 */
export function StartSkeleton() {
  return (
    <SkeletonScreen label="Carregando o PET Folha" className="start-skeleton">
      <WorkspaceShape />
      <EntryShape />
    </SkeletonScreen>
  );
}

export function AttachmentsListSkeleton() {
  return (
    <div className="attachments-skeleton-list sk-delayed" role="status" aria-label="Carregando comprovantes">
      <span className="sr-only">Carregando comprovantes…</span>
      {[0, 1].map((index) => (
        <div key={index} className="attachments-skeleton-row" aria-hidden="true">
          <Bone className="attachments-skeleton-thumb" />
          <div className="attachments-skeleton-lines">
            <Line w="34%" size={14} />
            <div className="attachments-skeleton-linked">
              <Bone w={index ? 180 : 220} h={44} shape="control" />
              {index === 0 && <Bone w={160} h={44} shape="control" />}
            </div>
            <Line w="52%" size={14} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Stand-in for a proof chip while the month's attachments are being read. */
export function ProofChipSkeleton() {
  return <span className="sk-delayed proof-chip-skeleton"><Bone w={108} h={44} shape="pill" /></span>;
}

/** Stand-in for one line of text inside a finished layout. */
export function TextSkeleton({ width, size = 16 }: { width: Size; size?: number }) {
  return <span className="sk-delayed" style={{ display: "inline-block" }}><Line w={width} size={size} /></span>;
}

/** Drive months while the first entry looks for the PET Folha folder. */
export function DriveMonthsSkeleton() {
  return (
    <ul className="first-entry-skeleton" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <li key={row}>
          <span className="sk-stack"><Line w={row === 1 ? 110 : 140} /><Line w={90} size={14} /></span>
        </li>
      ))}
    </ul>
  );
}

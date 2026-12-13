"use client";

import { useRef, useState } from "react";
import { Crosshair, RotateCcw, SquareDashedMousePointer } from "lucide-react";
import type {
  AnnotationAnswer,
  AnnotationGrade,
  ClientAnnotationSpec,
  NormalizedBox,
  NormalizedPoint,
} from "@/lib/academy/types";
import styles from "./academy.module.css";

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function AnnotationWorkbench({
  spec,
  value,
  onChange,
  review = null,
}: {
  spec: ClientAnnotationSpec;
  value: AnnotationAnswer | null;
  onChange?: (next: AnnotationAnswer | null) => void;
  review?: AnnotationGrade | null;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragStart, setDragStart] = useState<NormalizedPoint | null>(null);
  const [draftBox, setDraftBox] = useState<NormalizedBox | null>(null);
  const readOnly = Boolean(review) || !onChange;

  function relPoint(clientX: number, clientY: number): NormalizedPoint | null {
    const el = stageRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return [
      clamp01((clientX - rect.left) / rect.width),
      clamp01((clientY - rect.top) / rect.height),
    ];
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (readOnly || !onChange) return;
    const pt = relPoint(event.clientX, event.clientY);
    if (!pt) return;
    event.currentTarget.setPointerCapture(event.pointerId);

    if (spec.mode === "point") {
      onChange({ kind: "point", point: [round3(pt[0]), round3(pt[1])] });
      return;
    }

    setDragStart(pt);
    setDraftBox([pt[0], pt[1], 0, 0]);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (readOnly || spec.mode !== "bbox" || !dragStart) return;
    const pt = relPoint(event.clientX, event.clientY);
    if (!pt) return;
    const x = Math.min(dragStart[0], pt[0]);
    const y = Math.min(dragStart[1], pt[1]);
    const w = Math.abs(pt[0] - dragStart[0]);
    const h = Math.abs(pt[1] - dragStart[1]);
    setDraftBox([x, y, w, h]);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (readOnly || spec.mode !== "bbox" || !dragStart || !onChange) return;
    const pt = relPoint(event.clientX, event.clientY) ?? dragStart;
    const x = round3(Math.min(dragStart[0], pt[0]));
    const y = round3(Math.min(dragStart[1], pt[1]));
    const w = round3(Math.abs(pt[0] - dragStart[0]));
    const h = round3(Math.abs(pt[1] - dragStart[1]));
    setDragStart(null);
    setDraftBox(null);
    if (w >= 0.015 && h >= 0.015) {
      onChange({ kind: "bbox", box: [x, y, w, h] });
    }
  }

  const activeBox: NormalizedBox | null =
    draftBox ??
    (review ? review.studentBox : value?.kind === "bbox" ? value.box : null);

  const activePoint: NormalizedPoint | null =
    review ? review.studentPoint : value?.kind === "point" ? value.point : null;

  const goldBox = review?.goldBox ?? null;

  return (
    <div className={styles.annoWrap}>
      <div className={styles.annoToolbar}>
        <div className={styles.annoToolLeft}>
          <span className={styles.annoModePill}>
            {spec.mode === "bbox" ? <SquareDashedMousePointer size={14} /> : <Crosshair size={14} />}
            {spec.mode === "bbox" ? "2D Bounding-Box Tool" : "Keyframe Point Tool"}
          </span>
          <span className={styles.annoLabelChip}>
            label: <code>{spec.targetLabel}</code>
          </span>
          <span className={styles.annoPtsChip}>
            {spec.points} pts{spec.minIou ? ` · Target IoU ≥ ${Math.round(spec.minIou * 100)}%` : ""}
          </span>
        </div>

        {!readOnly && onChange && (
          <button
            type="button"
            className={styles.annoResetBtn}
            disabled={!value}
            onClick={() => onChange(null)}
          >
            <RotateCcw size={13} /> Clear
          </button>
        )}

        {review && (
          <span className={review.correct ? styles.annoPassBadge : styles.annoFailBadge}>
            {review.correct ? "PASS" : "MISS"} · {review.pointsEarned}/{review.pointsPossible} pts
            {review.iou != null ? ` (IoU ${Math.round(review.iou * 100)}%)` : ""}
          </span>
        )}
      </div>

      <div
        ref={stageRef}
        className={`${styles.annoStage} ${readOnly ? styles.annoStageReadonly : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <img
          src={spec.imageSrc}
          alt={spec.imageAlt}
          width={spec.imageWidth}
          height={spec.imageHeight}
          draggable={false}
        />

        <svg
          className={styles.annoSvg}
          viewBox="0 0 1000 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Gold ground-truth box / target zone shown only after grading */}
          {goldBox && (
            <g>
              <rect
                x={goldBox[0] * 1000}
                y={goldBox[1] * 1000}
                width={goldBox[2] * 1000}
                height={goldBox[3] * 1000}
                fill="rgba(16, 185, 129, 0.16)"
                stroke="#10b981"
                strokeWidth="5"
                strokeDasharray="12 6"
              />
            </g>
          )}

          {/* Student drawn 2D bounding box */}
          {activeBox && (
            <g>
              <rect
                x={activeBox[0] * 1000}
                y={activeBox[1] * 1000}
                width={activeBox[2] * 1000}
                height={activeBox[3] * 1000}
                fill="rgba(37, 99, 235, 0.16)"
                stroke="#2563eb"
                strokeWidth="5"
              />
            </g>
          )}

          {/* Student placed keypoint */}
          {activePoint && (
            <g>
              <line
                x1={activePoint[0] * 1000 - 22}
                y1={activePoint[1] * 1000}
                x2={activePoint[0] * 1000 + 22}
                y2={activePoint[1] * 1000}
                stroke="#2563eb"
                strokeWidth="5"
              />
              <line
                x1={activePoint[0] * 1000}
                y1={activePoint[1] * 1000 - 22}
                x2={activePoint[0] * 1000}
                y2={activePoint[1] * 1000 + 22}
                stroke="#2563eb"
                strokeWidth="5"
              />
              <circle
                cx={activePoint[0] * 1000}
                cy={activePoint[1] * 1000}
                r="13"
                fill="rgba(37, 99, 235, 0.28)"
                stroke="#ffffff"
                strokeWidth="3"
              />
            </g>
          )}
        </svg>
      </div>

      <div className={styles.annoFooter}>
        {!review ? (
          spec.mode === "bbox" ? (
            <span>
              {activeBox
                ? `Box recorded: x=${Math.round(activeBox[0] * 100)}%, y=${Math.round(activeBox[1] * 100)}%, w=${Math.round(activeBox[2] * 100)}%, h=${Math.round(activeBox[3] * 100)}% (drag again anytime to refine)`
                : "Click and drag across the image to draw a tight 2D bounding box around the target object."}
            </span>
          ) : (
            <span>
              {activePoint
                ? `Keypoint placed at (${Math.round(activePoint[0] * 100)}%, ${Math.round(activePoint[1] * 100)}%) — click anywhere else to reposition`
                : "Click directly on the exact target location on the image canvas."}
            </span>
          )
        ) : (
          <div className={styles.annoLegend}>
            <span><i className={styles.legendBlue} /> Your annotation</span>
            <span><i className={styles.legendGreen} /> Ground-truth reference zone</span>
          </div>
        )}
      </div>
    </div>
  );
}

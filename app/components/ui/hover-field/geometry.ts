import { clamp, round3, type ResolvedHoverFieldOptions } from "./config";

interface GridGeometry {
  columns: number;
  cellWidth: number;
  cellHeight: number;
  /** Vertical line positions, from left edge to right edge. */
  xs: number[];
  /** Horizontal line positions, from top edge to bottom edge. */
  ys: number[];
}

export interface DotLayout {
  /** Dot centers relative to the dot canvas, in CSS px. */
  x: Float32Array;
  y: Float32Array;
  canvasLeft: number;
  canvasTop: number;
  canvasWidth: number;
  canvasHeight: number;
}

const MAX_ROWS = 400;
const MAX_DOTS = 50_000;

export function buildGridGeometry(
  width: number,
  height: number,
  options: ResolvedHoverFieldOptions
): GridGeometry {
  const columns = options.columns;
  const inset = Math.min(Math.max(0, options.inset), width / 2, height / 2);
  const usableWidth = Math.max(0, width - 2 * inset);
  const cellWidth = usableWidth / columns;
  const cellHeight = cellWidth / options.cellRatio;
  const xs =
    columns === 2 && Math.abs(options.columnSplit - 0.5) > 0.001
      ? [inset, inset + usableWidth * options.columnSplit, inset + usableWidth]
      : Array.from(
          { length: columns + 1 },
          (_, index) => inset + index * cellWidth
        );
  const ys: number[] = [];

  if (cellHeight > 1) {
    if (options.bottomEdge === "open") {
      for (let row = 0; row < MAX_ROWS; row++) {
        const y = inset + row * cellHeight;
        ys.push(y);
        if (y > height + cellHeight) break;
      }
    } else {
      const usableHeight = Math.max(0, height - 2 * inset);
      const fittedRows = Math.min(
        MAX_ROWS,
        Math.floor(usableHeight / cellHeight)
      );
      const leftover = usableHeight - fittedRows * cellHeight;
      // Drop a short final row so the bottom line is not cramped against the row above.
      const rowCount =
        fittedRows >= 1 && leftover < cellHeight / 2
          ? fittedRows - 1
          : fittedRows;

      for (let row = 0; row <= rowCount; row++) {
        ys.push(inset + row * cellHeight);
      }

      const bottom = inset + usableHeight;
      const previous = ys[ys.length - 1] ?? inset;
      if (bottom - previous > 1) ys.push(bottom);
    }
  }

  return { columns, cellWidth, cellHeight, xs, ys };
}

export function buildDotLayout(
  width: number,
  height: number,
  grid: GridGeometry,
  options: ResolvedHoverFieldOptions
): DotLayout | null {
  if (grid.ys.length < 2 || grid.cellWidth <= 0) return null;

  const dots = options.dots;
  const lastColumn = grid.columns - 1;
  const firstDotColumn = clamp(Math.round(dots.fromColumn) - 1, 0, lastColumn);
  const lastDotColumn = clamp(
    Math.round(dots.toColumn) - 1,
    firstDotColumn,
    lastColumn
  );

  const lastRow = grid.ys.length - 2;
  const firstDotRow = clamp(Math.round(dots.fromRow) - 1, 0, lastRow);
  const lastDotRow =
    dots.toRow > 0
      ? clamp(Math.round(dots.toRow) - 1, firstDotRow, lastRow)
      : lastRow;

  const stepX = grid.cellWidth / dots.perCell;
  if (stepX <= 0) return null;

  const xs: number[] = [];
  const ys: number[] = [];

  fillDots: for (let row = firstDotRow; row <= lastDotRow; row++) {
    const top = grid.ys[row];
    const bottom = grid.ys[row + 1];
    if (top > height) break;

    const cellHeight = bottom - top;
    if (cellHeight <= 0) continue;

    const rowsInCell = Math.max(2, Math.round(cellHeight / stepX));
    const stepY = cellHeight / rowsInCell;

    for (let rowInCell = 1; rowInCell < rowsInCell; rowInCell++) {
      const y = top + rowInCell * stepY;
      if (y > height) break;

      for (let column = firstDotColumn; column <= lastDotColumn; column++) {
        const left = grid.xs[column];
        const colWidth = grid.xs[column + 1] - left;
        const colsInCell = Math.max(2, Math.round(colWidth / stepX));
        const colStepX = colWidth / colsInCell;
        for (let columnInCell = 1; columnInCell < colsInCell; columnInCell++) {
          xs.push(left + columnInCell * colStepX);
          ys.push(y);
          if (xs.length >= MAX_DOTS) break fillDots;
        }
      }
    }
  }

  if (xs.length === 0) return null;

  const padding = Math.ceil(dots.activeSize / 2 + dots.push + 2);
  const canvasLeft = Math.max(0, Math.floor(grid.xs[firstDotColumn] - padding));
  const canvasTop = Math.max(0, Math.floor(grid.ys[firstDotRow] - padding));
  const canvasRight = Math.min(
    width,
    Math.ceil(grid.xs[lastDotColumn + 1] + padding)
  );
  const canvasBottom = Math.min(
    height,
    Math.ceil(Math.min(grid.ys[lastDotRow + 1], height) + padding)
  );
  const canvasWidth = Math.max(1, canvasRight - canvasLeft);
  const canvasHeight = Math.max(1, canvasBottom - canvasTop);

  const localX = new Float32Array(xs.length);
  const localY = new Float32Array(ys.length);
  for (let index = 0; index < xs.length; index++) {
    localX[index] = xs[index] - canvasLeft;
    localY[index] = ys[index] - canvasTop;
  }

  return {
    x: localX,
    y: localY,
    canvasLeft,
    canvasTop,
    canvasWidth,
    canvasHeight,
  };
}

export function buildGridPaths(
  height: number,
  grid: GridGeometry,
  options: ResolvedHoverFieldOptions,
  pixelRatio: number
): { lines: string; marks: string } {
  const lines: string[] = [];
  const marks: string[] = [];
  const pointCount = grid.ys.length;
  if (pointCount < 2 || grid.columns < 1) return { lines: "", marks: "" };

  const bottomClosed = options.bottomEdge !== "open";
  const lastPoint = pointCount - 1;
  const isBottom = (index: number) =>
    bottomClosed && index === lastPoint && index > 0;

  const snapLine = pixelSnapper(pixelRatio, options.lineWidth);
  const snapMark = pixelSnapper(pixelRatio, options.markWidth);

  if (options.lineWidth > 0) {
    for (let row = 0; row < pointCount; row++) {
      const isTop = row === 0;
      const visible = isTop
        ? options.topEdge === "line"
        : !isBottom(row) || options.bottomEdge === "line";
      if (!visible) continue;

      const y = snapLine(grid.ys[row]);
      for (let column = 0; column < grid.columns; column++) {
        const leftGap =
          column === 0 && !options.outerMarks ? 0 : options.markGap;
        const rightGap =
          column === grid.columns - 1 && !options.outerMarks
            ? 0
            : options.markGap;
        const left = snapLine(grid.xs[column] + leftGap);
        const right = snapLine(grid.xs[column + 1] - rightGap);
        if (right > left) lines.push(`M${left} ${y}H${right}`);
      }
    }

    const firstVertical = options.outerVerticals ? 0 : 1;
    const lastVertical = options.outerVerticals
      ? grid.columns
      : grid.columns - 1;

    for (let column = firstVertical; column <= lastVertical; column++) {
      const x = snapLine(grid.xs[column]);
      for (let row = 0; row < pointCount - 1; row++) {
        const rawTop =
          row === 0 && options.topEdge === "none"
            ? 0
            : grid.ys[row] + options.markGap;
        const rawBottom =
          isBottom(row + 1) && options.bottomEdge === "none"
            ? height
            : grid.ys[row + 1] - options.markGap;
        const top = snapLine(rawTop);
        const bottom = snapLine(rawBottom);
        if (bottom > top) lines.push(`M${x} ${top}V${bottom}`);
      }
    }
  }

  if (options.markWidth > 0 && options.markSize > 0) {
    const half = options.markSize / 2;
    for (let row = 0; row < pointCount; row++) {
      const isTop = row === 0;
      const visible = isTop
        ? options.topEdge !== "none"
        : !isBottom(row) || options.bottomEdge !== "none";
      if (!visible) continue;

      const centerY = grid.ys[row];
      const y = snapMark(centerY);
      const top = snapMark(centerY - half);
      const bottom = snapMark(centerY + half);

      const firstMark = options.outerMarks ? 0 : 1;
      const lastMark = options.outerMarks
        ? grid.xs.length - 1
        : grid.xs.length - 2;
      for (let colIdx = firstMark; colIdx <= lastMark; colIdx++) {
        const centerX = grid.xs[colIdx];
        const x = snapMark(centerX);
        const left = snapMark(centerX - half);
        const right = snapMark(centerX + half);
        marks.push(`M${left} ${y}H${right}M${x} ${top}V${bottom}`);
      }
    }
  }

  return { lines: lines.join(""), marks: marks.join("") };
}

/**
 * Snap a coordinate to the device pixel grid so a 1px stroke stays crisp
 * instead of straddling two pixel columns.
 */
function pixelSnapper(pixelRatio: number, strokeWidth: number) {
  const half =
    Math.max(1, Math.round(strokeWidth * pixelRatio)) % 2 === 1 ? 0.5 : 0;
  return (value: number) =>
    round3((Math.round(value * pixelRatio - half) + half) / pixelRatio);
}

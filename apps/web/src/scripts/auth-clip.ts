type Point = { x: number; y: number };

type Size = { width: number; height: number };

type Box = { left: number; top: number; right: number; bottom: number };

export type NotchSizes = {
  topStart: Size;
  edgeEnd: Size & { top: number };
  edgeStart: Size & { top: number };
  bottomEnd: Size;
};

export function notchedOutline(box: Box, notches: NotchSizes): Point[] {
  const { left, top, right, bottom } = box;
  const { topStart, edgeEnd, edgeStart, bottomEnd } = notches;
  return [
    { x: left + topStart.width, y: top },
    { x: right, y: top },
    { x: right, y: edgeEnd.top },
    { x: right - edgeEnd.width, y: edgeEnd.top },
    { x: right - edgeEnd.width, y: edgeEnd.top + edgeEnd.height },
    { x: right, y: edgeEnd.top + edgeEnd.height },
    { x: right, y: bottom - bottomEnd.height },
    { x: right - bottomEnd.width, y: bottom - bottomEnd.height },
    { x: right - bottomEnd.width, y: bottom },
    { x: left, y: bottom },
    { x: left, y: edgeStart.top + edgeStart.height },
    { x: left + edgeStart.width, y: edgeStart.top + edgeStart.height },
    { x: left + edgeStart.width, y: edgeStart.top },
    { x: left, y: edgeStart.top },
    { x: left, y: top + topStart.height },
    { x: left + topStart.width, y: top + topStart.height },
  ];
}

export function mirrorOutline(points: Point[], box: Box): Point[] {
  return points.map(({ x, y }) => ({ x: box.left + box.right - x, y }));
}

export function roundedPath(points: Point[], radius: number): string {
  const corners = withoutStraightPoints(withoutDuplicates(points));
  const commands = corners.map((corner, index) => {
    const previous = corners[(index - 1 + corners.length) % corners.length];
    const next = corners[(index + 1) % corners.length];
    return cornerCommand(previous, corner, next, radius, index === 0);
  });
  return `path("${commands.join(" ")} Z")`;
}

function withoutDuplicates(points: Point[]): Point[] {
  return points.filter((point, index) => distance(point, points[(index + 1) % points.length]) > 0.5);
}

function withoutStraightPoints(points: Point[]): Point[] {
  return points.filter((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    return Math.abs(turn(previous, point, next)) > 0.5;
  });
}

function cornerCommand(previous: Point, corner: Point, next: Point, radius: number, isFirst: boolean): string {
  const size = Math.min(radius, distance(previous, corner) / 2, distance(corner, next) / 2);
  const start = pointTowards(corner, previous, size);
  const end = pointTowards(corner, next, size);
  const sweep = turn(previous, corner, next) > 0 ? 1 : 0;
  return `${isFirst ? "M" : "L"} ${format(start)} A ${size.toFixed(2)} ${size.toFixed(2)} 0 0 ${sweep} ${format(end)}`;
}

function turn(previous: Point, corner: Point, next: Point): number {
  return (corner.x - previous.x) * (next.y - corner.y) - (corner.y - previous.y) * (next.x - corner.x);
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointTowards(from: Point, to: Point, length: number): Point {
  const ratio = length / distance(from, to);
  return { x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio };
}

function format({ x, y }: Point): string {
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

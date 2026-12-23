const avatarGap = 4;

type Size = { width: number; height: number };
type Circle = { x: number; y: number; radius: number };

function outlineAroundCircle({ width, height }: Size, hole: Circle, corner: number): string {
  const joinY = height - corner;
  const reach = hole.radius + corner;
  const joinOffset = Math.sqrt(reach ** 2 - (hole.y - joinY) ** 2);
  const ratio = hole.radius / reach;
  const tangentOffset = joinOffset * ratio;
  const tangentY = hole.y + (joinY - hole.y) * ratio;
  const isMoreThanHalfCircle = tangentY > hole.y ? 1 : 0;

  return `path("M 0 ${corner}
    A ${corner} ${corner} 0 0 1 ${corner} 0
    L ${width - corner} 0
    A ${corner} ${corner} 0 0 1 ${width} ${corner}
    L ${width} ${height - corner}
    A ${corner} ${corner} 0 0 1 ${width - corner} ${height}
    L ${hole.x + joinOffset} ${height}
    A ${corner} ${corner} 0 0 1 ${hole.x + tangentOffset} ${tangentY}
    A ${hole.radius} ${hole.radius} 0 ${isMoreThanHalfCircle} 0 ${hole.x - tangentOffset} ${tangentY}
    A ${corner} ${corner} 0 0 1 ${hole.x - joinOffset} ${height}
    L ${corner} ${height}
    A ${corner} ${corner} 0 0 1 0 ${height - corner}
  Z")`.replace(/\s+/g, " ");
}

function outlineWithCornerCircle({ width, height }: Size, hole: Circle, corner: number): string {
  const reach = hole.radius + corner;
  const ratio = hole.radius / reach;
  const topJoin = { x: hole.x + Math.sqrt(reach ** 2 - (hole.y - corner) ** 2), y: corner };
  const leftJoin = { x: corner, y: hole.y + Math.sqrt(reach ** 2 - (hole.x - corner) ** 2) };
  const tangent = (join: { x: number; y: number }) =>
    `${hole.x + (join.x - hole.x) * ratio} ${hole.y + (join.y - hole.y) * ratio}`;

  return `path("M ${topJoin.x} 0
    L ${width - corner} 0
    A ${corner} ${corner} 0 0 1 ${width} ${corner}
    L ${width} ${height - corner}
    A ${corner} ${corner} 0 0 1 ${width - corner} ${height}
    L ${corner} ${height}
    A ${corner} ${corner} 0 0 1 0 ${height - corner}
    L 0 ${leftJoin.y}
    A ${corner} ${corner} 0 0 1 ${tangent(leftJoin)}
    A ${hole.radius} ${hole.radius} 0 0 0 ${tangent(topJoin)}
    A ${corner} ${corner} 0 0 1 ${topJoin.x} 0
  Z")`.replace(/\s+/g, " ");
}

function cutOutAvatar(banner: HTMLElement, avatar: HTMLElement): void {
  const corner = parseFloat(getComputedStyle(banner).getPropertyValue("--frame-radius"));
  const bannerRect = banner.getBoundingClientRect();
  const avatarRect = avatar.getBoundingClientRect();
  const hole = {
    x: avatarRect.left + avatarRect.width / 2 - bannerRect.left,
    y: avatarRect.top + avatarRect.height / 2 - bannerRect.top,
    radius: avatarRect.width / 2 + avatarGap,
  };
  const outline = hole.y < bannerRect.height / 2 ? outlineWithCornerCircle : outlineAroundCircle;
  banner.style.clipPath = outline(bannerRect, hole, corner);
}

export function initProfileBanner(): void {
  const banner = document.querySelector<HTMLElement>("[data-profile-banner]");
  const avatar = document.querySelector<HTMLElement>("[data-banner-avatar]");
  if (banner && avatar) {
    new ResizeObserver(() => cutOutAvatar(banner, avatar)).observe(banner);
  }
}

const avatarGap = 12;

type Box = { left: number; top: number; right: number; bottom: number };
type Circle = { x: number; y: number; radius: number };

function outlineAroundCircle({ left, top, right, bottom }: Box, hole: Circle, corner: number): string {
  const joinY = bottom - corner;
  const reach = hole.radius + corner;
  const joinOffset = Math.sqrt(reach ** 2 - (hole.y - joinY) ** 2);
  const ratio = hole.radius / reach;
  const tangentOffset = joinOffset * ratio;
  const tangentY = hole.y + (joinY - hole.y) * ratio;
  const isMoreThanHalfCircle = tangentY > hole.y ? 1 : 0;

  return `path("M ${left} ${top + corner}
    A ${corner} ${corner} 0 0 1 ${left + corner} ${top}
    L ${right - corner} ${top}
    A ${corner} ${corner} 0 0 1 ${right} ${top + corner}
    L ${right} ${bottom - corner}
    A ${corner} ${corner} 0 0 1 ${right - corner} ${bottom}
    L ${hole.x + joinOffset} ${bottom}
    A ${corner} ${corner} 0 0 1 ${hole.x + tangentOffset} ${tangentY}
    A ${hole.radius} ${hole.radius} 0 ${isMoreThanHalfCircle} 0 ${hole.x - tangentOffset} ${tangentY}
    A ${corner} ${corner} 0 0 1 ${hole.x - joinOffset} ${bottom}
    L ${left + corner} ${bottom}
    A ${corner} ${corner} 0 0 1 ${left} ${bottom - corner}
    Z")`.replace(/\s+/g, " ");
}

function cutOutAvatar(banner: HTMLElement, avatar: HTMLElement): void {
  const styles = getComputedStyle(banner);
  const corner = parseFloat(styles.getPropertyValue("--frame-radius"));
  const thickness = parseFloat(styles.getPropertyValue("--frame-thickness"));
  const bannerRect = banner.getBoundingClientRect();
  const avatarRect = avatar.getBoundingClientRect();
  const { width, height } = bannerRect;
  const hole = {
    x: avatarRect.left + avatarRect.width / 2 - bannerRect.left,
    y: avatarRect.top + avatarRect.height / 2 - bannerRect.top,
    radius: avatarRect.width / 2 + avatarGap,
  };
  banner.style.clipPath = outlineAroundCircle({ left: 0, top: 0, right: width, bottom: height }, hole, corner);

  const photo = banner.querySelector<HTMLElement>("[data-banner-photo]");
  if (photo) {
    const box = { left: thickness, top: thickness, right: width - thickness, bottom: height - thickness };
    photo.style.clipPath = outlineAroundCircle(box, { ...hole, radius: hole.radius + thickness }, corner);
  }
}

export function initProfileBanner(): void {
  const banner = document.querySelector<HTMLElement>("[data-profile-banner]");
  const avatar = document.querySelector<HTMLElement>("[data-banner-avatar]");
  if (banner && avatar) {
    new ResizeObserver(() => cutOutAvatar(banner, avatar)).observe(banner);
  }
}

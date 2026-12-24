// Include the pavement immediately in front of a counter, but never the
// adjacent unit, the room behind it or the opposite side of the street.
export function shopAt(shops, player) {
  return shops.find(({ entry, normal, frontage, kind }) => {
    const x = player.x - entry.x,
      z = player.z - entry.z;
    const depth = -x * normal.x - z * normal.z;
    return (
      depth >= -1.5 &&
      depth < (kind === "cafe" ? 3.66 : 3) &&
      Math.abs(x * normal.z - z * normal.x) < (frontage ?? 7.33) / 2
    );
  });
}

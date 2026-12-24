// Change a display once after a visitor has been away for 15 seconds.
export function exhibition(point, slots, titles) {
  let visited = false,
    awaySince;
  function refresh() {
    const pool = titles
      .map((_, i) => i)
      .filter((i) => !slots.some((s) => s.design === i));
    for (const slot of slots) {
      slot.design = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      slot.title = titles[slot.design];
    }
  }
  refresh();
  return (camera, time) => {
    if (camera.position.distanceToSquared(point) < 36) {
      visited = true;
      awaySince = undefined;
    } else if (visited && time - (awaySince ??= time) >= 15) {
      refresh();
      visited = false;
      return true;
    }
    return false;
  };
}

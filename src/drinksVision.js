// Only a completed handoff to the player counts. The camera survives block changes.
export function finishDrink(camera, shop, buyer) {
  if (buyer !== camera || shop.format !== "bar") return;
  const state = (camera.userData.drinks ??= {
    count: 0,
    elapsed: 0,
    strength: 0,
    double: 0,
  });
  state.count = Math.min(15, state.count + 1);
}

export function updateVision(camera, dt) {
  const state = camera.userData.drinks;
  if (!state) return;
  state.elapsed += dt;
  while (state.elapsed >= 8 && state.count) {
    state.elapsed -= 8;
    state.count--;
  }
  if (!state.count) state.elapsed = 0;
  const blend = 1 - Math.exp(-dt * 2.5);
  state.strength += (state.count / 15 - state.strength) * blend;
  const ghost = state.count >= 10 ? 0.7 + (state.count - 10) * 0.06 : 0;
  state.double += (ghost - state.double) * blend;
  if (!ghost && state.double < 0.001) state.double = 0;
  if (!state.count && state.strength < 0.001) state.strength = 0;
}

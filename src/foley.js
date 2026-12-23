import beltHandle1 from "./audio/beltHandle1.mp3";
import bookClose from "./audio/bookClose.mp3";
import bookFlip1 from "./audio/bookFlip1.mp3";
import bookFlip3 from "./audio/bookFlip3.mp3";
import bookPlace1 from "./audio/bookPlace1.mp3";
import chop from "./audio/chop.mp3";
import click_001 from "./audio/click_001.mp3";
import click_002 from "./audio/click_002.mp3";
import click_003 from "./audio/click_003.mp3";
import click_004 from "./audio/click_004.mp3";
import cloth1 from "./audio/cloth1.mp3";
import cloth2 from "./audio/cloth2.mp3";
import cloth3 from "./audio/cloth3.mp3";
import cloth4 from "./audio/cloth4.mp3";
import confirmation_001 from "./audio/confirmation_001.mp3";
import confirmation_002 from "./audio/confirmation_002.mp3";
import creak1 from "./audio/creak1.mp3";
import dishes_01 from "./audio/dishes_01.mp3";
import dishes_02 from "./audio/dishes_02.mp3";
import dishes_03 from "./audio/dishes_03.mp3";
import dishes_04 from "./audio/dishes_04.mp3";
import doorOpen_001 from "./audio/doorOpen_001.mp3";
import footstep02 from "./audio/footstep02.mp3";
import footstep04 from "./audio/footstep04.mp3";
import glass_001 from "./audio/glass_001.mp3";
import glass_002 from "./audio/glass_002.mp3";
import glass_005 from "./audio/glass_005.mp3";
import glass_006 from "./audio/glass_006.mp3";
import glass_01 from "./audio/glass_01.mp3";
import glass_02 from "./audio/glass_02.mp3";
import glass_03 from "./audio/glass_03.mp3";
import glass_04 from "./audio/glass_04.mp3";
import glass_05 from "./audio/glass_05.mp3";
import glitch_001 from "./audio/glitch_001.mp3";
import handleCoins from "./audio/handleCoins.mp3";
import impactMetal_000 from "./audio/impactMetal_000.mp3";
import impactMetal_001 from "./audio/impactMetal_001.mp3";
import knifeSlice from "./audio/knifeSlice.mp3";
import knifeSlice2 from "./audio/knifeSlice2.mp3";
import laserRetro_000 from "./audio/laserRetro_000.mp3";
import machine_01 from "./audio/machine_01.mp3";
import machine_02 from "./audio/machine_02.mp3";
import metalClick from "./audio/metalClick.mp3";
import metalLatch from "./audio/metalLatch.mp3";
import metalPot1 from "./audio/metalPot1.mp3";
import metalPot2 from "./audio/metalPot2.mp3";
import metalPot3 from "./audio/metalPot3.mp3";
import metal_01 from "./audio/metal_01.mp3";
import metal_03 from "./audio/metal_03.mp3";
import microwave_door_close from "./audio/microwave_door_close.mp3";
import microwave_door_open from "./audio/microwave_door_open.mp3";
import paper_01 from "./audio/paper_01.mp3";
import paper_02 from "./audio/paper_02.mp3";
import paper_03 from "./audio/paper_03.mp3";
import paper_04 from "./audio/paper_04.mp3";
import plop_01 from "./audio/plop_01.mp3";
import plop_02 from "./audio/plop_02.mp3";
import pluck_001 from "./audio/pluck_001.mp3";
import pluck_002 from "./audio/pluck_002.mp3";
import pot_01 from "./audio/pot_01.mp3";
import pot_02 from "./audio/pot_02.mp3";
import scratch_001 from "./audio/scratch_001.mp3";
import select_001 from "./audio/select_001.mp3";
import splash_01 from "./audio/splash_01.mp3";
import spring_03 from "./audio/spring_03.mp3";
import switch_001 from "./audio/switch_001.mp3";
import switch_002 from "./audio/switch_002.mp3";
import switch_003 from "./audio/switch_003.mp3";
import switch_004 from "./audio/switch_004.mp3";
import tick_001 from "./audio/tick_001.mp3";
import tools_01 from "./audio/tools_01.mp3";
import tools_02 from "./audio/tools_02.mp3";
import tools_03 from "./audio/tools_03.mp3";
import tools_04 from "./audio/tools_04.mp3";
import tools_05 from "./audio/tools_05.mp3";
import wooden_01 from "./audio/wooden_01.mp3";
import wooden_02 from "./audio/wooden_02.mp3";
import wooden_03 from "./audio/wooden_03.mp3";
// Each pair belongs to a business ID and follows its owner between layouts.
export const ambience = [
  [glass_001, metalClick],
  [dishes_01, metalPot1],
  [tick_001, tools_01],
  [splash_01, wooden_01],
  [glass_01, plop_01],
  [paper_01, wooden_02],
  [pot_01, dishes_03],
  [glass_02, glass_03],
  [paper_02, chop],
  [knifeSlice, wooden_01],
  [metalPot2, chop],
  [glass_04, plop_02],
  [tools_02, impactMetal_000],
  [dishes_02, glass_01],
  [cloth1, click_002],
  [creak1, handleCoins],
  [plop_02, glass_03],
  [metalClick, tools_03],
  [paper_03, cloth2],
  [switch_001, metal_03],
  [doorOpen_001, confirmation_001],
  [pot_02, dishes_01],
  [paper_04, wooden_03],
  [pluck_001, pluck_002],
  [chop, dishes_03],
  [dishes_04, metalPot3],
  [pot_02, microwave_door_close],
  [switch_002, click_003],
  [knifeSlice2, paper_02],
  [metalPot1, glass_05],
  [footstep02, footstep04],
  [plop_01, wooden_01],
  [machine_01, cloth1],
  [bookFlip1, bookClose],
  [metalPot2, dishes_02],
  [cloth3, machine_02],
  [cloth4, beltHandle1],
  [dishes_03, pot_01],
  [spring_03, tools_04],
  [scratch_001, click_004],
  [impactMetal_001, metalLatch],
  [glass_006, paper_03],
  [wooden_02, dishes_04],
  [paper_04, plop_02],
  [glass_05, plop_01],
  [glass_04, dishes_02],
  [paper_01, bookPlace1],
  [plop_02, dishes_04],
  [switch_003, tools_05],
  [chop, metalPot3],
  [glass_002, click_001],
  [laserRetro_000, confirmation_002],
  [glass_02, dishes_01],
  [metal_01, switch_004],
  [dishes_03, metalPot3],
  [pot_01, paper_04],
  [microwave_door_open, dishes_01],
  [wooden_03, knifeSlice2],
  [knifeSlice, dishes_04],
  [glass_03, plop_01],
  [metalPot1, dishes_02],
  [pot_02, dishes_04],
  [paper_03, wooden_02],
  [paper_01, metalPot2],
  [wooden_01, dishes_03],
  [metalPot3, dishes_01],
  [paper_02, pot_02],
  [glass_005, glass_01],
  [metalPot2, wooden_02],
  [wooden_03, paper_03],
  [glitch_001, select_001],
  [bookFlip3, paper_02],
];

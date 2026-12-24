import { finishMap } from "./finishes.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvas } from "./art.js";

import { shuffle } from "./routes.js";

const fragments = `...two stops past the reservoir
TEMP / left optic 38.2 C
a wet sleeve against my cheek
"Leave the little one on."
07:11:04   gate relay opened
taste of burnt sugar
[phoneme missing x 6]
...and half a kilo of ice
blue vinyl peeling off a seat
RX / unknown device in range
a finger tracing the number 9
"Which of you called a cab?"
receipt 4419 / cash only
sirens under the floor
...please hold for a human
IMU reset / tilt +0.6 deg
somebody whistling through teeth
one sock in a plastic bag
"Mine used to do that too."
lens 03 / shutter blocked
the warm side of a battery
...after the last ferry
seven missed calls / HOME
an itch in a missing thumb
"Just the ends, please."
rail dust on a white cuff
NO CARRIER  //  81 ms
...four, five, seven, eight
the smell of a heated blanket
unpaid balance / 0.02
a row of tiny green shoes
"Don't use my full name."
22:16   east pump offline
snow in a paper cup
...receipt inside the lid
voiceprint / 43% match
a red thread caught in a zip
"Can you hear it now?"
...stairs behind the freezer
warranty seal / broken
street lights through closed eyes
two coins stuck together
11:42   user declined update
...with the window half open
a cat sneezing into a fan
"Wrong floor. Sorry."
ADC 2 / input clipped
marker ink on a thumbnail
...not on a Tuesday
bell above a shop door
signal drift / -7 Hz
a cracked plastic spoon
"Keep the change for once."
...smaller than I remember
seat 14B / aisle
salt drying on my glasses
fan bearing / replace soon
...and the pink one as well
a pencil tapping on glass
"Please face the red dot."
parking zone 6 / expired
faint smell of hot copper
a word starting with K
[8.3 s of silence]
...the one with the gold tooth
tap water after midnight
bus 06 / route suspended
"How much without the box?"
a moth inside the clock
...five minutes, at most
temperature sensor not found
glue on the back of a stamp
"Turn it the other way."
...outside the old clinic
channel 4 / snow
a coin spinning on stone
a face in a dark microwave
...before the glue sets
dock B / clearance granted
"That's my good ear."
steam caught in a scarf
an empty frame / 16:9
...all the way to the sea
loose change in the dryer
motor 7 / torque limit
"Who moved the yellow chair?"
the sound of tearing tape
...just under the tongue
handshake failed / retry 3
a small dent in a melon
"Next time, bring a towel."
...nobody at the wheel
a fly in the ticket printer
17:00   night rate active
...at the very back of the queue
a tiny sun on a key ring
"Say that bit again."
pressure drop / cabin 5
pink soap under a ring
...for collection only
a dog barking in a lift
[unmapped sensory input]
"Try it with your eyes shut."
an umbrella turned inside out
...one size too big
soil under a prosthetic nail
camera 12 / frame repeated
"Is this seat taken?"
light through a drain cover
...a little more to the left
10:09   sync skipped
the sharp edge of a paper bag
...through the service entrance
"Half price if you whistle."
an elastic band around two keys
blink count / unavailable
music leaking through a helmet
wet paint inside my pocket
...ninety floors below us
14:21   courier on break
"Is the little light meant to blink?"
the first bite of a cold pear
a nail sticking out of a pier
rear iris jammed at f/8
...she called it a bargain
an orange chair on a roof
"Tell him I went swimming."
a chipped tile shaped like a boot
...bare feet on the escalator
alert / unexpected daylight
shoe polish and hot noodles
"Put my name down twice."
a number written on a wrist
...those aren't our towels
line B / no return voltage
the seam of a borrowed glove
someone laughing in a stairwell
...between the two antennas
"Just looking, thanks."
calendar / February missing
a soft click behind my ear
mustard on the steering wheel
the last clean glass
..."but you promised"...
clearance / 2.04 m
a violet stain in the sink
my breath inside a paper mask
...one more lap round the block
warning / spare eye unpaired
a puddle the colour of peaches
"Any seats by the window?"
crushed ice under my heels
...a label sewn on backwards
power draw / 8.6 W
a single clap from the balcony
"Wait for the second beep."
...on the tip of a screwdriver
wind against an open umbrella
01:30   lift locked for cleaning
a round shadow on the moon
"No onions in either one."
...we all wore the same badge
frost along the top of a mirror
dock 17 / parcel refused
a comb with three teeth left
the first warm day in March
"Turn around very slowly."
...the third letter is silent
a pop in my jaw
printer error / out of blue
an ant crossing a train ticket
hot air from a subway grate
...I'm allergic to the glue
"Hold my place for a second."
a bent spoon in the sugar
04:55   gate unlocked manually
...still wearing the price tag
a brass button on a windowsill
[smell channel disabled]
"That one's for the cat."
two shadows crossing a curtain
...around here somewhere
my name on a stranger's cup
loose cable / left shoulder
pencil dust on a school desk
"Do you take old batteries?"
a ladder tied to a bicycle
...red means it's recording
a quiet hum in the fillings
input 5 / no pulse
the back of a familiar neck
"Just pretend we're closed."
...smoke under the bathroom door
last payment / 3 days ago
a key that smells of oranges
plastic flowers tied to a pole
"Keep it out of the sun."
...and a bit behind the ears
two drops on a lens
17:32   voice cache full
a tiny shoe on a dashboard
...wrong side of the tracks
"Mind the wet patch."
my initials in soft concrete
a scarf snagged on a railing
request denied / too early
half a sentence in blue ink
...hair still full of sand
the taste of a cheap straw
"Say when."
room tone / 44 seconds
a thumbprint on the inside
the edge of a faded tattoo
...I think we missed the turn
hinge 02 / service overdue
perfume on a library card
"Someone's sitting there."
a crow pecking at a traffic light
...end of the roll
dusty velvet against my chin
drain 6 / level rising
a sticker over the peephole
"Don't fold the corners."
...on the wrong side of the glass
a plastic fork snapping
camera tilt / minus 12 degrees
a missing square of wallpaper
"How did you get this number?"
...still warm from the printer
green light under a fingernail
seal intact / contents unknown
a face on the back of a stamp
the sting of fresh shampoo
...last booth on the right
"I'll take it from here."
a glove waving from a taxi
alarm muted / 20 min
paper lantern caught in a tree
...the dog knows the way
the soft thud of a boxing glove
"Nobody ordered any fish."
a pair of boots full of rain
index fault / year unknown
...twice as loud underwater
a moth hole over my heart
"Please stop feeding the scanner."
a line of salt on black denim
battery 04 / not installed
...from the other end of the hall
someone counting backwards
steam on my knuckles
a ticket stub inside a bible
"Only if you go first."
...small bills in a tea tin
port 12 / awaiting host
a long pause before my name`.split("\n");
export function sectorLines(sector) {
  let state = sector >>> 0;
  return shuffle(fragments, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }).slice(0, 7);
}
export function memoryTerminal(scene, shop) {
  const d = shop.demo,
    root = new T.Group();
  root.position.copy(d.point);
  root.rotation.y = Math.atan2(shop.normal.x, shop.normal.z);
  scene.add(root);
  const mint = 0x60fdd0,
    ink = 0x101825;
  function box(color, w, h, depth, x, y, z) {
    const m = new T.Mesh(
      new RoundedBoxGeometry(w, h, depth, 3, 0.026),
      new T.MeshBasicMaterial({
        color,
        map:
          color === mint
            ? null
            : finishMap(scene, color === ink ? "paint" : "metal"),
      }),
    );
    m.position.set(x, y, z);
    root.add(m);
    return m;
  }
  box(0x293145, 1.08, 0.142, 0.67, 0, 0.071, 0);
  box(0x444e65, 1.12, 0.84, 0.31, 0, 0.54, -0.13);
  box(ink, 1.08, 0.8, 0.07, 0, 0.54, 0.044);
  const c = canvas(1024, 720),
    map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(1, 0.703125),
    new T.MeshBasicMaterial({ map }),
  );
  root.add(face);
  face.position.set(0, 0.54, 0.081);
  const key = box(mint, 0.48, 0.063, 0.17, 0.264, 0.17, 0.218);
  const label = canvas(512, 160);
  label.fillStyle = "#0d1829";
  label.fillRect(0, 0, 512, 160);
  label.font = "bold 63px monospace";
  label.fillStyle = "#72ffde";
  label.fillText("NEXT  >>", 95, 103);
  const button = new T.Mesh(
    new T.PlaneGeometry(0.443, 0.139),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(label.canvas) }),
  );
  key.add(button);
  button.position.y = 0.032;
  button.rotation.x = -Math.PI / 2;
  box(ink, 0.4, 0.016, 0.108, -0.25, 0.15, 0.22);
  for (let i = 0; i < 11; i++)
    box(0xd19b56, 0.017, 0.012, 0.066, -0.42 + i * 0.033, 0.16, 0.22);
  const ray = new T.Raycaster();
  ray.far = 3.85;
  root.updateMatrixWorld(true);
  d.switches = {
    hover: -1,
    hit(origin, dir) {
      ray.set(origin, dir);
      const hit = ray.intersectObjects([face, key], false)[0];
      if (hit)
        return { score: hit.distance * 0.14, index: 0, label: d.buttons[0] };
    },
  };
  let last;
  return (camera) => {
    if (camera.position.distanceToSquared(d.point) > 16) d.reading = false;
    key.material.color.setHex(d.switches.hover === 0 ? 0xffb647 : mint);
    key.position.y = performance.now() - d.at < 140 ? 0.148 : 0.17;
    if (last === d.memory) return;
    last = d.memory;
    const lines = sectorLines(last);
    c.fillStyle = "#04191e";
    c.fillRect(0, 0, 1024, 720);
    c.fillStyle = "#72ffde";
    c.font = "bold 32px monospace";
    c.fillText("N / 07    NEURAL ARCHIVE", 42, 56);

    c.fillRect(42, 84, 940, 3);
    c.font = "bold 43px monospace";
    c.fillStyle = "#ffc17b";
    c.fillText(
      "RAW LOG  /  SECTOR " + last.toString(16).padStart(8, "0").toUpperCase(),
      42,
      155,
    );
    c.font = "36px monospace";
    lines.forEach((line, j) => {
      c.fillStyle = "#50a59f";
      c.fillText("0" + (j + 1), 42, 231 + 57 * j);
      c.fillStyle = "#d8fff6";
      c.fillText(line, 126, 231 + 57 * j, 852);
    });
    c.fillStyle = "#75f8ce";
    c.font = "bold 31px monospace";
    c.fillText("> NEXT SECTOR _", 42, 674);
    c.fillStyle = "#02131d25";
    for (let j = 0; j < 720; j += 5) c.fillRect(0, j, 1024, 1);
    map.needsUpdate = true;
  };
}

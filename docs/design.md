# BLOCK · A walk through the neighbourhood

The [directory](catalog.md) lists the people, places and objects you can encounter. The [shop guide](shops.md) covers what you can do in each venue, how residents respond and when you can repeat an action.

## An evening in BLOCK

Explore a rainy neighbourhood at night in first person. Follow a pedestrian, stop for dinner, listen in on a conversation, try an arcade cabinet or take a door to another block. Individual cabinets keep local scores for the current visit. The walk has no overall score, set route or ending. The neighbourhood carries on even when you stand still.

## Shop design

Moss Garden and the planetarium show two ways to combine illustrated objects with a small 3D installation. A plant attracts fireflies. A projector changes the sky and the astronomer responds. Give each shop a distinct action whose result is visible in the room. Let residents discover it too.

For in-world menus, highlight the entire choice under the reticle before activation. Use the same hit area for the highlight, click, E and touch. Leave gaps inactive and clear stale highlights on page changes.

## Block numbers and travel

- Residential entrances have numbered plaques and twelve door designs. Pedestrians can leave or rejoin the street through them. Players can travel only through the boundary gates.

- The title screen suggests a **Block number** in XXX-XXX format. The initial choice uses randomness and the current time. Choose **Reroll** for another suggestion or type six letters or digits, with or without the hyphen.
- Press **START** to load the block. The button fills from left to right and shows **LOADING** with a percentage. The first 70% tracks media downloads by size. When playing from local files, the indicator advances as each pack finishes loading. The rest covers scene preparation and graphics uploads. A worker computes the lighting grid while the main thread prepares the scene. Browsers that block workers use the same calculation locally. It reaches 100% after the first frame appears, then the menu closes. A normal visit starts on the central street.
- The number determines the initial shop selection and layout, signs, arcade lineup and starting routes. Revisiting starts a new walk. Queues, orders, resident positions and pocket contents reset.
- Select **BLOCK** in the corner to return to the menu. The input keeps the number and the address drops the active seed. Starting another walk rebuilds the selected block at the central street using the loaded media and renderer. The page stays open and the sound preference carries over. Select the number in the corner to copy a link to the current block without the entry door or sound settings.
- Each of the 44 perimeter doors has a segmented LED display showing the destination. A slash distinguishes zero from the letter O. Aim at a door within 3.85 metres to see its destination prompt. Press **E** or click to travel directly. Each side leads to one fixed neighbouring block. All the doors on that side show the same number. Any door on the opposite side of the neighbouring block leads back.
- A brief loading overlay shows the destination number until the first view of the new street is ready. You arrive facing the street at the matching door on the opposite edge of the new block. The address updates in place with the block number and arrival door. Travel keeps the current page open and preserves the sound setting. Turn around and go back through the door to return to the original block.

## Controls and feedback

On phones, **START** requests fullscreen and a landscape orientation lock. If the browser keeps the device in portrait, the scene, map and touch controls rotate together within the available screen. The fullscreen button lets you exit and re-enter this mode. The **HITOSU** logo on the title screen opens the [project index](https://hitosu.github.io/).

| Input | Effect |
| --- | --- |
| Tab or map button | Toggle a translucent map of all 72 venues. An arrow follows your position and heading. The nearest entrance lights up. North points right on short landscape screens and up otherwise. You can move, look around and interact while the map is open. |
| ? with the map open | Type any part of a shop name. Matching names stay bright and other names fade in place. The header shows your query and the match count. Search ignores case. While typing, movement and action keys enter text. Backspace removes the last character. Press ?, Enter, Tab or Esc to clear the search and resume normal controls with the map still open. Closing the map also clears the search. |
| WASD and Shift | Walk and sprint. |
| Click in the scene, move the mouse, Esc | Capture the pointer, look around and release the pointer. |
| Arrow keys | Walk and turn. |
| Tap an object | Interact at the point of contact within normal reach. Dragging turns the camera. |
| E or action button | Use the target under the crosshair. |
| Click while looking around | Use a machine or door. |
| R | Return to the starting street. |
| Touch controls | Move with the stick, swipe to look and use the action and sprint buttons. |

Aim at a visible sign to read the shop name. A label without a key gives information only. Items must be visible and ready to collect. There are no payments, inventory management or quests. During a handover the item travels to its recipient and disappears. It does not stay in a walking character’s hands or float beside them.

## Street wind

There are 27 designs for windblown litter, including torn comics, arcade tickets, a paper crane, broken earphones and charging leads. Loose paper, packaging and scraps of cable drift on the roads within 14 metres of you. The wind changes direction and strength every 6–15 seconds, easing into occasional periods of complete calm. Buildings shelter the streets from crosswinds. Gusts sweep along the road and across open intersections. Paper slides, twists and lifts at the edges in stronger gusts. Cable drags slowly along the ground. Debris caught against a kerb settles until the wind can move it again. Bottles and cans stay where they landed.

Occasionally a small rat darts between two nearby grates, then disappears below the road. It stays on clear stretches of street and is separate from the resident population.

Steam rises in pulsing wisps from recessed grates with bolted metal frames. It rises almost vertically at the grate, then drifts with the same local gusts that move the paper. Buildings soften the crosswind. When the wind drops, the plume settles back above the grate.

## Residents

Shopkeepers work at their own venues. The moving population includes pedestrians, four local cats and three drones. Sleepers stay beside the walls, outside the flow of foot traffic.

- **Foot traffic.** At any time, 35 of 55 distinct pedestrians are on the streets or indoors. They may cross the neighbourhood for a meeting, a table, a purchase, a laundry visit or an arcade game. Each walks at a different pace. On long streets each walker chooses a fresh rightward offset of 0.15 to 2.1 metres from the route on each leg. The target changes every 6 to 14 metres of travel and blends smoothly between choices. At junctions and shop entrances the offset tapers off. Faster walkers pick a side early, hold it until they pass and slow down in tight spaces. After clearing the doorway they head towards their next destination, merging diagonally when the pavement is clear. A blocked turn keeps them on the straight exit until there is room. They steer around you and oncoming traffic. You cannot walk through them.
- **Local activity.** When choosing a shop or table, pedestrians give nearby venues up to 25% more weight. The bonus falls to zero at 16 metres from you.
- **Quiet shops.** Stay inside a shop or within 1.5 metres of its open frontage for more than eight seconds without a visitor and the nearest available pedestrian walking down the street heads over. They walk there and use the shop normally. The shop waits for that visitor to arrive before inviting anyone else. Leaving the area or seeing a customer arrive resets the timer.
- **Change of plans.** Quiet shops, invitations to your table and Open Mic all draw from passing pedestrians. If someone changes course on the way to a street meeting, their partner immediately picks another destination, even if already waiting. Conversations in progress, reserved seats and collection trips keep their priority.
- **Arrivals and departures.** A free pedestrian may leave through a numbered entrance or a boundary gate. Another resident enters through a different door. When both use boundary gates, they use opposite sides of the block. You never see two copies of the same pedestrian. A changeover cannot interrupt a meal, a handover or a return trip for laundry.
- **Visitors.** Look for Iris the courier, Reed the crane, Brass the diver and Ember in an orange jacket. Three urban spirits also use the doors. Grove is a ram with a bonsai growing on his head, Static is a moth wearing headphones and Ripple is a river otter with a diving tank. They can join you at a café.
- **Drones.** The courier queues with customers, collects an actual item and delivers it to a random pedestrian or shopkeeper. After two deliveries to the same type of recipient, the next goes to the other type if possible. You can see the item change hands at both ends. A medical drone occasionally visits a resting cat. A police drone patrols the streets.
- **Sleepers.** Several residents sleep on the ground along back walls, clear of doorways. Walk around them or talk to them to hear a sleepy mumble.

The block number shuffles all 55 pedestrians without replacement. Each has a 35 in 55 chance of appearing at the start. The remaining 20 arrive through doors as others leave. Routes belong to slots, while names and seated poses follow each person. Each pedestrian has a four-phase stride drawn at five angles, mirrored for eight directions, and a separate front portrait at least 850 pixels tall. Eight seated frames cover four resting views plus front and profile gestures for speaking and eating. Each profile has a fixed hip anchor on the café seat or stool throughout the action. Counter portraits follow the pharmacist's six-pose layout. Draw waist-up masters at 512 pixels per cell and downsample to 448 pixels per cell for delivery. Keep the first four frames for actions and the last two for profile and rear views. Floor staff keep full-body silhouettes. Café chefs have separate tray delivery frames and side and rear sheets. Cinema, cycle repair and electronics repair use four angles for each of two work poses. The build checks pose sizes and flags cuts through opaque artwork. When adjacent poses share columns, as in Dance Studio and Curios & Antiques, isolate each silhouette and add transparent padding at its native scale before cropping.

## Conversations

The block number shuffles 655 names independently of the street layout. Names stay with the same resident through departures and returns. **Talk to** identifies pedestrians and shopkeepers, while **Pet** identifies cats. Press **E** to interact. A pedestrian in the street stops and faces you for about five seconds. Looking around does not interrupt them. Walking away releases them to continue their route.

Speech appears above the speaker on a translucent background. Each line is centred in the smallest of four widths that fits the text. The tail stays centred above the speaker. You only see a bubble when you can see the speaker. Once visible, the whole bubble draws over the scene so a wall cannot cut off the text. During a handover, visibility is checked separately for each participant. A short, varied sequence of soft tones marks the start of each line.

There are 144 street conversations, 64 table conversations, 48 bar exchanges, 128 scripts for personality pairings and 100 conversations with shopkeepers. Each has four connected lines. Requests to join a table, fortunes and direct responses to you count separately.

Two pedestrians may arrange to meet in the street. Neighbours at a table or bar can talk to each other. The dialogue depends on the pairing of couriers, technicians, creative types and neighbours. Line lengths and pauses vary. In venues without goods for sale, visitors can chat with the owner.

Individual remarks draw on the speaker’s role, shared topics and personal lines. Each set reshuffles when exhausted. Its last line cannot repeat immediately after the shuffle. Drones and sleepers have their own sets.

Servers have 48 short lines for bringing food. Another 192 cover purchases, laundry and parcel drop-offs and collections, and drone pickups and deliveries. Sellers and customers speak as the item changes hands. Talking to them directly takes priority.

### Stories to overhear

Residents remember the flooded Pier 6 differently. The captain used to announce the stops, his daughter kept a recording of the voyage and the dryers still take the old tokens. A blue light by a door means someone is waiting for a diver to come home. Jokes about rented implants and paying extra for a sea view fill in the picture. The clues make sense in any order.

In sixteen street conversations, residents suspect they live in a simulation. They debate free will, recognise repeated lines and try turning sideways to see if they are flat.

## Sharing a table

Ribbed paper lanterns glow outside cafés and some food stalls. At a bar, the round stool remains visible between the seated guest's legs.

1. Take any free seat, including one beside a guest. A pedestrian still on the way to that chair yields it to you. The camera drops to seated height.
2. With a neighbouring seat free, every five seconds there is a 30% chance an available visitor will set out to join you. They walk from their current position. Nobody else gets the same invitation until that visit ends.
3. In cafes and bars, an arriving companion opens with one of 64 requests to sit down. If you join them, they go straight into a personal story. The 128 stories share a shuffled deck. Each has seven lines with variable pauses. **Talk** brings the next line forward. Use it during the final line or the three seconds of silence afterwards to start another story. You can keep the conversation going indefinitely.
4. One in five residents choosing an empty table prefers to sit alone. A lone cafe visit usually lasts 30 seconds. A solo bar guest chats with the bartender until the conversation ends or someone sits beside them. Residents have one exchange on the street or two when seated together. The pause between seated exchanges is three times a normal pause. Conversations end with three quiet seconds. A shared visit typically lasts about a minute, depending on the lines and pauses.
5. If you stand up first, your companion stays another four to seven seconds before leaving. Sit back down during that pause to continue together. After a neighbour leaves, there are 20 quiet seconds followed by five seconds until the next check.
6. The café owner prepares and delivers one dish per sitting. Your order is independent of your neighbour’s. A guest joining you at a cafe has a 15% chance of coming just to talk. Otherwise they order food and eat between lines, even if you have already finished. Solo visitors and pairs who come to a cafe independently always order and stay long enough for each person to eat. Press **E** to eat once the plate arrives. To get another serving, stand up and sit down again.
7. Move or press **E** at the **Stand up** prompt to leave. This clears your order and frees the seat.

## Cats

Each block separately draws four of eight cat designs without replacement. Each has a 50% chance to appear. The four cats stay when pedestrians rotate. On long runs they favour one side of each street, varying their distance from the centre line between 1.9 and 2.84 metres. On outer streets they favour the building side. Intersections, shop approaches and scuffles can take them across the middle. They jump onto accessible surfaces and hop down again. Only one cat can use a perch at a time, including during jumps. A second cat moves on if the spot is occupied. After landing and after each rest, a cat has a 35% chance to sleep for 12 seconds, a 35% chance to sit for six seconds and a 30% chance to leave. Actions can repeat, so a nap can last 24 seconds or more. A cat may also target a ready portion of food, steal it and run away. The seller restocks the empty spot.

On each visit to a staffed counter, a sitting or sleeping cat has a 60% chance of attracting an idle shopkeeper. The keeper walks over, leans towards the cat and says a few words. The cat answers with a purr without interrupting its nap. Customers and restocking take priority. A keeper who is busy when the cat settles can still approach once free if the cat has enough resting time left for both lines. Food raids and stage appearances skip this encounter.

Sleeping cats only purr when approached and purr softly within earshot. Awake cats are equally likely to meow or purr when you interact. The game synthesises each sound with slight variations.

### Cat fights

Two cats on the same street occasionally decide to meet halfway. The first waits for the second. Once together, they stand nose to nose for two seconds and yowl simultaneously in their own voices. Both then disappear into a dust cloud for 6.6 seconds.

The cloud bounces down the street in bursts of varying length and direction. Paws and tails poke out. Meows and hisses follow the bursts, punctuated by cartoon thumps, occasional double hits and pauses. The sound follows the cloud and fades with distance. When the dust settles the cats scatter in different directions and resume their routines. Sleeping cats, performers and cats fleeing with food stay out of fights. At least 45 seconds pass before the next encounter.

When the cloud appears, up to three available pedestrians within five metres stop and turn to follow it. Walls block their view. A bystander may comment. Talk to a spectator to draw their attention away. When the cats scatter, spectators resume their previous routes.

## Picture and sound

A quiet electric piano accompanies the walk. The original 50-second opening leads into a 242-second recorded passage. The opening returns during its final two seconds, about once every 4 minutes 51 seconds. It softens indoors and gives way to records playing in the vinyl shop.

Weather cycles through drizzle, moderate rain, downpours, easing rain and dry spells. One downpour in ten becomes a cloudburst with 2.6 times the peak normal rain density. Street pedestrians speed up, seek free spots under nearby awnings and resume their routes as rain eases. Fog changes independently, usually staying light and occasionally building into a dense bank over 17 to 39 seconds. Shop equipment, screens and fixtures share the street's distance fog in both direct views and reflections. Rain transitions take 10 to 17 seconds, extending to about 25 seconds for large swings into or out of cloudbursts. Individual streaks fade in and out. Each transition is followed by 9 to 27 seconds of steady weather. The sky texture contains only clouds. Falling drops, splash density and rain volume follow the same intensity. In dry spells the street stays wet and reflective, with no rain or impact rings. A rare lightning strike during heavy rain lights the clouds and streets. Thunder follows 1.1 to 3.2 seconds later. Strikes are at least two minutes apart.

Night traffic hums beneath the rain. Distant voices blend into a murmur that grows clearer as more pedestrians come within eight metres. Speech bubbles have a distinct voice cue. Music and ambient sounds keep their usual levels while characters talk. Nearby walkers make soft footsteps on wet pavement. A taxi, a scooter, a bicycle bell or a passing metro train occasionally cuts through. Walls soften and muffle traffic. New street sounds begin outdoors.

Each of the 87 venues has its own continuous mix, including alternate tenants. Listen for water and a slow pump in the aquarium, a washing drum and splashing at Bubble Wash, or conversation over simmering stock at a noodle counter. The sound fades in over the last 1.5 metres before the entrance, follows the direction of the shop and fades out as you walk away. It softens during record playback, guitar riffs and trailers.

A bell rings as you enter a market stall. Listen near a shop to hear the work inside, from the clink of ice at a bar to scissors at the tailor or a wrench at the repair bench. Each shop template has three cues that vary in pitch and play without immediate repeats. Exhibits have their own sounds.

- Buildings, built-in lights, furniture and machine cabinets are three-dimensional. People, animals, merchandise and small props are illustrated. Seated characters appear in full, with food shown separately.
- Walking around an object changes the view. Silhouettes can overlap. A shelf behind a worker must leave the face visible, while a counter in front hides the legs. Feet meet the ground and items rest on surfaces. Head and body scale stay consistent across poses.
- Signs hang flat on walls or project on double-sided brackets. Indoor and outdoor panels preserve the artwork’s proportions. Light comes from visible lamps, neon and screens. Mirrors at the tailor, barber, nail salon and tattoo studio show an illustrated reflection that shifts with the viewing angle. The frame stays put. Passers-by do not appear in the reflection.
- Layers of residential towers form the skyline. Streets vary in finishes, silhouettes in lit windows and reflections on wet roads. Clouds should look natural even directly overhead.
- Sound defaults to on and starts after player input. Sound and fullscreen controls sit at the top right. Rain softens indoors. Occasional local sounds fade with distance from their source. See the [sound credits](../src/audio/CREDITS.md) for details on the sound library.


### Bar drinks

A drink reaching the player from a highball, sake or cocktail bar adds one hidden point, up to 15. One point wears off every eight seconds while playing. Each point increases the sway. From ten points on, a second image appears and grows more pronounced with each drink. Transitions are gradual. Movement, aiming and HUD controls are unchanged.

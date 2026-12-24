import broth from "./audio/broth.mp3";
import motor from "./audio/motor.mp3";
import fountain from "./audio/fountain.mp3";
import lounge from "./audio/lounge.mp3";
import circuit from "./audio/circuit.mp3";
import drum from "./audio/drum.mp3";
import blip from "./audio/blip.mp3";
import chop from "./audio/chop.mp3";
import clank from "./audio/clank.mp3";
import click from "./audio/click.mp3";
import close from "./audio/close.mp3";
import cloth from "./audio/cloth.mp3";
import coins from "./audio/coins.mp3";
import cup from "./audio/cup.mp3";
import cutlery from "./audio/cutlery.mp3";
import drawer from "./audio/drawer.mp3";
import drop from "./audio/drop.mp3";
import glass from "./audio/glass.mp3";
import glitch from "./audio/glitch.mp3";
import ice from "./audio/ice.mp3";
import laser from "./audio/laser.mp3";
import latch from "./audio/latch.mp3";
import lid from "./audio/lid.mp3";
import metal from "./audio/metal.mp3";
import paper from "./audio/paper.mp3";
import pluck from "./audio/pluck.mp3";
import pour from "./audio/pour.mp3";
import scan from "./audio/scan.mp3";
import servo from "./audio/servo.mp3";
import shaker from "./audio/shaker.mp3";
import sizzle from "./audio/sizzle.mp3";
import snip from "./audio/snip.mp3";
import splash from "./audio/splash.mp3";
import steam from "./audio/steam.mp3";
import toggleClick from "./audio/switch.mp3";
import tap from "./audio/tap.mp3";
import thud from "./audio/thud.mp3";
import tick from "./audio/tick.mp3";
import tink from "./audio/tink.mp3";
import wood from "./audio/wood.mp3";
import wrench from "./audio/wrench.mp3";
import rainfall from "./audio/rainfall.mp3";
import murmur from "./audio/murmur.mp3";
import taxi from "./audio/taxi.mp3";
import scooter from "./audio/scooter.mp3";
import cycle from "./audio/cycle.mp3";
import metro from "./audio/metro.mp3";
import chime from "./audio/chime.mp3";
import sole from "./audio/sole.mp3";
import heel from "./audio/heel.mp3";

import spatula from "./audio/spatula.mp3";
import vend from "./audio/vend.mp3";

export const dispenser = { click, vend };

// Preparation, cooking and plating. IDs are stable across block layouts.
export const kitchen = new Map();
function recipe(ids, ...sounds) {
  for (const id of ids) kitchen.set(id, sounds);
}
recipe([1, 37, 54, 61], lid, splash, cup);
recipe([4, 13], steam, pour, cup);
recipe([5, 21, 25, 34, 43, 56, 68], sizzle, spatula, cutlery);
recipe([6, 55, 63, 66], sizzle, tink, paper);
recipe([7, 67], shaker, ice, glass);
recipe([8, 22, 28, 69], paper, tap, wood);
recipe([9], chop, wood, thud);
recipe([10, 24, 29, 49, 57], sizzle, spatula, lid);
recipe([11, 47, 59], ice, cutlery, glass);
recipe([16, 44], ice, shaker, drop);
recipe([26, 62, 64, 65], steam, lid, cup);
recipe([31, 42], tap, drop, wood);
recipe([45, 52], pour, glass, cup);
recipe([58], chop, tap, cup);
recipe([60], splash, cutlery, cup);

export const streetClips = {
  rainfall,
  murmur,
  taxi,
  scooter,
  cycle,
  metro,
  chime,
  sole,
  heel,
};

// Indexed by business template, independent of the street layout.
export const ambience = [
  [scan, click, servo], // Reclaimed optical implants
  [cup, lid, steam], // Goldfish Noodles
  [tick, click, tink], // Watch Repair
  [splash, wood, ice], // Fresh fish market
  [glass, steam, cup], // Matcha latte
  [paper, wood, thud], // Taiyaki
  [sizzle, cutlery, lid], // Shrimp tempura
  [ice, shaker, glass], // Citrus highball bar
  [paper, tap, wood], // Onigiri
  [chop, wood, thud], // Butcher shop
  [lid, chop, sizzle], // Chashu rice
  [glass, drop, cup], // Star parfait
  [servo, wrench, metal], // Drone Repair
  [steam, cup, glass], // Moon Rain Coffee
  [snip, cloth, click], // Barbershop
  [drawer, coins, latch], // Curios & Antiques
  [drop, ice, glass], // Boba tea black pearls
  [click, wrench, scan], // Electronics Repair
  [paper, cloth, splash], // Flower Market
  [toggleClick, servo, click], // Tattoo Studio
  [close, toggleClick, blip], // Cinema
  [sizzle, lid, cup], // Gyoza
  [paper, wood, drawer], // Salt bread
  [pluck, toggleClick, blip], // Synths
  [chop, sizzle, lid], // Eel rice
  [cutlery, cup, steam], // Breakfast Club
  [lid, close, sizzle], // Curry rice
  [toggleClick, click, scan], // Camera Shop
  [paper, chop, wood], // Katsu sandwich
  [sizzle, glass, lid], // Scallops
  [wood, heel, sole], // Dance Studio
  [drop, wood, tap], // Candied apples
  [toggleClick, cloth, close], // Bubble Wash laundromat
  [paper, drawer, thud], // Bookshop
  [sizzle, cup, tap], // Takoyaki
  [cloth, close, toggleClick], // Midnight Dry Cleaning
  [cloth, snip, paper], // Tailor
  [cup, lid, splash], // Dragon Udon
  [wrench, tink, latch], // Cycle Repair
  [toggleClick, click, drawer], // Vinyl Shop
  [clank, latch, servo], // Rebuilt drone parts
  [glass, paper, click], // Green Cross pharmacy
  [wood, cup, tap], // Dango
  [paper, drop, sizzle], // Rainbow crepe
  [glass, ice, drop], // Melon bubble tea
  [cup, steam, pour], // Jasmine tea
  [paper, drawer, scan], // Post Office
  [drop, cup, glass], // Crystal jelly
  [toggleClick, glitch, click], // Retro Radio
  [sizzle, chop, lid], // Firebird Grill
  [glass, snip, click], // Nail Salon
  [laser, blip, glitch], // Arcade
  [glass, cup, pour], // Warm sake bar
  [metal, servo, latch], // Secondhand cyber arms
  [cup, lid, steam], // Fox soba
  [sizzle, paper, lid], // Fried chicken
  [close, cup, sizzle], // Egg toast
  [sizzle, wood, chop], // Yakitori
  [chop, cup, tap], // Salmon nigiri
  [glass, drop, ice], // Ice cream
  [splash, lid, cup], // Cold noodles
  [steam, lid, cup], // Thunder Ramen
  [paper, steam, wood], // Pork buns
  [paper, sizzle, lid], // Potato croquettes
  [wood, cup, lid], // Bamboo rice
  [lid, cup, splash], // Chili wontons
  [paper, sizzle, tap], // Corn dogs
  [shaker, ice, glass], // Galaxy cocktail bar
  [sizzle, lid, chop], // Okonomiyaki
  [wood, tap, paper], // Mochi sweets
  [glitch, scan, click], // Salvaged neural chips
  [paper, drawer, wood], // Print Gallery
];

// Tenant key -> foreground loop, supporting loop, playback rate, support level.
// Variants share furniture but keep their own sound wherever they move.
export const rooms = {
  0: [circuit, motor, 1.24, 0.34], // Reclaimed optical implants
  1: [broth, lounge, 0.93, 0.69], // Goldfish Noodles
  2: [motor, rainfall, 1.13, 0.29], // Watch Repair
  3: [fountain, murmur, 1.15, 0.63], // Fresh fish market
  4: [lounge, fountain, 1.04, 0.38], // Matcha latte
  5: [broth, motor, 0.79, 0.32], // Taiyaki
  6: [broth, murmur, 1.32, 0.44], // Shrimp tempura
  7: [lounge, murmur, 1.01, 0.47], // Citrus highball bar
  8: [murmur, rainfall, 0.95, 0.52], // Onigiri
  9: [drum, murmur, 0.85, 0.61], // Butcher shop
  10: [broth, lounge, 0.79, 0.42], // Chashu rice
  11: [lounge, circuit, 1.09, 0.31], // Star parfait
  12: [motor, circuit, 1.21, 0.69], // Drone Repair
  13: [lounge, rainfall, 0.93, 0.77], // Moon Rain Coffee
  14: [motor, lounge, 1.31, 0.83], // Barbershop
  15: [rainfall, motor, 0.76, 0.26], // Curios & Antiques
  16: [fountain, lounge, 1.19, 0.7], // Boba tea black pearls
  17: [circuit, motor, 0.96, 0.76], // Electronics Repair
  18: [fountain, rainfall, 0.91, 0.52], // Flower Market
  19: [circuit, motor, 1.52, 0.37], // Tattoo Studio
  20: [drum, lounge, 1.31, 0.49], // Cinema
  21: [broth, murmur, 1.09, 0.82], // Gyoza
  22: [lounge, drum, 0.94, 0.27], // Salt bread
  23: [circuit, lounge, 1.33, 0.37], // Synths
  24: [broth, rainfall, 0.91, 0.62], // Eel rice
  25: [lounge, broth, 1.03, 0.74], // Breakfast Club
  26: [broth, drum, 0.76, 0.32], // Curry rice
  27: [motor, circuit, 0.92, 0.41], // Camera Shop
  28: [murmur, broth, 1.05, 0.54], // Katsu sandwich
  29: [broth, fountain, 1.16, 0.43], // Scallops
  30: [drum, murmur, 1.19, 0.74], // Dance Studio
  31: [broth, murmur, 0.83, 0.64], // Candied apples
  32: [drum, fountain, 1.02, 0.52], // Bubble Wash laundromat
  33: [rainfall, lounge, 0.89, 0.24], // Bookshop
  34: [broth, motor, 1.18, 0.31], // Takoyaki
  35: [drum, motor, 0.82, 0.61], // Midnight Dry Cleaning
  36: [motor, rainfall, 0.84, 0.69], // Tailor
  37: [broth, lounge, 1.17, 0.74], // Dragon Udon
  38: [motor, drum, 1.11, 0.43], // Cycle Repair
  39: [rainfall, circuit, 1.22, 0.56], // Vinyl Shop
  40: [motor, circuit, 0.74, 0.84], // Rebuilt drone parts
  41: [circuit, rainfall, 0.96, 0.67], // Green Cross pharmacy
  42: [lounge, broth, 0.94, 0.39], // Dango
  43: [broth, lounge, 1.31, 0.36], // Rainbow crepe
  44: [fountain, murmur, 0.89, 0.42], // Melon bubble tea
  45: [fountain, lounge, 0.75, 0.49], // Jasmine tea
  46: [murmur, motor, 1.02, 0.72], // Post Office
  47: [fountain, circuit, 1.09, 0.33], // Crystal jelly
  48: [circuit, rainfall, 1.39, 0.87], // Retro Radio
  49: [broth, drum, 1.18, 0.41], // Firebird Grill
  50: [lounge, motor, 1.07, 0.44], // Nail Salon
  51: [murmur, circuit, 1.13, 0.75], // Arcade
  52: [lounge, murmur, 0.88, 0.58], // Warm sake bar
  53: [motor, drum, 0.79, 0.81], // Secondhand cyber arms
  54: [lounge, broth, 0.99, 0.81], // Fox soba
  55: [broth, murmur, 1.46, 0.29], // Fried chicken
  56: [lounge, broth, 1.09, 0.49], // Egg toast
  57: [broth, rainfall, 1.23, 0.47], // Yakitori
  58: [murmur, fountain, 0.97, 0.55], // Salmon nigiri
  59: [drum, lounge, 1.08, 0.78], // Ice cream
  60: [fountain, broth, 1.07, 0.62], // Cold noodles
  61: [broth, lounge, 1.04, 0.86], // Thunder Ramen
  62: [broth, rainfall, 0.77, 0.32], // Pork buns
  63: [broth, motor, 1.37, 0.42], // Potato croquettes
  64: [rainfall, broth, 0.95, 0.56], // Bamboo rice
  65: [broth, fountain, 0.88, 0.34], // Chili wontons
  66: [murmur, broth, 1.13, 0.68], // Corn dogs
  67: [lounge, circuit, 0.91, 0.73], // Galaxy cocktail bar
  68: [broth, drum, 0.97, 0.48], // Okonomiyaki
  69: [motor, lounge, 0.87, 0.64], // Mochi sweets
  70: [circuit, drum, 1.18, 0.44], // Salvaged neural chips
  71: [rainfall, lounge, 1.14, 0.47], // Print Gallery
  alt0: [motor, circuit, 1.35, 0.53], // Astral Clockworks
  alt1: [drum, motor, 1.14, 0.44], // Summit Photo Studio
  alt2: [lounge, rainfall, 1.06, 0.58], // After Hours Manga
  alt3: [circuit, drum, 1.47, 0.55], // Pulse Synth Lab
  alt4: [motor, lounge, 1.19, 0.52], // Tiger Ink
  alt5: [rainfall, fountain, 0.73, 0.46], // Ocean Vinyl
  alt6: [rainfall, fountain, 1.12, 0.83], // Moss Garden
  alt7: [motor, rainfall, 0.72, 0.52], // Woodblock Prints
  volt: [circuit, murmur, 0.83, 0.65], // Volt Strings
  mic: [lounge, murmur, 1.08, 0.79], // Open Mic
  exhibit0: [circuit, rainfall, 0.73, 0.31], // Midnight Planetarium
  exhibit1: [motor, drum, 1.26, 0.66], // Instant Portraits
  exhibit2: [fountain, drum, 0.7, 0.38], // Jellyfish Aquarium
  exhibit3: [rainfall, circuit, 0.81, 0.47], // Moon Oracle
  exhibit4: [fountain, rainfall, 1.14, 0.34], // Bonsai Nursery
};

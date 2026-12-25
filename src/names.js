import { seed, shuffledFor } from "./routes.js";
import { roster } from "./cast.js";

// Keep this shuffle independent of world generation and the order of encounters.
const names = `
Aki Akira Ami Anri Ao Aoi Arata Asa Asahi Asuka Aya Ayu Azusa Ban Ben Beni
Chika Chiyo Dai Eiji Emi Ena Eri Fumi Gen Gin Goro Hana Haru Hato Hayate Hibiki
Hide Hikari Hina Hiro Hitomi Hoshi Hotaru Ibuki Ichiro Iori Itsuki Izumi Jun
Kai Kaede Kaito Kana Kanon Kaoru Kei Ken Kenta Kiku Kira Kiyoshi Ko Kohaku Koji
Kota Koto Kumi Kuro Kyoko Mai Maki Mao Mari Masao Mei Miki Mina Minato Mio
Mirai Mitsu Miyu Momo Nagi Nao Naoki Natsu Nene Niko Noa Nobu Nori Rei Ren Rika
Riku Rin Rio Ritsu Rumi Ryo Sachi Sakura Sana Sato Seki Sen Shin Shiro Sho Sora
Sumi Suzu Taiga Taro Tetsu Toki Toma Tomo Tora Toru Umi Yori Yoshi Yui Yuki
Yuna Yuri Yuzu Zen Zero Acorn Aloe Amber Ash Atlas Basil Bay Berry Blue Bolt
Boots Bowie Brick Bubble Byte Cedar Chai Cherry Cinder Clover Comet Copper
Coral Cricket Dango Dot Dust Echo Fern Finch Flint Fog Frost Fuse Gale Ginger
Gold Hazel Honey Indigo Jade Jazz Jet Jinx Kiwi Kite Koi Lark Leaf Lemon Lime
Lotus Lucky Luna Mango Marble Mint Miso Mist Mochi Moss Moth Neon Nova Olive
Onyx Opal Orbit Peach Pearl Pepper Pine Pixel Plum Poppy Quartz Rain Reed
Ripple Robin Rocket Rune Rust Sage Salt Sesame Shade Silver Sky Snow Soda Spark
Star Static Storm Sugar Sunny Tango Tea Tofu Velvet Violet Wave Willow Wren
Ziggy Zinc Ai Aika Aiko Aina Airi Akane Akari Akemi Akiha Akiko Akio Amane Anzu
Arisa Ayame Ayano Azumi Chie Chihiro Chisato Daichi Daiki Daisuke Eiko Ema
Emiya En Eriya Fubuki Fuka Fuyu Genji Ginji Hajime Haku Hanako Haruka Haruki
Haruna Hayato Hideki Hikaru Himari Hinae Hinata Honoka Itsumi Jin Jiro Junko
Kaori Kazu Kazuki Kazumi Kenji Kenshi Kiko Kimi Kiyomi Koki Koharu Konomi
Kotaro Kumiko Madoka Makoto Mamoru Mana Mariko Masa Masaki Masaru Masumi Mayu
Megumi Michi Midori Mikiya Mika Minori Mitsuki Miya Miyako Miyuki Mizuki Nana
Nanami Naomi Narumi Natsuki Natsumi Natsuo Natsuko Naoji Natsume Noriko Nozomi
Osamu Rai Rena Rikuo Riko Rina Risa Roku Ryota Ryu Saki Sakurae Sayaka Sayuri
Setsu Shiba Shinji Shiori Shizuku Shun Sota Subaru Suzuha Taichi Taiki Takao
Takumi Tamaki Tatsu Tsubasa Tsuki Uta Wakaba Yoko Yoshiro Yu Yua Yuiho Yukari
Yukiho Yume Yuriya Yuta Yuto Yuzuki Ace Ada Adi Aiden Al Alex Alma Alvin Ana
Andy Angel Anya Arlo Art Axel Bea Beck Belle Billie Blair Bo Bram Bruno Bryce
Cal Cam Cara Cass Charlie Chi Chloe Ciel Cleo Coco Cole Connie Cruz Cy Dale
Dani Dara Dax Dee Dex Diego Dina Dom Drew Eden Eli Elio Ella Ellis Elsa Enzo
Erin Eve Ezra Finn Flo Flynn Fran Freya Gia Gio Gray Gus Gwen Hal Harper Hugo
Ida Iggy Ina Indy Inez Ira Isa Ivy Jack Jay Jess Jo Juno Jude Jules Kat Kit Koa
Kris Lane Leo Leon Lia Lily Liv Lois Lou Luca Lucy Luz Lyra Mae Max Maya Mia
Milo Mira Mona Morgan Nell Neo Nico Nina Noel Noor Ori Oscar Otis Oz Pax Pia
Quinn Rae Ray Remy Rosa Rose Ruby Rue Sam Sasha Shay Sid Sol Sonny Stella Syd
Tai Tali Tess Theo Toby Tony Val Vera Vic Vince Willa Wynn Xiu Yara Zed Zoe
Aster Aurora Bayou Birch Biscuit Bloom Breeze Bubbles Butter Button Cactus
Calico Candy Caramel Cash Chilli Chip Cinnamon Clay Cloud Coal Cobalt Cocoa
Cola Cosmo Cozy Crumb Curry Daisy Dandy Dawn Delta Denim Dew Diamond Doodle
Dove Drift Dune Dusk Dusty Ember Fennel Fig Flame Flare Flick Foggy Fudge Ghost
Glitch Glow Goose Grape Grass Halo Harbor Honeydew Ice Ink Iris Jelly Lake
Latte Lumen Lychee Lynx Maple Marsh Matcha Melon Mercury Metro Midnight Moon
Mouse Muffin Noodle Nutmeg Paper Pebble Pickle Pigeon Pippin Pistachio Prism
Pulse Pumpkin Queen Quill Radar Radio Raven Reef Rice Rusty Sable Saffron Scout
Shell Silk Slate Smoke Socks Solar Sonic Speck Spice Splash Sprout Steam Sushi
Taffy Tiger Toast Truffle Tulip Vinyl Waffle Walnut Whisker Winter Wool Yolk
Zest
`
  .trim()
  .split(/\s+/);

export function blockNames(code = seed) {
  const pool = shuffledFor(names, code);
  return ({ resident, owner }) => pool[resident ?? roster.length + owner];
}

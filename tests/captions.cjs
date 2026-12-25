require("node:fs").mkdirSync("tmp/tests", { recursive: true });
const { build } = require("esbuild"),
  { chromium } = require("playwright-core");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {storytelling,thanks,deck,drawCaption,dialogueLine,bubbleWidths} from "./src/dialogue.js"
 const canvas=document.createElement("canvas")
 canvas.width=bubbleWidths.at(-1);canvas.height=120
 const c=canvas.getContext("2d")
 const samples={},counts={},seen=new Set()
 for(const bank of [0,512])for(const [start,count,seated,greeting] of [[0,124,false,true],[0,32,true],[0,64],[288,8],[64,64],[128,50],[192,31],[224,32],[256,6],[320,4],[324,3],[327,1],[329,3],[332,24],[356,3],[359,17]]){
 for(let row=start;row<start+count;row++)for(let j=0;j<4;j++){
 const text=dialogueLine(bank+row,j,seated,greeting)
 if(!text)throw Error("Missing "+row+"/"+j)
 const width=drawCaption(c,text)
 counts[width]=(counts[width]??0)+1
 seen.add(text)
 if(!samples[width])samples[width]=canvas.toDataURL()
 }}
 const story=storytelling(false)
 const ids=new Set()
 for(let i=0;i<128*7;i++){
   story.advance(i)
   if(ids.has(story.line)||story.line%7!==i%7)throw Error("Story order or repeat")
   ids.add(story.line)
   const text=dialogueLine("story",story.line)
   seen.add(text)
   const width=drawCaption(c,text)
   counts[width]=(counts[width]??0)+1
 }
 story.update(128*7-1+5.7)
 if(story.done||!story.last)throw Error("Short goodbye")
 story.update(128*7-1+5.9)
 if(!story.done)throw Error("No goodbye")
 const pick=deck(thanks.length)
 const replies=new Set()
 for(let i=0;i<20;i++){
 const text=dialogueLine("flowers",pick(),false,true)
 replies.add(text);seen.add(text)
 const width=drawCaption(c,text)
 counts[width]=(counts[width]??0)+1
 }
 if(replies.size!==20)throw Error("Repeated thanks")
 window.check={counts,samples,distinct:seen.size}
 `,
    },
    bundle: true,
    write: false,
    loader: { ".png": "empty", ".mp3": "empty" },
  });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    page.on("pageerror", console.error);
    await page.addScriptTag({ content: outputFiles[0].text });
    const { counts, samples, distinct } = await page.evaluate(
      () => window.check,
    );
    console.log(counts, distinct);
    if (
      Object.keys(counts).length !== 4 ||
      Object.values(counts).reduce((a, b) => a + b) !== 4644
    )
      throw Error("Unexpected caption coverage");
    await page.setViewportSize({ width: 740, height: 520 });
    await page.evaluate((images) => {
      document.body.style.background = "#202239";
      for (const src of images) {
        const img = new Image();
        img.src = src;
        document.body.append(img);
      }
    }, Object.values(samples));
    await page.screenshot({ path: "tmp/tests/captions.png" });
  } finally {
    await browser.close();
  }
})();

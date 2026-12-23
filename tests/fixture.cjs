const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
// Keep embedded texture data out of the DevTools protocol.
module.exports = function fixture(output) {
  const dir = fs.mkdtempSync(path.join(__dirname, ".fixture-"));
  const html = path.join(dir, "fixture.html"),
    js = path.join(dir, "bundle.js");
  fs.writeFileSync(html, "<!doctype html><body>");
  fs.writeFileSync(js, output.contents);
  return {
    url: pathToFileURL(html).href,
    script: { url: pathToFileURL(js).href },
    close() {
      fs.unlinkSync(js);
      fs.unlinkSync(html);
      fs.rmdirSync(dir);
    },
  };
};

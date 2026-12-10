const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '../homepage-layout-refresh.css'), 'utf8');

assert.match(html, /data-main-dial="ten"/, 'The ten-app homepage dial remains enabled.');
assert.match(html, /href="https:\/\/1age\.world\/"[^>]*aria-label="Enter 1AGE World"/, 'The World entry remains available.');
for (const app of ['page','space','games','quest','work','forum','shop','exchange','cash','design']) {
  assert.match(html, new RegExp('href="https:\/\/1age\\.' + app + '\\/"'), app + ' destination remains linked.');
}
assert.match(html, /href="https:\/\/1age\.space\/"[^>]*data-slot="1"[^>]*style="--accent:#FF8A5B"[^>]*aria-label="Open 1AGE Space"/, 'Space retains its property accent.');
assert.match(html, /href="https:\/\/1age\.forum\/"[^>]*data-slot="5"[^>]*style="--accent:#E2FFDC"[^>]*aria-label="Open 1AGE Forum"/, 'Forum retains its own conversation accent.');
assert.match(html, /href="https:\/\/1age\.design\/"[^>]*data-slot="9"[^>]*style="--accent:#C18BFF"/, 'Design retains its original accent.');
assert.match(css, /@media screen and \(orientation: landscape\)/, 'Landscape-specific presentation exists.');
assert.match(css, /\.living-ticker\s*\{\s*display:\s*none\s*!important/s, 'Ticker is hidden in landscape.');
assert.match(css, /oneage-orbit-track-a/, 'First rotating orbit track exists.');
assert.match(css, /oneage-orbit-track-b/, 'Second rotating orbit track exists.');
assert.match(css, /--planet-size:\s*clamp\(76px,\s*6\.5vw,\s*112px\)/, 'Desktop app buttons scale with viewport width.');
assert.match(css, /--planet-size:\s*clamp\(56px,\s*9vmin,\s*84px\)/, 'Landscape touch app buttons scale with viewport size.');
assert.doesNotMatch(css, /@media[^\{]*orientation:\s*portrait/, 'The refresh adds no portrait-specific overrides.');
console.log('Homepage presentation checks passed: destinations, icons, ticker removal, twin orbit tracks and responsive sizing.');

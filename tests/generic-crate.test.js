const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const babel = require('@babel/core');

function loadModule(filename, dependencies, context) {
  const source = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
  const code = babel.transformSync(source, {
    babelrc: false,
    configFile: false,
    presets: [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }]],
  }).code;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    ...context,
    module,
    exports: module.exports,
    require(name) {
      if (!(name in dependencies)) throw new Error(`Unexpected import: ${name}`);
      return dependencies[name];
    },
  });
  return module.exports;
}

function sprite(x, y, texture, frame) {
  const data = {};
  return {
    x, y, texture: { key: texture }, frame: { name: frame || '__BASE' },
    scene: {}, scaleX: 1, width: 100,
    setTexture(key, name) { this.texture.key = key; this.frame.name = name || '__BASE'; return this; },
    setData(key, value) { data[key] = value; return this; },
    getData(key) { return data[key]; },
    setScale(value) { this.scaleX = value; return this; },
    setDepth(value) { this.depth = value; return this; },
    setVisible(value) { this.visible = value; return this; },
    setAlpha(value) { this.alpha = value; return this; },
    setInteractive() { return this; },
    on() { return this; },
    destroy() { this.scene = null; },
  };
}

const Global = {
  jsonData: [
    { bottle_key: 'pet', generic_type: 'PET', name: 'PET', volume: '1L', crate_category: 6, total_bottles: 6 },
    { bottle_key: 'glass', generic_type: 'glass', name: 'Glass', volume: '20CL', crate_category: 24, total_bottles: 28 },
    { bottle_key: 'glass-a', generic_type: 'glass', name: 'Glass', volume: '20CL', crate_category: 24, total_bottles: 28 },
    { bottle_key: 'can', generic_type: 'can', name: 'Can', volume: '33CL', crate_category: 24, total_bottles: 24 },
    { bottle_key: 'glass6', generic_type: 'glass', name: 'Glass', volume: '75CL', crate_category: 6, total_bottles: 6 },
    { bottle_key: 'pet24', generic_type: 'PET', name: 'PET', volume: '50CL', crate_category: 24, total_bottles: 24 },
    { bottle_key: 'glass12', generic_type: 'glass', name: 'Glass', volume: '33CL', crate_category: 24, total_bottles: 12 },
  ],
  customBottles: [{ bottle_key: 'dummy1', total_bottles: 24 }],
  crateActivated: true,
  popupActive: false,
  crateType: 'custom',
  customReq: {},
  totalBottles: 24,
  choosenTotalBottles: 24,
  extraDepth: 0,
};
const warnings = [];
const context = {
  Phaser: { GameObjects: { Group: class {} } },
  console: { warn: (...args) => warnings.push(args) },
  window: {},
};
const groupModule = loadModule('src/objects/bottle-group.js', {
  './global': { Global },
}, context);
const dependencies = {
  './global': { Global },
  './event-emitter': {},
  './scale_factor': {},
  './bottle-group': groupModule,
  './crate-quantities': loadModule('src/objects/crate-quantities.js', {}, context),
  phaser: {},
};
const Crate = loadModule('src/objects/Crate.js', dependencies, context).default;
const Rack = loadModule('src/objects/Rack.js', dependencies, context).default;

for (const [key, frame] of [
  ['pet', 'PET60000'], ['pet24', 'PET240000'],
  ['glass_group', 'glass240000'], ['glass6', 'glass60000'], ['glass12', 'glass240000'],
  ['can_single', 'can240000'], ['dummy1', 'glass240000'],
]) {
  const result = groupModule.getBottleGroupTexture(key);
  assert.strictEqual(result.texture, 'generic');
  assert.strictEqual(result.frame, frame);
}
assert.strictEqual(groupModule.getBottleGroupTexture('missing').texture, 'dummy_group');
assert.strictEqual(warnings.length, 1);

const crate = Object.create(Crate.prototype);
Object.assign(crate, {
  filledIndex: 1, bottleSets: 4, filledBottles: [], filledIndeces: [],
  nextSpotFound: true, scaleFact: 1, emitter: { emit() {} },
  create: sprite,
  bottle_set1: sprite(0, 0, 'generic', 'glass240000'),
  bottle_set2: sprite(0, 0, 'generic', 'glass240000'),
  bottle_set3: sprite(0, 0, 'generic', 'glass240000'),
  bottle_set4: sprite(0, 0, 'generic', 'glass240000'),
});
crate.showGroupHighlight('can');
assert.strictEqual(crate.bottle_set1.frame.name, 'can240000');
crate.addBottle();
assert.strictEqual(crate.bottle_set1ToDrag.frame.name, 'can240000');
assert.strictEqual(crate.filledBottles[0], 'can');
crate.onDragStart(null, crate.bottle_set1ToDrag);
assert.strictEqual(crate.bottle_set1ToDrag.texture.key, 'can_single');

Global.crateType = 'fixed';
Global.totalBottles = 6;
const fixed = Object.create(Crate.prototype);
Object.assign(fixed, {
  filledIndex: 1, bottleSets: 1, filledBottles: [], filledIndeces: [],
  nextSpotFound: true, scaleFact: 1, create: sprite,
  enableCrateToDrag() {},
  bottle_set1: sprite(0, 0, 'generic', 'glass240000'),
});
fixed.showGroupHighlight('pet');
fixed.addBottle();
assert.strictEqual(fixed.bottle_set1ToDrag.frame.name, 'PET60000');
assert.strictEqual(fixed.filledBottles[0], 'pet');

const rack = Object.create(Rack.prototype);
Object.assign(rack, {
  rackInfo: { shelf: 1 }, highlight: sprite(0, 0, 'items'),
  scaleFact: 1, create: sprite, addCrateMask() {},
  scene: { tweens: { add() {} } },
});
rack.addCrateOnShelf(['pet'], null, null, false);
assert.strictEqual(rack.bottle_set1.texture.key, 'generic');
assert.strictEqual(rack.bottle_set1.frame.name, 'PET60000');

function label() {
  return {
    setAlpha(value) { this.alpha = value; return this; },
    setText(value) { this.text = value; return this; },
  };
}
rack.rack1_shelf1_left_info = label();
rack.rack1_shelf1_left_info_txt = label();
rack.rack1_shelf1_right_info = label();
rack.rack1_shelf1_right_info_txt = label();
const info = { rack: 'rack1', shelf: 1, side: 'left' };
rack.showTag(info, ['glass', 'glass', 'glass', 'glass'], true);
assert.strictEqual(rack.rack1_shelf1_left_info_txt.text, 'Glass  20CL (28)');
rack.showTag(info, ['glass', 'can', 'glass', 'can'], true);
assert.strictEqual(rack.rack1_shelf1_left_info_txt.text, 'Glass  20CL (12)\nCan  33CL (12)');
rack.showTag(info, ['glass', 'glass-a', 'can', 'can'], true);
assert.strictEqual(rack.rack1_shelf1_left_info_txt.text, 'Glass  20CL (12)\nCan  33CL (12)');

console.log('Generic crate tests passed');

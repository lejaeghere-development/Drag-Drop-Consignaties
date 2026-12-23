const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { TextEncoder } = require('util');
const babel = require('@babel/core');

function loadModule(filename, dependencies, context) {
  const source = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
  const code = babel.transformSync(source, {
    babelrc: false,
    configFile: false,
    presets: [
      [require.resolve('@babel/preset-env'), { targets: { node: 'current' } }],
    ],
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

function createScenario(requestError) {
  const requests = [];
  const events = [];
  const errors = [];
  const elements = {};
  const Global = {
    jsonData: [{
      bottle_key: 'test', name: 'Café', volume: '25CL',
      crate_category: 6, total_bottles: 6,
    }],
    crateData: { rack: { filledBottles: ['test'] } },
    prevCrateData: { rack: { filledBottles: null } },
    customReq: {},
    koffieItems: {},
    prevkoffieItems: {},
    dataToSent: {},
    emitter: { emit: (...args) => events.push(args) },
  };
  const atob = (value) => Buffer.from(value, 'base64').toString('binary');
  const window = {
    isLoggedIn: false,
    rack1Visible: true,
    location: { href: 'https://example.test/' },
    atob,
  };
  const document = {
    querySelector(selector) {
      if (!elements[selector]) {
        const active = new Set(['active']);
        elements[selector] = {
          textContent: '',
          classList: {
            add: (name) => active.add(name),
            remove: (name) => active.delete(name),
            contains: (name) => active.has(name),
          },
        };
      }
      return elements[selector];
    },
  };
  const context = {
    window,
    document,
    localStorage: { getItem: () => 'guest-id' },
    TextEncoder,
    atob,
    btoa: (value) => Buffer.from(value, 'binary').toString('base64'),
    console: { error: (...args) => errors.push(args) },
    setTimeout: () => 1,
    clearTimeout: () => {},
  };
  const api = loadModule('src/objects/api.js', {
    axios: {
      post: async (url, body) => {
        requests.push({ url, body });
        if (requestError) throw requestError;
        return { data: Buffer.from('{}').toString('base64') };
      },
    },
    './global': { Global },
    './crate-quantities': loadModule('src/objects/crate-quantities.js', {}, context),
    uuidv4: { uuid: () => 'image-id' },
  }, context);
  const Register = loadModule('src/objects/Register.js', {
    './api': api,
    './event-emitter': {},
    './global': { Global },
    './scale_factor': {},
  }, { ...context, Phaser: { GameObjects: { Group: class {} } } }).default;
  const register = Object.create(Register.prototype);
  Object.assign(register, {
    username: 'José',
    email: 'test@example.test',
    mobile: '123',
    comments: '',
    vat: '',
    address: 'Straße',
  });
  return { register, requests, events, errors, elements, Global };
}

async function run() {
  const valid = createScenario();
  await valid.register.onDataSent();
  assert.strictEqual(valid.requests.length, 1);
  const payload = JSON.parse(
    Buffer.from(valid.requests[0].body.data, 'base64').toString('utf8')
  );
  assert.strictEqual(payload.name, 'José');
  assert.strictEqual(payload.address, 'Straße');
  assert.strictEqual(payload.drinks['Café - 25CL'], 6);
  assert(valid.events.some(([name]) => name === 'score:show'));

  const quantities = createScenario();
  quantities.Global.jsonData.push(
    { bottle_key: 'p', name: 'Perrier', volume: '20CL', crate_category: 24, total_bottles: 28 },
    { bottle_key: 'old', name: 'Old', volume: '25CL', crate_category: 24, total_bottles: 20 },
    { bottle_key: 'zero', name: 'Zero', volume: '', crate_category: 24, total_bottles: 0 }
  );
  quantities.Global.crateData = {
    rack1_left_1: { isBig: true, filledBottles: ['p', 'p'] },
    rack1_right_1: { isBig: true, filledBottles: ['p', 'p'] },
    rack1_left_2: { isBig: true, filledBottles: ['p', 'test'] },
    rack1_right_2: { isBig: true, filledBottles: ['p', 'test'] },
    rack1_left_3: { isBig: true, filledBottles: ['zero', 'zero'] },
    rack1_right_3: { isBig: true, filledBottles: ['zero', 'zero'] },
  };
  quantities.Global.prevCrateData = {
    rack1_left_1: { isBig: true, filledBottles: ['old', 'old'] },
    rack1_right_1: { isBig: true, filledBottles: ['old', 'old'] },
  };
  await quantities.register.onDataSent();
  const quantityPayload = JSON.parse(
    Buffer.from(quantities.requests[0].body.data, 'base64').toString('utf8')
  );
  assert.strictEqual(quantityPayload.drinks['Perrier - 20CL'], 40);
  assert.strictEqual(quantityPayload.drinks['Café - 25CL'], 12);
  assert.strictEqual(quantityPayload.drinks['Zero - '], 0);
  assert.strictEqual(quantityPayload.prevdrinks['Old - 25CL'], 20);

  const invalid = createScenario();
  invalid.register.username = BigInt(1);
  await invalid.register.onDataSent();
  assert.strictEqual(invalid.requests.length, 0);
  assert.strictEqual(invalid.events.length, 0);
  assert.strictEqual(invalid.errors.length, 1);
  assert.strictEqual(
    invalid.elements['.gameError'].textContent,
    'Er is iets misgegaan'
  );
  assert(invalid.elements['.gameError'].classList.contains('active'));
  assert.strictEqual(invalid.Global.registered, undefined);

  const rejected = createScenario({ response: { status: 400 } });
  await rejected.register.onDataSent();
  assert.strictEqual(rejected.requests.length, 1);
  assert.strictEqual(rejected.events.length, 0);
  assert.strictEqual(rejected.errors.length, 1);
  assert.strictEqual(rejected.Global.registered, undefined);
  assert.strictEqual(rejected.elements['.gameError'].textContent, 'Er is iets misgegaan');
  assert(rejected.elements['.gameError'].classList.contains('active'));

  const serverError = { response: { status: 500 } };
  const failed = createScenario(serverError);
  await assert.rejects(failed.register.onDataSent(), (error) => error === serverError);
  assert.strictEqual(failed.elements['.gameError'], undefined);
  assert.strictEqual(failed.events.length, 0);
  console.log('Email payload tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

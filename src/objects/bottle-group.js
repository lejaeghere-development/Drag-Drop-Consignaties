import { Global } from './global';

// The generic sheet has one picture per type and crate size: glass6/glass24,
// PET6/PET24, can6/can24 (frame names end in 0000). A 6-bottle product shows
// the 6-pack picture; every other count (12, 20, 24, 28 …) shows the 24 row.
function genericSize(item) {
  return item && Number(item.total_bottles) === 6 ? 6 : 24;
}

function genericFrame(type, item) {
  return `${type}${genericSize(item)}0000`;
}

// Phaser texture manager, registered by the Loader scene once all bottle
// images are loaded. Without it (e.g. in Node tests) only the generic
// pictures are used.
let textureManager = null;

function registerBottleTextures(textures) {
  textureManager = textures;
}

// Once cropped to the bottle itself, every drink is narrower than this
// (cans and milk bricks are ~0.4). Wider content, such as the coffee bags,
// doesn't fit the bottle layout and keeps the generic picture.
const MAX_BOTTLE_ASPECT = 0.5;

// Pixels at least this opaque count as bottle; soft drop shadows and
// reflections in the product photos are fainter and are ignored.
const OPAQUE_ALPHA = 128;

// Share of the horizontal cell a bottle may use, leaving a small gap.
const CELL_FILL = 0.9;

// The single images are 189x625 canvases with the product scaled to the full
// width and centred vertically, so short bottles get large empty margins.
// Some also contain extras next to the bottle (a "200 ml" badge, a shadow).
// Returns the bottle's own rectangle: the columns that are at least half as
// tall as the tallest one (contiguous around it), then their vertical extent.
function findBottleBounds(image) {
  const width = image.width;
  const height = image.height;
  const full = { x: 0, y: 0, width, height };
  let data;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    data = ctx.getImageData(0, 0, width, height).data;
  } catch (error) {
    console.warn('Could not read bottle image pixels:', error);
    return full;
  }
  const isOpaque = (x, y) => data[(y * width + x) * 4 + 3] >= OPAQUE_ALPHA;

  const counts = new Array(width).fill(0);
  let tallest = 0;
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (isOpaque(x, y)) counts[x]++;
    }
    if (counts[x] > counts[tallest]) tallest = x;
  }
  if (!counts[tallest]) return full;

  const minCount = counts[tallest] / 2;
  let left = tallest;
  let right = tallest;
  while (left > 0 && counts[left - 1] >= minCount) left--;
  while (right < width - 1 && counts[right + 1] >= minCount) right++;

  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = left; x <= right; x++) {
      if (isOpaque(x, y)) {
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        break;
      }
    }
  }
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

// Draws the bottle rectangle as large as fits in maxWidth x maxHeight,
// horizontally centred on centerX and standing on bottomY.
function drawBottle(ctx, image, bounds, centerX, bottomY, maxWidth, maxHeight) {
  const aspect = bounds.width / bounds.height;
  let drawHeight = maxHeight;
  let drawWidth = drawHeight * aspect;
  if (drawWidth > maxWidth) {
    drawWidth = maxWidth;
    drawHeight = drawWidth / aspect;
  }
  ctx.drawImage(
    image,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    centerX - drawWidth / 2,
    bottomY - drawHeight,
    drawWidth,
    drawHeight
  );
}

// Builds `<bottle_key>_group` from the product's own single image, using the
// same size and layout as the generic frame it replaces (2x3 for a 6-pack,
// one row of 6 for the 24 sheet), so crate positioning code stays unchanged.
// Every bottle is cropped to its own outline and scaled to the same height,
// so drinks line up in a mixed crate. Textures are created on first use and
// reused afterwards.
function getProductGroupTexture(bottle, frameName) {
  if (!textureManager) return null;

  const groupKey = `${bottle.bottle_key}_group`;
  if (textureManager.exists(groupKey)) return { texture: groupKey };

  const singleKey = `${bottle.bottle_key}_single`;
  const genericFrameObj = textureManager.getFrame('generic', frameName);
  if (!textureManager.exists(singleKey) || !genericFrameObj) return null;

  const image = textureManager.get(singleKey).getSourceImage();
  if (!image || !image.width || !image.height) return null;
  const bounds = findBottleBounds(image);
  if (bounds.width / bounds.height > MAX_BOTTLE_ASPECT) return null;

  const width = genericFrameObj.width;
  const height = genericFrameObj.height;
  const canvas = textureManager.createCanvas(groupKey, width, height);
  if (!canvas) return null;
  const ctx = canvas.getContext();

  if (genericSize(bottle) === 6) {
    // 2 columns x 3 rows seen from the front: back row highest, drawn first
    // so the rows in front overlap it.
    const columnWidth = width / 2;
    const rowStep = height * 0.16;
    const bottleHeight = height - 2 * rowStep;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        drawBottle(
          ctx,
          image,
          bounds,
          (col + 0.5) * columnWidth,
          row * rowStep + bottleHeight,
          columnWidth * CELL_FILL,
          bottleHeight
        );
      }
    }
  } else {
    // One row of 6, bottom aligned.
    const cellWidth = width / 6;
    for (let i = 0; i < 6; i++) {
      drawBottle(
        ctx,
        image,
        bounds,
        (i + 0.5) * cellWidth,
        height,
        cellWidth * CELL_FILL,
        height
      );
    }
  }

  canvas.refresh();
  return { texture: groupKey };
}

// Glass bottles sold per 6 come in a returnable plastic crate, but the atlas
// only has a cardboard 6-box. Build a plastic 6-crate from the 12-crate: its
// left and right halves joined, at the exact size of the 6-box frame, so the
// crate's position and scale code stays unchanged. The texture gets a frame
// with the cardboard frame's name (`crate_6_<part>0000`) because Rack.js
// reads the frame name to recognise half-width crates.
function getPlasticCrate6Texture(part) {
  const key = `crate_6_plastic_${part}`;
  const frameName = `crate_6_${part}0000`;
  if (textureManager.exists(key)) return { texture: key, frame: frameName };

  const target = textureManager.getFrame('items', frameName);
  const source = textureManager.getFrame('items', `crate_12_${part}0000`);
  if (!target || !source) return null;

  const width = target.width;
  const height = target.height;
  const canvas = textureManager.createCanvas(key, width, height);
  if (!canvas) return null;
  const ctx = canvas.getContext();
  const image = source.source.image;
  const leftWidth = Math.floor(width / 2);
  const rightWidth = width - leftWidth;
  ctx.drawImage(
    image,
    source.cutX,
    source.cutY,
    leftWidth,
    source.cutHeight,
    0,
    0,
    leftWidth,
    height
  );
  ctx.drawImage(
    image,
    source.cutX + source.cutWidth - rightWidth,
    source.cutY,
    rightWidth,
    source.cutHeight,
    leftWidth,
    0,
    rightWidth,
    height
  );
  canvas.refresh();
  canvas.add(frameName, 0, 0, 0, width, height);
  return { texture: key, frame: frameName };
}

// Texture for the back or front of a 6-bottle crate holding `bottleKey`:
// the plastic crate for glass bottles, otherwise the cardboard box.
function getCrate6Texture(part, bottleKey) {
  const cardboard = { texture: 'items', frame: `crate_6_${part}0000` };
  if (!textureManager || !bottleKey) return cardboard;

  const key = bottleKey.replace(/_(single|group)$/, '');
  const bottle = Global.jsonData.find((item) => item.bottle_key === key);
  if (
    !bottle ||
    bottle.generic_type !== 'glass' ||
    Number(bottle.total_bottles) !== 6
  ) {
    return cardboard;
  }
  return getPlasticCrate6Texture(part) || cardboard;
}

function getBottleGroupTexture(bottleKey) {
  const key = bottleKey.replace(/_(single|group)$/, '');
  const bottle = Global.jsonData.find((item) => item.bottle_key === key);
  const custom = Global.customBottles.find((item) => item.bottle_key === key);

  if (!bottle && (custom || key.indexOf('dummy') === 0)) {
    return { texture: 'generic', frame: genericFrame('glass', custom) };
  }

  if (
    bottle &&
    ['glass', 'PET', 'can', 'brick'].includes(bottle.generic_type)
  ) {
    const frame = genericFrame(bottle.generic_type, bottle);
    return (
      getProductGroupTexture(bottle, frame) || { texture: 'generic', frame }
    );
  }

  console.warn('Missing generic bottle type for:', key);
  return { texture: 'dummy_group' };
}

// Saved layouts may hold keys from the previous catalog; map them to the current ones.
function resolveBottleKey(key) {
  if (Global.jsonData.some((item) => item.bottle_key === key)) {
    return key;
  }
  const migrated = Global.jsonData.find((item) => item.bottle_key_old === key);
  return migrated ? migrated.bottle_key : key;
}

export {
  getBottleGroupTexture,
  getCrate6Texture,
  genericFrame,
  registerBottleTextures,
  resolveBottleKey,
};

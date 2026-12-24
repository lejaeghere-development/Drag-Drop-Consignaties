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

// Single product images are tall bottles/cans (189x625). Wider images, such as
// coffee bags, don't fit the bottle layout and keep the generic picture.
const MAX_BOTTLE_ASPECT = 0.5;

// Builds `<bottle_key>_group` from the product's own single image, using the
// same size and layout as the generic frame it replaces (2x3 for a 6-pack,
// one row of 6 for the 24 sheet), so crate positioning code stays unchanged.
// Textures are created on first use and reused afterwards.
function getProductGroupTexture(bottle, frameName) {
  if (!textureManager) return null;

  const groupKey = `${bottle.bottle_key}_group`;
  if (textureManager.exists(groupKey)) return { texture: groupKey };

  const singleKey = `${bottle.bottle_key}_single`;
  const genericFrameObj = textureManager.getFrame('generic', frameName);
  if (!textureManager.exists(singleKey) || !genericFrameObj) return null;

  const image = textureManager.get(singleKey).getSourceImage();
  if (!image || !image.width || !image.height) return null;
  const aspect = image.width / image.height;
  if (aspect > MAX_BOTTLE_ASPECT) return null;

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
    let bottleHeight = height - 2 * rowStep;
    let bottleWidth = bottleHeight * aspect;
    if (bottleWidth > columnWidth) {
      bottleWidth = columnWidth;
      bottleHeight = bottleWidth / aspect;
    }
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        ctx.drawImage(
          image,
          col * columnWidth + (columnWidth - bottleWidth) / 2,
          row * rowStep + (height - 2 * rowStep - bottleHeight),
          bottleWidth,
          bottleHeight
        );
      }
    }
  } else {
    // One row of 6, bottom aligned.
    const cellWidth = width / 6;
    let bottleHeight = height;
    let bottleWidth = bottleHeight * aspect;
    if (bottleWidth > cellWidth) {
      bottleWidth = cellWidth;
      bottleHeight = bottleWidth / aspect;
    }
    for (let i = 0; i < 6; i++) {
      ctx.drawImage(
        image,
        i * cellWidth + (cellWidth - bottleWidth) / 2,
        height - bottleHeight,
        bottleWidth,
        bottleHeight
      );
    }
  }

  canvas.refresh();
  return { texture: groupKey };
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
  genericFrame,
  registerBottleTextures,
  resolveBottleKey,
};

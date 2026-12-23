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
    return {
      texture: 'generic',
      frame: genericFrame(bottle.generic_type, bottle),
    };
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

export { getBottleGroupTexture, genericFrame, resolveBottleKey };

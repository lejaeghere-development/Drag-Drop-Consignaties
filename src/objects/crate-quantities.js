function getCrateQuantities(items, catalog) {
  const counts = new Map();
  items.forEach((item) => {
    const key = item.replace(/_group$/, '');
    counts.set(key, (counts.get(key) || 0) + 6);
  });

  if (counts.size === 1) {
    const key = counts.keys().next().value;
    const bottle = catalog.find((item) => item.bottle_key === key);
    if (bottle) {
      if (
        !Number.isInteger(bottle.crate_category) ||
        !Number.isInteger(bottle.total_bottles) ||
        bottle.total_bottles < 0
      ) {
        console.warn('Invalid crate quantity data for:', key);
      } else if (items.length * 6 === bottle.crate_category) {
        counts.set(key, bottle.total_bottles);
      }
    }
  }

  return Array.from(counts, ([key, quantity]) => ({ key, quantity }));
}

function getRackCrateQuantities(crateData, catalog) {
  const counts = [];
  const visited = new Set();
  Object.keys(crateData).forEach((key) => {
    if (visited.has(key)) return;
    const crate = crateData[key];
    if (!crate.filledBottles || !crate.filledBottles.length) return;

    let items = crate.filledBottles;
    const match = key.match(/^(.*)_(left|right)_(\d+)$/);
    if (crate.isBig && match) {
      const otherKey = `${match[1]}_${match[2] === 'left' ? 'right' : 'left'}_${match[3]}`;
      const other = crateData[otherKey];
      if (other && other.isBig && Array.isArray(other.filledBottles)) {
        items = items.concat(other.filledBottles);
        visited.add(otherKey);
      } else {
        console.warn('Missing paired crate data for:', key);
      }
    }
    visited.add(key);
    counts.push(...getCrateQuantities(items, catalog));
  });
  return counts;
}

export { getCrateQuantities, getRackCrateQuantities };

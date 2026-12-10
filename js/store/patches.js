/** Compact reversible patches for the small, JSON-compatible application state tree. */
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
export function createPatches(before, after, path = [], output = []) {
  if (Object.is(before, after)) return output;
  if (isObject(before) && isObject(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const key of keys) {
      const hasBefore = Object.hasOwn(before, key), hasAfter = Object.hasOwn(after, key);
      if (!hasAfter) output.push({ op: "remove", path: [...path, key], before: structuredClone(before[key]) });
      else if (!hasBefore) output.push({ op: "add", path: [...path, key], after: structuredClone(after[key]) });
      else createPatches(before[key], after[key], [...path, key], output);
    }
  } else output.push({ op: "replace", path, before: structuredClone(before), after: structuredClone(after) });
  return output;
}

export function applyPatches(source, patches, direction = "forward") {
  const result = structuredClone(source);
  const list = direction === "forward" ? patches : [...patches].reverse();
  for (const patch of list) {
    let parent = result;
    for (let i = 0; i < patch.path.length - 1; i++) parent = parent[patch.path[i]];
    const key = patch.path.at(-1);
    if (patch.op === "remove") {
      if (direction === "forward") delete parent[key];
      else parent[key] = structuredClone(patch.before);
    } else if (patch.op === "add") {
      if (direction === "forward") parent[key] = structuredClone(patch.after);
      else delete parent[key];
    } else parent[key] = structuredClone(direction === "forward" ? patch.after : patch.before);
  }
  return result;
}

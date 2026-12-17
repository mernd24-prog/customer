import { getCategoryKey, getCategoryLabel } from "./categoryUtils";

const referenceKey = (value) =>
  value && typeof value === "object"
    ? value.categoryKey || value._id || value.id || value.slug || ""
    : value || "";

// Navigation can supply a nested tree or a flat list with parent references.
export function buildHomeCategoryGroups(categories = [], maxGroups = 4) {
  const nodes = new Map();
  const aliases = new Map();
  const visited = new WeakSet();

  const visit = (items, inheritedParent = "") => {
    for (const category of Array.isArray(items) ? items : []) {
      if (!category || typeof category !== "object" || visited.has(category)) continue;
      visited.add(category);

      const key = String(category.routeKey || getCategoryKey(category));
      if (!key) continue;
      const parent = referenceKey(
        category.parentKey || category.parentId || category.parent || inheritedParent,
      );
      nodes.set(key, {
        ...nodes.get(key),
        ...category,
        routeKey: key,
        displayName: category.displayName || getCategoryLabel(category),
        parentReference: String(parent),
        children: [],
      });
      [key, category.categoryKey, category.key, category.slug, category.id, category._id]
        .filter(Boolean)
        .forEach((alias) => aliases.set(String(alias), key));

      visit(category.children, key);
      visit(category.subCategories, key);
      visit(category.subs, key);
    }
  };

  visit(categories);

  for (const node of nodes.values()) {
    const parent = nodes.get(aliases.get(node.parentReference));
    if (parent && parent !== node) parent.children.push(node);
  }

  const isVisible = (node) =>
    node.active !== false &&
    !["pending", "rejected"].includes(node.approvalStatus) &&
    Boolean(node.displayName);
  const byOrder = (a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0);

  return [...nodes.values()]
    .filter((node) => !node.parentReference && isVisible(node) && node.isDashboardVisible !== false)
    .sort(byOrder)
    .map((node) => ({
      ...node,
      children: node.children.filter(isVisible).sort(byOrder),
    }))
    .filter((node) => node.children.length > 0)
    .slice(0, maxGroups);
}

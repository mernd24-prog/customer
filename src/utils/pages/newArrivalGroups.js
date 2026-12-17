// Build collection headings and destinations from catalog data, never product keywords.
export function buildNewArrivalGroups(products = [], categories = [], maxGroups = 3) {
  const categoryLookup = new Map();
  const visited = new WeakSet();
  const visit = (nodes) => {
    for (const node of Array.isArray(nodes) ? nodes : []) {
      if (!node || typeof node !== "object" || visited.has(node)) continue;
      visited.add(node);
      const title = node.displayName || node.title || node.name || node.label;
      const key = node.routeKey || node.categoryKey || node.key || node.slug || node._id || node.id;
      if (title && key) {
        for (const alias of [key, node._id, node.id, node.categoryKey, node.slug, title]) {
          if (alias) categoryLookup.set(String(alias).toLowerCase(), { title, key });
        }
      }
      visit(node.children);
      visit(node.subCategories);
      visit(node.subs);
    }
  };
  visit(categories);

  const groups = new Map();
  const seenProducts = new Set();
  for (const product of products) {
    if (!product || typeof product !== "object") continue;
    const id = product._id || product.id || product.productId;
    if (id && seenProducts.has(String(id))) continue;
    if (id) seenProducts.add(String(id));
    const ref = product.categoryRef || {};
    const category = product.category;
    const references = [product.categoryId, product.categoryKey, ref.key, ref.id,
      category?._id, category?.id, category?.categoryKey,
      typeof category === "string" ? category : "", product.categoryName];
    const resolved = references.filter(Boolean).map((value) => categoryLookup.get(String(value).toLowerCase())).find(Boolean);
    const title = resolved?.title || product.categoryName || ref.name || category?.title || category?.name || category?.label;
    const key = resolved?.key || product.categoryKey || ref.key || product.categoryId || category?._id || category?.id || title;
    if (!title || !key) continue;
    const groupKey = String(key).toLowerCase();
    if (!groups.has(groupKey)) {
      groups.set(groupKey, {
        key: groupKey,
        title,
        href: `/products?category=${encodeURIComponent(key)}&sort=newest`,
        items: [],
      });
    }
    const group = groups.get(groupKey);
    if (group.items.length < 2) group.items.push(product);
  }
  return [...groups.values()].slice(0, maxGroups);
}

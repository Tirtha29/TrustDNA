import productService from './product.service.js';
import { groupBy } from '../utils/csvUtils.js';

/**
 * category.service.js
 * ---------------------------------------------------------------------
 * The ML pipeline does not ship a categories.csv - categories are
 * derived on the fly from whatever "category" / "sub_category" columns
 * exist on the product dataset. If those column names ever change,
 * CATEGORY_COLUMN / SUBCATEGORY_COLUMN are the only things to update.
 * ---------------------------------------------------------------------
 */

const CATEGORY_COLUMN = 'category';
const SUBCATEGORY_COLUMN = 'sub_category';

async function getAllCategories() {
  const products = await productService.getAssembledProducts();

  if (products.length === 0 || !(CATEGORY_COLUMN in products[0])) {
    return [];
  }

  const byCategory = groupBy(products, CATEGORY_COLUMN);

  const categories = Array.from(byCategory.entries()).map(([category, rows]) => {
    const hasSubCategory = SUBCATEGORY_COLUMN in rows[0];
    const subCategories = hasSubCategory
      ? Array.from(groupBy(rows, SUBCATEGORY_COLUMN).entries()).map(
          ([subCategory, subRows]) => ({
            name: subCategory,
            productCount: subRows.length,
          })
        )
      : [];

    return {
      name: category,
      slug: slugify(category),
      productCount: rows.length,
      subCategories,
    };
  });

  categories.sort((a, b) => b.productCount - a.productCount);
  return categories;
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export default {
  getAllCategories,
};

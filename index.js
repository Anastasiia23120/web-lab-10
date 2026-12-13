const API_BASE = "https://dummyjson.com/products";

const categoriesListEl = document.getElementById("categoriesList");
const categoriesCountEl = document.getElementById("categoriesCount");
const productsGridEl = document.getElementById("productsGrid");
const productsCountBadgeEl = document.getElementById("productsCountBadge");
const currentViewTitleEl = document.getElementById("currentViewTitle");
const currentViewMetaEl = document.getElementById("currentViewMeta");
const feedbackBoxEl = document.getElementById("feedbackBox");
const seeAllBtnEl = document.getElementById("seeAllBtn");
const statusDotEl = document.getElementById("statusDot");
const statusTextEl = document.getElementById("statusText");

const productModalEl = document.getElementById("productModal");
const closeModalBtnEl = document.getElementById("closeModalBtn");
const modalBodyEl = document.getElementById("modalBody");

let activeCategory = null; // null означає режим "See all"

function setStatus(state, message) {
  statusDotEl.className = `status-dot is-${state}`;
  statusTextEl.textContent = message;
}

function showError(message) {
  feedbackBoxEl.textContent = message;
  feedbackBoxEl.className = "feedback-box error";
}

function clearError() {
  feedbackBoxEl.textContent = "";
  feedbackBoxEl.className = "feedback-box";
}

function formatCategoryLabel(category) {
  if (typeof category === "string") {
    return category.replace(/-/g, " ");
  }
  if (category && typeof category === "object") {
    return category.name || category.slug || "category";
  }
  return "category";
}

function getCategorySlug(category) {
  if (typeof category === "string") return category;
  if (category && typeof category === "object") {
    return category.slug || category.name || "";
  }
  return "";
}

async function fetchProducts(categorySlug = null) {
  setStatus("loading", "Завантаження товарів...");
  clearError();

  try {
    const endpoint = categorySlug
      ? `${API_BASE}/category/${encodeURIComponent(categorySlug)}?limit=0`
      : `${API_BASE}?limit=0`;

    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`Помилка HTTP: ${response.status}`);
    }

    const data = await response.json();
    const products = Array.isArray(data.products) ? data.products : [];

    console.log("Fetched products:", products);
    renderProducts(products, categorySlug);
    setStatus("ready", "Дані актуальні");
    return products;
  } catch (error) {
    console.error("Помилка під час fetchProducts():", error);
    showError(
      "Не вдалося завантажити товари з сервісу DummyJSON. Перевірте з'єднання.",
    );
    productsGridEl.innerHTML = "";
    productsCountBadgeEl.textContent = "0 товарів";
    setStatus("error", "Помилка запиту");
    return [];
  }
}

async function fetchProductById(id) {
  if (!id) return null;

  setStatus("loading", `Завантаження товару #${id}...`);
  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(id)}`);
    if (!response.ok) {
      throw new Error(`Товар #${id} не знайдено (статус ${response.status})`);
    }

    const product = await response.json();
    console.log("Fetched product by id:", product);
    setStatus("ready", "Дані актуальні");
    return product;
  } catch (error) {
    console.error("Помилка під час fetchProductById():", error);
    setStatus("error", "Помилка деталей товару");
    return null;
  }
}

async function fetchCategories() {
  setStatus("loading", "Завантаження категорій...");
  try {
    const response = await fetch(`${API_BASE}/categories`);
    if (!response.ok) {
      throw new Error(`Помилка HTTP: ${response.status}`);
    }

    const categories = await response.json();
    console.log("Fetched categories:", categories);
    renderCategories(Array.isArray(categories) ? categories : []);
    setStatus("ready", "Дані актуальні");
    return categories;
  } catch (error) {
    console.error("Помилка під час fetchCategories():", error);
    categoriesListEl.innerHTML = `<li class="muted-item">Не вдалося завантажити категорії</li>`;
    setStatus("error", "Помилка категорій");
    return [];
  }
}

function renderCategories(categories) {
  categoriesCountEl.textContent = String(categories.length);

  if (categories.length === 0) {
    categoriesListEl.innerHTML = `<li class="muted-item">Категорій не знайдено</li>`;
    return;
  }

  categoriesListEl.innerHTML = categories
    .map((cat) => {
      const slug = getCategorySlug(cat);
      const label = formatCategoryLabel(cat);
      const isActive = activeCategory === slug;
      return `
        <li>
          <button
            type="button"
            class="category-btn ${isActive ? "is-active" : ""}"
            data-category="${slug.replace(/"/g, "&quot;")}"
          >
            ${label}
          </button>
        </li>
      `;
    })
    .join("");

  categoriesListEl.querySelectorAll(".category-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const selectedSlug = btn.getAttribute("data-category");
      activeCategory = selectedSlug;
      updateActiveControls();
      await fetchProducts(selectedSlug);
    });
  });
}

function renderProducts(products, categorySlug) {
  productsCountBadgeEl.textContent = `${products.length} товарів`;

  if (categorySlug) {
    currentViewTitleEl.textContent = formatCategoryLabel(categorySlug);
    currentViewMetaEl.textContent = `Категорія: ${categorySlug}`;
  } else {
    currentViewTitleEl.textContent = "All products";
    currentViewMetaEl.textContent = "Усі доступні товари з каталогу";
  }

  if (products.length === 0) {
    productsGridEl.innerHTML = `<p class="muted-item">У цій категорії товарів немає.</p>`;
    return;
  }

  productsGridEl.innerHTML = products
    .map((product) => {
      const thumbUrl =
        product.thumbnail || (product.images && product.images[0]) || "";
      return `
        <article class="product-card" data-product-id="${product.id}" title="Натисніть, щоб переглянути деталі">
          <div class="product-thumb">
            <span class="product-cat-pill">${formatCategoryLabel(product.category || "")}</span>
            ${thumbUrl ? `<img src="${thumbUrl}" alt="${product.title}" loading="lazy" />` : ""}
          </div>
          <div class="product-body">
            <h3 class="product-title">${product.title}</h3>
            <p class="product-desc">${product.description || ""}</p>
            <div class="product-footer">
              <span class="product-price">$${Number(product.price).toFixed(2)}</span>
              <span class="product-rating">★ ${product.rating ?? "—"}</span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  productsGridEl.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("click", async () => {
      const id = card.getAttribute("data-product-id");
      const details = await fetchProductById(id);
      if (details) {
        openProductModal(details);
      }
    });
  });
}

function updateActiveControls() {
  seeAllBtnEl.classList.toggle("is-active", activeCategory === null);

  categoriesListEl.querySelectorAll(".category-btn").forEach((btn) => {
    const slug = btn.getAttribute("data-category");
    btn.classList.toggle("is-active", slug === activeCategory);
  });
}

function openProductModal(product) {
  const imgSrc =
    product.thumbnail || (product.images && product.images[0]) || "";
  modalBodyEl.innerHTML = `
    ${
      imgSrc
        ? `<div class="modal-img-wrap"><img src="${imgSrc}" alt="${product.title}" /></div>`
        : ""
    }
    <span class="badge">${formatCategoryLabel(product.category || "")}</span>
    <h3 id="modalTitle" style="margin: 6px 0 8px; font-size: 20px;">${product.title}</h3>
    <p style="margin: 0; font-size: 14px; color: #475569;">${product.description || ""}</p>
    <div class="modal-meta-grid">
      <div><strong>Ціна:</strong> $${Number(product.price).toFixed(2)}</div>
      <div><strong>Рейтинг:</strong> ★ ${product.rating ?? "—"}</div>
      <div><strong>Бренд:</strong> ${product.brand || "Не вказано"}</div>
      <div><strong>Наявність:</strong> ${product.stock ?? "—"} шт.</div>
      <div><strong>Статус:</strong> ${product.availabilityStatus || "В наявності"}</div>
      <div><strong>ID товару:</strong> #${product.id}</div>
    </div>
  `;
  productModalEl.hidden = false;
}

function closeProductModal() {
  productModalEl.hidden = true;
  modalBodyEl.innerHTML = "";
}

seeAllBtnEl.addEventListener("click", async () => {
  activeCategory = null;
  updateActiveControls();
  await fetchProducts(null);
});

closeModalBtnEl.addEventListener("click", closeProductModal);

productModalEl.addEventListener("click", (event) => {
  if (event.target === productModalEl) {
    closeProductModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !productModalEl.hidden) {
    closeProductModal();
  }
});

async function initApp() {
  updateActiveControls();
  await Promise.all([fetchCategories(), fetchProducts(null)]);
}

initApp();

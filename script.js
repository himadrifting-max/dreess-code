// ======================================================
// DREESS CODE — MAIN JAVASCRIPT
// ======================================================

// ------------------------------------------------------
// 1. SETTINGS
// ------------------------------------------------------

// Local testing address. Replaced with the live address at deployment
// (either "/api/products/" if Django serves this site, or the https:// API address).
const API_URL = "https://dreess-code.onrender.com/api/products/";
const WHATSAPP_NUMBER = "919875496874";

const REVIEW_ROTATE_MS = 6000;     // time each review stays on screen
const PRODUCTS_PER_PAGE = 24;      // cards shown before the "Show more" button
const MAX_CART_ITEMS = 20;         // different pieces allowed in one enquiry
const MAX_QTY = 10;                // quantity allowed per piece
const CART_STORAGE_KEY = "dreesscode-cart";

// Used to turn relative links from the API (e.g. "/media/dress.jpg") into full ones
const API_BASE = new URL(API_URL, window.location.href);

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// ------------------------------------------------------
// 2. CUSTOMER REVIEWS
// ------------------------------------------------------

const REVIEWS = [
    {
        text: "Ki darun esechhe dress ta, vision khusi ❤️❤️❤️❤️ Thank you 😊"
    },
    {
        text: "I really liked the dress..the fitting, the fabric quality, everything was excellent... Thank you 🥰"
    },
    {
        text: "Thanks sonia for this skirt. Metarial darun and comfortable"
    },
    {
        text: "Ei dress duto ami nechi Soonia Majumder Ghosh dir kach theke. Akhon amar western collection manei soonia di. Collection r quality dutoi khub valo.. jara akhono dir collection naoni just nie falo 😍😍😍"
    },
    {
        text: "Ami eta niyechee #sreenika offline exhibition western dress queen Soonia Majumder Ghosh dir theke durdanto quality superb collection kichu bolar bsi eto valo jotpot book karo. Thanks di eto sundar ekta dress debar janya aro nebo pore."
    },
    {
        text: "Seriously it was looking fab. Thankyou di for being my last mint saviour 🫶",
        author: "Nishu Rewani"
    },
    {
        text: "I bought this beautiful pink suit from Dress Code, and I absolutely loved it! ❤️ Today, our kitty party theme was Pink, and this outfit was just perfect for the occasion. The suit was elegant, beautiful, and comfortable. I received so many compliments, and everyone loved the look! 🩷 A big thank you to Soniya for such a lovely outfit and for making my day even more special. Highly recommended! 💕"
    }
];

// ------------------------------------------------------
// 3. PAGE ELEMENTS
// ------------------------------------------------------

const productList = document.getElementById("product-list");
const categoryFilters = document.getElementById("category-filters");
const productCount = document.getElementById("product-count");
const reviewSection = document.getElementById("reviews");
const reviewList = document.getElementById("review-list");

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lb-image");

const siteHeader = document.querySelector("header");
const navToggle = document.querySelector(".nav-toggle");

let products = [];
let activeCategory = "all";

let filtered = [];     // products in the chosen category: [{ product, index }]
let shownCount = 0;    // how many of them are on screen

// ------------------------------------------------------
// 4. SMALL HELPER FUNCTIONS
// ------------------------------------------------------

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Returns the price as a number, or null if it isn't a plain number
function priceValue(price) {
    const text = String(price ?? "").replace(/,/g, "").trim();
    if (text === "") return null;

    const number = Number(text);
    return Number.isFinite(number) ? number : null;
}

// 1299 or "1299.00" -> 1,299   |   1299.5 -> 1,299.50   |   non-numbers are shown as typed
function formatPrice(price) {
    const number = priceValue(price);
    if (number === null) return price;

    return number.toLocaleString("en-IN", {
        minimumFractionDigits: Number.isInteger(number) ? 0 : 2,
        maximumFractionDigits: 2
    });
}

// Makes any image link from the API a full, working address
function getImageURL(image) {
    if (!image) return "";

    try {
        const url = new URL(image, API_BASE);

        // Images served by the same server as the API use the same protocol (http/https)
        if (url.host === API_BASE.host) {
            url.protocol = API_BASE.protocol;
        }

        return url.toString();
    } catch (error) {
        return image;
    }
}

function getSizeDisplay(product) {
    if (product.size) {
        return product.size;
    }

    if (product.size_type === "free") {
        return "FREE SIZE";
    }

    if (
        product.min_size !== null &&
        product.min_size !== undefined &&
        product.max_size !== null &&
        product.max_size !== undefined
    ) {
        return `SIZE: ${product.min_size} - ${product.max_size}`;
    }

    if (product.sizes) {
        return `SIZE: ${product.sizes}`;
    }

    return "";
}

function productKey(product) {
    return String(product.id ?? product.name);
}

// ------------------------------------------------------
// 5. FRIENDLY MESSAGES AND LOADING STATE
// ------------------------------------------------------

function showMessage(message, buttonText = "", buttonAction = null) {
    if (!productList) return;

    // Nothing to page through while a message is showing
    filtered = [];
    shownCount = 0;
    renderLoadMore();

    productList.removeAttribute("aria-busy");
    productList.innerHTML = `
        <div class="catalogue-message">
            <p>${escapeHTML(message)}</p>

            ${
                buttonText
                    ? `<button class="btn btn-outline" id="message-action">
                        ${escapeHTML(buttonText)}
                       </button>`
                    : ""
            }
        </div>
    `;

    const actionButton = document.getElementById("message-action");

    if (actionButton && buttonAction) {
        actionButton.addEventListener("click", buttonAction);
    }
}

// Message plus soft placeholder cards while the collection loads
function showLoading() {
    if (!productList) return;

    filtered = [];
    shownCount = 0;
    renderLoadMore();

    const placeholder = `
        <div class="skeleton-card" aria-hidden="true">
            <div class="skeleton-img"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
        </div>
    `;

    productList.setAttribute("aria-busy", "true");
    productList.innerHTML = `
        <div class="catalogue-message">
            <p>✨ Bringing our latest collection to you...</p>
        </div>
        ${placeholder.repeat(8)}
    `;
}

// ------------------------------------------------------
// 6. MOBILE NAVIGATION
// ------------------------------------------------------

function setNav(isOpen) {
    if (!siteHeader || !navToggle) return;

    siteHeader.classList.toggle("nav-open", isOpen);

    navToggle.setAttribute("aria-expanded", String(isOpen));

    navToggle.setAttribute(
        "aria-label",
        isOpen ? "Close menu" : "Open menu"
    );
}

if (siteHeader && navToggle) {
    navToggle.addEventListener("click", () => {
        const currentlyOpen = siteHeader.classList.contains("nav-open");
        setNav(!currentlyOpen);
    });

    const siteNav = document.getElementById("site-nav");

    if (siteNav) {
        siteNav.addEventListener("click", event => {
            if (event.target.closest("a")) {
                setNav(false);
            }
        });
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            setNav(false);
        }
    });

    document.addEventListener("click", event => {
        if (!siteHeader.contains(event.target)) {
            setNav(false);
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth >= 860) {
            setNav(false);
        }
    });
}

// ------------------------------------------------------
// 7. CATEGORY FILTERS
// ------------------------------------------------------

function normaliseCategory(value) {
    return String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "_");
}

function setupCategoryFilters() {
    if (!categoryFilters) return;

    const buttons = categoryFilters.querySelectorAll(".category-btn");

    buttons.forEach(button => {
        const isActive =
            normaliseCategory(button.dataset.category) === activeCategory;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });

    categoryFilters.addEventListener("click", event => {
        const button = event.target.closest(".category-btn");

        if (!button || !categoryFilters.contains(button)) return;

        const chosen = normaliseCategory(button.dataset.category || "all");

        buttons.forEach(item => {
            const isActive = item === button;
            item.classList.toggle("active", isActive);
            item.setAttribute("aria-pressed", String(isActive));
        });

        if (chosen === activeCategory) return;
        activeCategory = chosen;

        // Fade the grid out, swap the cards, fade back in
        if (!productList || prefersReducedMotion.matches) {
            renderProducts();
            return;
        }

        productList.classList.add("is-switching");

        setTimeout(() => {
            renderProducts();
            productList.classList.remove("is-switching");
        }, 180);
    });
}

function updateProductCount(visibleCount) {
    if (!productCount) return;

    if (products.length === 0) {
        productCount.textContent = "New pieces coming soon.";
        return;
    }

    if (activeCategory === "all") {
        productCount.textContent =
            `${visibleCount} ${visibleCount === 1 ? "piece" : "pieces"}`;
    } else {
        productCount.textContent =
            `Showing ${visibleCount} of ${products.length} pieces`;
    }
}

// ------------------------------------------------------
// 8. CONNECT TO DJANGO
// ------------------------------------------------------

// Link to the next page of results must use the same address as the API itself
function matchApiOrigin(link) {
    const url = new URL(link, API_BASE);
    url.protocol = API_BASE.protocol;
    url.host = API_BASE.host;
    return url.toString();
}

// Reads the whole catalogue. Works whether Django returns a plain list
// or a paginated { results: [...], next: "..." } response.
async function fetchAllProducts() {
    const everything = [];
    let url = API_BASE.toString();
    let pages = 0;

    while (url && pages < 100) {
        const response = await fetch(url, {
            headers: { Accept: "application/json" }
        });

        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }

        const data = await response.json();

        if (Array.isArray(data)) {
            everything.push(...data);
            break;
        }

        if (data && Array.isArray(data.results)) {
            everything.push(...data.results);
            url = data.next ? matchApiOrigin(data.next) : null;
            pages++;
            continue;
        }

        throw new Error("The API did not return a product list.");
    }

    return everything;
}

async function loadProducts() {
    if (!productList) return;

    showLoading();

    try {
        const data = await fetchAllProducts();

        products = data.map(product => ({
            id: product.id,
            name: product.name,
            price: product.price,
            category: product.category,
            categoryDisplay: product.category_display,
            size: product.size,

            // Django: true means available.
            sold: !product.is_available,

            // Each product currently uses one primary image.
            images: product.image
                ? [getImageURL(product.image)]
                : []
        })).filter(product => product.name);

        renderProducts();
        syncCartWithProducts();

    } catch (error) {
        console.error("Django connection error:", error);

        showMessage(
            "We couldn't load the collection just now. Please try again!",
            "Try again ↻",
            loadProducts
        );
    }
}

// ------------------------------------------------------
// 9. DISPLAY PRODUCTS
// ------------------------------------------------------

function cardHTML(product, index) {
    const message = encodeURIComponent(
        `Hi! I'd like to enquire about ${product.name}.`
    );

    const whatsappLink =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;

    const sizeDisplay = getSizeDisplay(product);

    const priceHTML = product.price
        ? `<p class="price">₹${escapeHTML(formatPrice(product.price))}</p>`
        : "";

    const sizeHTML = sizeDisplay
        ? `<div class="sizes">
               <span class="sizes-label">${escapeHTML(sizeDisplay)}</span>
           </div>`
        : "";

    const imageHTML = product.images.length
        ? `<img
                class="main-img"
                src="${escapeHTML(product.images[0])}"
                alt="${escapeHTML(product.name)}"
                width="600"
                height="800"
                data-photo="0"
                loading="lazy"
                decoding="async"
                data-product-index="${index}"
           >`
        : `<div class="product-image-placeholder">
               <span>Photo coming soon ✨</span>
           </div>`;

    const actionHTML = product.sold
        ? `<span class="btn sold-btn" aria-disabled="true">Sold out</span>`
        : `<button
                type="button"
                class="btn add-to-cart"
                data-product-index="${index}"
           >Add to cart</button>
           <a
                class="btn btn-outline"
                href="${whatsappLink}"
                target="_blank"
                rel="noopener noreferrer"
           >Enquire on WhatsApp</a>`;

    return `
        <article
            class="card${product.sold ? " sold" : ""}"
            data-product="${index}"
        >
            <div class="card-media">
                ${product.sold
                    ? '<span class="sold-badge">Sold out</span>'
                    : ""
                }

                ${imageHTML}
            </div>

            <div class="card-body">
                <h3>${escapeHTML(product.name)}</h3>
                ${priceHTML}
                ${sizeHTML}

                <div class="card-action">
                    ${actionHTML}
                </div>
            </div>
        </article>
    `;
}

function renderProducts() {
    if (!productList) return;

    productList.removeAttribute("aria-busy");

    if (products.length === 0) {
        updateProductCount(0);
        showMessage("Our collection is getting ready. Check back soon! 💛");
        return;
    }

    // Preserve original indexes for image/lightbox/cart clicks.
    filtered = products
        .map((product, index) => ({ product, index }))
        .filter(({ product }) =>
            activeCategory === "all" ||
            normaliseCategory(product.category) === activeCategory
        );

    updateProductCount(filtered.length);

    if (filtered.length === 0) {
        showMessage(
            "No products in this category just yet. Please explore All Products. 💛"
        );
        return;
    }

    productList.innerHTML = "";
    shownCount = 0;
    appendProducts();
}

// Adds the next batch of cards (the first batch, or "Show more")
function appendProducts() {
    if (!productList) return;

    const batch = filtered.slice(shownCount, shownCount + PRODUCTS_PER_PAGE);

    productList.insertAdjacentHTML(
        "beforeend",
        batch.map(({ product, index }) => cardHTML(product, index)).join("")
    );

    shownCount += batch.length;

    renderLoadMore();
    setupReveal();
}

// "Show more" button under the grid (keeps pages fast with hundreds of products)
function renderLoadMore() {
    if (!productList) return;

    let wrap = document.getElementById("load-more");

    if (!wrap) {
        wrap = document.createElement("div");
        wrap.id = "load-more";
        wrap.className = "load-more";
        productList.insertAdjacentElement("afterend", wrap);
    }

    const remaining = filtered.length - shownCount;

    wrap.innerHTML = remaining > 0
        ? `<button class="btn btn-outline" type="button" id="load-more-btn">
               Show more (${remaining} more)
           </button>`
        : "";
}

document.addEventListener("click", event => {
    if (event.target.closest("#load-more-btn")) {
        appendProducts();
    }
});

// ------------------------------------------------------
// 10. PRODUCT CARD INTERACTIONS
// ------------------------------------------------------

if (productList) {
    productList.addEventListener("click", event => {

        // "Add to cart"
        const addButton = event.target.closest(".add-to-cart");

        if (addButton) {
            addToCart(products[Number(addButton.dataset.productIndex)]);
            return;
        }

        // Click on the photo: open the viewer
        const image = event.target.closest(".main-img");

        if (!image) return;

        const card = image.closest(".card");
        if (!card) return;

        const productIndex = Number(card.dataset.product);
        const product = products[productIndex];

        if (!product || !product.images.length) return;

        openLightbox(product.images, 0);
    });
}

// ------------------------------------------------------
// 11. CART  (collects pieces, then sends ONE WhatsApp enquiry)
// ------------------------------------------------------

// Each cart item: { key, name, price, size, image, qty }
let cart = loadCart();

let cartEl = {};          // cart elements, filled in by createCartUI()
let cartLastFocus = null;
let toastTimer = null;

function loadCart() {
    try {
        const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY));

        return Array.isArray(saved)
            ? saved.filter(item => item && item.key && item.name && item.qty > 0)
            : [];
    } catch (error) {
        return [];
    }
}

function saveCart() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
        // Private browsing can block storage; the cart still works for this visit
    }
}

function cartCount() {
    return cart.reduce((total, item) => total + item.qty, 0);
}

// Total in rupees, or null if any price is not a plain number
function cartTotal() {
    let total = 0;

    for (const item of cart) {
        const value = priceValue(item.price);
        if (value === null) return null;
        total += value * item.qty;
    }

    return total;
}

function addToCart(product) {
    if (!product || product.sold) return;

    const key = productKey(product);
    const existing = cart.find(item => item.key === key);

    if (existing) {
        if (existing.qty >= MAX_QTY) {
            showToast(`You can add up to ${MAX_QTY} of one piece.`);
            return;
        }

        existing.qty += 1;
    } else {
        if (cart.length >= MAX_CART_ITEMS) {
            showToast(`Your cart is full (${MAX_CART_ITEMS} pieces). Please send this enquiry first.`);
            return;
        }

        cart.push({
            key,
            name: product.name,
            price: product.price,
            size: getSizeDisplay(product),
            image: product.images[0] || "",
            qty: 1
        });
    }

    renderCart();
    showToast(`${product.name} added to cart`);
}

function changeQty(key, change) {
    const item = cart.find(entry => entry.key === key);
    if (!item) return;

    item.qty = Math.min(MAX_QTY, item.qty + change);

    if (item.qty < 1) {
        removeFromCart(key);
        return;
    }

    renderCart();
}

function removeFromCart(key) {
    cart = cart.filter(item => item.key !== key);
    renderCart();
}

function clearCart() {
    cart = [];
    renderCart();
}

// After the products load: refresh names/prices and drop anything now sold or deleted
function syncCartWithProducts() {
    if (cart.length === 0) return;

    let removed = 0;

    cart = cart.filter(item => {
        const match = products.find(product => productKey(product) === item.key);

        if (!match || match.sold) {
            removed += 1;
            return false;
        }

        item.name = match.name;
        item.price = match.price;
        item.size = getSizeDisplay(match);
        item.image = match.images[0] || "";
        return true;
    });

    renderCart();

    if (removed > 0) {
        showToast(
            removed === 1
                ? "One piece is no longer available and was removed from your cart."
                : `${removed} pieces are no longer available and were removed from your cart.`
        );
    }
}

// One WhatsApp message listing every piece with its size, price and quantity
function buildCartMessage() {
    const lines = ["Hi! I'd like to enquire about these pieces from Dreess Code:", ""];

    cart.forEach((item, index) => {
        lines.push(`${index + 1}. ${item.name}`);

        const size = String(item.size || "").replace(/^SIZE:\s*/i, "").trim();
        if (size) lines.push(`   Size: ${size}`);

        if (item.price) lines.push(`   Price: ₹${formatPrice(item.price)}`);
        if (item.qty > 1) lines.push(`   Quantity: ${item.qty}`);

        lines.push("");
    });

    const total = cartTotal();

    if (total !== null) {
        lines.push(`Total: ₹${formatPrice(total)}`, "");
    }

    lines.push("Could you please confirm availability? Thank you!");

    return lines.join("\n");
}

function createCartUI() {
    const root = document.createElement("div");
    root.id = "cart-root";

    root.innerHTML = `
        <button type="button" class="cart-fab" id="cart-open" hidden>
            <span>Cart</span>
            <span class="cart-count" id="cart-count">0</span>
        </button>

        <div class="cart-overlay" id="cart-overlay"></div>

        <aside class="cart-drawer" id="cart-drawer" role="dialog"
               aria-modal="true" aria-label="Your cart" aria-hidden="true">
            <div class="cart-head">
                <h2>Your Cart</h2>
                <button type="button" class="cart-close" id="cart-close" aria-label="Close cart">&times;</button>
            </div>

            <div class="cart-items" id="cart-items"></div>

            <div class="cart-foot" id="cart-foot" hidden>
                <div class="cart-total" id="cart-total-row">
                    <span>Total</span>
                    <strong id="cart-total"></strong>
                </div>
                <p class="cart-note">No online payment. We'll confirm everything with you on WhatsApp.</p>
                <a class="btn" id="cart-send" target="_blank" rel="noopener noreferrer">Send enquiry on WhatsApp</a>
                <button type="button" class="cart-clear" id="cart-clear">Clear cart</button>
            </div>
        </aside>

        <div class="cart-toast" id="cart-toast" role="status" aria-live="polite"></div>
    `;

    document.body.appendChild(root);

    cartEl = {
        fab: document.getElementById("cart-open"),
        count: document.getElementById("cart-count"),
        overlay: document.getElementById("cart-overlay"),
        drawer: document.getElementById("cart-drawer"),
        close: document.getElementById("cart-close"),
        items: document.getElementById("cart-items"),
        foot: document.getElementById("cart-foot"),
        totalRow: document.getElementById("cart-total-row"),
        total: document.getElementById("cart-total"),
        send: document.getElementById("cart-send"),
        clear: document.getElementById("cart-clear"),
        toast: document.getElementById("cart-toast")
    };

    cartEl.fab.addEventListener("click", openCart);
    cartEl.close.addEventListener("click", closeCart);
    cartEl.overlay.addEventListener("click", closeCart);
    cartEl.clear.addEventListener("click", clearCart);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && cartEl.drawer.classList.contains("open")) {
            closeCart();
        }
    });

    // Quantity buttons and Remove (one listener for every item)
    cartEl.items.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const row = button.closest(".cart-item");
        if (!row) return;

        const key = row.dataset.key;
        const action = button.dataset.action;

        if (action === "inc") changeQty(key, 1);
        if (action === "dec") changeQty(key, -1);
        if (action === "remove") removeFromCart(key);

        // Keep keyboard focus on the same button after the list redraws
        if (action !== "remove") {
            const again = cartEl.items.querySelector(
                `.cart-item[data-key="${CSS.escape(key)}"] [data-action="${action}"]`
            );
            if (again) again.focus();
        }
    });

    renderCart();
}

function renderCart() {
    if (!cartEl.items) return;

    const count = cartCount();

    cartEl.fab.hidden = count === 0;
    cartEl.count.textContent = count;

    saveCart();

    if (cart.length === 0) {
        cartEl.items.innerHTML = `
            <p class="cart-empty">
                Your cart is empty.<br>
                Add the pieces you love and send us one enquiry on WhatsApp.
            </p>
        `;
        cartEl.foot.hidden = true;
        return;
    }

    cartEl.items.innerHTML = cart.map(item => {
        const size = String(item.size || "").replace(/^SIZE:\s*/i, "").trim();
        const name = escapeHTML(item.name);

        return `
            <div class="cart-item" data-key="${escapeHTML(item.key)}">
                ${
                    item.image
                        ? `<img class="cart-item-img" src="${escapeHTML(item.image)}" alt="" width="64" height="86">`
                        : `<div class="cart-item-img"></div>`
                }
                <div class="cart-item-info">
                    <p class="cart-item-name">${name}</p>
                    ${size ? `<p class="cart-item-meta">Size: ${escapeHTML(size)}</p>` : ""}
                    ${item.price ? `<p class="cart-item-price">₹${escapeHTML(formatPrice(item.price))}</p>` : ""}
                    <div class="cart-qty">
                        <button type="button" data-action="dec" aria-label="Decrease quantity of ${name}">&minus;</button>
                        <span>${item.qty}</span>
                        <button type="button" data-action="inc" aria-label="Increase quantity of ${name}">+</button>
                        <button type="button" class="cart-remove" data-action="remove" aria-label="Remove ${name} from cart">Remove</button>
                    </div>
                </div>
            </div>
        `;
    }).join("");

    const total = cartTotal();

    cartEl.totalRow.hidden = total === null;
    if (total !== null) {
        cartEl.total.textContent = `₹${formatPrice(total)}`;
    }

    cartEl.send.href =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildCartMessage())}`;

    cartEl.foot.hidden = false;
}

function openCart() {
    cartLastFocus = document.activeElement;

    cartEl.drawer.classList.add("open");
    cartEl.overlay.classList.add("open");
    cartEl.drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("cart-open");

    cartEl.close.focus();
}

function closeCart() {
    cartEl.drawer.classList.remove("open");
    cartEl.overlay.classList.remove("open");
    cartEl.drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cart-open");

    if (cartLastFocus && cartLastFocus.focus) {
        cartLastFocus.focus();
    }
}

// Small confirmation message at the bottom of the screen
function showToast(text) {
    if (!cartEl.toast) return;

    cartEl.toast.textContent = text;
    cartEl.toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        cartEl.toast.classList.remove("show");
    }, 2400);
}

// ------------------------------------------------------
// 12. CUSTOMER REVIEW CAROUSEL
// ------------------------------------------------------

function renderReviews() {
    if (!reviewSection || !reviewList || REVIEWS.length === 0) {
        return;
    }

    reviewList.innerHTML = REVIEWS.map(review => {

        const text = typeof review === "string"
            ? review
            : review.text;

        const author = typeof review === "object" && review.author
            ? `<figcaption>${escapeHTML(review.author)}</figcaption>`
            : "";

        return `
            <figure class="review-slide">
                <blockquote>${escapeHTML(text)}</blockquote>
                ${author}
            </figure>
        `;
    }).join("");

    reviewSection.hidden = false;

    const carousel = document.getElementById("review-carousel");
    const controls = document.getElementById("review-controls");
    const previousButton = document.getElementById("review-prev");
    const nextButton = document.getElementById("review-next");
    const dotsBox = document.getElementById("review-dots");
    const pauseButton = document.getElementById("review-pause");

    const slides = [...reviewList.children];

    if (!carousel || slides.length === 0) return;

    let currentSlide = 0;
    let rotationTimer = null;

    // No automatic rotation if the visitor's device asks for less motion
    let paused = prefersReducedMotion.matches;

    // Create one navigation dot for each review.

    if (dotsBox) {
        dotsBox.innerHTML = slides.map((_, index) => `
            <button
                type="button"
                aria-label="Show customer review ${index + 1}"
            ></button>
        `).join("");
    }

    const dots = dotsBox ? [...dotsBox.children] : [];

    function showSlide(index) {
        currentSlide = (index + slides.length) % slides.length;

        slides.forEach((slide, i) => {
            slide.classList.toggle("active", i === currentSlide);

            slide.setAttribute(
                "aria-hidden",
                String(i !== currentSlide)
            );
        });

        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === currentSlide);
            dot.setAttribute("aria-current", i === currentSlide ? "true" : "false");
        });
    }

    function stopRotation() {
        clearInterval(rotationTimer);
        rotationTimer = null;
    }

    function startRotation() {
        stopRotation();

        if (slides.length < 2 || paused || document.hidden) {
            return;
        }

        rotationTimer = setInterval(() => {
            showSlide(currentSlide + 1);
        }, REVIEW_ROTATE_MS);
    }

    function updatePauseButton() {
        if (!pauseButton) return;

        pauseButton.textContent = paused ? "Play" : "Pause";
        pauseButton.setAttribute(
            "aria-label",
            paused ? "Start automatic rotation" : "Pause automatic rotation"
        );
    }

    // Controls

    if (previousButton) {
        previousButton.addEventListener("click", () => {
            showSlide(currentSlide - 1);
            startRotation();
        });
    }

    if (nextButton) {
        nextButton.addEventListener("click", () => {
            showSlide(currentSlide + 1);
            startRotation();
        });
    }

    if (dotsBox) {
        dotsBox.addEventListener("click", event => {
            const index = dots.indexOf(event.target.closest("button"));

            if (index >= 0) {
                showSlide(index);
                startRotation();
            }
        });
    }

    if (pauseButton) {
        pauseButton.addEventListener("click", () => {
            paused = !paused;
            updatePauseButton();
            startRotation();
        });
    }

    // Stay still while someone is reading or using the carousel

    carousel.addEventListener("mouseenter", stopRotation);
    carousel.addEventListener("mouseleave", startRotation);
    carousel.addEventListener("focusin", stopRotation);
    carousel.addEventListener("focusout", startRotation);

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopRotation();
        } else {
            startRotation();
        }
    });

    // Swipe on phones

    let touchStartX = 0;

    carousel.addEventListener("touchstart", event => {
        touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });

    carousel.addEventListener("touchend", event => {
        const difference = event.changedTouches[0].clientX - touchStartX;

        if (Math.abs(difference) > 50) {
            showSlide(currentSlide + (difference > 0 ? -1 : 1));
            startRotation();
        }
    });

    if (slides.length < 2 && controls) {
        controls.hidden = true;
    }

    updatePauseButton();
    showSlide(0);
    startRotation();
    setupReveal();
}

// ------------------------------------------------------
// 13. PHOTO VIEWER (LIGHTBOX)
// ------------------------------------------------------

let lightboxImages = [];
let lightboxIndex = 0;

function openLightbox(images, start = 0) {
    if (!lightbox || !lightboxImage) return;

    lightboxImages = images;
    lightboxIndex = start;

    lightbox.classList.toggle("single", images.length < 2);
    showLightboxImage();
    lightbox.classList.add("open");
}

function showLightboxImage() {
    lightboxImage.src = lightboxImages[lightboxIndex];
}

function moveLightbox(step) {
    lightboxIndex =
        (lightboxIndex + step + lightboxImages.length) % lightboxImages.length;
    showLightboxImage();
}

function closeLightbox() {
    lightbox.classList.remove("open");
}

if (lightbox) {
    const closeButton = lightbox.querySelector(".lb-close");
    const prevButton = lightbox.querySelector(".lb-prev");
    const nextButton = lightbox.querySelector(".lb-next");

    if (closeButton) closeButton.onclick = closeLightbox;
    if (prevButton) prevButton.onclick = () => moveLightbox(-1);
    if (nextButton) nextButton.onclick = () => moveLightbox(1);

    // Click on the dark area closes it
    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) closeLightbox();
    });

    // Keyboard: Esc and arrow keys
    document.addEventListener("keydown", event => {
        if (!lightbox.classList.contains("open")) return;

        if (event.key === "Escape") closeLightbox();
        if (event.key === "ArrowLeft") moveLightbox(-1);
        if (event.key === "ArrowRight") moveLightbox(1);
    });

    // Swipe on phones
    let touchStartX = 0;

    lightbox.addEventListener("touchstart", event => {
        touchStartX = event.changedTouches[0].screenX;
    });

    lightbox.addEventListener("touchend", event => {
        const difference = event.changedTouches[0].screenX - touchStartX;

        if (Math.abs(difference) > 50) {
            moveLightbox(difference > 0 ? -1 : 1);
        }
    });
}

// ------------------------------------------------------
// 14. SCROLL REVEAL
// ------------------------------------------------------

const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.15 });

function setupReveal() {
    document
        .querySelectorAll(".about-inner, #reviews .carousel, .contact-inner, .card")
        .forEach((element, i) => {
            if (element.classList.contains("reveal")) return;

            element.classList.add("reveal");
            element.style.setProperty("--d", `${(i % 5) * 0.08}s`);
            revealObserver.observe(element);
        });
}

// ------------------------------------------------------
// 15. FOOTER YEAR
// ------------------------------------------------------

const yearElement = document.getElementById("year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

// ------------------------------------------------------
// 16. START  (this block was missing, which is why nothing loaded)
// ------------------------------------------------------

setupCategoryFilters();
createCartUI();
setupReveal();
renderReviews();
loadProducts();
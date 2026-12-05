// ======================================================
// DREESS CODE — MAIN JAVASCRIPT
// ======================================================

// ------------------------------------------------------
// 1. SETTINGS
// ------------------------------------------------------

const API_URL = "http://127.0.0.1:8000/api/products/";
const WHATSAPP_NUMBER = "919875496874";

const REVIEW_ROTATE_MS = 6000;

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

function formatPrice(price) {
    const cleaned = String(price ?? "").replace(/,/g, "");

    if (!/^\d+(\.\d+)?$/.test(cleaned)) {
        return price;
    }

    return Number(cleaned).toLocaleString("en-IN", {
        minimumFractionDigits: cleaned.includes(".") ? 2 : 0
    });
}

function getImageURL(image) {
    if (!image) return "";

    if (/^https?:\/\//i.test(image)) {
        return image;
    }

    return image;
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

// ------------------------------------------------------
// 5. FRIENDLY MESSAGE HELPER
// ------------------------------------------------------

function showMessage(message, buttonText = "", buttonAction = null) {
    if (!productList) return;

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

        activeCategory = normaliseCategory(
            button.dataset.category || "all"
        );

        buttons.forEach(item => {
            const isActive = item === button;
            item.classList.toggle("active", isActive);
            item.setAttribute("aria-pressed", String(isActive));
        });

        renderProducts();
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
async function loadProducts() {
    if (!productList) return;

    showMessage("✨ Bringing our latest collection to you...");

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("The API did not return a product list.");
        }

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

        console.log("Dreess Code products:", products);

        renderProducts();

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

function renderProducts() {
    if (!productList) return;

    if (products.length === 0) {
        updateProductCount(0);
        showMessage("Our collection is getting ready. Check back soon! 💛");
        return;
    }

    // Preserve original indexes for image/lightbox clicks.
    const visibleProducts = products
        .map((product, index) => ({ product, index }))
        .filter(({ product }) =>
            activeCategory === "all" ||
            normaliseCategory(product.category) === activeCategory
        );

    updateProductCount(visibleProducts.length);

    if (visibleProducts.length === 0) {
        showMessage(
            "No products in this category just yet. Please explore All Products. 💛"
        );
        return;
    }

    productList.innerHTML = visibleProducts.map(({ product, index }) => {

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
                    data-photo="0"
                    loading="lazy"
                    data-product-index="${index}"
               >`
            : `<div class="product-image-placeholder">
                   <span>Photo coming soon ✨</span>
               </div>`;

        const actionHTML = product.sold
            ? `<span class="btn sold-btn" aria-disabled="true">Sold out</span>`
            : `<a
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
    }).join("");

    setupReveal();
}

// ------------------------------------------------------
// 10. PRODUCT IMAGE INTERACTIONS
// ------------------------------------------------------

if (productList) {
    productList.addEventListener("click", event => {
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
// 11. CUSTOMER REVIEW CAROUSEL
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
                <blockquote>
                    ${escapeHTML(text)}
                </blockquote>
                ${author}
            </figure>
        `;
    }).join("");

    reviewSection.hidden = false;

    const carousel = document.getElementById("review-carousel");
    const previousButton = document.getElementById("review-prev");
    const nextButton = document.getElementById("review-next");
    const dotsBox = document.getElementById("review-dots");
    const pauseButton = document.getElementById("review-pause");

    const slides = [...reviewList.children];

    if (!carousel || slides.length === 0) return;

    let currentSlide = 0;
    let rotationTimer = null;

    let paused = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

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

}
    async function loadProducts() {
    if (!productList) return;

    showMessage("✨ Bringing our latest collection to you...");

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("The API did not return a product list.");
        }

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

        console.log("Dreess Code products:", products);

        renderProducts();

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

function renderProducts() {
    if (!productList) return;

    if (products.length === 0) {
        updateProductCount(0);
        showMessage("Our collection is getting ready. Check back soon! 💛");
        return;
    }

    // Preserve original indexes for image/lightbox clicks.
    const visibleProducts = products
        .map((product, index) => ({ product, index }))
        .filter(({ product }) =>
            activeCategory === "all" ||
            normaliseCategory(product.category) === activeCategory
        );

    updateProductCount(visibleProducts.length);

    if (visibleProducts.length === 0) {
        showMessage(
            "No products in this category just yet. Please explore All Products. 💛"
        );
        return;
    }

    productList.innerHTML = visibleProducts.map(({ product, index }) => {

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
                    data-photo="0"
                    loading="lazy"
                    data-product-index="${index}"
               >`
            : `<div class="product-image-placeholder">
                   <span>Photo coming soon ✨</span>
               </div>`;

        const actionHTML = product.sold
            ? `<span class="btn sold-btn" aria-disabled="true">Sold out</span>`
            : `<a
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
    }).join("");

    setupReveal();
}

// ------------------------------------------------------
// 10. PRODUCT IMAGE INTERACTIONS
// ------------------------------------------------------

if (productList) {
    productList.addEventListener("click", event => {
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
// 11. CUSTOMER REVIEW CAROUSEL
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
                <blockquote>
                    ${escapeHTML(text)}
                </blockquote>
                ${author}
            </figure>
        `;
    }).join("");

    reviewSection.hidden = false;

    const carousel = document.getElementById("review-carousel");
    const previousButton = document.getElementById("review-prev");
    const nextButton = document.getElementById("review-next");
    const dotsBox = document.getElementById("review-dots");
    const pauseButton = document.getElementById("review-pause");

    const slides = [...reviewList.children];

    if (!carousel || slides.length === 0) return;

    let currentSlide = 0;
    let rotationTimer = null;

    let paused = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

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
    }}
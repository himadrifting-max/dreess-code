// ======================================================
// DREESS CODE — MAIN JAVASCRIPT
// Part 1 of 2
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
const reviewSection = document.getElementById("reviews");
const reviewList = document.getElementById("review-list");

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lb-image");

const siteHeader = document.querySelector("header");
const navToggle = document.querySelector(".nav-toggle");

let products = [];

// ------------------------------------------------------
// 4. SMALL HELPER FUNCTIONS
// ------------------------------------------------------

// Prevent unsafe HTML from being inserted into the page.

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Format prices using the Indian numbering system.

function formatPrice(price) {
    const cleaned = String(price ?? "").replace(/,/g, "");

    if (!/^\d+(\.\d+)?$/.test(cleaned)) {
        return price;
    }

    return Number(cleaned).toLocaleString("en-IN", {
        minimumFractionDigits: cleaned.includes(".") ? 2 : 0
    });
}

// Django returns image URLs. Keep absolute URLs unchanged.

function getImageURL(image) {
    if (!image) return "";

    if (/^https?:\/\//i.test(image)) {
        return image;
    }

    return image;
}

// Display the size exactly as entered in Django.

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
// 7. CONNECT TO DJANGO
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

            // Django: is_available = true means the item is available.
            sold: !product.is_available,

            // Support the current single-image API.
            // We can expand this when the backend supports multiple images.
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
// 8. DISPLAY PRODUCTS
// ------------------------------------------------------

function renderProducts() {
    if (!productList) return;

    if (products.length === 0) {
        showMessage("Our collection is getting ready. Check back soon! 💛");
        return;
    }

    productList.innerHTML = products.map((product, index) => {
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

// ======================================================
// DREESS CODE — MAIN JAVASCRIPT
// Part 2 of 2
// ======================================================

// ------------------------------------------------------
// 9. PRODUCT IMAGE INTERACTIONS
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
// 10. CUSTOMER REVIEW CAROUSEL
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

    function updatePauseButton() {
        if (!pauseButton) return;

        pauseButton.textContent = paused ? "Play" : "Pause";

        pauseButton.setAttribute(
            "aria-label",
            paused ? "Start review rotation" : "Pause review rotation"
        );
    }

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
            const clickedDot = event.target.closest("button");
            const index = dots.indexOf(clickedDot);

            if (index !== -1) {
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

    // Pause when visitors hover over or focus the carousel.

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

    // Mobile swipe support.

    let touchStartX = 0;

    carousel.addEventListener("touchstart", event => {
        touchStartX = event.changedTouches[0].clientX;
    }, { passive: true });

    carousel.addEventListener("touchend", event => {
        const difference =
            event.changedTouches[0].clientX - touchStartX;

        if (Math.abs(difference) > 50) {
            showSlide(currentSlide + (difference > 0 ? -1 : 1));
            startRotation();
        }
    });

    // Hide controls if there is only one review.

    if (slides.length < 2) {
        const controls = carousel.querySelector(".carousel-controls");

        if (controls) {
            controls.hidden = true;
        }
    }

    updatePauseButton();
    showSlide(0);
    startRotation();

    setupReveal();
}

// ------------------------------------------------------
// 11. IMAGE LIGHTBOX
// ------------------------------------------------------

let lightboxImages = [];
let lightboxIndex = 0;

function openLightbox(images, startIndex = 0) {
    if (!lightbox || !lightboxImage || !images.length) return;

    lightboxImages = images;
    lightboxIndex = startIndex;

    lightbox.classList.toggle(
        "single",
        lightboxImages.length < 2
    );

    showLightboxImage();

    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
}

function showLightboxImage() {
    if (!lightboxImage || !lightboxImages.length) return;

    lightboxImage.src = lightboxImages[lightboxIndex];
}

function moveLightbox(direction) {
    if (!lightboxImages.length) return;

    lightboxIndex =
        (lightboxIndex + direction + lightboxImages.length)
        % lightboxImages.length;

    showLightboxImage();
}

function closeLightbox() {
    if (!lightbox) return;

    lightbox.classList.remove("open");
    document.body.style.overflow = "";
}

if (lightbox) {
    const closeButton = lightbox.querySelector(".lb-close");
    const previousButton = lightbox.querySelector(".lb-prev");
    const nextButton = lightbox.querySelector(".lb-next");

    if (closeButton) {
        closeButton.addEventListener("click", closeLightbox);
    }

    if (previousButton) {
        previousButton.addEventListener("click", () => {
            moveLightbox(-1);
        });
    }

    if (nextButton) {
        nextButton.addEventListener("click", () => {
            moveLightbox(1);
        });
    }

    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", event => {
        if (!lightbox.classList.contains("open")) return;

        if (event.key === "Escape") {
            closeLightbox();
        }

        if (event.key === "ArrowLeft") {
            moveLightbox(-1);
        }

        if (event.key === "ArrowRight") {
            moveLightbox(1);
        }
    });

    // Swipe between images on mobile.

    let touchStartX = 0;

    lightbox.addEventListener("touchstart", event => {
        touchStartX = event.changedTouches[0].screenX;
    }, { passive: true });

    lightbox.addEventListener("touchend", event => {
        const difference =
            event.changedTouches[0].screenX - touchStartX;

        if (Math.abs(difference) > 50) {
            moveLightbox(difference > 0 ? -1 : 1);
        }
    }, { passive: true });
}

// ------------------------------------------------------
// 12. SCROLL REVEAL ANIMATIONS
// ------------------------------------------------------

let revealObserver = null;

if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                revealObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15
    });
}

function setupReveal() {
    const elements = document.querySelectorAll(
        ".about-inner, #reviews .carousel, .contact-inner, .card"
    );

    elements.forEach((element, index) => {
        if (element.classList.contains("reveal")) return;

        element.classList.add("reveal");

        element.style.setProperty(
            "--d",
            `${(index % 5) * 0.08}s`
        );

        if (revealObserver) {
            revealObserver.observe(element);
        } else {
            element.classList.add("visible");
        }
    });
}

// ------------------------------------------------------
// 13. FOOTER YEAR
// ------------------------------------------------------

const yearElement = document.getElementById("year");

if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// ------------------------------------------------------
// 14. START THE WEBSITE
// ------------------------------------------------------

setupReveal();
renderReviews();
loadProducts();

console.log("✨ Dreess Code website is ready!");
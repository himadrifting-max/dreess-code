// ======================================================
// DREESS CODE - MAIN JAVASCRIPT
// ======================================================


// SETTINGS

const SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTqTKyebVGjmmHyliQ9FNPBBqU3CC7hKgeiQm9tt3gYE4EFrXivCvSd2MNM5F-syrNeYTTt96ZFrlQ-/pub?output=csv";

const WHATSAPP_NUMBER = "919875496874";

const PRODUCT_IMAGE_FOLDER = "images/";

const REVIEW_IMAGE_FOLDER = "images/reviews/";

const REVIEW_ROTATE_MS = 6000;

const SOLD_WORDS = ["yes", "true", "1", "sold"];


// REVIEWS

// Add genuine customer testimonials here.
// Customers' names should only be displayed with permission.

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

// PAGE ELEMENTS

const list = document.getElementById("product-list");

const reviewSection = document.getElementById("reviews");

const reviewList = document.getElementById("review-list");

const lightbox = document.getElementById("lightbox");

const lbImage = document.getElementById("lb-image");

const siteHeader = document.querySelector("header");

const navToggle = document.querySelector(".nav-toggle");

let products = [];


// ======================================================
// HELPERS
// ======================================================


// Escape HTML to prevent unsafe content insertion.

function esc(text) {

    return String(text ?? "").replace(/[&<>"']/g, ch => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"

    }[ch]));

}


// Image paths.

function imagePath(file, folder) {

    if (/^https?:\/\//i.test(file)) {
        return file;
    }

    return folder + file;

}


// Indian price formatting.

function formatPrice(price) {

    const digits = String(price).replace(/,/g, "");

    if (!/^\d+(\.\d+)?$/.test(digits)) {
        return price;
    }

    return Number(digits).toLocaleString("en-IN", {

        minimumFractionDigits: digits.includes(".") ? 2 : 0

    });

}


// CSV parser.

function parseCSV(text) {

    const rows = [];

    let row = [];

    let field = "";

    let inQuotes = false;


    for (let i = 0; i < text.length; i++) {

        const c = text[i];

        if (inQuotes) {

            if (c === '"' && text[i + 1] === '"') {

                field += '"';
                i++;

            }

            else if (c === '"') {

                inQuotes = false;

            }

            else {

                field += c;

            }

        }

        else if (c === '"') {

            inQuotes = true;

        }

        else if (c === ",") {

            row.push(field);
            field = "";

        }

        else if (c === "\n" || c === "\r") {

            if (c === "\r" && text[i + 1] === "\n") {
                i++;
            }

            row.push(field);

            rows.push(row);

            row = [];

            field = "";

        }

        else {

            field += c;

        }

    }


    if (field !== "" || row.length) {

        row.push(field);

        rows.push(row);

    }

    return rows;

}


// ======================================================
// SIZE DISPLAY
// ======================================================


// Supports:
// SIZE: 30 - 56
// FREE SIZE
//
// Also supports the older Google Sheets "sizes" column.

function getSizeDisplay(product) {

    if (product.size_type === "free") {

        return "FREE SIZE";

    }


    if (product.size_type === "range") {

        if (
            product.min_size !== null &&
            product.min_size !== undefined &&
            product.max_size !== null &&
            product.max_size !== undefined
        ) {

            return `SIZE: ${product.min_size} - ${product.max_size}`;

        }

    }


    // Compatibility with existing Google Sheets data.

    if (product.sizes) {

        return `SIZE: ${product.sizes}`;

    }


    return "";

}


// ======================================================
// MOBILE NAVIGATION
// ======================================================


function setNav(open) {

    if (!siteHeader || !navToggle) return;

    siteHeader.classList.toggle("nav-open", open);

    navToggle.setAttribute("aria-expanded", String(open));

    navToggle.setAttribute(
        "aria-label",
        open ? "Close menu" : "Open menu"
    );

}


if (siteHeader && navToggle) {

    navToggle.addEventListener("click", () => {

        setNav(!siteHeader.classList.contains("nav-open"));

    });


    const siteNav = document.getElementById("site-nav");

    if (siteNav) {

        siteNav.addEventListener("click", e => {

            if (e.target.closest("a")) {
                setNav(false);
            }

        });

    }


    document.addEventListener("keydown", e => {

        if (e.key === "Escape") {
            setNav(false);
        }

    });


    document.addEventListener("click", e => {

        if (!siteHeader.contains(e.target)) {
            setNav(false);
        }

    });


    window.addEventListener("resize", () => {

        if (window.innerWidth >= 860) {
            setNav(false);
        }

    });

}


// ======================================================
// LOAD PRODUCTS
// ======================================================


async function loadProducts() {

    if (!list) return;

    list.innerHTML =
        '<p class="catalogue-message">Loading our collection...</p>';


    try {

        const res = await fetch(SHEET_URL);

        if (!res.ok) {
            throw new Error("Could not load products.");
        }


        const rows = parseCSV(await res.text());

        if (!rows.length) {
            throw new Error("No product data found.");
        }


        const head = rows[0].map(h => h.trim().toLowerCase());


        products = rows.slice(1).map(r => {

            const get = key => {

                const index = head.indexOf(key);

                return index >= 0 ? (r[index] || "").trim() : "";

            };


            const minSize = get("min_size");

            const maxSize = get("max_size");


            return {

                name: get("name"),

                price: get("price"),

                size_type: get("size_type"),

                min_size: minSize === "" ? null : minSize,

                max_size: maxSize === "" ? null : maxSize,

                sizes: get("sizes"),

                sold: SOLD_WORDS.includes(
                    get("sold").toLowerCase()
                ),

                images: ["image1", "image2", "image3"]

                    .map(get)

                    .filter(Boolean)

                    .map(file => imagePath(file, PRODUCT_IMAGE_FOLDER))

            };

        }).filter(p => p.name && p.images.length);


        renderProducts();

    }


    catch (err) {

        console.error("Product loading error:", err);

        list.innerHTML = `
            <p class="catalogue-message">
                Couldn't load the collection right now.
                Please refresh, or message us on WhatsApp.
            </p>
        `;

    }

}


// ======================================================
// RENDER PRODUCTS
// ======================================================


function renderProducts() {

    if (!list) return;


    if (!products.length) {

        list.innerHTML = `
            <p class="catalogue-message">
                New pieces are coming soon!
            </p>
        `;

        return;

    }


    list.innerHTML = products.map((product, index) => {

        const message = encodeURIComponent(
            `Hi, I'd like to enquire about ${product.name}.`
        );


        const link =
            `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;


        const thumbs = product.images.length > 1

            ? `
                <div class="thumbs">

                    ${product.images.map((src, i) => `

                        <img
                            class="${i === 0 ? "active" : ""}"
                            src="${esc(src)}"
                            alt="${esc(product.name)} photo ${i + 1}"
                            data-photo="${i}"
                            loading="lazy"
                        >

                    `).join("")}

                </div>
            `

            : "";


        const sizeDisplay = getSizeDisplay(product);


        const sizes = sizeDisplay

            ? `
                <div class="sizes">

                    <span class="sizes-label">
                        ${esc(sizeDisplay)}
                    </span>

                </div>
            `

            : "";


        const price = product.price

            ? `
                <p class="price">
                    ₹${esc(formatPrice(product.price))}
                </p>
            `

            : "";


        const button = product.sold

            ? `
                <span class="btn sold-btn" aria-disabled="true">
                    Sold out
                </span>
            `

            : `
                <a
                    class="btn btn-outline"
                    href="${link}"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Enquire on WhatsApp
                </a>
            `;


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

                    <img
                        class="main-img"
                        src="${esc(product.images[0])}"
                        alt="${esc(product.name)}"
                        data-photo="0"
                        loading="lazy"
                    >

                </div>


                ${thumbs}


                <div class="card-body">

                    <h3>${esc(product.name)}</h3>

                    ${price}

                    ${sizes}

                    <div class="card-action">

                        ${button}

                    </div>

                </div>

            </article>

        `;

    }).join("");


    setupReveal();

}


// ======================================================
// PRODUCT IMAGE INTERACTION
// ======================================================


if (list) {

    list.addEventListener("click", e => {

        const img = e.target.closest("img");

        const card = img && img.closest(".card");

        if (!card) return;


        const main = card.querySelector(".main-img");


        if (img.closest(".thumbs")) {

            main.src = img.src;

            main.dataset.photo = img.dataset.photo;


            card.querySelectorAll(".thumbs img").forEach(t => {

                t.classList.toggle("active", t === img);

            });

        }


        else if (img === main) {

            openLightbox(
                products[card.dataset.product].images,
                Number(main.dataset.photo)
            );

        }

    });

}


// ======================================================
// CUSTOMER REVIEWS
// ======================================================


function renderReviews() {

    const reviews = REVIEWS.filter(r =>
        typeof r === "string" || (r && r.text)
    );


    if (!reviews.length || !reviewSection || !reviewList) {
        return;
    }


    const shotPaths = [];


    reviewList.innerHTML = reviews.map(item => {

        if (typeof item === "string") {

            const src = imagePath(item, REVIEW_IMAGE_FOLDER);

            const n = shotPaths.push(src) - 1;


            return `

                <figure class="review-slide review-shot">

                    <img
                        src="${esc(src)}"
                        alt="Customer review ${n + 1}"
                        data-index="${n}"
                        loading="lazy"
                    >

                </figure>

            `;

        }


        const author = item.author

            ? `<figcaption>${esc(item.author)}</figcaption>`

            : "";


        return `

            <figure class="review-slide">

                <blockquote>
                    ${esc(item.text)}
                </blockquote>

                ${author}

            </figure>

        `;

    }).join("");


    reviewSection.hidden = false;


    const slides = [...reviewList.children];

    const carousel = document.getElementById("review-carousel");

    const controls = document.getElementById("review-controls");

    const dotsBox = document.getElementById("review-dots");

    const pauseBtn = document.getElementById("review-pause");


    if (!carousel || !controls || !dotsBox || !pauseBtn) {
        return;
    }


    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );


    let current = 0;

    let timer = null;

    let userPaused = reducedMotion.matches;


    dotsBox.innerHTML = slides.map((_, i) => `

        <button
            type="button"
            aria-label="Show review ${i + 1}"
        ></button>

    `).join("");


    const dots = [...dotsBox.children];


    function show(n) {

        current = (n + slides.length) % slides.length;


        slides.forEach((el, i) => {

            el.classList.toggle("active", i === current);

            el.setAttribute(
                "aria-hidden",
                String(i !== current)
            );

        });


        dots.forEach((dot, i) => {

            dot.classList.toggle("active", i === current);

            dot.setAttribute(
                "aria-current",
                i === current ? "true" : "false"
            );

        });

    }


    function stop() {

        clearInterval(timer);

        timer = null;

    }


    function start() {

        stop();


        if (
            slides.length < 2 ||
            userPaused ||
            document.hidden
        ) {

            return;

        }


        timer = setInterval(() => {

            show(current + 1);

        }, REVIEW_ROTATE_MS);

    }


    function updatePauseButton() {

        pauseBtn.textContent = userPaused ? "Play" : "Pause";

        pauseBtn.setAttribute(
            "aria-label",
            userPaused
                ? "Start automatic rotation"
                : "Pause automatic rotation"
        );

    }


    document.getElementById("review-prev").addEventListener(
        "click",
        () => {

            show(current - 1);

            start();

        }
    );


    document.getElementById("review-next").addEventListener(
        "click",
        () => {

            show(current + 1);

            start();

        }
    );


    dotsBox.addEventListener("click", e => {

        const i = dots.indexOf(e.target.closest("button"));

        if (i >= 0) {

            show(i);

            start();

        }

    });


    pauseBtn.addEventListener("click", () => {

        userPaused = !userPaused;

        updatePauseButton();

        start();

    });


    carousel.addEventListener("mouseenter", stop);

    carousel.addEventListener("mouseleave", start);

    carousel.addEventListener("focusin", stop);

    carousel.addEventListener("focusout", start);


    document.addEventListener("visibilitychange", () => {

        document.hidden ? stop() : start();

    });


    // Mobile swipe.

    let touchStartX = 0;


    carousel.addEventListener("touchstart", e => {

        touchStartX = e.changedTouches[0].clientX;

    }, { passive: true });


    carousel.addEventListener("touchend", e => {

        const diff =
            e.changedTouches[0].clientX - touchStartX;


        if (Math.abs(diff) > 50) {

            show(current + (diff > 0 ? -1 : 1));

            start();

        }

    });


    // Screenshot reviews open in lightbox.

    reviewList.addEventListener("click", e => {

        const img = e.target.closest("img");

        if (img) {

            openLightbox(
                shotPaths,
                Number(img.dataset.index)
            );

        }

    });


    if (slides.length < 2) {

        controls.hidden = true;

    }


    updatePauseButton();

    show(0);

    start();

    setupReveal();

}


// ======================================================
// LIGHTBOX
// ======================================================


let lbImages = [];

let lbIndex = 0;


function openLightbox(images, start = 0) {

    if (!lightbox || !lbImage) return;


    lbImages = images;

    lbIndex = start;


    lightbox.classList.toggle(
        "single",
        images.length < 2
    );


    showLightbox();

    lightbox.classList.add("open");

    document.body.style.overflow = "hidden";

}


function showLightbox() {

    if (!lbImages.length || !lbImage) return;

    lbImage.src = lbImages[lbIndex];

}


function moveLightbox(step) {

    if (!lbImages.length) return;


    lbIndex =
        (lbIndex + step + lbImages.length) % lbImages.length;


    showLightbox();

}


function closeLightbox() {

    if (!lightbox) return;

    lightbox.classList.remove("open");

    document.body.style.overflow = "";

}


if (lightbox) {

    lightbox.querySelector(".lb-close").onclick =
        closeLightbox;


    lightbox.querySelector(".lb-prev").onclick =
        () => moveLightbox(-1);


    lightbox.querySelector(".lb-next").onclick =
        () => moveLightbox(1);


    lightbox.addEventListener("click", e => {

        if (e.target === lightbox) {
            closeLightbox();
        }

    });


    document.addEventListener("keydown", e => {

        if (!lightbox.classList.contains("open")) return;


        if (e.key === "Escape") {
            closeLightbox();
        }


        if (e.key === "ArrowLeft") {
            moveLightbox(-1);
        }


        if (e.key === "ArrowRight") {
            moveLightbox(1);
        }

    });


    let touchStartX = 0;


    lightbox.addEventListener("touchstart", e => {

        touchStartX = e.changedTouches[0].screenX;

    });


    lightbox.addEventListener("touchend", e => {

        const diff =
            e.changedTouches[0].screenX - touchStartX;


        if (Math.abs(diff) > 50) {

            moveLightbox(diff > 0 ? -1 : 1);

        }

    });

}


// ======================================================
// SCROLL REVEAL
// ======================================================


const revealObserver = "IntersectionObserver" in window

    ? new IntersectionObserver(entries => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("visible");

                revealObserver.unobserve(entry.target);

            }

        });

    }, { threshold: 0.15 })

    : null;


function setupReveal() {

    document.querySelectorAll(

        ".about-inner, #reviews .carousel, .contact-inner, .card"

    ).forEach((el, i) => {

        if (el.classList.contains("reveal")) return;


        el.classList.add("reveal");

        el.style.setProperty(
            "--d",
            `${(i % 5) * 0.08}s`
        );


        if (revealObserver) {

            revealObserver.observe(el);

        } else {

            el.classList.add("visible");

        }

    });

}


// ======================================================
// FOOTER YEAR
// ======================================================


const yearEl = document.getElementById("year");

if (yearEl) {

    yearEl.textContent = new Date().getFullYear();

}


// ======================================================
// START
// ======================================================


setupReveal();

renderReviews();

loadProducts();
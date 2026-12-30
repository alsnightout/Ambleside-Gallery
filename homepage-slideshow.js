
/* =========================================
   AMBLESIDE GALLERY
   REPRESENTED ARTIST SLIDESHOW
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const slideA = document.getElementById("gallerySlideA");
    const slideB = document.getElementById("gallerySlideB");

    const artistName = document.getElementById("galleryArtistName");
    const artworkTitle = document.getElementById("galleryArtworkTitle");
    const artistLink = document.getElementById("galleryArtistLink");
    const caption = document.getElementById("galleryCaption");

    const previousButton = document.getElementById("galleryPrevious");
    const nextButton = document.getElementById("galleryNext");
    const pauseButton = document.getElementById("galleryPause");

    if (
        !slideA || !slideB ||
        !artistName || !artworkTitle || !artistLink ||
        !previousButton || !nextButton || !pauseButton
    ) return;

    if (
        !Array.isArray(window.artworks) ||
        !Array.isArray(window.representedArtists)
    ) {
        console.warn("Gallery slideshow data could not load.");

        previousButton.disabled = true;
        nextButton.disabled = true;
        pauseButton.disabled = true;

        return;
    }

    const normalizeName = name =>
        String(name || "").trim().toLowerCase();

    /* GROUP ARTWORK BY REPRESENTED ARTIST */

    const artistGroups = window.representedArtists
        .map(artist => {

            const works = window.artworks
                .filter(work =>
                    work &&
                    normalizeName(work.artist) ===
                    normalizeName(artist.name) &&
                    typeof work.image === "string" &&
                    work.image.trim()
                )
                .sort((a, b) =>
                    Number(b.featured === true) -
                    Number(a.featured === true)
                );

            return {
                artist,
                works
            };

        })
        .filter(group => group.works.length > 0);

    /* BUILD A BALANCED ROTATION */

    const slides = [];

    const largestGroup = Math.max(
        0,
        ...artistGroups.map(group => group.works.length)
    );

    for (let round = 0; round < largestGroup; round++) {

        artistGroups.forEach(group => {

            const work = group.works[round];

            if (!work) return;

            slides.push({
                image: work.image,
                title: work.title || "Untitled",
                artist: group.artist.name,
                page: group.artist.page ||
                      work.artistPage ||
                      "artists.html"
            });

        });

    }

    if (!slides.length) {
        previousButton.disabled = true;
        nextButton.disabled = true;
        pauseButton.disabled = true;
        return;
    }

    let currentIndex = -1;
    let activeImage = slideA;
    let inactiveImage = slideB;
    let transitioning = false;
    let timer = null;

    let playing = !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const INTERVAL = 8000;

    /* DISPLAY ARTWORK */

    async function showSlide(index, direction = 1) {

        if (transitioning) return;

        transitioning = true;

        try {

            for (let attempt = 0; attempt < slides.length; attempt++) {

                const targetIndex =
                    ((index + attempt * direction) % slides.length +
                    slides.length) % slides.length;

                const slide = slides[targetIndex];

                try {

                    const preloader = new Image();

                    await new Promise((resolve, reject) => {
                        preloader.onload = resolve;
                        preloader.onerror = reject;
                        preloader.src = slide.image;
                    });

                    inactiveImage.src = slide.image;

                    if (inactiveImage.decode) {
                        await inactiveImage.decode();
                    }

                    inactiveImage.alt =
                        `${slide.title} by ${slide.artist}`;

                    inactiveImage.setAttribute(
                        "aria-hidden", "false"
                    );

                    activeImage.setAttribute(
                        "aria-hidden", "true"
                    );

                    inactiveImage.classList.add("is-visible");
                    activeImage.classList.remove("is-visible");

                    artistName.textContent = slide.artist;
                    artworkTitle.textContent = slide.title;

                    artistLink.href =
                        slide.page && slide.page !== "null"
                            ? slide.page
                            : "artists.html";

                    [activeImage, inactiveImage] =
                        [inactiveImage, activeImage];

                    currentIndex = targetIndex;

                    break;

                } catch (error) {

                    console.warn(
                        "Unable to load gallery slide:",
                        slide.image
                    );

                }

            }

        } finally {

            transitioning = false;

        }

    }

    /* AUTOMATIC ROTATION */

    function updatePlayback() {

        clearInterval(timer);

        pauseButton.textContent = playing ? "Pause" : "Play";

        caption?.setAttribute(
            "aria-live",
            playing ? "off" : "polite"
        );

        if (playing && slides.length > 1) {

            timer = setInterval(() => {
                showSlide(currentIndex + 1);
            }, INTERVAL);

        }

    }

    previousButton.addEventListener("click", () => {

        playing = false;
        updatePlayback();
        showSlide(currentIndex - 1, -1);

    });

    nextButton.addEventListener("click", () => {

        playing = false;
        updatePlayback();
        showSlide(currentIndex + 1);

    });

    pauseButton.addEventListener("click", () => {

        playing = !playing;
        updatePlayback();

    });

    if (slides.length === 1) {
        previousButton.disabled = true;
        nextButton.disabled = true;
        pauseButton.disabled = true;
        playing = false;
    }

    showSlide(0);
    updatePlayback();

});

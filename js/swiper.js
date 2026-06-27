// Thumbs
const swiperThumbs = new Swiper(".postPhotosThumbsSwiper", {
    spaceBetween: 10,
    slidesPerView: 6,
    freeMode: true,
    watchSlidesProgress: true,
});

// Main
const swiperMain = new Swiper(".postPhotosMainSwiper", {
    spaceBetween: 10,
    navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
    },
    thumbs: {
        swiper: swiperThumbs,
    },
});

// mobile
const swiperMobile = new Swiper(".postPhotosMobileSwiper", {
    spaceBetween: 10,
    navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
    },
    thumbs: {
        swiper: swiperThumbs,
    },
});

export {
    swiperMain,
    swiperThumbs,
    swiperMobile
}



const body = document.body;
const priceFilterInput = document.querySelectorAll('.price-filter-input');
const myDivarBtn = document.querySelector('#my-nisak-btn');
const myDivarMenu = document.querySelector('#my-nisak-menu');
const mobileSearch = document.querySelector('#mobile-search');
const mobileSearchModal = document.querySelector('#mobile-search-modal');
const mobileSearchBack = document.querySelector('#mobile-search-back');
const mobileSearchInput = document.querySelector('#mobile-search-input');
const mobileNavbarItem = document.querySelectorAll('.mobile-navbar-item');


document.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn"); // کلاس دکمه‌هات
    if (!btn) return;

    let open = btn.getAttribute('aria-expanded') === "true";
    const panel = btn.nextElementSibling;
    const svg = btn.querySelector('svg');

    if (open) {
        btn.setAttribute('aria-expanded', "false")
        panel.style.maxHeight = "0";
        panel.classList.toggle('overflow-hidden');
        svg.classList.remove('rotate-180');
    } else {
        btn.setAttribute('aria-expanded', "true")
        panel.style.maxHeight = `${panel.scrollHeight}px`;
        panel.classList.toggle('overflow-hidden');
        svg.classList.toggle('rotate-180');
    }
});

myDivarBtn?.addEventListener('click', (e) => {
    myDivarMenu.classList.remove('hidden');
})

document.addEventListener('click', (e) => {
    if (e.target !== myDivarBtn) {
        myDivarMenu?.classList.add('hidden');
    }
});

mobileSearch?.addEventListener('click', (e) => {
    mobileSearchModal.classList.remove('hidden');
    mobileSearchInput.focus();
    //body.style.overflowY = 'hidden';
});

mobileSearchBack?.addEventListener('click', (e) => {
    mobileSearchModal.classList.add('hidden');
    body.style.overflowY = '';

});

mobileNavbarItem?.forEach((btn) => {
    btn.addEventListener('click', (e) => {
        mobileNavbarItem.forEach((btn) => {
            btn.classList.remove('text-red');
            btn.classList.add('text-secondary');
        });

        e.currentTarget.classList.add('text-red');
        e.currentTarget.classList.remove('text-secondary');

        if (btn.id !== 'mobile-myNisak') {
            document.querySelector('#mobile-myNisak').classList.add('hidden')
        }
		body.style.overflowY = '';
    });
});


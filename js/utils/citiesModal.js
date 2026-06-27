import {
    generateCitiesTemplate,
    getAllLocations,
    showCitiesByProvinceId,
    showProvinces,
    showSelectedCities
} from "./cities.js";
import {getFromLocalStorage, hideModal, saveToLocalStorage, showModal} from "./utils.js";
import {getPosts, showPosts} from "./posts.js";
import {showCityNameInNavbar} from "../pages/shared.js";

window.addEventListener('load', async () => {

    // add cities modal to html
    (() => {
        const isCitiesModalExists = document.querySelector('#cities-modal');
        const citiesModalTemplate = `
            <!--cities modal-->
            <section id="cities-modal" class="fixed inset-0 flex justify-center items-center z-60 hidden">
                <div class="w-full md:w-125 max-md:h-dvh max-md:overflow-auto">
                    <div class="bg-bgGray rounded-md shadow-box">
                        <header class="sticky top-0 bg-bgGray flex flex-col gap-y-5 py-6 px-4 sm:px-8 shadow-one z-50">
                            <div class="flex items-center justify-between">
                                <h3 class="text-secondary  text-xs cursor-pointer">انتخاب شهر</h3>
                                <div id="deleteAllCities"
                                     class="text-red px-2 py-1 rounded-full text-xs hover:bg-red/10 cursor-pointer hidden">
                                    حذف همه
                                </div>
                            </div>
                            <div id="selected-cities-container"
                                 class="flex gap-x-3 px-px cursor-pointer overflow-x-auto scrollbar-hide">
                                <!--selected cities-->
                            </div>
                            <div class="">
                                <div class="relative">
                                    <input type="text" placeholder="جستجو در شهرها" id="city-modal-search"
                                           class="w-full py-2 px-10 border border-secondary/30 rounded-md text-secondary/80 text-xs">
                                    <svg class="size-5 absolute top-2.5 right-3 text-secondary/60 cursor-pointer">
                                        <use href="#magnifying-glass"></use>
                                    </svg>
                                    <svg id="citiesModalSearchXBtn"
                                         class="size-5 absolute top-2.5 left-3 text-secondary/60 cursor-pointer hover:bg-secondary/20 rounded-full hidden">
                                        <use href="#x-mark"></use>
                                    </svg>
                                </div>
                            </div>
                        </header>
                        <main class="cities-container md:h-[400px] overflow-auto custom-scroll mx-px px-4 sm:px-8 py-2">
                            <div id="cities-modal-container" class="divide-y divide-secondary/10 ">
                            </div>
                        </main>
                        <footer class="sticky bottom-0 shadow-one bg-bgGray border-t border-secondary/20 px-4 pt-4 pb-4 sm:px-8 sm:py-4">
                            <div class="flex gap-x-4">
                                <button id="cancel-cities-modal"
                                        class="flex-1   text-sm text-secondary border border-secondary py-2 hover:bg-darkGray transition-colors rounded-sm cursor-pointer">
                                    انصراف
                                </button>
                                <button id="cities-modal-submit" type="button"
                                        class="flex-1  text-sm  text-white bg-red py-2 hover:bg-[#c35767] transition-colors rounded-sm cursor-pointer">
                                    تایید
                                </button>
                            </div>
                        </footer>
                    </div>
                </div>
            </section>
        `

        if (!isCitiesModalExists) {
            document.body.insertAdjacentHTML("beforeend", citiesModalTemplate);
        }

    })();
const citiesModal = document.querySelector('#cities-modal');
const citiesModalContent = citiesModal.querySelector('.bg-bgGray');

citiesModal.addEventListener('click', (event) => {

    if (!citiesModalContent.contains(event.target)) {
        hideModal('cities-modal');
    }
});
    // cities modal
    const citiesModalBtnLaptop = document.querySelector('#cities-modal-btn-laptop');
    const citiesModalBtnMobile = document.querySelector('#cities-modal-btn-mobile');
    const citiesModalContainer = document.querySelector('#cities-modal-container');
    const citiesModalSubmit = document.querySelector('#cities-modal-submit');
    const deleteAllCities = document.querySelector('#deleteAllCities');
    const cancelCitiesModal = document.querySelector('#cancel-cities-modal');
    const cityModalSearch = document.querySelector('#city-modal-search');
    const citiesModalSearchXBtn = document.querySelector('#citiesModalSearchXBtn');
    const postsContainer = document.querySelector('#postsContainer');
    const slider = document.querySelector('#selected-cities-container');

    // cities modal
    const locations = await getAllLocations();
    const userCities = getFromLocalStorage('cities');
    let selectedCities = [];

    if (userCities) {
        selectedCities = [...userCities];
    }

    // show cities modal
    citiesModalBtnLaptop?.addEventListener('click', () => {
        showModal('cities-modal');
        cityModalSearch && (cityModalSearch.value = '');
        showProvinces(locations.provinces, citiesModalContainer, selectedCities);
        citiesModalSearchXBtn?.classList.add('hidden');

    });

    citiesModalBtnMobile?.addEventListener('click', () => {
        showModal('cities-modal');
        cityModalSearch && (cityModalSearch.value = '');
        showProvinces(locations.provinces, citiesModalContainer, selectedCities);
        citiesModalSearchXBtn?.classList.add('hidden');

    });

    // show selected cities
    showSelectedCities(selectedCities);

    // show province cities
    document.addEventListener('click', (event) => {
        const province = event.target.closest('.province');
        if (!province) return;

        const provinceId = province.dataset.id;

        showCitiesByProvinceId(locations, provinceId, citiesModalContainer, selectedCities);
    });

    // back to all provinces
    document.addEventListener('click', (event) => {
        const backToAllProvinces = event.target.closest('#backToProvinces');
        if (!backToAllProvinces) return;

        showProvinces(locations.provinces, citiesModalContainer, selectedCities);
    });

    // add or remove cities
    document.addEventListener('change', (event) => {
        const selectedCity = event.target.closest('.city');

        const selectedCityInfo = locations.cities.find((city) => {
            return +city.id === +selectedCity?.dataset.id;
        });

        if (selectedCity?.checked) {
            selectedCities.push({name: selectedCityInfo.name, id: selectedCityInfo.id, provinceId: selectedCityInfo.province_id});
            showSelectedCities(selectedCities);
        } else {
            selectedCities = selectedCities.filter((city) => {
                return +city.id !== +selectedCity?.dataset.id;
            });
            showSelectedCities(selectedCities);
        }
    });

    // delete city from selected cities
    document.addEventListener('click', (event) => {
        const xBtn = event.target.closest('.selected-cities-xBtn');

        if (!xBtn) return;

        selectedCities = selectedCities.filter((city) => {
            return +city.id !== +xBtn.dataset.id;
        });

        showSelectedCities(selectedCities);

        const cities = document.querySelectorAll('.city');
        cities?.forEach((city) => {
            if (city.dataset.id === xBtn.dataset.id) {
                city.removeAttribute('checked');
                city.checked = false;
            }
        });
        document.querySelector('#whole-iran').checked = false;
    });

    // delete all selected cities
    deleteAllCities.addEventListener('click', () => {
        selectedCities = [];
        showSelectedCities(selectedCities);

        const cities = document.querySelectorAll('.city');
        cities?.forEach((city) => {
            city.removeAttribute('checked');
            city.checked = false;
        });

        document.querySelector('#whole-iran').checked = false;
    });

    // search in cities
    cityModalSearch.addEventListener('keyup', (event) => {
        const searchValue = event.target.value;

        if (searchValue){
            citiesModalSearchXBtn.classList.remove('hidden');

            const searchedCities = locations.cities.filter(city => city.name.startsWith(searchValue));
            citiesModalContainer.innerHTML = '';
            citiesModalContainer.insertAdjacentHTML("beforeend", generateCitiesTemplate(searchedCities, selectedCities))
        }else{
            citiesModalSearchXBtn.classList.add('hidden');
            showProvinces(locations.provinces, citiesModalContainer, selectedCities);
        }
    });
    citiesModalSearchXBtn.addEventListener("click", () => {
        citiesModalSearchXBtn.classList.add('hidden');
        citiesModalContainer.innerHTML = '';
        cityModalSearch.value = '';
        showProvinces(locations.provinces, citiesModalContainer, selectedCities);
    });

    // select whole iran
    citiesModalContainer.addEventListener('change', (event) => {
        const wholeIran = event.target.closest('#whole-iran');
        if (!wholeIran) return;

        if (wholeIran.checked){
            selectedCities = locations.cities.map((city) => {
                return {name: city.name, id:city.id, provinceId: city.province_id}
            });
        }else{
            selectedCities = [];
        }


        showSelectedCities(selectedCities)
    });

    // submit selected cities
    citiesModalSubmit.addEventListener('click', async () => {
        saveToLocalStorage('cities', selectedCities);
        citiesModalSubmit.innerHTML = '<div class="flex items-center justify-center"><div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div></div>';
        citiesModalSubmit.setAttribute('disabled', 'true');

        saveToLocalStorage('refreshPosts', Date.now());
        window.dispatchEvent(new StorageEvent("storage", { key: "refreshPosts" }));

        citiesModalSubmit.innerHTML = 'تایید';
        citiesModalSubmit.setAttribute('disabled', 'false');

        showCityNameInNavbar();

        hideModal('cities-modal');
		 location.reload();
    });

    // discard selected cities
    cancelCitiesModal.addEventListener('click', () => {
        showProvinces(locations.provinces, citiesModalContainer, selectedCities);
        selectedCities = userCities;
        showSelectedCities(selectedCities);
        hideModal('cities-modal')
    });

    // cities modal selected cities scroll
    let isDown = false;
    let startX;
    let scrollLeft;
    slider?.addEventListener('mousedown', (e) => {
        isDown = true;
        slider.classList.add('cursor-grabbing');
        startX = e.pageX - slider.offsetLeft;
        scrollLeft = slider.scrollLeft;
    });
    slider?.addEventListener('mouseleave', () => {
        isDown = false;
        slider.classList.remove('cursor-grabbing');
    });
    slider?.addEventListener('mouseup', () => {
        isDown = false;
        slider.classList.remove('cursor-grabbing');
    });
    slider?.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - slider.offsetLeft;
        const walk = (x - startX) * 1.5; // سرعت اسکرول
        slider.scrollLeft = scrollLeft - walk;
    });
});
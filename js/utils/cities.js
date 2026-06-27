import {baseUrl, getFromLocalStorage} from "./utils.js";

const getAllLocations = async () => {
    try {
        const res = await fetch(`${baseUrl}/v1/location`);
        return (await res.json()).data;
    } catch (error) {
        console.error(error);
    }
}

const showProvinces = (provinces, parent, selectedCities) => {

    parent.innerHTML = '';


    parent.insertAdjacentHTML("beforeend",
        `
            <div class="py-3">
                <label for="whole-iran"
                       class="checkbox-container flex items-center justify-between cursor-pointer">
                    <span class="text-primary text-xs">کل ایران</span>
                    <input id="whole-iran" class="custom-checkbox size-4" ${selectedCities.length === 1119 ? 'checked' : ''} type="checkbox">
                    <span class="checkmark"></span>
                </label>
            </div>
            ${provinces.map(province =>
                `
                    <button class="province w-full flex items-center justify-between cursor-pointer py-4" type="button" data-id="${province.id}">
                        <span class="text-primary  text-xs">${province.name}</span>
                        <svg class="size-6 rotate-90 text-white/40">
                            <use href="#chevron-down"></use>
                        </svg>
                    </button>
                `
            ).join("")}
        `
    );
}

const showCitiesByProvinceId = (locations, provinceId, parent, selectedCities) => {

    const provinces = locations.provinces;
    const cities = locations.cities;

    const provinceCities = cities.filter(city => city.province_id === +provinceId);

    parent.innerHTML = "";
    parent.scrollTo(0, 0);

    parent.insertAdjacentHTML("beforeend",
        `
            <div id="backToProvinces" class="flex gap-x-4 py-4 cursor-pointer">
                <svg class="size-5 text-secondary"><use href="#arrow-right"></use></svg>
                <span class="text-secondary text-xs">کل ایران</span>
            </div>
            ${generateCitiesTemplate(provinceCities, selectedCities)}
        `
    );
}

const generateCitiesTemplate = (cities, selectedCities) => {

    return cities.map((city) => {
        const isSelected = selectedCities.some((selectedCity) => +selectedCity.id === city.id);
        return `
            <div>
                <label for="city-${city.id}"
                       class="checkbox-container flex items-center justify-between cursor-pointer py-4">
                    <span class="text-primary ">${city.name}</span>
                    <input id="city-${city.id}" data-id="${city.id}" class="city custom-checkbox size-4" ${isSelected ? 'checked' : ''} type="checkbox">
                    <span class="checkmark"></span>
                </label>
            </div>
        `
    }).join("");
}

const showSelectedCities = (selectedCities) => {
    const deleteAllCities = document.querySelector('#deleteAllCities');
    const selectedCitiesContainer = document.querySelector('#selected-cities-container');
    const citiesModalSubmit = document.querySelector('#cities-modal-submit');

    selectedCitiesContainer.innerHTML = '';

    if (selectedCities.length) {
        deleteAllCities.classList.remove('hidden');
        selectedCities.forEach((selectedCity) => {
            selectedCitiesContainer.insertAdjacentHTML("beforeend",
                `
                <div class="flex items-center gap-x-2 select-none text-red px-3 py-1 bg-red/5 rounded-full text-sm border border-red">
                    <span class="whitespace-nowrap mb-0.5">${selectedCity.name}</span>
                    <div class="selected-cities-xBtn" data-id="${selectedCity.id}">
                        <svg class="size-3 cursor-pointer">
                            <use href="#x-mark"></use>
                        </svg>
                    </div>
                </div>
            `
            );
        });

        citiesModalSubmit.removeAttribute('disabled');
        citiesModalSubmit.classList.add('bg-red', 'hover:bg-[#c35767]', 'cursor-pointer');
        citiesModalSubmit.classList.remove('bg-[#404040]', 'text-secondary', 'cursor-not-allowed');
    }else{
        deleteAllCities.classList.add('hidden');
        citiesModalSubmit.setAttribute('disabled', 'true');
        citiesModalSubmit.classList.remove('bg-red', 'hover:bg-[#c35767]', 'cursor-pointer');
        citiesModalSubmit.classList.add('bg-[#404040]', 'text-secondary', 'cursor-not-allowed');

        selectedCitiesContainer.insertAdjacentHTML("beforeend",
            `
                <span class="text-secondary">حداقل یک شهر انتخاب کنید.</span>
            `
        );
    }
}

const prepareCities = () => {
    const cities = getFromLocalStorage('cities');

    return cities.map(city => city.id).join("|");
}
const prepareNeighborhoods = () => {
    const neighborhoodsId = getFromLocalStorage('neighborhoods');
if(neighborhoodsId){
    return neighborhoodsId.map(neighborhoods => neighborhoods.id).join("|");
}else{return;}
}
export {
    getAllLocations,
    showProvinces,
    showCitiesByProvinceId,
    showSelectedCities,
    generateCitiesTemplate,
    prepareNeighborhoods,
    prepareCities
}
import {getAllLocations} from "../utils/cities.js";
import {getFromLocalStorage, saveToLocalStorage} from "../utils/utils.js";

const popularCitiesContainer = document.querySelector('#popular-cities-container');
const loader = document.querySelector('#loader');
const citySearchResult = document.querySelector('#citySearchResult');
const citySearchResultContainer = document.querySelector('#citySearchResultContainer');
const searchNotFound = document.querySelector('#searchNotFound');
const citySearchInput = document.querySelector('#citySearchInput');

//saveToLocalStorage('cities', [{name: 'تبریز', id: '1', 'undefined'}]);
const showPopularCities = (cities) => {

    const popularCities = cities.filter((city) => {
        return city.popular === true;
    });

    popularCities.forEach((city) => {
        popularCitiesContainer.insertAdjacentHTML("beforeend",

            `
                <span onclick="citySelectHandler('${city.name}', '${city.id}', '${city.province_id}')">${city.name}</span>
            `
        );
    });

}

const citySearch = (event, allCities) => {
    const searchValue = event.target.value;

    if (searchValue.trim()){
        citySearchResultContainer.classList.remove('hidden');

        const searchedCities = allCities.filter((city) => {
            return city.name.startsWith(searchValue);
        });

        if (searchedCities.length > 0){

            searchNotFound.classList.add('hidden');

            citySearchResult.innerHTML = '';

            searchedCities.forEach((city) => {
                citySearchResult.insertAdjacentHTML("beforeend",
                    `
                        <li><span onclick="citySelectHandler('${city.name}', '${city.id}', '${city.provinceId}')">${city.name}</span></li>
                    `
                );
            });
        }else {
            searchNotFound.classList.remove('hidden');
            citySearchResultContainer.classList.add('hidden');
        }


    }else{
        citySearchResultContainer.classList.add('hidden');
        searchNotFound.classList.add('hidden');
    }

}

const citySelectHandler = (cityName, cityId, provinceId) => {
    saveToLocalStorage('cities', [{name: cityName, id: cityId, provinceId}]);
    location.href = 'main.html';
}
citySelectHandler('تبریز', '1', 'undefined');
const goToLastCity = () => {
    if (getFromLocalStorage('cities')) {window.location.href = 'main.html'}
}

window.citySelectHandler = citySelectHandler;

window.addEventListener('load', async () => {

    // go to last selected city if exists
    goToLastCity();

    const locations = await getAllLocations();
    const { cities } = locations;

    loader.classList.add('hidden');

    showPopularCities(cities);

    citySearchInput.addEventListener('keyup', (event) => {
        citySearch(event, cities);
    });
});
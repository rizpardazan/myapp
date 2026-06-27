import { filterPosts } from "../pages/main.js"; // prepareCities اضافه شد
import { getAllLocations, prepareCities } from "./cities.js"; // prepareCities اضافه شد
import { getFromLocalStorage, saveToLocalStorage, showModal, hideModal, setUrlSearchParam ,deleteUrlSearchParam} from "./utils.js";
let showmodalneigh;
let resetneigh;
window.addEventListener('load', async () => {
    // افزودن مودال منطقه‌ها به HTML
    (() => {
        const isNeighborhoodModalExists = document.querySelector('#neighborhood-modal');
        const neighborhoodsModalTemplate = `
        <section id="neighborhood-modal" class="fixed inset-0 flex justify-center items-center z-60 hidden">
		<div class="w-full md:w-125 max-md:h-dvh max-md:overflow-auto">
		<div class="bg-bgGray rounded-md shadow-box">
		<header class="sticky top-0 bg-bgGray flex flex-col gap-y-5 py-6 px-4 sm:px-8 shadow-one z-50">
		<div class="flex items-center justify-between">
		<h3 class="text-secondary text-lg cursor-pointer">انتخاب منطقه</h3>
		<div id="deleteAllNeighborhoods" class="text-red px-2 py-1 rounded-full text-xs hover:bg-red/10 cursor-pointer hidden">
		حذف همه
		</div>
		</div>
		<div id="selected-neighborhoods-container" class="flex gap-x-3 px-px cursor-pointer overflow-x-auto pb-2">
		</div>
		<div class="">
		<div class="relative">
		<input type="text" placeholder="جستجو در منطقه‌ها" autocomplete="off" id="neighborhood-search" class="w-full py-2 px-10 border border-secondary/30 rounded-md text-secondary/80 text-sm">
		<svg class="size-5 absolute top-2.5 right-3 text-secondary/60 cursor-pointer">
		<use href="#magnifying-glass"></use>
		</svg>
		<svg id="neighborhoodSearchXBtn" class="size-5 absolute top-2.5 left-3 text-secondary/60 cursor-pointer hover:bg-secondary/20 rounded-full hidden">
		<use href="#x-mark"></use>
		</svg>
		</div>
		</div>
		</header>
		<main class="neighborhoods-container md:h-[400px] overflow-auto custom-scroll mx-px px-4 sm:px-8 py-2">
		<div id="neighborhood-modal-container" class="divide-y divide-secondary/10"></div>
		</main>
		<footer class="sticky bottom-0 shadow-one bg-bgGray border-t border-secondary/20 px-4 pt-4 sm:px-8 sm:py-4 pb-4">
		<div class="flex gap-x-4">
		<button id="cancel-neighborhood-modal" class="flex-1 text-secondary border border-secondary py-2 hover:bg-darkGray transition-colors rounded-sm cursor-pointer">
		انصراف
		</button>
		<button id="neighborhood-modal-submit" class="flex-1  text-white bg-red py-2 hover:bg-[#c35767] transition-colors rounded-sm cursor-pointer">
		تایید
		</button>
		</div>
		</footer>
		</div>
		</div>
        </section>
        `;
        if (!isNeighborhoodModalExists) {
            document.body.insertAdjacentHTML("beforeend", neighborhoodsModalTemplate);
		}
	})();
	
    const citiesModal = document.querySelector('#neighborhood-modal');
    const citiesModalContent = citiesModal.querySelector('.bg-bgGray');
    citiesModal.addEventListener('click', (event) => {
        if (!citiesModalContent.contains(event.target)) {
            hideModal('neighborhood-modal');
		}
	});
	
    const neighborhoodBtn = document.querySelector('#neighborhood-modal-btn');
    const neighborhoodModalContainer = document.querySelector('#neighborhood-modal-container');
    const neighborhoodSubmit = document.querySelector('#neighborhood-modal-submit');
    const cancelNeighborhoodModal = document.querySelector('#cancel-neighborhood-modal');
    const selectedContainer = document.querySelector('#selected-neighborhoods-container');
    const neighborhoodSearch = document.querySelector('#neighborhood-search');
    const searchXBtn = document.querySelector('#neighborhoodSearchXBtn');
    const deleteAllBtn = document.querySelector('#deleteAllNeighborhoods');
    
    const locations = await getAllLocations();
    
    // --- شروع تغییرات ---
    // دریافت آیدی شهرهای انتخاب شده
    const selectedCityIds = prepareCities(); 
    const allNeighborhoods = locations.neighborhoods || [];
    let neighborhoods = [];
	
    // فیلتر کردن منطقه‌ها بر اساس شهرهای انتخاب شده
    if (selectedCityIds) {
        const cityIdArray = selectedCityIds.split('|');
        neighborhoods = allNeighborhoods.filter(n => cityIdArray.includes(String(n.city_id)));
	}
    // --- پایان تغییرات ---
	
    let selectedNeighborhoods = getFromLocalStorage('neighborhoods') || [];
	
    // باز کردن مودال
    neighborhoodBtn?.addEventListener('click', () => {
        showModal('neighborhood-modal');
        neighborhoodSearch.value = '';
        searchXBtn.classList.add('hidden');
        renderNeighborhoods();
        showSelected();
	});
	
    // بستن مودال
    cancelNeighborhoodModal?.addEventListener('click', () => hideModal('neighborhood-modal'));
	
    // رندر لیست منطقه‌ها
	function renderNeighborhoods(filter = '') {
		
		neighborhoodModalContainer.innerHTML = '';
		
		let list = neighborhoods;
		
		if (filter) {
			
			const normalizedFilter = normalizePersian(filter);
			
			list = neighborhoods.filter(n => 
            normalizePersian(n.name).includes(normalizedFilter)
			);
		}
		
		list.forEach(n => {
			
			const checked = selectedNeighborhoods.some(sel => sel.id === n.id) ? 'checked' : '';
			
			const div = document.createElement('div');
			div.className = "flex items-center justify-between py-3 px-2 cursor-pointer hover:bg-secondary/5";
			
			div.innerHTML = `
            <label class="flex items-center gap-x-2 w-full cursor-pointer">
			<input type="checkbox" data-id="${n.id}" class="city" ${checked}>
			<span class="text-secondary/80">${n.name}</span>
            </label>
			`;
			
			neighborhoodModalContainer.appendChild(div);
		});
	}
	
	function normalizePersian(text) {
		return text
        .replace(/آ/g, 'ا')
        .replace(/أ/g, 'ا')
        .replace(/إ/g, 'ا')
        .replace(/ي/g, 'ی')
        .replace(/ك/g, 'ک')
        .trim();
	}
	
    // نمایش منطقه‌های انتخاب شده
    function showSelected() {
        selectedContainer.innerHTML = '';
        if (selectedNeighborhoods.length) deleteAllBtn.classList.remove('hidden');
        else deleteAllBtn.classList.add('hidden');
		
        selectedNeighborhoods.forEach(n => {
            const div = document.createElement('div');
			// اضافه کردن w-fit و حذف هرگونه flex-1 احتمالی
			div.className = "bg-secondary/10 text-secondary/80 px-3 py-1 rounded-full text-base flex items-center gap-x-2 w-fit whitespace-nowrap";
			div.innerHTML = `${n.name} <span data-id="${n.id}" class="selected-neighborhoods-xBtn cursor-pointer text-red text-xl px-1">x</span>`;
			selectedContainer.appendChild(div);
		});
	}
	
    // انتخاب یا حذف منطقه‌ها
    document.addEventListener('change', (event) => {
        const cb = event.target.closest('.city');
        if (!cb) return;
		
        const id = parseInt(cb.dataset.id);
        const nb = neighborhoods.find(n => n.id === id);
		
        if (cb.checked) selectedNeighborhoods.push(nb);
        else selectedNeighborhoods = selectedNeighborhoods.filter(n => n.id !== id);
		
        showSelected();
	});
	
    // حذف یک منطقه از بالای فیلد
    selectedContainer.addEventListener('click', (e) => {
        const x = e.target.closest('.selected-neighborhoods-xBtn');
		if (!x) return;
		
		// --- اضافه کردن این خط ---
		e.stopPropagation(); 
		// -----------------------
		
		const id = parseInt(x.dataset.id);
		
		// حذف از آرایه
		selectedNeighborhoods = selectedNeighborhoods.filter(n => n.id !== id);
		
		// برداشتن تیک چک‌باکس در لیست (اگر رندر شده باشد)
		const checkbox = document.querySelector(`input[data-id="${id}"]`);
		if (checkbox) {
			checkbox.checked = false;
		}
		
		showSelected();
	});
	
    // حذف همه
    deleteAllBtn.addEventListener('click', () => {
        selectedNeighborhoods = [];
        document.querySelectorAll('#neighborhood-modal-container input.city').forEach(cb => cb.checked = false);
        showSelected();
	});
	
    // تایید
    neighborhoodSubmit?.addEventListener('click', () => {
        saveToLocalStorage('neighborhoods', selectedNeighborhoods);
		const span = document.querySelector('[data-filter-k="neighborhoods"]');
		
		if (span) {
			span.classList.remove('border-gray-300');
			span.classList.add(
			'border-red-500',
			'acitem',
			'font-bold',
			'text-red-700',
			'filterActive'
			);
		}
		
		const removeBtn = span.querySelector('button.remove-filter');
		
		if (removeBtn) {
			removeBtn.classList.remove('hidden');
		}
		
        // به‌روزرسانی متن دکمه انتخاب منطقه
        const btnText = document.querySelector('#neighborhood-btn-text');
        if (selectedNeighborhoods.length === 0) {
			const span = document.querySelector('[data-filter-k="neighborhoods"]');
			
			if (span) {
				span.classList.remove('border-red-500',
				'acitem',
				'font-bold',
				'text-red-700',
				'filterActive');
				span.classList.add(
				'border-gray-300'
				);
			}
			
            btnText.innerHTML = `انتخاب <svg class="main-svg size-5 text-secondary/60 rotate-90 text-base">
			<use href="#chevron-down"></use>
            </svg>`;
			} else if (selectedNeighborhoods.length === 1) {
            btnText.innerHTML = `1 مورد <svg class="main-svg size-5 text-secondary/60 rotate-90 text-base">
			<use href="#chevron-down"></use>
            </svg>`;
			} else {
            btnText.innerHTML = `${selectedNeighborhoods.length} مورد <svg class="main-svg size-5 text-secondary/60 rotate-90 text-base">
			<use href="#chevron-down"></use>
            </svg>`;
		}
        hideModal('neighborhood-modal');
		const neighborhoodIds = selectedNeighborhoods.map(n => n.id).join('|');
		
        // 3. افزودن پارامتر به URL و رفرش کردن صفحه
		if(selectedNeighborhoods.length == 0){
			deleteUrlSearchParam('neighborhoods',false);
			localStorage.removeItem('neighborhoods');
			filterPosts(); 
			}else{
			setUrlSearchParam('neighborhoods', neighborhoodIds,false);
			filterPosts(); 
		}
        
	});
	
    // جستجو
    neighborhoodSearch?.addEventListener('keyup', (e) => {
        const val = e.target.value;
        if (val) searchXBtn.classList.remove('hidden');
        else searchXBtn.classList.add('hidden');
		
        renderNeighborhoods(val);
	});
	
    searchXBtn?.addEventListener('click', () => {
        neighborhoodSearch.value = '';
        searchXBtn.classList.add('hidden');
        renderNeighborhoods();
	});
	
    showSelected();
	const btnText = document.querySelector('#neighborhood-btn-text');
	if (btnText) {
	if (selectedNeighborhoods.length === 0) {
		btnText.innerHTML = `انتخاب <svg class="main-svg size-5 text-secondary/60 rotate-90 text-base">
		<use href="#chevron-down"></use>
		</svg>`;
        } else if (selectedNeighborhoods.length === 1) {
		btnText.innerHTML = `1 مورد <svg class="main-svg size-5 text-secondary/60 rotate-90 text-base">
		<use href="#chevron-down"></use>
		</svg>`;
        } else {
		btnText.innerHTML = `${selectedNeighborhoods.length} مورد <svg class="main-svg size-5 text-secondary/60 rotate-90 text-base">
		<use href="#chevron-down"></use>
		</svg>`;
	}
	}
	showmodalneigh = () => {
        showModal('neighborhood-modal');
        neighborhoodSearch.value = '';
        searchXBtn.classList.add('hidden');
        renderNeighborhoods();
        showSelected();
	};
	resetneigh = () => {
		
		selectedNeighborhoods = [];
		showSelected();
	};
	
});
// const showmodalneigh = () => {
// showModal('neighborhood-modal');
// neighborhoodSearch.value = '';
// searchXBtn.classList.add('hidden');
// renderNeighborhoods();
// showSelected();
// }		

export {
    showmodalneigh,
	resetneigh
}
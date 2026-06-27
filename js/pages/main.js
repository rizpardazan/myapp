import {getPosts, showPosts} from "../utils/posts.js";
import {showmodalneigh,resetneigh} from "../utils/neighborhoodsModal.js";
import {deleteUrlSearchParam, getToken, getFromLocalStorage, getUrlSearchParam, setUrlSearchParam} from "../utils/utils.js";
import {getCategories, showCategories} from "../utils/categories.js";
import {
    baseUrl,
    calculateRelativeTime,
    saveToLocalStorage,
    showToast
} from "../utils/utils.js";
const loader = document.querySelector('#loader');
const postsLoader = document.querySelector('#postsLoader');
const postsContainer = document.querySelector('#postsContainer');
const categoryContainer = document.querySelector('#categoryContainer');
const hasPic = document.querySelector('#has-picture');
const hasExchange = document.querySelector('#has-exchange');
const minPrice = document.querySelector('#minPrice');
const maxPrice = document.querySelector('#maxPrice');
const priceInputX = document.querySelectorAll('.price-input-x');
const applyFilterBtn = document.getElementById('apply-filter-btn');
let isFiltering = false;
const mobileCategories = document.getElementById('mobileCategories');
const bottomSheet = document.getElementById('bottomSheet');
const bottomSheetPanel = document.getElementById('bottomSheetPanel');
const bsTitle = document.getElementById('bs-title');
const bsItems = document.getElementById('bs-items');
const bsSearch = document.getElementById('bs-search');
const bsBack = document.getElementById('bs-back');
let token = getToken();
let page = 1;
let totalPage = null;
let loading = false;
if (!getFromLocalStorage('cities')) {window.location.href = 'index.html'}
const isNeighborhoodActive = getUrlSearchParam('neighborhoods'); 
if (!isNeighborhoodActive) {
	saveToLocalStorage('neighborhoods', '');
}

// --- NEW: Define filterPosts function globally ---
const filterPosts = async () => {
    // Reset page to 1 for new filter application
    page = 0; 
	isFiltering=true;
	
    // loadMorePosts handles fetching new data based on current URL parameters
    await loadMorePosts(true);
};

// --- Helper function to create a filter chip HTML string ---


const pToEnNumber = (value) => {
    if (!value) return "";
    
    // ۱. تبدیل اعداد فارسی/عربی به انگلیسی
    const pDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
    const aDigits = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
    for (let i = 0; i < 10; i++) {
        value = value.toString().replace(pDigits[i], i).replace(aDigits[i], i);
	}
	
    // ۲. حذف هر چیزی که عدد نیست
    const cleanValue = value.toString().replace(/\D/g, "");
	return cleanValue;
    // ۳. سه رقم سه رقم جدا کردن
	// return cleanValue.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};



const numberToPersianWords = (num) => {
	if (num === 0) return 'صفر تومان';
	const units = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'];
	const ones = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
	const tens = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
	const hundreds = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
	
	function convertChunk(n) {
		let res = "";
		if (n >= 100) {
			res += hundreds[Math.floor(n / 100)] + " و ";
			n %= 100;
		}
		if (n >= 20) {
			res += tens[Math.floor(n / 10)] + " و ";
			n %= 10;
		}
		if (n > 0) {
			res += ones[n] + " و ";
		}
		return res.slice(0, -3);
	}
	
	let words = "";
	let unitIdx = 0;
	while (num > 0) {
		let chunk = num % 1000;
		if (chunk > 0) {
			let chunkWords = convertChunk(chunk);
			words = chunkWords + " " + units[unitIdx] + " و " + words;
		}
		num = Math.floor(num / 1000);
		unitIdx++;
	}
	return words.slice(0, -3).trim() + " تومان";
};


// --- Recursive function to find category or subcategory by ID (based on _id field) ---
// --- Recursive function to find category or subcategory by ID (based on _id field) ---
// ...
const findCategoryById = (categories, id) => {
	  //  if (!categories || !id) return null;
	
	    // تبدیل ID ورودی به رشته برای مقایسه دقیق با _id های موجود در JSON (که رشته هستند)
	    const searchId = String(id); 
	
	    for (const cat of categories) {
		        // 1. بررسی دسته فعلی
		        if (String(cat._id) === searchId) {
			            return cat; // دسته‌بندی پیدا شد
		        }
		        
		        // 2. بررسی زیردسته‌ها به صورت بازگشتی
		        if (cat.subCategories && cat.subCategories.length) {
			            const subCat = findCategoryById(cat.subCategories, id);
			            if (subCat) {
				                return subCat; // زیردسته‌بندی پیدا شد
			            }
		        }
	    }
	    return null; // **اصلاح شد**
};
// ...

const createChip = (text, iconSvgClass = null, isRemovable = false, isPrimaryButton = false, filterKey = null, isActive = false) => {
    let baseClasses = "flex items-center h-8 px-3 text-sm font-medium whitespace-nowrap border border-gray-300 rounded-full cursor-pointer transition-colors duration-200 text-gray-700 hover:bg-gray-50";
    
    if (isActive) {
        baseClasses = baseClasses.replace('border-gray-300', 'border-red-500 acitem font-bold text-red-700');
        baseClasses += ' filterActive';
	}
	
    let rawSvgContent = '';
    if (filterKey === 'main-filter-btn') {
        // آیکون فیلتر (شبیه kt-icon-tune)
        rawSvgContent = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="jss122" style="width: 100%; height: 100%;" fill="#be3d70"><path fill-rule="evenodd" clip-rule="evenodd" d="M18.997 5H19.998C20.552 5 21 5.448 21 6.001C21 6.555 20.552 7.003 19.998 7.003H18.997V7H17.002V7.999C17.002 8.552 16.554 9 16.001 9C15.447 9 14.999 8.552 14.999 7.999V6.998H15V5.003H14.999V4.002C14.999 3.449 15.447 3 16.001 3C16.554 3 17.002 3.449 17.002 4.002V5H18.997ZM5.00289 4.998H4.00189C3.44789 4.998 2.99989 5.447 2.99989 5.999C2.99989 6.553 3.44789 7.001 4.00189 7.001H5.00289V7H12.9999V5H5.00289V4.998ZM6.99899 10.0015C6.99899 9.4485 7.44699 9.0005 8.00099 9.0005C8.55399 9.0005 9.00199 9.4485 9.00199 10.0015V11.0035H8.99999V12.9975H9.00199V13.9995C9.00199 14.5525 8.55399 15.0005 8.00099 15.0005C7.44699 15.0005 6.99899 14.5525 6.99899 13.9995V13.0005H5.00299V13.0015H4.00199C3.44799 13.0015 2.99999 12.5525 2.99999 11.9995C2.99999 11.4465 3.44799 10.9985 4.00199 10.9985H5.00299V11.0005H6.99899V10.0015ZM19.998 11H18.997H11V13H18.997V13.003H19.998C20.552 13.003 21 12.554 21 12.001C21 11.448 20.552 11 19.998 11ZM18.997 17H19.998C20.552 17 21 17.448 21 18.001C21 18.554 20.552 19.003 19.998 19.003H18.997V19H13.002V19.999C13.002 20.552 12.554 21 12.001 21C11.447 21 10.999 20.552 10.999 19.999V18.998H11V17.003H10.999V16.002C10.999 15.449 11.447 15 12.001 15C12.554 15 13.002 15.449 13.002 16.002V17H18.997ZM4.00189 16.998H5.00289V17H8.99989V19H5.00289V19.001H4.00189C3.44789 19.001 2.99989 18.553 2.99989 17.999C2.99989 17.447 3.44789 16.998 4.00189 16.998Z"></path></svg>';
		} else if (filterKey === 'category-chip') {
        // آیکون دسته‌بندی (شبیه kt-icon-toc)
        rawSvgContent = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="jss122" style="width: 100%; height: 100%;" fill="#be3d70"><path d="M4 7.5C4.82843 7.5 5.5 6.82843 5.5 6C5.5 5.17157 4.82843 4.5 4 4.5C3.17157 4.5 2.5 5.17157 2.5 6C2.5 6.82843 3.17157 7.5 4 7.5Z"></path><path d="M8 7H20C20.55 7 21 6.55 21 6C21 5.45 20.55 5 20 5H8C7.45 5 7 5.45 7 6C7 6.55 7.45 7 8 7Z"></path><path d="M4 13.5C4.82843 13.5 5.5 12.8284 5.5 12C5.5 11.1716 4.82843 10.5 4 10.5C3.17157 10.5 2.5 11.1716 2.5 12C2.5 12.8284 3.17157 13.5 4 13.5Z"></path><path d="M20 11H8C7.45 11 7 11.45 7 12C7 12.55 7.45 13 8 13H20C20.55 13 21 12.55 21 12C21 11.45 20.55 11 20 11Z"></path><path d="M4 19.5C4.82843 19.5 5.5 18.8284 5.5 18C5.5 17.1716 4.82843 16.5 4 16.5C3.17157 16.5 2.5 17.1716 2.5 18C2.5 18.8284 3.17157 19.5 4 19.5Z"></path><path d="M20 17H8C7.45 17 7 17.45 7 18C7 18.55 7.45 19 8 19H20C20.55 19 21 18.55 21 18C21 17.45 20.55 17 20 17Z"></path></svg>';
		} else {
        // آیکون پیش‌فرض (خالی)
        rawSvgContent = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="jss122" style="width: 100%; height: 100%;"></svg>';
	}
	
    const iconHtml = iconSvgClass ? `<i class="${iconSvgClass} ml-1 text-xs">${rawSvgContent}</i>` : '';
	
    // ضربدر
    const removeButton = `
    <button 
	type="button"
	class="remove-filter flex items-center justify-center w-4 h-4 mr-1 font-bold rounded-full hover:bg-gray-200 focus:outline-none ${isActive && isRemovable ? '' : 'hidden'}"
	data-filter-k="${filterKey}"
	aria-label="حذف کردن ${text}"
    >
	<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" data-filter-k="${filterKey}"
	viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
	<path stroke-linecap="round" stroke-linejoin="round"
	d="M6 18L18 6M6 6l12 12" />
	</svg>
    </button>
    `;
	
    const tag = isPrimaryButton ? 'button' : 'div';
	
    return `
    <${tag} role="button" tabindex="0" class="raw-button-cd669 ${isPrimaryButton ? 'plain-f1b00' : ''}">
	<span class="${baseClasses}" data-filter-k="${filterKey}">
	${iconHtml}
	<span class="filter-text" ${filterKey ? `data-filter-key="${filterKey}"` : ''}>${text}</span>
	${removeButton}
	</span>
    </${tag}>
    `;
};

document.addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-filter');
    if (!btn) return;
	
    e.stopPropagation();
    e.preventDefault();
	
    // 🔹 گرفتن کلید خام
    const rawFilterKey = btn.dataset.filterK;
	
    // 🔹 حذف هر prefix از اول (مثلاً from_)
    const filterKey = rawFilterKey.replace(/^[a-zA-Z]+_/, '');
	
    // مخفی کردن خود ضربدر
    btn.classList.add('hidden');
	
    // ریست span مربوطه
    const span = document.querySelector(`[data-filter-k="${filterKey}"], [data-filter-k="${rawFilterKey}"]`);
    if (span) {
        span.classList.remove(
		'border-red-500',
		'acitem',
		'font-bold',
		'text-red-700',
		'filterActive'
        );
        span.classList.add('border-gray-300');
	}
	
    // حذف فیلتر از URL یا localStorage
    deleteUrlSearchParam(filterKey, false);
	deleteUrlSearchParam(`from_${filterKey}`, false);
	deleteUrlSearchParam(`to_${filterKey}`, false);
    if (filterKey == 'neighborhoods') {
		resetneigh();
		localStorage.removeItem('neighborhoods');
	}
	if (rawFilterKey == 'price') {
		//document.getElementById('price-minimum').value='';
		//	document.getElementById('price-maximum').value='';
		deleteUrlSearchParam('minPrice', false);
		deleteUrlSearchParam('maxPrice', false);
		
	}
	if (filterKey == 'category-chip') {
		const cleanUrl = window.location.origin + window.location.pathname;
		
		window.history.replaceState({}, document.title, cleanUrl);
		resetneigh();
		localStorage.removeItem('neighborhoods');
		//deleteUrlSearchParam('category', false);
		renderMobileFilters(null);
	}
    // آپدیت لیست پست‌ها
    filterPosts();
});





// --- Function to render all mobile filters ---


// --- Function to render all mobile filters ---
// --- Function to render all mobile filters ---
const renderMobileFilters = (activeCategory) => {
	
    const filterChipsContainer = document.querySelector('#filter-chips-container');
    if (!filterChipsContainer) return;
	
    filterChipsContainer.innerHTML = '';
    let filtersHtml = '';
    
    const filterIcon = 'kt-icon kt-icon-tune kt-icon--xs kt-chip__icon';
    const categoryIcon = 'kt-icon kt-icon-toc kt-icon--xs kt-chip__icon';
    
    // **********************************************
    // NEW LOGIC: Calculate Active Filter Count
    // **********************************************
    let activeFilterCount = 0;
    const urlParams = new URLSearchParams(window.location.search);
    const countedKeys = new Set(); 
	
    for (const [key, value] of urlParams.entries()) {
        if (value && key !== 'page' && key !== 'cityId') {
            if (key === 'minPrice' || key === 'maxPrice') {
                countedKeys.add('price');
				} else if ((key === 'hasPic' || key === 'exchange') && value === 'true') {
                countedKeys.add(key); 
				} else if (key === 'category') {
                countedKeys.add('category');
				} else {
                countedKeys.add(key);
			}
		}
	}
    
    const isCityActive = getUrlSearchParam('cityId'); 
    if (isCityActive) {
        countedKeys.add('city');
	}
	const isNeighborhoodsActive = getUrlSearchParam('neighborhoods'); 
    if (isNeighborhoodsActive) {
        countedKeys.add('neighborhoods');
	}
	
    activeFilterCount = countedKeys.size;
    
    const filterChipText = activeFilterCount > 0 ? `${activeFilterCount} فیلتر` : 'فیلتر';
    const isAnyFilterActive = activeFilterCount > 0;
    // **********************************************
    
    // 1. Main Filter Button: نمایش تعداد فیلترهای فعال
	// filtersHtml += createChip(filterChipText, filterIcon, false, true, 'main-filter-btn', isAnyFilterActive);
	
    // 2. Active Category Chip (قابل حذف)
    const categoryId = getUrlSearchParam('category');
    if (activeCategory && activeCategory.title && categoryId) {
        filtersHtml += createChip(activeCategory.title, categoryIcon, true, false, 'category-chip', true);
	}
    
    // 3. Default/Static Filters 
    const minPriceValue = getUrlSearchParam('minPrice');
    const maxPriceValue = getUrlSearchParam('maxPrice');
    const isPriceActive = !!minPriceValue || !!maxPriceValue; 
    
	filtersHtml += createChip('منطقه', null, true, false, 'neighborhoods', isNeighborhoodsActive);
    filtersHtml += createChip('قیمت', null, true, false, 'price', isPriceActive);
    
    const hasPicActive = getUrlSearchParam('hasPic') === 'true';
    //filtersHtml += createChip('فقط عکس دار', null, hasPicActive, false, 'has-pic', hasPicActive);
    
    const hasExchangeActive = getUrlSearchParam('exchange') === 'true';
    //filtersHtml += createChip('معاوضه', null, hasExchangeActive, false, 'exchange', hasExchangeActive);
	
    // 4. Dynamic Category Filters 
    if (activeCategory && activeCategory.filters && activeCategory.filters.length > 0) {
		activeCategory.filters.forEach(filter => {
			const filterKey = filter.slug; // کلید مشترک برای همه انواع
			
			// ۱. اگر فیلتر از نوع Selectbox باشد
			if (filter.type === 'selectbox') {
				const isDynamicFilterActive = getUrlSearchParam(filterKey);
				filtersHtml += createChip(filter.name, null, true, false, filterKey, isDynamicFilterActive);
			}
			
			// ۲. اگر فیلتر از نوع Checkbox باشد (بولی)
			else if (filter.type === 'checkbox') {
				const isActive = getUrlSearchParam(filterKey) === '1' || getUrlSearchParam(filterKey) === 'true';
				filtersHtml += createChip(filter.name, null,true, false, filterKey, isActive);
			}
			
			// ۳. اگر فیلتر از نوع Textbox باشد (جدید)
			else if (filter.type === 'textbox') {
				
				const textValue = getUrlSearchParam(filterKey); // مقدار تایپ شده در URL را می‌گیریم
				const isActive = textValue && textValue.length > 0;
				
				// در اینجا اگر مقداری تایپ شده باشد، همان مقدار را نشان می‌دهیم، در غیر این صورت نام فیلتر را
				const displayLabel = isActive ? `${filter.name}: ${textValue}` : filter.name;
				
				filtersHtml += createChip(displayLabel, null, true, false, filterKey, isActive);
			}
		});
	}
    
    // 5. Append to DOM
    filterChipsContainer.innerHTML = filtersHtml;
    
    // 6. ADD LISTENERS: ارسال activeCategory به تابع
    addMobileFilterListeners(activeCategory);
};





// --- Add click listeners to the dynamically created chips ---
// --- Add click listeners to the dynamically created chips ---

// --- Add click listeners to the dynamically created chips ---
// --- Add click listeners to the dynamically created chips ---
const addMobileFilterListeners = (activeCategory) => {
    const chips = document.querySelectorAll('#filter-chips-container [data-filter-key]');
	
    chips.forEach(chip => {
        chip.addEventListener('click', (event) => {
            const filterKey = chip.getAttribute('data-filter-key');
			
            // --- گام ۱: پیدا کردن دیتای فیلتر از لیست فیلترهای داینامیک ---
            let dynamicFilter = null;
            if (activeCategory && activeCategory.filters) {
                dynamicFilter = activeCategory.filters.find(f => f.slug === filterKey);
			}
			
            // --- گام ۲: مدیریت فیلترهای ثابت (Static) سیستم ---
            
            // الف) فیلترهای سوئیچی (بولی) مثل عکس‌دار یا معاوضه
            if (filterKey === 'has-pic' || filterKey === 'exchange') {
                let paramName = filterKey === 'has-pic' ? 'hasPic' : 'exchange';
                const isActive = getUrlSearchParam(paramName) === 'true';
				
                if (isActive) {
                    deleteUrlSearchParam(paramName, true);
					} else {
                    setUrlSearchParam(paramName, 'true', true);
				}
                return;
			}
			
            // ب) فیلتر قیمت (استاتیک)
            if (filterKey === 'price') {
                openPriceFilterModal();
                return;
			}
			
            // ج) حذف فیلتر دسته‌بندی
            if (filterKey === 'category-chip') {
                deleteUrlSearchParam('category', true);
                return;
			}
			
            // د) فیلتر شهر یا منطقه
            if (filterKey === 'neighborhoods') {
                // تابع مربوط به باز کردن باتم‌شیت شهر را اینجا صدا بزنید
				showmodalneigh();
                return;
			}
			
            // --- گام ۳: مدیریت فیلترهای داینامیک (بر اساس dynamicFilter پیدا شده) ---
            if (dynamicFilter) {
                
                // ۱. اگر فیلتر از نوع Textbox و بصورت بازه (Range) باشد
                if (dynamicFilter.type === 'textbox' && (dynamicFilter.is_range === 1 || dynamicFilter.is_range === true)) {
                    openRangeFilterModal(dynamicFilter);
                    return;
				}
				
                // ۲. اگر فیلتر از نوع Selectbox باشد
                if (dynamicFilter.type === 'selectbox') {
                    openSelectboxFilterModal(dynamicFilter);
                    return;
				}
				
                // ۳. اگر فیلتر از نوع Checkbox داینامیک باشد
                if (dynamicFilter.type === 'checkbox') {
                    const isActive = getUrlSearchParam(filterKey) === '1' || getUrlSearchParam(filterKey) === 'true';
                    if (isActive) {
						isFiltering=true;
                        deleteUrlSearchParam(filterKey, false);
						filterPosts();
						const span = document.querySelector(`[data-filter-k="${filterKey}"]`);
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
						// فرض: این کد داخل همون جاییه که span کلیک شده
						const removeBtn = span.querySelector('button.remove-filter');
						
						if (removeBtn) {
							removeBtn.classList.add('hidden');
						}
						
						} else {
						isFiltering=true;
                        setUrlSearchParam(filterKey, 'true', false);
						filterPosts();
						const span = document.querySelector(`[data-filter-k="${filterKey}"]`);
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
						// فرض: این کد داخل همون جاییه که span کلیک شده
						const removeBtn = span.querySelector('button.remove-filter');
						
						if (removeBtn) {
							removeBtn.classList.remove('hidden');
						}
						
						
					}
                    return;
				}
			}
            
            // ۴. مدیریت دکمه "فیلترها" (باز کردن پنل کناری در موبایل)
            if (filterKey === 'main-filter-btn') {
                openMainFilterSidebar(); // تابعی که پنل اصلی فیلترها را باز می‌کند
                return;
			}
		});
	});
};
// ... (بقیه توابع: findCategoryById و ...)

// ++++++++++++++++ START: NEW MODAL LOGIC FOR DYNAMIC FILTERS ++++++++++++++++

// Helper functions to manage modals, assuming a global overlay with id 'modal-overlay'
const showModal = (modalId) => {
    const modal = document.getElementById(modalId);
    const overlay = document.getElementById('modal-overlay');
    if (modal) modal.classList.remove('hidden');
    if (overlay) overlay.classList.remove('hidden');
};

const hideModal = (modalId) => {
    const modal = document.getElementById(modalId);
    const overlay = document.getElementById('modal-overlay');
    if (modal) modal.classList.add('hidden');
    if (overlay) overlay.classList.add('hidden');
};

const openMultiSelectModal = (filterData) => {
	
    // 1. Create modal HTML if it doesn't exist
    if (!document.querySelector('#multi-select-modal')) {
        const modalTemplate = `
        <section id="multi-select-modal" class="fixed inset-0 flex justify-center items-center z-60 hidden">
		<div class="w-full md:w-125 max-md:h-dvh max-md:overflow-auto">
		<div class="bg-bgGray rounded-md shadow-box">
		<header class="sticky top-0 bg-bgGray flex flex-col gap-y-5 py-6 px-4 sm:px-8 shadow-one z-50">
		<div class="flex items-center justify-between">
		<h3 id="multi-select-modal-title" class="text-secondary text-lg cursor-pointer"></h3>
		<div id="multi-select-delete-all" class="text-red px-2 py-1 rounded-full text-xs hover:bg-red/10 cursor-pointer hidden">
		حذف همه
		</div>
		</div>
		<div id="multi-select-selected-container" class="flex flex-wrap gap-x-3 gap-y-2 px-px cursor-pointer">
		</div>
		<div class="">
		<div class="relative">
		<input type="text" placeholder="جستجو..." id="multi-select-search" autocomplete="off" class="w-full py-2 px-10 border border-secondary/30 rounded-md text-secondary/80 text-sm">
		<svg class="size-5 absolute top-2.5 right-3 text-secondary/60 cursor-pointer">
		<use href="#magnifying-glass"></use>
		</svg>
		<svg id="multi-select-search-x-btn" class="size-5 absolute top-2.5 left-3 text-secondary/60 cursor-pointer hover:bg-secondary/20 rounded-full hidden">
		<use href="#x-mark"></use>
		</svg>
		</div>
		</div>
		</header>
		<main class="md:h-[400px] overflow-auto custom-scroll mx-px px-4 sm:px-8 py-2">
		<div id="multi-select-options-container" class="divide-y divide-secondary/10"></div>
		</main>
		<footer class="sticky bottom-0 shadow-one bg-bgGray border-t border-secondary/20 px-4 pt-4 sm:px-8 sm:py-4">
		<div class="flex gap-x-4">
		<button id="multi-select-cancel-btn" class="flex-1 text-secondary border border-secondary py-2 hover:bg-darkGray transition-colors rounded-sm cursor-pointer">
		انصراف
		</button>
		<button id="multi-select-submit-btn" class="flex-1 text-white bg-red py-2 hover:bg-[#c35767] transition-colors rounded-sm cursor-pointer">
		تایید
		</button>
		</div>
		</footer>
		</div>
		</div>
        </section>
        `;
        document.body.insertAdjacentHTML("beforeend", modalTemplate);
	}
	
    // 2. Get elements and data
    const modal = document.querySelector('#multi-select-modal');
    const modalContent = modal.querySelector('.bg-bgGray');
    const titleEl = document.querySelector('#multi-select-modal-title');
    const optionsContainer = document.querySelector('#multi-select-options-container');
    const submitBtn = document.querySelector('#multi-select-submit-btn');
    const cancelBtn = document.querySelector('#multi-select-cancel-btn');
    const selectedContainer = document.querySelector('#multi-select-selected-container');
    const searchInput = document.querySelector('#multi-select-search');
    const searchXBtn = document.querySelector('#multi-select-search-x-btn');
    const deleteAllBtn = document.querySelector('#multi-select-delete-all');
	
    const { slug, name, options } = filterData;
    const activeValues = getUrlSearchParam(slug)?.split('|') || [];
	
    const getOptionValue = opt => (typeof opt === 'object' ? opt.value : opt);
    const getOptionText = opt => (typeof opt === 'object' ? opt.text : opt);
	
    let selectedOptions = options.filter(opt => activeValues.includes(String(getOptionValue(opt))));
	
    // 3. Define render/show functions
    function renderOptions(filter = '') {
        optionsContainer.innerHTML = '';
        const list = filter ? options.filter(opt => getOptionText(opt).toLowerCase().includes(filter.toLowerCase())) : options;
		
        list.forEach(opt => {
            const value = getOptionValue(opt);
            const text = getOptionText(opt);
            const isChecked = selectedOptions.some(sel => String(getOptionValue(sel)) === String(value)) ? 'checked' : '';
            const div = document.createElement('div');
            div.className = "flex items-center justify-between py-3 px-2 cursor-pointer hover:bg-secondary/5";
            div.innerHTML = `
			<label class="flex items-center gap-x-2 w-full cursor-pointer">
			<input type="checkbox" data-value="${value}" class="dynamic-filter-option" ${isChecked}>
			<span class="text-secondary/80">${text}</span>
			</label>
            `;
            optionsContainer.appendChild(div);
		});
	}
	
    function showSelected() {
        selectedContainer.innerHTML = '';
        deleteAllBtn.classList.toggle('hidden', selectedOptions.length === 0);
		
        selectedOptions.forEach(opt => {
            const value = getOptionValue(opt);
            const text = getOptionText(opt);
            const div = document.createElement('div');
            div.className = "bg-secondary/10 text-secondary/80 px-3 py-1 rounded-full text-xs flex items-center gap-x-2  border border-red-500";
            div.innerHTML = `${text} <span data-value="${value}" class="selected-option-x-btn cursor-pointer text-red">x</span>`;
            selectedContainer.appendChild(div);
		});
	}
	
    // This object will hold our event handler functions
    const eventHandlers = {
        handleCancel: () => hideModal('multi-select-modal'),
        handleOverlayClick: (event) => {
            if (!modalContent.contains(event.target)) {
                hideModal('multi-select-modal');
			}
		},
        handleSubmit: () => {
            const finalValues = selectedOptions.map(opt => getOptionValue(opt)).join('|');
            hideModal('multi-select-modal');
			const displayTextElement = document.getElementById(`displayText_${slug}`);
			
            if (finalValues) {
                setUrlSearchParam(slug, finalValues, false);
				const activeValues = getUrlSearchParam(slug)?.split('|') || [];
				const displayText = activeValues.length > 0 ? `${activeValues.length} مورد` : 'انتخاب';
				displayTextElement.innerHTML=displayText;
				isFiltering=true;
				filterPosts();
				} else {
                deleteUrlSearchParam(slug, false);
				const activeValues = getUrlSearchParam(slug)?.split('|') || [];
				const displayText = activeValues.length > 0 ? `${activeValues.length} مورد` : 'انتخاب';
				displayTextElement.innerHTML=displayText;
				isFiltering=true;
				filterPosts();
			}
		},
        handleCheckboxChange: (event) => {
            const cb = event.target.closest('.dynamic-filter-option');
            if (!cb) return;
            const value = cb.dataset.value;
            const option = options.find(opt => String(getOptionValue(opt)) === value);
			
            if (cb.checked) {
                if (!selectedOptions.some(sel => String(getOptionValue(sel)) === value)) {
                    selectedOptions.push(option);
				}
				} else {
                selectedOptions = selectedOptions.filter(opt => String(getOptionValue(opt)) !== value);
			}
            showSelected();
		},
        // =================================================
        // CORRECTED LOGIC FOR REMOVING A SELECTED ITEM
        // =================================================
        handleRemoveSelected: (e) => {
            const x = e.target.closest('.selected-option-x-btn');
            if (!x) return;
			e.stopPropagation();
			
            const valueToRemove = x.dataset.value;
			
            // Find the index of the option to remove from the selectedOptions array
            const indexToRemove = selectedOptions.findIndex(opt => String(getOptionValue(opt)) === valueToRemove);
			
            // If the item is found, remove it using splice
            if (indexToRemove > -1) {
                selectedOptions.splice(indexToRemove, 1);
			}
			
            // Uncheck the corresponding checkbox in the main options list
            const checkbox = optionsContainer.querySelector(`input[data-value="${valueToRemove}"]`);
            if (checkbox) {
                checkbox.checked = false;
			}
			
            // Re-render the selected items container to reflect the change
            showSelected();
		},
        // =================================================
        handleDeleteAll: () => {
            selectedOptions = [];
            optionsContainer.querySelectorAll('input.dynamic-filter-option').forEach(cb => cb.checked = false);
            showSelected();
		},
        handleSearch: (e) => {
            const val = e.target.value;
            searchXBtn.classList.toggle('hidden', !val);
            renderOptions(val);
		},
        handleClearSearch: () => {
            searchInput.value = '';
            searchXBtn.classList.add('hidden');
            renderOptions();
		}
	};
	
    // Function to remove all event listeners
    const cleanupEventListeners = () => {
        cancelBtn.removeEventListener('click', eventHandlers.handleCancel);
        modal.removeEventListener('click', eventHandlers.handleOverlayClick);
        submitBtn.removeEventListener('click', eventHandlers.handleSubmit);
        optionsContainer.removeEventListener('change', eventHandlers.handleCheckboxChange);
        selectedContainer.removeEventListener('click', eventHandlers.handleRemoveSelected);
        deleteAllBtn.removeEventListener('click', eventHandlers.handleDeleteAll);
        searchInput.removeEventListener('keyup', eventHandlers.handleSearch);
        searchXBtn.removeEventListener('click', eventHandlers.handleClearSearch);
	};
	
    // Add event listeners
    cleanupEventListeners(); // Clean up any previous listeners first
    cancelBtn.addEventListener('click', eventHandlers.handleCancel);
    modal.addEventListener('click', eventHandlers.handleOverlayClick);
    submitBtn.addEventListener('click', eventHandlers.handleSubmit);
    optionsContainer.addEventListener('change', eventHandlers.handleCheckboxChange);
    selectedContainer.addEventListener('click', eventHandlers.handleRemoveSelected);
    deleteAllBtn.addEventListener('click', eventHandlers.handleDeleteAll);
    searchInput.addEventListener('keyup', eventHandlers.handleSearch);
    searchXBtn.addEventListener('click', eventHandlers.handleClearSearch);
	
    // Initial state setup
    titleEl.textContent = name;
    searchInput.value = '';
    searchXBtn.classList.add('hidden');
    renderOptions();
    showSelected();
    showModal('multi-select-modal');
	
    // Cleanup listeners when modal is hidden
    const observer = new MutationObserver((mutations) => {
        if (modal.classList.contains('hidden')) {
            cleanupEventListeners();
            observer.disconnect();
		}
	});
    observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
};

// ++++++++++++++++ END: NEW MODAL LOGIC FOR DYNAMIC FILTERS ++++++++++++++++


//قیمت 













const persianMap = {
	'۰':'0','۱':'1','۲':'2','۳':'3','۴':'4',
	'۵':'5','۶':'6','۷':'7','۸':'8','۹':'9',
	'٠':'0','١':'1','٢':'2','٣':'3','٤':'4',
	'٥':'5','٦':'6','٧':'7','٨':'8','٩':'9'
};

function normalize(el) {
	const v = el.value;
	const converted = v
	.replace(/[۰-۹٠-٩]/g, d => persianMap[d])
	.replace(/[^0-9]/g, '');
	
	if (v !== converted) {
		const pos = el.selectionStart;
		el.value = converted;
		el.setSelectionRange(pos, pos);
	}
}

function getCleanNumber(str) {
    if (!str) return "";
    return str
	.toString()
	.replace(/[۰-۹٠-٩]/g, d => persianMap[d])
	.replace(/[^0-9]/g, '');
}
async function fetchConversations() {
	
	try {
		const res = await fetch(`${baseUrl}/chat/conversations`, {
			headers: { 'Authorization': `Bearer ${token}` }
		});
		
		const json = await res.json();
		if (!json.success) return;
		
		let items = json.data.conversations || [];
		
		// مرتب‌سازی نزولی بر اساس last_message_at
		items.sort((a, b) => {
			const dateA = new Date(a.last_message_at).getTime() || 0;
			const dateB = new Date(b.last_message_at).getTime() || 0;
			return dateA - dateB; // جدیدترین‌ها اول
		});
		
	
		
		return items;
		
		} catch (err) {
		console.error(err);
	}
}	
// تابع کمکی برای آپدیت کردن متن و نمایش هر دو Badge (موبایل و دسکتاپ)
function updateChatBadges(totalUnread) {
    const badgeLaptop = document.getElementById('chat-badge-laptop');
    const badgeMobile = document.getElementById('chat-badge-mobile');
    
    // مشخص کردن متنی که باید داخل دایره نشان داده شود
    let badgeText = '';
    if (totalUnread > 99) {
        badgeText = '+99';
    } else if (totalUnread > 0) {
        badgeText = totalUnread.toString();
    }

    // اعمال روی نشانگر دسکتاپ
    if (badgeLaptop) {
        if (totalUnread > 0) {
            badgeLaptop.textContent = badgeText;
            badgeLaptop.classList.remove('hidden');
        } else {
            badgeLaptop.classList.add('hidden');
        }
    }

    // اعمال روی نشانگر موبایل
    if (badgeMobile) {
        if (totalUnread > 0) {
            badgeMobile.textContent = badgeText;
            badgeMobile.classList.remove('hidden');
        } else {
            badgeMobile.classList.add('hidden');
        }
    }
}

// تابعی برای اجرای مداوم و محاسبه مقادیر unread_count
async function startChatNotificationPolling() {
	if (typeof token === 'undefined' || !token) {token=getToken();}
 
    if (typeof token === 'undefined' || !token) {
        return; 
    }

    const checkMessages = async () => {
        const conversations = await fetchConversations();
        
        if (conversations && Array.isArray(conversations)) {
            // محاسبه مجموع فیلدهای unread_count موجود در آبجکت‌ها
            const totalUnread = conversations.reduce((sum, item) => {
                return sum + (parseInt(item.unread_count) || 0);
            }, 0);

            // به روز رسانی ظاهر هدرها
            updateChatBadges(totalUnread);
        }
    };

    // اجرای بلافاصله در ابتدای لود صفحه
    await checkMessages();

    // تنظیم اجرای خودکار دقیقاً هر ۵ ثانیه یکبار (5000 میلی‌ثانیه)
    setInterval(async () => {
        await checkMessages();
    }, 5000);
}



window.addEventListener('load', async () => {
	 
	
	// function normalize(el) {
    // const v = el.value;
	
    // let converted = v.replace(/[۰-۹٠-٩]/g, d => persianMap[d]);
    
	
    // let rawNumber = converted.replace(/[^0-9]/g, '');
    
	
    // let formatted = formatNumber(rawNumber);
    
    // if (v !== formatted) {
	// const pos = el.selectionStart;
	// el.value = formatted;
	// el.setSelectionRange(pos + (formatted.length - v.length), pos + (formatted.length - v.length));
    // }
	// }
	// روی input و keyup (برای iOS)
	// document.addEventListener('input', e => {
	// if (e.target.tagName === 'INPUT' && e.target.inputMode === 'numeric') {
	// normalize(e.target);
	// }
	// });
	
	// document.addEventListener('keyup', e => {
	// if (e.target.tagName === 'INPUT' && e.target.inputMode === 'numeric') {
	// normalize(e.target);
	// }
	// });
	
	// برای inputهایی که بعداً ساخته می‌شوند
	const observer = new MutationObserver(mutations => {
		mutations.forEach(m => {
			m.addedNodes.forEach(node => {
				if (node.nodeType === 1) {
					const inputs = node.querySelectorAll?.('input[inputmode="numeric"]');
					inputs?.forEach(input => {
						//normalize(input);
					});
				}
			});
		});
	});
	
	observer.observe(document.body, { childList: true, subtree: true });
    const cities = getFromLocalStorage('cities');
	
    if (!cities) {window.location.href = 'index.html'}
	
    document.title = `نیساک ${cities[0].name}  ${cities.length > 1 ? ' و '+ (cities.length - 1) + ' شهر دیگر - ' : '-'} آگهی های رایگان خرید، فروش | نیساک`
	
    const res = await Promise.allSettled([getPosts(), getCategories()]);
	
	
	// ================================
	// Mobile Categories (Main + Sub) - using already loaded categories
	// ================================
	
	const mobileCategories = document.getElementById('mobileCategories');
	const bottomSheet = document.getElementById('bottomSheet');
	const bottomSheetPanel = document.getElementById('bottomSheetPanel');
	const bsTitle = document.getElementById('bs-title');
	const bsItems = document.getElementById('bs-items');
	const bsSearch = document.getElementById('bs-search');
	const bsBack = document.getElementById('bs-back');
	
	// categories متغیر که از قبل از categories.js گرفته شده
	// const categories = res[1].value;
	
	function showMobileCategories(categories) {
	//const mobileCategories = document.getElementById('mobileCategories'); // پیدا کردن عنصر در لحظه اجرا

    if (mobileCategories) {
      mobileCategories.innerHTML = "";
    
		
		
		categories.forEach(cat => {
			mobileCategories.innerHTML += `
            <div class="flex flex-col items-center text-xs cursor-pointer"
			data-id="${cat._id}" data-title="${cat.title}">
			<div class=" rounded-xl bg-gray-100 flex items-center justify-center catimgc">
			<img src="${baseUrl}/${cat.image || 'storage/category/default-cat.png'}" class="catimg" />
			</div>
			<p class="mt-1">${cat.title}</p>
            </div>
			`;
		});
		
		// Click Listener برای باز کردن Bottom Sheet
		document.querySelectorAll('#mobileCategories div').forEach(item => {
			item.addEventListener('click', () => {
				const catId = item.dataset.id;
				const catTitle = item.dataset.title;
				const category = categories.find(c => c._id === catId);
				if (category) {
					openBottomSheetWithCategory(category);
				}
			});
		});
	}
	}
	
	// باز کردن Bottom Sheet با زیر دسته ها
	function openBottomSheetWithCategory(category) {
		const bsFooter = document.getElementById('bs-footer');
		
		
        bsFooter.classList.add('hidden');
		bsTitle.textContent = category.title;
		bsSearch.value = '';
		bsItems.innerHTML = '';
		
		// اضافه کردن زیر دسته‌ها
		if (category.subCategories && category.subCategories.length) {
			
			// --- گزینه "همه آگهی‌های دسته مادر" ---
			const allDiv = document.createElement('div');
			allDiv.className = "flex justify-between items-center p-2 border rounded-lg cursor-pointer border-gray border-radius-4px";
			allDiv.innerHTML = `
			<div class="flex items-center gap-2" onclick="categoryClickHandler('${category._id}');">
            <img src="${category.image || '/default-cat.png'}" class="w-8 h-8 rounded" style="display:none;"/>
            <p>همه آگهی‌های ${category.title}</p>
			</div>
			<span>›</span>
			`;
			bsItems.appendChild(allDiv);
			
			// --- لیست زیر دسته‌ها ---
			category.subCategories.forEach(sub => {
				const div = document.createElement('div');
				div.className = "flex justify-between items-center p-2 border rounded-lg cursor-pointer border-gray border-radius-4px transition-colors duration-150 ease-linear";
				
				div.innerHTML = `
				<div class="flex items-center gap-2" onclick="categoryClickHandler('${sub._id}')">
                <img src="${sub.image || '/default-cat.png'}" class="w-8 h-8 rounded" style="display:none;" />
                <p>${sub.title}</p>
				</div>
				${sub.subCategories && sub.subCategories.length ? '<span>›</span>' : ''}
				`;
				
				bsItems.appendChild(div);
			});
		}
		
		
		// اضافه کردن گزینه "همه آگهی‌های دسته مادر"
		const allAdsDiv = document.createElement('div');
		allAdsDiv.className = "flex justify-between items-center p-2 border rounded-lg cursor-pointer mt-2 bg-gray-100 border-gray border-radius-4px";
		allAdsDiv.innerHTML = `
        <p>بازگشت به صفحه اصلی</p>
		`;
		allAdsDiv.addEventListener('click', () => {
		closeBottomSheet();
			categoryClickHandler('');
			
		});
		bsItems.appendChild(allAdsDiv);
		
		openBottomSheet();
	}
	
	
	// Bottom Sheet Controls
	function openBottomSheet() {
	
		bottomSheet.classList.remove('hidden');
		setTimeout(() => {
			bottomSheetPanel.classList.remove('-translate-y-full');
		}, 10);
	}
	
	function closeBottomSheet() {
		bottomSheetPanel.classList.add('-translate-y-full');
		setTimeout(() => {
			bottomSheet.classList.add('hidden');
		}, 300);
	}
	if(bsBack){
	bsBack.addEventListener('click', closeBottomSheet);
	bottomSheet.addEventListener('click', e => {
		if (e.target === bottomSheet) closeBottomSheet();
	});
	}
	// جستجوی زیر دسته‌ها
	if(bsSearch){
	bsSearch.addEventListener('input', () => {
		const value = bsSearch.value.trim();
		const items = bsItems.querySelectorAll('div');
		items.forEach(item => {
			item.style.display = item.innerText.includes(value) ? "flex" : "none";
		});
	});
	}
	
    const posts = res[0].value.data.posts;
    const categories = res[1].value;
	
	 if (mobileCategories) {
        showMobileCategories(categories);
    }
	
    const categoriesResponse = res[1].value;
    //const allCategories = categoriesResponse && categoriesResponse.data && categoriesResponse.data.categories ? categoriesResponse.data.categories : [];
    const allCategories = categories;
    
	showMobileCategories(categoriesResponse);
	
    // ===========================================
    // Mobile Filter Chips Logic - NEW AND IMPROVED
    // ===========================================
    const categoryId = getUrlSearchParam('category');
    let activeCategory = null;
	
    if (allCategories.length && categoryId) {
        // پیدا کردن شیء کامل دسته‌بندی فعال با استفاده از تابع بازگشتی
        activeCategory = findCategoryById(allCategories, categoryId);
	}
    
    // رندر کردن نوار فیلترها (activeCategory شامل آرایه filters است)
    renderMobileFilters(activeCategory);
    // ===========================================
    // END Mobile Filter Chips Logic
    // ===========================================
	
	
    loader.classList.add('hidden');
	
    showPosts(posts, postsContainer);
   // showCategories(categories, categoryContainer);
   if (mobileCategories) {
        showCategories(categories, categoryContainer);
    }
	// ================================================
    // NEW: Desktop Dynamic Filter Button Listeners
    // ================================================
	const filtersContainerElement = document.querySelector('#filters-container');
	if (filtersContainerElement) {
        showMobileCategories(categories);
    
    filtersContainerElement.addEventListener('click', (event) => {
        const button = event.target.closest('.dynamic-filter-button');
        if (!button) return;
		
        const currentCategoryId = getUrlSearchParam('category');
        if (!currentCategoryId || !allCategories.length) return;
		
        const currentActiveCategory = findCategoryById(allCategories, currentCategoryId);
        if (!currentActiveCategory || !currentActiveCategory.filters) return;
		
        const slug = button.dataset.filterSlug;
        const filterData = currentActiveCategory.filters.find(f => f.slug === slug && f.type === 'selectbox');
		
        if (filterData) {
            // ALWAYS call the new unified modal for a consistent experience
            openMultiSelectModal(filterData);
		}
	});
	}	
    window.addEventListener('scroll', () => {
        const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 100;
        if (nearBottom && !loading && posts.length) {
            loadMorePosts(false);
		}
	});
	
    window.addEventListener('storage', (event) => {
        if (event.key === 'refreshPosts') {
            page = 1;
            totalPage = null;
            loading = false;
			
            loadMorePosts(true);
		}
	})
	
    // static filters
    const maxPriceValue = getUrlSearchParam('maxPrice');
    const minPriceValue = getUrlSearchParam('minPrice');
	
    if (getUrlSearchParam('exchange')) {
        hasExchange.checked = true;
		
        page = 1;
        await loadMorePosts(true);
	}
    if (maxPriceValue) {
        maxPrice.value = Number(maxPriceValue).toLocaleString();
        maxPrice.nextElementSibling.classList.add('hidden');
        maxPrice.nextElementSibling.nextElementSibling.classList.remove('hidden');
        page = 1;
		isFiltering=true;
        await loadMorePosts(true);
	}
    if (minPriceValue) {
        minPrice.value = Number(minPriceValue).toLocaleString();
        minPrice.nextElementSibling.classList.add('hidden');
        minPrice.nextElementSibling.nextElementSibling.classList.remove('hidden');
        page = 1;
		isFiltering=true;
        await loadMorePosts(true);
	}
	
  //  priceFilterInput?.forEach((input) => {
   //     const parent = input.parentElement;
   //     const p = parent.querySelector('p');
   //     const svg = parent.querySelector('svg');
		
   //     input.addEventListener('input', (e) => {
     //       const value = input.value.replace(/,/g, "");
    //       input.value = '';
    //        if (!isNaN(value) && value) {
    //            input.value = Number(value).toLocaleString();
//}
			
     //       if (input.value !== "") {
      //          p.classList.add('hidden');
     //           svg.classList.remove('hidden');
	//			} else {
    //            p.classList.remove('hidden');
    //            svg.classList.add('hidden');
	//		}
	//	});
		
    //    svg.addEventListener('click', async () => {
    //        input.value = "";
    //        p.classList.remove('hidden');
    //        svg.classList.add('hidden');
     //       deleteUrlSearchParam(`${input.id}`, false);
			
     //       page = 1;
     //       await loadMorePosts(true);
	//	})
	//});
	if (hasPic) {
      
    hasPic.addEventListener('change', () => {
        let filteredPosts = [...posts];
		
        if (hasPic.checked) {
            filteredPosts = filteredPosts.filter(post => post.pics.length);
		}
		
        showPosts(filteredPosts, postsContainer);
	});
	}
	if (hasExchange) {
    hasExchange.addEventListener('change', async () => {
        if (hasExchange.checked) {
            setUrlSearchParam('exchange', 'true', false);
			}else {
            deleteUrlSearchParam('exchange', false);
		}
		isFiltering=true;
        page = 1;
        await loadMorePosts(true);
	});
	}
	if (minPrice) {
    minPrice.addEventListener('blur', async () => {
		let urlmp=getUrlSearchParam('minPrice');
		if(urlmp == null){urlmp='';}
		
		if( urlmp != minPrice.value.replace(/,/g, '').trim() ){
			if (minPrice.value.replace(/,/g, '').trim() != "" && minPrice.value.replace(/,/g, '').trim() != "0"){
				setUrlSearchParam('minPrice', minPrice.value.replace(/,/g, ''), false)
				}else {
				deleteUrlSearchParam('minPrice', false);
			}
			isFiltering=true;
			page = 0;
			await loadMorePosts(true);
		}
	});
	}
	if (maxPrice) {
    maxPrice.addEventListener('blur', async () => {
		let urlmp=getUrlSearchParam('maxPrice');
		if(urlmp == null){urlmp='';}
		if( urlmp != maxPrice.value.replace(/,/g, '').trim() ){
			if (maxPrice.value.replace(/,/g, '').trim() != "" && maxPrice.value.replace(/,/g, '').trim() != "0"){
				setUrlSearchParam('maxPrice', maxPrice.value.replace(/,/g, ''), false)
				}else {
				deleteUrlSearchParam('maxPrice', false);
			}
			isFiltering=true;
			page = 0;
			await loadMorePosts(true);
		}
	});
	}
	if (minPrice) {
    minPrice.addEventListener('keyup', async (e) => {
        if (e.keyCode === 13){
			let urlmp=getUrlSearchParam('minPrice');
			if(urlmp == null){urlmp='';}
			if( urlmp != minPrice.value.replace(/,/g, '').trim() ){
				if (minPrice.value.replace(/,/g, '').trim() != "" && minPrice.value.replace(/,/g, '').trim() != "0"){
					setUrlSearchParam('minPrice', minPrice.value.replace(/,/g, ''), false)
					}else {
					deleteUrlSearchParam('minPrice', false);
				}
				isFiltering=true;
				page = 1;
				await loadMorePosts(true);
			}
		}
	});
	}
	if (maxPrice) {
    maxPrice.addEventListener('keyup', async (e) => {
        if (e.keyCode === 13){
			let urlmp=getUrlSearchParam('maxPrice');
			if(urlmp == null){urlmp='';}
			if( urlmp != maxPrice.value.replace(/,/g, '').trim() ){
				if (maxPrice.value.replace(/,/g, '').trim() !== "" && maxPrice.value.replace(/,/g, '').trim() != "0"){
					setUrlSearchParam('maxPrice', maxPrice.value.replace(/,/g, ''), false)
					}else {
					deleteUrlSearchParam('maxPrice', false);
				}
				isFiltering=true;
				page = 1;
				await loadMorePosts(true);
			}
		}
	});
	
	}
	if (priceInputX) {
    priceInputX.forEach((x) => {
        x.addEventListener('click', async (event) => {
            x.parentElement.querySelector('input').value = '';
			isFiltering=true;
            page = 1;
            filterPosts();
		});
	});
	}
	// dynamic filters
	// const dynamicSelectBoxFilters = document.querySelectorAll('.dynamic-selectbox-filters');
	// dynamicSelectBoxFilters.forEach((filter) => {
	// filter.addEventListener('change', (event) => {
	// dynamicFilters[event.target.id] = event.target.value;
	// filterPosts(posts);
	// });
	// });
	// dynamic filters
	const dynamicFilters = {};
	// تابع کمکی Debounce برای جلوگیری از فشار به سرور هنگام تایپ
	function debounce(func, timeout = 500) {
		let timer;
		return (...args) => {
			clearTimeout(timer);
			timer = setTimeout(() => { func.apply(this, args); }, timeout);
		};
	}
	const dynamicTextFilters = document.querySelectorAll('.dynamic-text-filters');
	dynamicTextFilters.forEach((input) => {
		input.addEventListener('input', debounce((event) => {
			const { id, value } = event.target;
			
			if (value.trim() !== "") {
				dynamicFilters[id] = value.trim();
				// ست کردن در URL اگر نیاز دارید
				if(typeof setUrlSearchParam === 'function') {
					isFiltering=true;
					setUrlSearchParam(id, value, false);
				}
				} else {
				delete dynamicFilters[id];
				// حذف از URL
				if(typeof deleteUrlSearchParam === 'function') {
					isFiltering=true;
					deleteUrlSearchParam(id, false);
				}
			}
			
			// اجرای فیلتر اصلی
			filterPosts(); 
		}, 600)); // ۶۰۰ میلی‌ثانیه تاخیر پس از آخرین تایپ
	});
	// --- Selectbox فیلترها ---
	// --- Selectbox فیلترها ---
	const filtersContainer = document.querySelector('#filters-container');
	if (filtersContainer) {
	filtersContainer.addEventListener('change', (event) => {
		if (event.target.matches('.dynamic-checkbox-filters')) {
			const { id, checked } = event.target;
			if (checked) {
				isFiltering=true;
				setUrlSearchParam(id, 'true', false);
				filterPosts(); 
				} else {
				isFiltering=true;
				deleteUrlSearchParam(id, false);
				filterPosts(); 
			}
		}
	});
	}
	// --- Checkbox فیلترها ---
	const dynamicCheckboxFilters = document.querySelectorAll('.dynamic-checkbox-filters');
	dynamicCheckboxFilters.forEach((checkbox) => {
		checkbox.addEventListener('change', () => { // **Async Removed**
			const { id, value, checked } = event.target;
			isFiltering=true;
			if (!dynamicFilters[id]) {
				dynamicFilters[id] = [];
			}
			
			if (checked) {
				// افزودن مقدار انتخاب‌شده
				if (!dynamicFilters[id].includes(value)) {
					dynamicFilters[id].push(value);
				}
				} else {
				// حذف مقدار تیک‌برداشته‌شده
				dynamicFilters[id] = dynamicFilters[id].filter((v) => v !== value);
			}
			
			// **اصلاح لازم:** فراخوانی تابع سراسری و آسنکرون
			
		});
	});
	
	
	
	
	
	function formatNumber(value) {
		if (!value) return "";
		// حذف هر چه عدد نیست
		let num = value.toString().replace(/[^0-9]/g, "");
		// جدا کردن ۳ رقم
		return num.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	}
	const setupPriceField = (inputElement) => {
		// ایجاد المان نمایش حروف زیر اینپوت
		const wordsDisplay = document.createElement('div');
		wordsDisplay.className = "text-xs text-gray-500 mt-1 pr-2";
		wordsDisplay.id = `words-${inputElement.id}`;
		inputElement.parentNode.appendChild(wordsDisplay);
		
		inputElement.addEventListener('input', (e) => {
			// ۱. حذف تمام کاراکترهای غیر عددی
			let value = e.target.value.replace(/\D/g, '');
			
			if (value) {
				// ۲. جداکننده ۳ رقم برای نمایش در اینپوت
				//e.target.value = formatNumber(value);
				e.target.value = numericValue.toLocaleString('fa-IR');
				// ۳. نمایش به حروف (تبدیل رشته به عدد برای تابع)
				wordsDisplay.textContent = numberToPersianWords(parseInt(value)) + ' تومان';
				} else {
				wordsDisplay.textContent = '';
			}
		});
	};
	// گوش دادن به رویدادها روی کل سند، اما فیلتر کردن هدف (Target)
	document.addEventListener('input', (e) => {
		// بررسی اینکه آیا تغییر روی اینپوت حداکثر قیمت بوده یا خیر
		if (e.target && e.target.id === 'price-maximum') {
			let rawValue = e.target.value.replace(/,/g, '').replace(/[^0-9]/g, '');
			const el = document.getElementById('price-maximum-words'); // دقت کنید ID را درست بزنید
			
			if (rawValue) {
				const numericValue = parseInt(rawValue);
				e.target.value = formatNumber(numericValue);
				//  e.target.value = numericValue.toLocaleString('fa-IR');
				
				if (el) el.innerHTML = numberToPersianWords(numericValue);
				} else {
				e.target.value = '';
				if (el) el.innerHTML = '';
			}
		}
		
		// می‌توانید همین منطق را برای price-minimum هم در همینجا اضافه کنید
		if (e.target && e.target.id === 'price-minimum') {
			let rawValue = e.target.value.replace(/,/g, '').replace(/[^0-9]/g, '');
			const el = document.getElementById('price-minimum-words');
			
			if (rawValue) {
				const numericValue = parseInt(rawValue);
				e.target.value = formatNumber(numericValue);
				if (el) el.innerHTML = numberToPersianWords(numericValue);
				} else {
				e.target.value = '';
				if (el) el.innerHTML = '';
			}
		}
		if (e.target && e.target.id === 'minPrice') {
			let rawValue = e.target.value.replace(/,/g, '').replace(/[^0-9]/g, '');
			const el = document.getElementById('price-minimum-words-desk');
			
			if (rawValue) {
				const numericValue = parseInt(rawValue);
				e.target.value = formatNumber(numericValue);
				if (el) el.innerHTML = numberToPersianWords(numericValue);
				} else {
				e.target.value = '';
				if (el) el.innerHTML = '';
			}
		}
		if (e.target && e.target.id === 'maxPrice') {
			let rawValue = e.target.value.replace(/,/g, '').replace(/[^0-9]/g, '');
			const el = document.getElementById('price-maximun-words-desk');
			
			if (rawValue) {
				const numericValue = parseInt(rawValue);
				e.target.value = formatNumber(numericValue);
				if (el) el.innerHTML = numberToPersianWords(numericValue);
				} else {
				e.target.value = '';
				if (el) el.innerHTML = '';
			}
		}
	});
	
	
	
	
	
	
	
	let deferredPrompt;
	
	const pwaBox = document.getElementById('pwaBox');
	const installBtn = document.getElementById('pwaInstall');
	const closeBtn = document.getElementById('pwaClose');
	
	function isAndroid() {
		return /Android/i.test(navigator.userAgent);
	}
	
	function isStandalone() {
		return window.matchMedia('(display-mode: standalone)').matches;
	}
	
	// فقط اگر نصب نشده باشد
	
	
	window.addEventListener('beforeinstallprompt', (e) => {
		e.preventDefault();
		deferredPrompt = e;
		
		// نمایش باکس و دکمه نصب
		if (pwaBox) {
			pwaBox.classList.remove('hidden');
			document.getElementById('pwaText').innerText = "برای دسترسی سریع‌تر، برنامه را نصب کنید.";
			document.getElementById('pwaInstall').classList.remove('hidden');
		}
	});
	
	function installApp() {
		if (deferredPrompt) {
			deferredPrompt.prompt();
			deferredPrompt.userChoice.then((choiceResult) => {
				if (choiceResult.outcome === 'accepted') {
					console.log('کاربر نصب را پذیرفت');
				}
				deferredPrompt = null;
			});
		}
	}
	
	// وقتی کاربر روی دکمه "نصب برنامه" کلیک می‌کند
	if (installBtn) {
	installBtn.addEventListener('click', async () => {
		if (!deferredPrompt) {
			// اگر مرورگر هنوز اجازه نصب نداده باشد یا شرایط PWA برقرار نباشد
			alert("شرایط نصب اپلیکیشن فراهم نیست. لطفاً از مرورگر کروم استفاده کنید.");
			return;
		}
		
		// نمایش پنجره پیش‌فرض مرورگر برای نصب
		deferredPrompt.prompt();
		
		// منتظر ماندن برای پاسخ کاربر (تایید یا لغو)
		const { outcome } = await deferredPrompt.userChoice;
		console.log(`User response to the install prompt: ${outcome}`);
		
		if (outcome === 'accepted') {
			console.log('کاربر اپلیکیشن را نصب کرد');
			pwaBox.classList.add('hidden'); // مخفی کردن باکس بعد از قبول نصب
			} else {
			console.log('کاربر نصب را لغو کرد');
		}
		
		// متغیر را خالی می‌کنیم چون رویداد فقط یک‌بار قابل استفاده است
		deferredPrompt = null;
	});
	}
	if (closeBtn) {
	closeBtn.addEventListener('click', () => {
		pwaBox.classList.add('hidden');
	});
	}
	
	function showInstallBanner() {
		if (pwaBox) {
			pwaBox.classList.remove('hidden');
		}
	}
	
	
	
	
	
	
	
	// فقط برای تست ظاهر - این بخش را بعد از تایید حذف کنید
	//setTimeout(() => {
	//   pwaBox.classList.remove('hidden');
	//   document.getElementById('pwaText').innerText = "";
	//   document.getElementById('pwaInstall').classList.remove('hidden');
//}, 3000);

startChatNotificationPolling();

});


const loadMorePosts = async (reset = false) => {
	
    if (loading) return;
    if (totalPage && page >= totalPage) return;
	
    postsLoader.classList.remove('hidden');
    loading = true;
	if(isFiltering){
		//postsContainer.classList.add('hidden');
		page=0;
		postsContainer.innerHTML = ""
	}
    const postsData = await getPosts(page + 1);
    page = +postsData.data.pagination.page;
    totalPage = postsData.data.pagination.totalPages;
    const posts = postsData.data.posts;
	
    if(posts.length) {
		
        showPosts(posts, postsContainer, !reset);
		}else{
		if(page==1){
			postsContainer && (postsContainer.className = 'flex items-center justify-center mt-20');
			postsContainer?.insertAdjacentHTML("beforeend",`<span class="font-bold text-red text-xl">آگهی یافت نشد.</span>`)
		}
	}
	if(isFiltering){
		//postsContainer.classList.remove('hidden');
	}
    postsLoader.classList.add('hidden');
    loading = false;
	
	isFiltering=false;
}

//قیمت 
// توجه: برای اینکه renderMobileFilters پس از فیلتر قیمت به درستی کار کند، 
// باید مطمئن شوید که متغیر 'allCategories' یا 'categories' از تابع getCategories
// در محدوده سراسری (global scope) در دسترس باشد.

// تابع کنترل ارسال فرم فیلتر قیمت
const handlePriceFilterSubmit = (e) => {
    e.preventDefault();
	
    // عناوین دکمه را برای نمایش تعداد آگهی‌ها به‌روزرسانی کنید (اختیاری)
    // const submitButton = e.target.querySelector('button[type="submit"] span');
    // submitButton.textContent = 'در حال اعمال فیلتر...';
	
    const minInput = document.getElementById('price-minimum');
    const maxInput = document.getElementById('price-maximum');
	normalize(minInput);
	normalize(maxInput);
	const rawMin = Number(minInput.value) || 0;
	const rawMax = Number(maxInput.value) || 0;
	
	//  const rawMin = minInput.value.replace(/,/g, "").trim();
	//  const rawMax = maxInput.value.replace(/,/g, "").trim();
	//	rawMin?.addEventListener('input', (e) => normalize(e.target));
	//rawMax?.addEventListener('input', (e) => normalize(e.target));
	//const rawMin = getCleanNumber(minInput.value.replace(/,/g, "").trim());
	
	//const rawMax = getCleanNumber(maxInput.value.replace(/,/g, "").trim());
	
	if(rawMax >= rawMin){	
		let shouldFilter = false;
		;
		// 1. Update minPrice
		if (rawMin && !isNaN(rawMin)) {
			setUrlSearchParam('minPrice', rawMin, false);
			shouldFilter = true;
			} else {
			shouldFilter = true;
			deleteUrlSearchParam('minPrice', false);
		}
		
		// 2. Update maxPrice
		if (rawMax && !isNaN(rawMax)) {
			setUrlSearchParam('maxPrice', rawMax, false);
			shouldFilter = true;
			} else {
			shouldFilter = true;
			deleteUrlSearchParam('maxPrice', false);
		}
		
		// Close the modal and reload posts
		closeBottomSheet();
		if (shouldFilter) {
			filterPosts(); // فراخوانی تابع سراسری که پست‌ها را با فیلتر جدید بارگذاری می‌کند
			//window.location.reload();
			const span = document.querySelector(`[data-filter-k="price"]`);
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
			// فرض: این کد داخل همون جاییه که span کلیک شده
			const elements = document.querySelectorAll(`[data-filter-k="price"]`);
			
			elements.forEach(el => {
				el.classList.remove('hidden'); // اضافه کردن کلاس hidden
			});
		}
		
		// 3. رندر مجدد چیپ‌ها
		// اگر categories/allCategories در محدوده سراسری در دسترس نیستند، 
		// بهتر است این بخش را به تابع filterPosts محول کنید یا متغیر را سراسری کنید.
		// با فرض اینکه categories از قبل سراسری شده است:
		// const categoryId = getUrlSearchParam('category');
		// const allCategories = typeof categories !== 'undefined' ? categories : []; // فرض بر دسترسی سراسری
		// let activeCategory = null;
		// if (allCategories.length && categoryId) {
		// activeCategory = findCategoryById(allCategories, categoryId);
		// }
		// renderMobileFilters(activeCategory);
	}
};

// تابع باز کردن Bottom Sheet فیلتر قیمت
// --- تابع باز کردن Bottom Sheet فیلتر قیمت (با استایل جدید) ---

const openPriceFilterModal = () => {
    // 1. تنظیمات اولیه Bottom Sheet
    
    // Hide search bar (assuming bsSearch is available globally)
    if (bsSearch) bsSearch.classList.add('hidden');
    
    // bsTitle را تنظیم می‌کنیم
    if (bsTitle) bsTitle.textContent = 'تعیین قیمت';
    const bsFooter = document.getElementById('bs-footer');
    if (bsFooter) {
		bsFooter.classList.add('hidden'); // فوتر سراسری را مخفی کن
	}
    // **محتوای بدنه Bottom Sheet با کلاس‌های سفارشی Tailwind**
    if (bsItems) bsItems.innerHTML = `
	<form id="priceFilterForm" class="flex flex-col h-full">
	<div class="tw-price-body flex-grow kt-py-3">
	<div id="price">
	<div class="tw-input-controls flex space-x-4 rtl:space-x-reverse">
	
	<div class="tw-input-wrapper relative flex-1">
	<input inputmode="numeric" autocomplete="off" 
	placeholder="از" id="price-minimum" 
	class="tw-input-field w-full border border-gray-300 rounded-r-lg rounded-l-none p-3 text-base pr-4 pl-14 
	focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" 
	aria-invalid="false" type="search" value="">
	<p class="tomanPrice tw-input-suffix absolute  -translate-y-1/2 left-3 text-gray-500 text-sm">تومان</p>
	<div id="price-minimum-words" class="text-xs text-gray-500 mt-1 h-4 pl-2"></div>
	</div>
	
	<div class="tw-input-wrapper relative flex-1">
	<input inputmode="numeric" autocomplete="off" 
	placeholder="تا" id="price-maximum" 
	class="tw-input-field w-full border border-gray-300 rounded-l-lg rounded-r-none p-3 text-base pr-4 pl-14
	focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" 
	aria-invalid="false" type="search" value="">
	<p class="tomanPrice tw-input-suffix absolute  -translate-y-1/2 left-3 text-gray-500 text-sm">تومان</p>
	<div id="price-maximum-words" class="text-xs text-gray-500 mt-1 h-4 pr-2"></div>
	</div>
	</div>
	
	<div class="tw-suggestions-row mt-4"></div>
	</div>
	</div>
	
	<div class="tw-button-row sticky bottom-0 bg-white pt-4 pb-2 border-t border-gray-100">
	<button class="tw-submit-button w-full h-11 tw-bg-primary-dark text-white rounded-lg transition duration-150" 
	type="submit" tabindex="0">
	<span class="kt-text-truncate no-pointer-event">نمایش آگهی‌ها</span>
	</button>
	</div>
	</form>
    `;
    
    // 2. منطق مقداردهی اولیه و Event Listeners
    
    const priceFilterForm = document.getElementById('priceFilterForm'); // فرم را از DOM می‌گیریم
    const updateWordLabel = (inputEl, labelId) => {
		const label = document.getElementById(labelId);
		if (!label) return;
		
		// استخراج فقط عدد (حذف کاما و حروف)
		const rawValue = inputEl;
		if (rawValue) {
			label.textContent = numberToPersianWords(parseInt(rawValue));
			} else {
			label.textContent = "";
		}
	};
    // پاک کردن Listener قبلی (در صورت وجود)
    // برای سادگی و اطمینان، با استفاده از cloneNode آن را جایگزین می‌کنیم.
    if (priceFilterForm) {
        priceFilterForm.replaceWith(priceFilterForm.cloneNode(true));
        const newPriceFilterForm = document.getElementById('priceFilterForm');
        
        // Add event listener for form submission
        newPriceFilterForm.addEventListener('submit', handlePriceFilterSubmit);
	}
	const minInput = document.getElementById('price-minimum');
    const maxInput = document.getElementById('price-maximum');
	//minInput?.addEventListener('input', (e) => normalize(e.target));
	//maxInput?.addEventListener('input', (e) => normalize(e.target))
    const minParam = getUrlSearchParam('minPrice');
    const maxParam = getUrlSearchParam('maxPrice');
	// alert(minParam);
	//minInput.value = minParam;
    // مقداردهی اولیه (با فرمت کاما خورده)
	if (minParam) {
        // ابتدا آن را به عدد تبدیل می‌کنیم (مثلاً "1000000" تبدیل به 1000000 می‌شود)
        const minVal = Number(minParam); 
        
        // چک می‌کنیم که NaN نباشد و عدد معتبری باشد
        if (!isNaN(minVal) && minVal > 0) {
            // عدد را با فرمت فارسی (کاماخورده) در فیلد نمایش می‌دهیم
            minInput.value = minVal.toLocaleString('fa-IR');
			updateWordLabel(minVal, 'price-minimum-words');
		}
	}
    
    // 3. مقداردهی اولیه برای حداکثر قیمت
    if (maxParam) {
        // ابتدا آن را به عدد تبدیل می‌کنیم
        const maxVal = Number(maxParam);
        
        // چک می‌کنیم که NaN نباشد و عدد معتبری باشد
        if (!isNaN(maxVal) && maxVal > 0) {
            // عدد را با فرمت فارسی (کاماخورده) در فیلد نمایش می‌دهیم
            maxInput.value = maxVal.toLocaleString('fa-IR');
			updateWordLabel(maxVal, 'price-maximum-words');
		}
	}
	
    // Add event listener for input formatting
    // [minInput, maxInput].forEach(input => {
	// input.addEventListener('input', (e) => {
	// const value = e.target.value.replace(/,/g, "");
	// alert(value);
	// if (!isNaN(value) && value) {
	// e.target.value = Number(value).toLocaleString('fa-IR');
	// } else if (!value) {
	// e.target.value = '';
	// }
	// });
	// });
	// المنت فرم (برای قرمز کردن کل باکس قیمت)
	const priceBox = document.getElementById('bottomSheetPanel');
	
	// ساخت پیام خطا (زیر فیلد max)
	const errorEl = document.createElement('div');
	errorEl.className = "text-xs text-red-600 mt-1 hidden";
	maxInput.parentNode.appendChild(errorEl);
	
	const validatePriceRange = () => {
		
		const minRaw = minInput.value.replace(/\D/g, '');
		const maxRaw = maxInput.value.replace(/\D/g, '');
		
		const minVal = parseInt(minRaw) || 0;
		const maxVal = parseInt(maxRaw) || 0;
		
		// حذف خطای قبلی
		maxInput.classList.remove('border-red-500');
		errorEl.classList.add('hidden');
		priceBox.classList.remove('bg-red-50', 'border-red-300');
		
		if (!minVal || !maxVal) return true;
		
		if (maxVal < minVal) {
			
			errorEl.textContent = `قیمت نمی‌تواند کمتر از ${Number(minVal).toLocaleString('fa-IR')} تومان باشد`;
			
			maxInput.classList.add('border-red-500');
			errorEl.classList.remove('hidden');
			
			// بک‌گراند ملایم کل باکس قیمت
			priceBox.classList.add('bg-red-50', 'border-red-300');
			
			// اسکرول نرم داخل BottomSheet
			priceBox.scrollIntoView({
				behavior: 'smooth',
				block: 'center'
			});
			
			return false;
		}
		
		return true;
	};
	
	// فقط هنگام خروج از فیلد بررسی شود
	minInput.addEventListener('blur', validatePriceRange);
	maxInput.addEventListener('blur', validatePriceRange);
	document.getElementById('priceFilterForm')?.addEventListener('submit', (e) => !validatePriceRange() && e.preventDefault());
    // Open the bottom sheet
    openBottomSheet();
};






const openRangeFilterModal = (filter) => {
    // ۱. تنظیمات اولیه ظاهر Bottom Sheet
    if (bsSearch) bsSearch.classList.add('hidden');
    if (bsTitle) bsTitle.textContent = ` ${filter.name}`;
    
    const bsFooter = document.getElementById('bs-footer');
    if (bsFooter) bsFooter.classList.add('hidden');
	
    const fromKey = `from_${filter.slug}`;
    const toKey = `to_${filter.slug}`;
	
    // مقداردهی اولیه از URL
    const fromParam = getUrlSearchParam(fromKey);
    const toParam = getUrlSearchParam(toKey);
	
    // ۲. تزریق محتوای فرم
    if (bsItems) bsItems.innerHTML = `
	<form id="rangeFilterForm" class="flex flex-col h-full">
	<div class="tw-price-body flex-grow kt-py-3">
	<div class="tw-input-controls flex space-x-4 rtl:space-x-reverse">
	<div class="tw-input-wrapper relative flex-1">
	
	
	<input inputmode="numeric" placeholder="از" id="range-from"  
	class="tw-input-field w-full border border-gray-300 rounded-r-lg rounded-l-none p-3 text-base pr-4 pl-14 
	focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"  
	type="text" autocomplete="off" value="${fromParam || ''}">
	<span></span>
	</div>
	<div class="tw-input-wrapper relative flex-1">
	<input inputmode="numeric" placeholder="تا" id="range-to"  autocomplete="off"
	class="tw-input-field w-full border border-gray-300 rounded-l-lg rounded-r-none p-3 text-base pr-4 pl-14
	focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
	type="search" value="${toParam || ''}">
	
	</div>
	</div>
	</div>
	<div class="tw-button-row sticky bottom-0 bg-white pt-4 pb-2 border-t border-gray-100">
	<button class="tw-submit-button w-full h-11 tw-bg-primary-dark text-white rounded-lg transition duration-150" type="submit">
	<span class="kt-text-truncate no-pointer-event">نمایش آگهی‌ها</span>
	</button>
	</div>
	</form>
    `;
	const rangeForm = document.getElementById('rangeFilterForm');
	const fromInput = document.getElementById('range-from');
	const toInput   = document.getElementById('range-to');
	
	
	// اعمال روی فیلدها
	document.addEventListener('input', function (e) {
		if (e.target.id === 'range-from' || e.target.id === 'range-to') {
			const input = e.target;
			const formatted = pToEnNumber(input.value);
			
			// جلوگیری از پرش مکان‌نما (Cursor) در هنگام تایپ
			const start = input.selectionStart;
			const end = input.selectionEnd;
			const oldLen = input.value.length;
			
			input.value = formatted;
			
			// تنظیم مجدد موقعیت مکان‌نما
			const newLen = input.value.length;
			const pos = start + (newLen - oldLen);
			input.setSelectionRange(pos, pos);
		}
	});
	// کل باکس ورودی‌ها برای قرمز شدن
	const rangeBox = rangeForm.querySelector('.tw-input-controls');
	
	// ساخت پیام خطا زیر فیلد "تا"
	const errorEl = document.createElement('div');
	errorEl.className = "text-xs text-red-600 mt-1 hidden";
	toInput.parentNode.appendChild(errorEl);
	
	const validateRange = () => {
		
		const fromRaw = fromInput.value.replace(/\D/g, '');
		const toRaw   = toInput.value.replace(/\D/g, '');
		
		const fromVal = parseFloat(fromRaw) || 0;
		const toVal   = parseFloat(toRaw) || 0;
		
		// حذف خطای قبلی
		toInput.classList.remove('border-red-500');
		errorEl.classList.add('hidden');
		rangeBox.classList.remove( 'border-red-300');
		
		if (!fromVal || !toVal) return true;
		
		if (toVal < fromVal) {
			
			errorEl.textContent = `مقدار نمی‌تواند کمتر از ${fromVal} باشد`;
			
			toInput.classList.add('border-red-500');
			errorEl.classList.remove('hidden');
			
			// بک‌گراند ملایم
			rangeBox.classList.add( 'border-red-300');
			
			// اسکرول نرم داخل BottomSheet
			rangeBox.scrollIntoView({
				behavior: 'smooth',
				block: 'center'
			});
			
			return false;
		}
		
		return true;
	};
	
	// فقط هنگام خروج از فیلد بررسی شود
	fromInput.addEventListener('blur', validateRange);
	toInput.addEventListener('blur', validateRange);
	
    // ۳. مدیریت سابمیت فرم
	
    rangeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fromRaw = document.getElementById('range-from').value.trim();
		const toRaw = document.getElementById('range-to').value.trim();
		
		// 1. حذف کاماها و کاراکترهای غیرعددی و تبدیل به عدد صحیح
		const fromVal = parseInt(fromRaw.replace(/\D/g, '')) || 0;
		const toVal = parseInt(toRaw.replace(/\D/g, '')) || 0;
		if(fromVal<= toVal){
			const rawKey = fromKey; // from_12-2931
			const filterKey = rawKey.replace(/^from_/, '');
			if (fromVal) {
				setUrlSearchParam(fromKey, fromVal, false); isFiltering=true;
				
				
			}
			else {
				deleteUrlSearchParam(fromKey, false); isFiltering=true;
				
			}
			
			if (toVal) {setUrlSearchParam(toKey, toVal, false); isFiltering=true;
				
			}
			else {deleteUrlSearchParam(toKey, false); isFiltering=true;
				
				
			}
			if(toVal!='' || fromVal!=''){
				const span = document.querySelector(`[data-filter-k="${filterKey}"]`);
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
				// فرض: این کد داخل همون جاییه که span کلیک شده
				const elements = document.querySelectorAll(`[data-filter-k="${filterKey}"]`);
				
				elements.forEach(el => {
					el.classList.remove('hidden'); // اضافه کردن کلاس hidden
				});
				}else{
				const span = document.querySelector(`[data-filter-k="${filterKey}"]`);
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
				// فرض: این کد داخل همون جاییه که span کلیک شده
				const removeBtn = span.querySelector('.remove-filter');
				if (removeBtn) {
					removeBtn.classList.add('hidden');
				}
			}
			// اجرای فیلتر نهایی و بستن مودال
			filterPosts(); 
			closeBottomSheet(); 
		}
	});
	
    openBottomSheet();
};



// **تابع جدید برای مدیریت سابمیت فرم قیمت**
const handlePriceFilterSubmit2 = (e) => {
    e.preventDefault(); // جلوگیری از رفتار پیش‌فرض سابمیت فرم (رفرش شدن صفحه)
    
    const minInput = document.getElementById('price-minimum');
    const maxInput = document.getElementById('price-maximum');
	if(maxInput< minInput){
		// پاک کردن کاماها و تبدیل به عدد
		const rawMinPrice = minInput.value.replace(/,/g, "").trim();
		const rawMaxPrice = maxInput.value.replace(/,/g, "").trim();
		
		// بررسی و تنظیم حداقل قیمت
		if (rawMinPrice && !isNaN(rawMinPrice) && Number(rawMinPrice) > 0) {
			// minPrice را در URL تنظیم می‌کنیم و صفحه را ریلود می‌کنیم
			setUrlSearchParam('minPrice', rawMinPrice, true);
			} else {
			// اگر خالی بود یا نامعتبر بود، از URL پاک می‌کنیم
			deleteUrlSearchParam('minPrice', false);
		}
		
		// بررسی و تنظیم حداکثر قیمت
		if (rawMaxPrice && !isNaN(rawMaxPrice) && Number(rawMaxPrice) > 0) {
			// maxPrice را در URL تنظیم می‌کنیم و صفحه را ریلود می‌کنیم
			setUrlSearchParam('maxPrice', rawMaxPrice, true);
			} else {
			// اگر خالی بود یا نامعتبر بود، از URL پاک می‌کنیم
			deleteUrlSearchParam('maxPrice', false);
		}
		
		// نکته: ما از setUrlSearchParam/deleteUrlSearchParam برای هر پارامتر استفاده می‌کنیم.
		// اگر setUrlSearchParam طوری تنظیم شده باشد که همیشه صفحه را ریلود کند (مانند true در کد زیر)،
		// نیاز است که فقط یک بار فراخوانی شود یا منطق ریلود در setUrlSearchParam بازنویسی شود.
		// فرض بر این است که setUrlSearchParam آخرین تغییر را اعمال کرده و ریلود می‌کند.
		
		// در صورتی که هر دو پارامتر minPrice و maxPrice حذف شوند و نیاز به ریلود باشد:
		if ((!rawMinPrice || isNaN(rawMinPrice)) && (!rawMaxPrice || isNaN(rawMaxPrice))) {
			// اگر هیچ فیلتری وجود نداشت و پارامترها حذف شدند، باید مطمئن شویم که تغییرات اعمال شوند.
			// این فراخوانی‌ها برای اطمینان از اعمال تغییرات در صورت عدم وجود فیلتر است.
			deleteUrlSearchParam('minPrice', true); // ریلود نهایی را انجام می‌دهد
		}
	}
    // بستن مدال (اگر ریلود در setUrlSearchParam انجام نشد)
    // closeBottomSheet();
    // filterPosts();
};
const openBottomSheet = () => {
    if (!bottomSheet || !bottomSheetPanel) return;
    
    // 1. نمایش المان اصلی (Dimmer)
    bottomSheet.classList.remove('hidden');
    
    // 2. اعمال کلاس‌های انیمیشن با تاخیر کم برای انتقال نرم
    requestAnimationFrame(() => {
		// فوتر سراسری را مخفی کن
        bottomSheet.classList.add('bg-opacity-40');
        // حذف translate-y-full برای نمایش پنل از پایین
        bottomSheetPanel.classList.remove('-translate-y-full');
	});
};

/**
	* تابع بستن Bottom Sheet
*/
const closeBottomSheet = () => {
    if (!bottomSheet || !bottomSheetPanel) return;
	
    // 1. شروع انیمیشن بستن
    bottomSheet.classList.remove('bg-opacity-40');
    bottomSheetPanel.classList.add('-translate-y-full');
    
    // 2. مخفی کردن المان پس از پایان انیمیشن (مدت زمان 300 میلی‌ثانیه بر اساس CSS)
    setTimeout(() => {
        bottomSheet.classList.add('hidden');
        
        // پاکسازی محتوا و بازگرداندن هدر به حالت پیش‌فرض
        if (bsItems) bsItems.innerHTML = '';
        if (bsSearch) bsSearch.classList.remove('hidden'); 
        if (bsTitle) bsTitle.textContent = '';
        
	}, 300); 
};



//فیلتر های پایین باز شود
/**
	* باز کردن Bottom Sheet برای فیلترهای داینامیک Selectbox
	* @param {object} filterData - شامل title, name, و options فیلتر
*/
/**
	* باز کردن Bottom Sheet برای فیلترهای داینامیک Selectbox
	* @param {object} filterData - شامل title, name, و options فیلتر
*/
//mobile select filter
const openSelectboxFilterModal = (filterData) => {
    const bsFooter = document.getElementById('bs-footer');
	
	
	bsFooter.classList.remove('hidden');
    // 1. تنظیمات اولیه Bottom Sheet
    if (bsSearch) bsSearch.classList.add('hidden');
	if (bsSearch) bsSearch.classList.remove('hidden');
    if (bsTitle) bsTitle.textContent = filterData.name; // از name یا title استفاده کنید
	
    // 2. بازیابی و آماده‌سازی مقادیر فعال کنونی از URL
    const activeParamValue = getUrlSearchParam(filterData.slug);
    // ایجاد متغیر موقت (Set) برای نگهداری انتخاب‌های کاربر قبل از اعمال
    let tempActiveValues = new Set(activeParamValue ? activeParamValue.split('|') : []);
	const allFilterOptions = filterData.options.map(option => {
        let value, text;
        if (typeof option === 'string') {
            value = option;
            text = option = option;
			} else {
            value = option.value;
            text = option.text;
		}
        return { value, text };
	});
    // 3. تولید HTML گزینه‌ها
	
// تابع کمکی برای حذف تمامی فضاها و نیم‌فاصله‌ها (دقیقاً معادل کدهای PHP شما)
// تابع کمکی برای حذف تمامی فضاها و نیم‌فاصله‌ها (دقیقاً معادل کدهای PHP شما)


// تابع فوق پیشرفته برای نرمال‌سازی متون و یکسان‌سازی اعداد فارسی/انگلیسی و حذف فضاها
const normalizeText = (text) => {
    if (!text) return '';
    
    let str = text.toString().toLowerCase().trim();

    // ۱. تبدیل تمامی اعداد انگلیسی و عربی به اعداد فارسی استاندارد
    const englishNumbers = [/0/g, /1/g, /2/g, /3/g, /4/g, /5/g, /6/g, /7/g, /8/g, /9/g];
    const arabicNumbers  = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
    const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

    for (let i = 0; i < 10; i++) {
        str = str.replace(englishNumbers[i], persianNumbers[i]);
        str = str.replace(arabicNumbers[i], persianNumbers[i]);
    }

    // ۲. حذف تمامی فاصله‌ها (Space) و نیم‌فاصله‌ها (Zero-width non-joiner)
    str = str.replace(/[\s\u200C]+/g, '');

    return str;
};

const renderOptions = (optionsToRender) => {
    let optionsHtml = '';
    
    // دریافت کلمه جستجو شده از روی اینپوت
    const bsSearch = document.getElementById('bs-search');
    const searchTerm = bsSearch ? bsSearch.value : '';
    
    // نرمال‌سازی کلمه کلیدی سرچ شده توسط کاربر (مثلاً "پژو206" یا "پژو ۲۰۶" تبدیل می‌شود به "پژو۲۰۶")
    const normalizedSearchTerm = normalizeText(searchTerm);

    // فیلتر کردن گزینه‌ها بر اساس متن نرمال شده
    const filteredOptions = optionsToRender.filter(option => {
        // اگر کاربر چیزی سرچ نکرده بود، همه گزینه‌ها نمایش داده شوند
        if (!normalizedSearchTerm) return true;

        // نرمال‌سازی متنِ خودِ گزینه موجود در آرایه (مثلاً "پژو 206" تبدیل می‌شود به "پژو۲۰۶")
        const normalizedOptionText = normalizeText(option.text);

        // بررسی شرط: آیا متن نرمال شده‌ی گزینه، شامل متن نرمال شده‌ی سرچ کاربر هست؟
        return normalizedOptionText.includes(normalizedSearchTerm);
    });
	
    // ساخت ساختار HTML برای گزینه‌های فیلتر شده
    filteredOptions.forEach(option => {
        const { value, text } = option;
        
        const isActive = tempActiveValues.has(value);
        const activeClass = isActive ? 'bg-red-50' : 'hover:bg-gray-100';
        
        optionsHtml += `
        <li class="tw-selectbox-option flex items-center justify-between p-3 rounded-lg cursor-pointer ${activeClass}" 
        data-filter-value="${value}" data-filter-key="${filterData.slug}">
        
        <span class="text-base ${isActive ? 'text-gray-900 font-bold' : 'text-gray-700'}">${text}</span>
        
        ${isActive ? `
        <svg class="w-5 h-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        ` : ''}
        </li>
        `;
    });
    
    // نمایش پیام "موردی یافت نشد" در صورت خالی بودن لیست
    if (bsItems) {
        if (filteredOptions.length === 0) {
            bsItems.innerHTML = `<div class="text-center p-5 text-gray-400 text-sm">موردی یافت نشد</div>`;
        } else {
            bsItems.innerHTML = `<ul class="space-y-1 p-2">${optionsHtml}</ul>`;
        }
    }
    
    // دوباره اعمال کردن Listenerها به آیتم‌های جدید
    attachItemListeners();
};


    let optionsHtml = '';
    
    filterData.options.forEach(option => {
        let value, text;
		
        if (typeof option === 'string') {
            value = option;
            text = option;
			} else {
            value = option.value;
            text = option.text;
		}
		
        // چک می‌کنیم که آیا مقدار در مجموعه مقادیر موقت فعال وجود دارد
        const isActive = tempActiveValues.has(value);
        const activeClass = isActive ? 'bg-red-50' : 'hover:bg-gray-100';
        
        optionsHtml += `
		<li class="tw-selectbox-option flex items-center justify-between p-3 rounded-lg cursor-pointer ${activeClass}" 
		data-filter-value="${value}" data-filter-key="${filterData.slug}">
		
		<span class="text-xl ${isActive ? 'text-gray-900 ' : 'text-gray-700'}">${text}</span>
		
		${isActive ? `
		<svg class="w-5 h-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
		<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
		</svg>
		` : ''}
		</li>
        `;
	});
	
    // 4. تزریق HTML به بدنه Bottom Sheet
	const attachItemListeners = () => {
        bsItems.querySelectorAll('.tw-selectbox-option').forEach(item => {
            item.addEventListener('click', () => {
                const value = item.getAttribute('data-filter-value');
                
                // منطق Toggle روی متغیر موقت (بدون دست زدن به URL)
                const wasActive = tempActiveValues.has(value);
                if (wasActive) {
                    tempActiveValues.delete(value);
					} else {
                    tempActiveValues.add(value);
				}
                
                // به‌روزرسانی بصری آیتم‌ها با استفاده از تابع رندر (برای سادگی)
                // یا به‌روزرسانی درجا مانند قبل:
                
                // ---- به‌روزرسانی درجا (سریع‌تر): ----
                const isActiveNow = tempActiveValues.has(value);
                
                // به‌روزرسانی کلاس‌ها
                item.classList.remove('bg-red-50', 'hover:bg-gray-100');
                item.classList.add(isActiveNow ? 'bg-red-50' : 'hover:bg-gray-100');
				
                const textSpan = item.querySelector('span');
                if (textSpan) {
                    textSpan.classList.remove('text-gray-900', 'font-bold', 'text-gray-700');
                    textSpan.classList.add(isActiveNow ? 'text-gray-900' : 'text-gray-700');
                    if (isActiveNow) textSpan.classList.add('font-bold');
				}
				
                // به‌روزرسانی تیک
                const existingCheckmark = item.querySelector('svg');
                if (existingCheckmark) existingCheckmark.remove();
				
                if (isActiveNow) {
                    const checkmark = `
					<svg class="w-5 h-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
					<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
					</svg>
                    `;
                    item.insertAdjacentHTML('beforeend', checkmark);
				}
                // ------------------------------------
                
			});
		});
	};
    if (bsItems) bsItems.innerHTML = `<ul class="space-y-1 p-2">${optionsHtml}</ul>`;
	
    // 5. اضافه کردن شنونده‌های کلیک (Listeners) برای Multi-Select
    bsItems.querySelectorAll('.tw-selectbox-option').forEach(item => {
        item.addEventListener('click', () => {
            const value = item.getAttribute('data-filter-value');
            
            // 1. منطق Toggle روی متغیر موقت (بدون دست زدن به URL)
            const wasActive = tempActiveValues.has(value);
            if (wasActive) {
                tempActiveValues.delete(value);
				} else {
                tempActiveValues.add(value);
			}
            
            // 2. به‌روزرسانی بصری آیتم‌ها (فقط داخل مدال)
            const isActiveNow = tempActiveValues.has(value);
            
            // به‌روزرسانی کلاس‌ها
            item.classList.remove('bg-red-50', 'hover:bg-gray-100');
            item.classList.add(isActiveNow ? 'bg-red-50' : 'hover:bg-gray-100');
			
            const textSpan = item.querySelector('span');
            if (textSpan) {
                textSpan.classList.remove('text-gray-900', 'font-bold', 'text-gray-700');
                textSpan.classList.add(isActiveNow ? 'text-gray-900' : 'text-gray-700');
                if (isActiveNow) textSpan.classList.add('font-bold');
			}
			
            // به‌روزرسانی تیک
            const existingCheckmark = item.querySelector('svg');
            if (existingCheckmark) existingCheckmark.remove();
			
            if (isActiveNow) {
                const checkmark = `
				<svg class="w-5 h-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
				<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
				</svg>
                `;
                item.insertAdjacentHTML('beforeend', checkmark);
			}
            
            // **توجه:** در اینجا هیچ فراخوانی به setUrlSearchParam یا filterPosts نیست.
            // فقط UI داخل مدال آپدیت می‌شود.
		});
	});
    
    // 6. Listener دکمه "اعمال فیلتر" (نهایی)
    // برای جلوگیری از تکرار Listener، از 'onclick' برای بازنویسی استفاده می‌کنیم.
    if (applyFilterBtn) {
        applyFilterBtn.onclick = () => {
            const key = filterData.slug;
            const finalValues = Array.from(tempActiveValues).join('|');
			if (!finalValues) {
            // اگر می‌خواهید در این حالت فقط منو (باتم‌شیت) بسته شود، خط زیر را از کامنت درآورید:
             closeBottomSheet(); 
            return; 
        }
			//const span = document.querySelector(`[data-filter-k="${filterData.slug}"] span`);
			const span = document.querySelector(`[data-filter-k="${key}"]`);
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
            const elements = document.querySelectorAll(`[data-filter-k="${key}"]`);
			
			elements.forEach(el => {
				el.classList.remove('hidden'); // اضافه کردن کلاس hidden
			});
            // اعمال فیلتر و ریلود صفحه
            if (finalValues) {
				
                // پارامتر نهایی را تنظیم کرده و صفحه را ریلود کن
                setUrlSearchParam(key, finalValues, false); 
				closeBottomSheet();
				filterPosts();
				} else {
                // اگر چیزی انتخاب نشد، پارامتر را پاک کرده و صفحه را ریلود کن
                deleteUrlSearchParam(key, false); 
				closeBottomSheet();
				filterPosts();
				const span = document.querySelector(`[data-filter-k="${key}"]`);
				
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
				const elements = document.querySelectorAll(`[data-filter-k="${key}"]`);
				
				elements.forEach(el => {
					el.classList.add('hidden'); // اضافه کردن کلاس hidden
				});
			}
            
            // اگر setUrlSearchParam/deleteUrlSearchParam صفحه را ریلود کند،
            // نیازی به closeBottomSheet نیست و این کد به دلیل ریلود هرگز اجرا نمی‌شود.
		};
	}
    if (bsSearch) {
        // حتماً محتوای فیلد جستجو را در هر بار باز شدن مدال پاک کنید
        bsSearch.value = ''; 
        
        bsSearch.oninput = () => {
    const searchTerm = bsSearch.value.trim();
    
    if (searchTerm === '') {
        // اگر خالی بود، همه گزینه‌ها را نشان بده
        renderOptions(allFilterOptions);
        return;
    }
    
    // ۱. نرمال‌سازی کلمه‌ای که کاربر با هر کیبوردی یا فاصله‌ای تایپ کرده است
    const normalizedSearchTerm = normalizeText(searchTerm);
    
    // ۲. فیلتر کردن هوشمند آرایه داده‌ها
    const filteredOptions = allFilterOptions.filter(option => {
        // نرمال‌سازی متنِ گزینه موجود در آرایه (مثلاً تبدیل "پژو 206" به "پژو۲۰۶")
        const normalizedOptionText = normalizeText(option.text);
        
        // بررسی اینکه آیا متن نرمال شده شامل کلمه جستجو شده هست یا خیر
        return normalizedOptionText.includes(normalizedSearchTerm);
    });
    
    // ۳. رندر کردن گزینه‌های فیلتر شده بر روی صفحه
    renderOptions(filteredOptions);
};
        
        // **Listener قبلی را حذف می‌کنیم تا تکرار نشود**
        // از آنجایی که از 'oninput' استفاده کرده‌ایم، Listener قبلی در هر بار فراخوانی جایگزین می‌شود.
	}
    
    // 7. اولین رندر آیتم‌ها هنگام باز شدن مدال
	//  renderOptions(allFilterOptions);
	
    // 7. باز کردن Bottom Sheet
    openBottomSheet();
};



// ++++++++++++++++ NEW FUNCTION FOR DESKTOP DROPDOWN ++++++++++++++++
const handleDesktopDropdown = (button, filterData) => {
    const existingDropdown = document.querySelector('.desktop-dynamic-dropdown');
    if (existingDropdown) {
        existingDropdown.remove();
        if (existingDropdown.dataset.parentSlug === filterData.slug) return;
	}
	
    const parentWrapper = button.parentElement;
    const activeParamValue = getUrlSearchParam(filterData.slug);
    const tempActiveValues = new Set(activeParamValue ? activeParamValue.split('|') : []);
	
    const dropdown = document.createElement('div');
    dropdown.className = 'desktop-dynamic-dropdown absolute top-full left-0 w-[280px] bg-bgGray shadow-box rounded-lg mt-2 z-20 border border-secondary/10';
    dropdown.dataset.parentSlug = filterData.slug;
	
    let optionsHtml = filterData.options.map(option => {
        const value = typeof option === 'object' ? option.value : option;
        const text = typeof option === 'object' ? option.text : option;
        const isChecked = tempActiveValues.has(String(value));
        const uniqueId = `dd-opt-${filterData.slug}-${String(value).replace(/[^a-zA-Z0-9]/g, '-')}`;
        return `
		<li class="flex items-center p-2.5 hover:bg-darkGray rounded-md">
		<input type="checkbox" id="${uniqueId}" value="${value}" class="ml-3 custom-checkbox" ${isChecked ? 'checked' : ''}>
		<label for="${uniqueId}" class="text-sm text-secondary cursor-pointer w-full">${text}</label>
		</li>
        `;
	}).join('');
	
    dropdown.innerHTML = `
	<div class="p-2"><input type="text" placeholder="جستجو..." autocomplete="off" class="w-full h-10 bg-darkGray rounded-md px-3 text-sm text-secondary placeholder:text-secondary/60 focus:outline-none border border-transparent focus:border-red/50"></div>
	<ul class="max-h-56 overflow-y-auto p-2 space-y-1">${optionsHtml}</ul>
	<div class="p-2 border-t border-secondary/10"><button class="apply-desktop-filter-btn w-full h-10 bg-red text-white rounded-md text-sm hover:opacity-90 transition-opacity">اعمال</button></div>
    `;
	
    parentWrapper.appendChild(dropdown);
	
    const searchInput = dropdown.querySelector('input[type="text"]');
    const applyBtn = dropdown.querySelector('.apply-desktop-filter-btn');
    const optionsList = dropdown.querySelector('ul');
	
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        optionsList.querySelectorAll('li').forEach(li => {
            const label = li.querySelector('label').textContent.toLowerCase();
            li.style.display = label.includes(searchTerm) ? 'flex' : 'none';
		});
	});
	
    applyBtn.addEventListener('click', () => {
        const selectedValues = Array.from(dropdown.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
        const finalValue = selectedValues.join('|');
        if (finalValue) {
            setUrlSearchParam(filterData.slug, finalValue, true);
			} else {
            deleteUrlSearchParam(filterData.slug, true);
		}
	});
	
    setTimeout(() => {
        document.addEventListener('click', function closeDropdownOnClickOutside(event) {
            if (!dropdown.contains(event.target) && !button.contains(event.target)) {
                dropdown.remove();
                document.removeEventListener('click', closeDropdownOnClickOutside);
			}
		});
	}, 0);
	
	

	
	
};
// --- منطق مدیریت مودال راهنما به صورت بازشو از پایین (Bottom Sheet) ---
document.addEventListener('DOMContentLoaded', () => {
    const guideModal = document.getElementById('welcome-guide-modal');
    const guidePanel = document.getElementById('welcome-guide-panel');
    const dontShowCheckbox = document.getElementById('dont-show-again-checkbox');
    const closeTopBtn = document.getElementById('close-guide-top-btn');
    const closeBottomBtn = document.getElementById('close-guide-bottom-btn');

    if (!guideModal || !guidePanel) return;

    // بررسی وضعیت نمایش در دفعات قبلی
    const isGuideHidden = localStorage.getItem('hide_welcome_guide');

    // تابع برای باز کردن انیمیشنی مودال (حرکت از پایین به بالا)
    const openGuideModal = () => {
        guideModal.classList.remove('hidden');
        // ایجاد تاخیر بسیار کم برای اعمال شدن انیمیشن Transition در فرانت
        setTimeout(() => {
            guideModal.classList.add('bg-opacity-50');
            guidePanel.classList.remove('translate-y-full', 'sm:scale-95');
            guidePanel.classList.add('translate-y-0', 'sm:scale-100');
        }, 50);
    };

    // تابع بستن انیمیشنی مودال (حرکت به سمت پایین)
    const closeGuideModal = () => {
        // ذخیره وضعیت در صورت تیک زدن "دیگر نمایش نده"
        if (dontShowCheckbox && dontShowCheckbox.checked) {
            localStorage.setItem('hide_welcome_guide', 'true');
        }

        // برگشت انیمیشن به پایین صفحه
        guidePanel.classList.remove('translate-y-0', 'sm:scale-100');
        guidePanel.classList.add('translate-y-full', 'sm:scale-95');
        
        // مخفی کردن کل ساختار پس از پایان تایم انیمیشن (300 میلی‌ثانیه)
        setTimeout(() => {
            guideModal.classList.add('hidden');
        }, 300);
    };

    // اگر کاربر قبلاً تیک حذف را نزده باشد، راهنما باز می‌شود
    if (!isGuideHidden) {
        openGuideModal();
    }

    // اتصال رویدادهای بستن به دکمه‌ها
    closeTopBtn.addEventListener('click', closeGuideModal);
    closeBottomBtn.addEventListener('click', closeGuideModal);

    // بستن مودال در صورت کلیک کاربر روی فضای تاریک (Overlay) بیرون پنل
    guideModal.addEventListener('click', (e) => {
        if (e.target === guideModal) {
            closeGuideModal();
        }
    });
});
export {
    filterPosts,
	startChatNotificationPolling
	}						
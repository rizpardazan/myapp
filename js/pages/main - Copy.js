import {getPosts, showPosts} from "../utils/posts.js";
import {deleteUrlSearchParam, getFromLocalStorage, getUrlSearchParam, setUrlSearchParam} from "../utils/utils.js";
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

const mobileCategories = document.getElementById('mobileCategories');
const bottomSheet = document.getElementById('bottomSheet');
const bottomSheetPanel = document.getElementById('bottomSheetPanel');
const bsTitle = document.getElementById('bs-title');
const bsItems = document.getElementById('bs-items');
const bsSearch = document.getElementById('bs-search');
const bsBack = document.getElementById('bs-back');
let page = 1;
let totalPage = null;
let loading = false;




// --- NEW: Define filterPosts function globally ---
const filterPosts = async () => {
    // Reset page to 1 for new filter application
    page = 1; 
    // loadMorePosts handles fetching new data based on current URL parameters
    await loadMorePosts(true);
};

// --- Helper function to create a filter chip HTML string ---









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


// --- Helper function to create a filter chip HTML string ---
const createChip = (text, iconSvgClass = null, isRemovable = false, isPrimaryButton = false, filterKey = null, isActive = false) => {
    // کلاس‌های پایه برای شبیه‌سازی kt-chip (گرد، حاشیه‌دار)
    let baseClasses = "flex items-center h-8 px-3 text-sm font-medium whitespace-nowrap border border-gray-300 rounded-full cursor-pointer transition-colors duration-200 text-gray-700 hover:bg-gray-50";
	
    // **بخش جدید: اعمال کلاس filterActive**
    if (isActive) {
        // اگر فعال است، استایل فعال را اعمال کن
        // می‌توانید رنگ پس‌زمینه (مثلاً bg-red-100) و رنگ متن (مثلاً text-red-700) را تغییر دهید.
        // در اینجا فقط کلاس 'filterActive' را اضافه می‌کنیم که در CSS باید تعریف شده باشد.
        baseClasses = baseClasses.replace('border-gray-300', 'border-red-500 acitem font-bold text-red-700');
        baseClasses += ' filterActive'; 
	}
	
	let rawSvgContent = ''; // تعریف متغیر در حوزه تابع
	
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
	
	
	
    // Remove button for active category chip
    const removeButton = isRemovable ? `
	<button type="button" class="flex items-center justify-center w-4 h-4 mr-1 font-bold rounded-full hover:bg-gray-200 focus:outline-none"
	tabindex="0" aria-label="حذف کردن ${text}">
	<svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
	<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
	</svg>
	</button>
    ` : '';
	
    const tag = isPrimaryButton ? 'button' : 'div';
    
    // اضافه کردن data-filter-key
    const dataAttribute = filterKey ? `data-filter-key="${filterKey}"` : '';
    
    // استفاده از raw-button برای شبیه‌سازی دقیق‌تر ساختار دیوار
    return `
	<${tag} role="button" tabindex="0" class="raw-button-cd669 ${isPrimaryButton ? 'plain-f1b00' : ''}" ${dataAttribute}>
	<span class="${baseClasses}">
	${iconHtml}
	<span>${text}</span>
	${removeButton}
	</span>
	</${tag}>
    `;
};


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
	
    activeFilterCount = countedKeys.size;
    
    const filterChipText = activeFilterCount > 0 ? `${activeFilterCount} فیلتر` : 'فیلتر';
    const isAnyFilterActive = activeFilterCount > 0;
    // **********************************************
    
    // 1. Main Filter Button: نمایش تعداد فیلترهای فعال
    filtersHtml += createChip(filterChipText, filterIcon, false, true, 'main-filter-btn', isAnyFilterActive);
	
    // 2. Active Category Chip (قابل حذف)
    const categoryId = getUrlSearchParam('category');
    if (activeCategory && activeCategory.title && categoryId) {
        filtersHtml += createChip(activeCategory.title, categoryIcon, true, false, 'category-chip', true);
	}
    
    // 3. Default/Static Filters 
    const minPriceValue = getUrlSearchParam('minPrice');
    const maxPriceValue = getUrlSearchParam('maxPrice');
    const isPriceActive = !!minPriceValue || !!maxPriceValue; 
    
	//  filtersHtml += createChip('محله', null, false, false, 'city', isCityActive);
    filtersHtml += createChip('قیمت', null, false, false, 'price', isPriceActive);
    
    const hasPicActive = getUrlSearchParam('hasPic') === 'true';
    filtersHtml += createChip('فقط عکس دار', null, hasPicActive, false, 'has-pic', hasPicActive);
    
    const hasExchangeActive = getUrlSearchParam('exchange') === 'true';
    //filtersHtml += createChip('معاوضه', null, hasExchangeActive, false, 'exchange', hasExchangeActive);
	
    // 4. Dynamic Category Filters 
    if (activeCategory && activeCategory.filters && activeCategory.filters.length > 0) {
        activeCategory.filters.forEach(filter => {
            if (filter.type === 'selectbox') {
               // const filterKey = filter.key || filter.name;
                const filterKey = filter.slug ;
                const isDynamicFilterActive = getUrlSearchParam(filterKey); 
                
                filtersHtml += createChip(filter.name, null, false, false, filterKey, isDynamicFilterActive);
			}
			// اگر فیلتر از نوع Checkbox باشد (بولی)
        if (filter.type === 'checkbox') { 
            
            const filterKey = filter.slug;
            const isActive = getUrlSearchParam(filterKey) === '1'; // چک می‌کنیم آیا مقدارش 1 هست
            filtersHtml += createChip(filter.name, null, isActive, false, filterKey, isActive);
       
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
const addMobileFilterListeners = (activeCategory) => { // **اصلاح: پذیرش activeCategory**
    const chips = document.querySelectorAll('#filter-chips-container [data-filter-key]');
	
    chips.forEach(chip => {
        chip.addEventListener('click', (event) => {
            const filterKey = chip.getAttribute('data-filter-key');
            let isDynamicCheckbox = false;
            if (activeCategory && activeCategory.filters) {
                const dynamicFilter = activeCategory.filters.find(f => f.slug === filterKey && f.type === 'checkbox');
                if (dynamicFilter) {
                    isDynamicCheckbox = true;
                }
            }
            // 1. فیلترهای دودویی (Toggle Filters): عکس دار، معاوضه
            if (filterKey === 'has-pic' || filterKey === 'exchange' || isDynamicCheckbox) {
			//const paramName = filterKey === 'has-pic' ? 'hasPic' : 'exchange';
			let paramName = filterKey;
			if (filterKey === 'has-pic') paramName = 'hasPic';
                if (filterKey === 'exchange') paramName = 'exchange';
				const checkValue = isDynamicCheckbox ? '1' : 'true'; 
                const setValue = isDynamicCheckbox ? '1' : 'true'; 

                const isActive = getUrlSearchParam(paramName) === checkValue;
				
				
                if (isActive) {
                    deleteUrlSearchParam(paramName, true); 
					} else {
                    setUrlSearchParam(paramName, setValue, true); 
				}
                return;
			}
			
            // 2. چیپ دسته‌بندی (برای حذف فیلتر دسته‌بندی)
            if (filterKey === 'category-chip') {
                deleteUrlSearchParam('category', true);
                return;
			}
            
            // 3. چیپ دکمه فیلتر اصلی (باز کردن پنل اصلی فیلتر)
            if (filterKey === 'main-filter-btn') {
                alert('Panel Filter Main Should Open!');
                return;
			}
			
            // 4. مدیریت فیلتر قیمت
            if (filterKey === 'price') {
                openPriceFilterModal(); 
                return;
			}
            
            // 5. مدیریت فیلترهای داینامیک (Selectbox) - استفاده ایمن از activeCategory
            if (activeCategory && activeCategory.filters) {
                const filterData = activeCategory.filters.find(f => f.slug === filterKey && f.type === 'selectbox');
                
                if (filterData) {
                    openSelectboxFilterModal(filterData);
                    return;
				}
			}
			
            // 6. سایر فیلترها (محله)
            if (filterKey === 'city') {
                alert(`Open BottomSheet for: ${filterKey}`);
                return;
			}
		});
	});
};
// ... (بقیه توابع: findCategoryById و ...)


//قیمت 


















window.addEventListener('load', async () => {
    const cities = getFromLocalStorage('cities');
	
    if (!cities) {window.location.href = 'index.html'}
	
    document.title = `دیوار ${cities[0].name} و ${cities.length > 1 ? cities.length - 1 + ' شهر دیگر - ' : ''} آگهی های رایگان خرید، فروش و استخدام | دیوار`
	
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
		mobileCategories.innerHTML = "";
		
		categories.forEach(cat => {
			mobileCategories.innerHTML += `
            <div class="flex flex-col items-center text-xs cursor-pointer"
			data-id="${cat._id}" data-title="${cat.title}">
			<div class=" rounded-xl bg-gray-100 flex items-center justify-center catimgc">
			<img src="${baseUrl}/${cat.image || '/default-cat.png'}" class="catimg" />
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
	
	// باز کردن Bottom Sheet با زیر دسته ها
	function openBottomSheetWithCategory(category) {
		bsTitle.textContent = category.title;
		bsSearch.value = '';
		bsItems.innerHTML = '';
		
		// اضافه کردن زیر دسته‌ها
		if (category.subCategories && category.subCategories.length) {
			
			// --- گزینه "همه آگهی‌های دسته مادر" ---
			const allDiv = document.createElement('div');
			allDiv.className = "flex justify-between items-center p-2 border rounded-lg cursor-pointer border-gray border-radius-4px";
			allDiv.innerHTML = `
			<div class="flex items-center gap-2" onclick="categoryClickHandler('${category._id}')">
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
        <p>همه آگهی‌ها</p>
		`;
		allAdsDiv.addEventListener('click', () => {
			categoryClickHandler('');
			closeBottomSheet();
		});
		bsItems.appendChild(allAdsDiv);
		
		openBottomSheet();
	}
	
	
	// Bottom Sheet Controls
	function openBottomSheet() {
		bottomSheet.classList.remove('hidden');
		setTimeout(() => {
			bottomSheetPanel.classList.remove('translate-y-full');
		}, 10);
	}
	
	function closeBottomSheet() {
		bottomSheetPanel.classList.add('translate-y-full');
		setTimeout(() => {
			bottomSheet.classList.add('hidden');
		}, 300);
	}
	
	bsBack.addEventListener('click', closeBottomSheet);
	bottomSheet.addEventListener('click', e => {
		if (e.target === bottomSheet) closeBottomSheet();
	});
	
	// جستجوی زیر دسته‌ها
	bsSearch.addEventListener('input', () => {
		const value = bsSearch.value.trim();
		const items = bsItems.querySelectorAll('div');
		items.forEach(item => {
			item.style.display = item.innerText.includes(value) ? "flex" : "none";
		});
	});
	
	
    const posts = res[0].value.data.posts;
    const categories = res[1].value;
	showMobileCategories(categories);
	
	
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
    showCategories(categories, categoryContainer);
	// ================================================
    // NEW: Desktop Dynamic Filter Button Listeners
    // ================================================
	 const filtersContainerElement = document.querySelector('#filters-container');
    filtersContainerElement.addEventListener('click', (event) => {
        const button = event.target.closest('.dynamic-filter-button');
        if (!button) return;

        // **راه حل اصلی**: پیدا کردن دسته‌بندی فعال در لحظه کلیک
        const currentCategoryId = getUrlSearchParam('category');
        if (!currentCategoryId || !allCategories.length) return;

        const currentActiveCategory = findCategoryById(allCategories, currentCategoryId);
        if (!currentActiveCategory || !currentActiveCategory.filters) return;

        const slug = button.dataset.filterSlug;
        const filterData = currentActiveCategory.filters.find(f => f.slug === slug && f.type === 'selectbox');

        if (filterData) {
            if (window.innerWidth < 1024) { // Breakpoint for mobile
                openSelectboxFilterModal(filterData);
            } else {
                handleDesktopDropdown(button, filterData);
            }
        }
    });
	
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
        await loadMorePosts(true);
	}
    if (minPriceValue) {
        minPrice.value = Number(minPriceValue).toLocaleString();
        minPrice.nextElementSibling.classList.add('hidden');
        minPrice.nextElementSibling.nextElementSibling.classList.remove('hidden');
        page = 1;
        await loadMorePosts(true);
	}
	
    priceFilterInput?.forEach((input) => {
        const parent = input.parentElement;
        const p = parent.querySelector('p');
        const svg = parent.querySelector('svg');
		
        input.addEventListener('input', (e) => {
            const value = input.value.replace(/,/g, "");
            input.value = '';
            if (!isNaN(value) && value) {
                input.value = Number(value).toLocaleString();
			}
			
            if (input.value !== "") {
                p.classList.add('hidden');
                svg.classList.remove('hidden');
				} else {
                p.classList.remove('hidden');
                svg.classList.add('hidden');
			}
		});
		
        svg.addEventListener('click', async () => {
            input.value = "";
            p.classList.remove('hidden');
            svg.classList.add('hidden');
            deleteUrlSearchParam(`${input.id}`, false);
			
            page = 1;
            await loadMorePosts(true);
		})
	});
	
    hasPic.addEventListener('change', () => {
        let filteredPosts = [...posts];
		
        if (hasPic.checked) {
            filteredPosts = filteredPosts.filter(post => post.pics.length);
		}
		
        showPosts(filteredPosts, postsContainer);
	});
    hasExchange.addEventListener('change', async () => {
        if (hasExchange.checked) {
            setUrlSearchParam('exchange', 'true', false);
			}else {
            deleteUrlSearchParam('exchange', false);
		}
		
        page = 1;
        await loadMorePosts(true);
	});
    minPrice.addEventListener('blur', async () => {
        if (minPrice.value.trim() !== ""){
            setUrlSearchParam('minPrice', minPrice.value.replace(/,/g, ''), false)
			}else {
            deleteUrlSearchParam('minPrice', false);
		}
		
        page = 1;
        await loadMorePosts(true);
	});
    maxPrice.addEventListener('blur', async () => {
        if (maxPrice.value.trim() !== ""){
            setUrlSearchParam('maxPrice', maxPrice.value.replace(/,/g, ''), false)
			}else {
            deleteUrlSearchParam('maxPrice', false);
		}
		
        page = 1;
        await loadMorePosts(true);
	});
    minPrice.addEventListener('keyup', async (e) => {
        if (e.keyCode === 13){
            if (minPrice.value.trim() !== ""){
                setUrlSearchParam('minPrice', minPrice.value.replace(/,/g, ''), false)
				}else {
                deleteUrlSearchParam('minPrice', false);
			}
			
            page = 1;
            await loadMorePosts(true);
		}
	});
    maxPrice.addEventListener('keyup', async (e) => {
        if (e.keyCode === 13){
            if (maxPrice.value.trim() !== ""){
                setUrlSearchParam('maxPrice', maxPrice.value.replace(/,/g, ''), false)
				}else {
                deleteUrlSearchParam('maxPrice', false);
			}
			
            page = 1;
            await loadMorePosts(true);
		}
	});
    priceInputX.forEach((x) => {
        x.addEventListener('click', async (event) => {
            x.parentElement.querySelector('input').value = '';
            page = 1;
            await loadMorePosts(true);
		});
	});
	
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
	
	// --- Selectbox فیلترها ---
	// --- Selectbox فیلترها ---
	const filtersContainer = document.querySelector('#filters-container');
    filtersContainer.addEventListener('change', (event) => {
        if (event.target.matches('.dynamic-checkbox-filters')) {
            const { id, checked } = event.target;
            if (checked) {
                setUrlSearchParam(id, 'true', true);
            } else {
                deleteUrlSearchParam(id, true);
            }
        }
    });
	
	// --- Checkbox فیلترها ---
	const dynamicCheckboxFilters = document.querySelectorAll('.dynamic-checkbox-filters');
	dynamicCheckboxFilters.forEach((checkbox) => {
		checkbox.addEventListener('change', () => { // **Async Removed**
			const { id, value, checked } = event.target;
			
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
			filterPosts(); 
		});
	});
	
	
	
	
	
	
	
});

const loadMorePosts = async (reset = false) => {
    if (loading) return;
    if (totalPage && page >= totalPage) return;
	
    postsLoader.classList.remove('hidden');
    loading = true;
	
    const postsData = await getPosts(page + 1);
    page = +postsData.data.pagination.page;
    totalPage = postsData.data.pagination.totalPages;
    const posts = postsData.data.posts;
	
    if(posts.length) {
        showPosts(posts, postsContainer, !reset);
	}
	
    postsLoader.classList.add('hidden');
    loading = false;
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
	
    const rawMin = minInput.value.replace(/,/g, "").trim();
    const rawMax = maxInput.value.replace(/,/g, "").trim();
	
    let shouldFilter = false;
	
    // 1. Update minPrice
    if (rawMin && !isNaN(rawMin)) {
        setUrlSearchParam('minPrice', rawMin, false);
        shouldFilter = true;
		} else {
        deleteUrlSearchParam('minPrice', false);
	}
	
    // 2. Update maxPrice
    if (rawMax && !isNaN(rawMax)) {
        setUrlSearchParam('maxPrice', rawMax, false);
        shouldFilter = true;
		} else {
        deleteUrlSearchParam('maxPrice', false);
	}
    
    // Close the modal and reload posts
    closeBottomSheet();
    if (shouldFilter) {
        filterPosts(); // فراخوانی تابع سراسری که پست‌ها را با فیلتر جدید بارگذاری می‌کند
		window.location.reload();
	}
    
    // 3. رندر مجدد چیپ‌ها
    // اگر categories/allCategories در محدوده سراسری در دسترس نیستند، 
    // بهتر است این بخش را به تابع filterPosts محول کنید یا متغیر را سراسری کنید.
    // با فرض اینکه categories از قبل سراسری شده است:
    const categoryId = getUrlSearchParam('category');
    const allCategories = typeof categories !== 'undefined' ? categories : []; // فرض بر دسترسی سراسری
    let activeCategory = null;
    if (allCategories.length && categoryId) {
        activeCategory = findCategoryById(allCategories, categoryId);
	}
    renderMobileFilters(activeCategory);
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
                            <p class="tw-input-suffix absolute top-1/2 -translate-y-1/2 left-3 text-gray-500 text-sm">تومان</p>
                        </div>
                        
                        <div class="tw-input-wrapper relative flex-1">
                            <input inputmode="numeric" autocomplete="off" 
                            placeholder="تا" id="price-maximum" 
                            class="tw-input-field w-full border border-gray-300 rounded-l-lg rounded-r-none p-3 text-base pr-4 pl-14
                            focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" 
                            aria-invalid="false" type="search" value="">
                            <p class="tw-input-suffix absolute top-1/2 -translate-y-1/2 left-3 text-gray-500 text-sm">تومان</p>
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
        }
	}
	
    // Add event listener for input formatting
    [minInput, maxInput].forEach(input => {
        input.addEventListener('input', (e) => {
            const value = e.target.value.replace(/,/g, "");
            if (!isNaN(value) && value) {
                e.target.value = Number(value).toLocaleString('fa-IR');
			} else if (!value) {
                e.target.value = '';
			}
		});
	});
	
    // Open the bottom sheet
    openBottomSheet();
};
// **تابع جدید برای مدیریت سابمیت فرم قیمت**
const handlePriceFilterSubmit2 = (e) => {
    e.preventDefault(); // جلوگیری از رفتار پیش‌فرض سابمیت فرم (رفرش شدن صفحه)
    
    const minInput = document.getElementById('price-minimum');
    const maxInput = document.getElementById('price-maximum');
    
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
        bottomSheet.classList.add('bg-opacity-40');
        // حذف translate-y-full برای نمایش پنل از پایین
        bottomSheetPanel.classList.remove('translate-y-full');
	});
};

/**
	* تابع بستن Bottom Sheet
*/
const closeBottomSheet = () => {
    if (!bottomSheet || !bottomSheetPanel) return;
	
    // 1. شروع انیمیشن بستن
    bottomSheet.classList.remove('bg-opacity-40');
    bottomSheetPanel.classList.add('translate-y-full');
    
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
const openSelectboxFilterModal = (filterData) => {
    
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
	const renderOptions = (optionsToRender) => {
        let optionsHtml = '';

        optionsToRender.forEach(option => {
            const { value, text } = option;
            
            // چک می‌کنیم که آیا مقدار در مجموعه مقادیر موقت فعال وجود دارد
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
        
        if (bsItems) bsItems.innerHTML = `<ul class="space-y-1 p-2">${optionsHtml}</ul>`;
        
        // **Listenerها باید بعد از تزریق HTML دوباره اضافه شوند**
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
                
                <span class="text-sm ${isActive ? 'text-gray-900 ' : 'text-gray-700'}">${text}</span>
                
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
			
            
            // اعمال فیلتر و ریلود صفحه
            if (finalValues) {
                // پارامتر نهایی را تنظیم کرده و صفحه را ریلود کن
                setUrlSearchParam(key, finalValues, true); 
            } else {
                // اگر چیزی انتخاب نشد، پارامتر را پاک کرده و صفحه را ریلود کن
                deleteUrlSearchParam(key, true); 
            }
            
            // اگر setUrlSearchParam/deleteUrlSearchParam صفحه را ریلود کند،
            // نیازی به closeBottomSheet نیست و این کد به دلیل ریلود هرگز اجرا نمی‌شود.
        };
    }
    if (bsSearch) {
        // حتماً محتوای فیلد جستجو را در هر بار باز شدن مدال پاک کنید
        bsSearch.value = ''; 
        
        bsSearch.oninput = () => {
            const searchTerm = bsSearch.value.trim().toLowerCase();
            
            if (searchTerm === '') {
                // اگر خالی بود، همه گزینه‌ها را نشان بده
                renderOptions(allFilterOptions);
                return;
            }
            
            // فیلتر کردن گزینه‌ها
            const filteredOptions = allFilterOptions.filter(option => 
                option.text.toLowerCase().includes(searchTerm)
            );
            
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
        <div class="p-2"><input type="text" placeholder="جستجو..." class="w-full h-10 bg-darkGray rounded-md px-3 text-sm text-secondary placeholder:text-secondary/60 focus:outline-none border border-transparent focus:border-red/50"></div>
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
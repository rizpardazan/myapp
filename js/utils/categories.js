import {baseUrl, deleteUrlSearchParam, getUrlSearchParam, setUrlSearchParam} from "./utils.js";

const getCategories = async () => {
    try {
        const res = await fetch(`${baseUrl}/v1/category`);

        return (await res.json()).data.categories;

    } catch (error) {
        console.error(error);
    }
}
const getAllSubCategoryIds = (category) => {
    const ids = [];

    category.subCategories.forEach(sub => {
        ids.push(sub._id);

        if (sub.subCategories?.length) {
            sub.subCategories.forEach(subSub => {
                ids.push(subSub._id);
            });
        }
    });

    return ids;
};
const showCategories = (categories, parent) => {
  //  const categoryId = getUrlSearchParam("category");
window.__CATEGORIES__ = categories;

    const categoryParam = getUrlSearchParam("category");
    const categoryIds = categoryParam ? categoryParam.split('|') : [];
const categoryId=categoryIds[0];
    if (categoryId){
        const categoryInfos = findCategory(categories, categoryId);

        if (categoryInfos) {
            parent.insertAdjacentHTML("beforeend",
                `
                    <li class="hover:text-primary transition-colors duration-300 cursor-pointer">
                        <a class="flex items-center gap-x-3 " href="#" onclick="deleteUrlSearchParam('category')">
                            <svg class="size-4">
                                <use href="#arrow-right"></use>
                            </svg>
                            همه آگهی ها
                        </a>
                    </li>
                    <li>
                        <span class="flex items-center gap-x-3 text-primary ">
                            <svg class="size-4">
                                <use href="#chevron-down"></use>
                            </svg>
                            ${categoryInfos.title}
                        </span>
                    </li>
                    <li>
                        <ul class="flex flex-col gap-y-2 pr-10 *:text-secondary *:text-sm/7 *:hover:text-primary *:transition-colors *:duration-300 *:cursor-pointer">
                            ${categoryInfos.subCategories.map(renderSubMenuTemplate).join("")}
                        </ul>
                    </li>
                `
            );
        }else{
            const subCategory = findSubCategory(categories, categoryId);

            if (subCategory) {

                const parentCategory = findCategory(categories, subCategory?.parent);
                showDynamicFilters(subCategory.filters);

                parent.insertAdjacentHTML("beforeend",
                    `
                    <li class="hover:text-primary transition-colors duration-300 cursor-pointer">
                        <a class="flex items-center gap-x-3 " href="#" onclick="deleteUrlSearchParam('category')">
                            <svg class="size-4">
                                <use href="#arrow-right"></use>
                            </svg>
                            همه آگهی ها
                        </a>
                    </li>
                    <li>
                        <span class="flex items-center gap-x-3 text-primary  cursor-pointer" onclick="categoryClickHandler('${parentCategory._id}')">
                            <svg class="size-4">
                                <use href="#chevron-down"></use>
                            </svg>
                            ${parentCategory.title}
                        </span>
                    </li>
                    <li>
                        <span class="pt-3 pr-10 text-sm text-primary ">${subCategory.title}</span>
                        <ul class="flex flex-col gap-y-2 pr-2 mt-3 mr-14 border-r border-secondary/30 *:text-secondary *:text-sm/7 *:hover:text-primary *:transition-colors *:duration-300 *:cursor-pointer">
                            ${subCategory.subCategories.map(renderSubMenuTemplate).join("")}
                        </ul>
                    </li>
                `
                );
            }else {
                const subSubCategory = findSubSubCategory(categories, categoryId);
                const subSubCategoryParent = findSubCategory(categories, subSubCategory?.parent);
                const subCategoryParent = findCategory(categories, subSubCategoryParent?.parent);

                showDynamicFilters(subSubCategory.filters);

                parent.insertAdjacentHTML("beforeend",
                    `
                    <li class="hover:text-primary transition-colors duration-300 cursor-pointer">
                        <a class="flex items-center gap-x-3 " href="#" onclick="deleteUrlSearchParam('category')">
                            <svg class="size-4">
                                <use href="#arrow-right"></use>
                            </svg>
                            همه آگهی ها
                        </a>
                    </li>
                    <li>
                        <span class="flex items-center gap-x-3 text-primary  cursor-pointer" onclick="categoryClickHandler('${subCategoryParent._id}')">
                            <svg class="size-4">
                                <use href="#chevron-down"></use>
                            </svg>
                            ${subCategoryParent.title}
                        </span>
                    </li>
                    <li>
                        <span class="pt-3 pr-10 text-sm text-primary ">${subSubCategoryParent.title}</span>
                        <ul class="flex flex-col gap-y-2 mt-3 mr-14 border-r border-secondary/30 *:text-secondary *:text-sm/7 *:hover:text-primary *:transition-colors *:duration-300 *:cursor-pointer">
                            ${subSubCategoryParent.subCategories.map(renderSubMenuTemplate).join("")}
                        </ul>
                    </li>
                `
                );
            }
        }
    }else{
        categories.forEach((category) => {
            parent.insertAdjacentHTML("beforeend",
                `
                <li class="hover:text-primary transition-colors duration-300 cursor-pointer">
                    <a href="#" class="flex items-center py-1.5" onclick="categoryClickHandler('${category._id}')">
                        <svg class="size-5 ml-2 rotate-90">
                            <use href="#chevron-down"></use>
                        </svg>
                        ${category.title}
                    </a>
                </li>
            `
            );
        });
    }
}
const bottomSheet = document.getElementById('bottomSheet');
const bottomSheetPanel = document.getElementById('bottomSheetPanel');
const bsTitle = document.getElementById('bs-title');
const bsItems = document.getElementById('bs-items');
const bsSearch = document.getElementById('bs-search');
/**
	* تابع بستن Bottom Sheet
*/
const closeBottomSheet = () => {
    
	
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
// const categoryClickHandler = (id) => {
    // setUrlSearchParam('category', id);
// }
const categoryClickHandler = (id) => {
	closeBottomSheet(); 
    // اگر id شامل | بود (یعنی از قبل چندتاییه)
    if (id.includes('|')) {
        setUrlSearchParam('category', id);
        return;
    }

    // categories به صورت global
    const categories = window.__CATEGORIES__ || [];
    const category = findCategory(categories, id);

    // اگر category اصلی بود
    if (category) {
        const subIds = getAllSubCategoryIds(category);
        const value = [category._id, ...subIds].join('|');
        setUrlSearchParam('category', value);
        return;
    }

    // اگر subCategory یا subSubCategory بود
    setUrlSearchParam('category', id);
};

const renderSubMenuTemplate = (subCategory) => {
    const categoryId = getUrlSearchParam('category')?.split('|') || [];

    return `
        <li class="relative left-0.5 ${categoryId.includes(subCategory._id) ? ' border-r-2 ' : ''}">
            <span class="flex items-center gap-x-3 cursor-pointer pr-2"
                  onclick="categoryClickHandler('${subCategory._id}')">
                ${subCategory.title}
            </span>
        </li>
    `;
};

const findCategory = (categories, categoryId) => {
    return categories.find((category) => category._id === categoryId);
}

const findSubCategory = (categories, subCategoryId) => {

    return categories
        .flatMap(category => category.subCategories)
        .find((subCategory) => subCategory._id === subCategoryId);
}

const findSubSubCategory = (categories, subSubCategoryId) => {

    return categories
        .flatMap(category => category.subCategories)
        .flatMap(subCategory => subCategory.subCategories)
        .find((subSubCategory) => subSubCategory._id === subSubCategoryId);
}

const showDynamicFilters = (filters) => {
    const filtersContainer = document.querySelector('#filters-container');

    filters.forEach((filter) => {
        if (filter.type === "selectbox") {
            const activeValues = getUrlSearchParam(filter.slug)?.split('|') || [];
            const displayText = activeValues.length > 0 ? `${activeValues.length} مورد` : 'انتخاب';
            const textColor = activeValues.length > 0 ? 'text-sm' : 'text-secondary/60';
            const borderClass = activeValues.length > 0 ? '' : '';

            filtersContainer.insertAdjacentHTML("afterbegin", `
                <div class="filter relative py-2 transition-all duration-300 border-b border-gray-100">
                    <button type="button" 
                            class="dynamic-filter-button w-full flex justify-between items-center gap-x-1.5 text-sm cursor-pointer py-4 ${borderClass}" 
                            data-filter-slug="${filter.slug}">
                        <span class="text-sm">${filter.name}</span>
                        <span class="flex items-center gap-x-2 ${textColor}">
                            <span id="displayText_${filter.slug}" class="truncate text-left text-secondary/60" style="max-width: 150px;">${displayText}</span>
                            <svg class="main-svg size-5 rotate-90 text-secondary/60">
                                <use href="#chevron-down"></use>
                            </svg>
                        </span>
                    </button>
                </div>
            `);
        } 
        
        // --- اضافه کردن حالت Textbox ---
        else if (filter.type === "textbox") {
    // اگر فیلتر به صورت بازه (Range) باشد
    if (filter.is_range == 1 || filter.is_range == true) {
        const fromValue = getUrlSearchParam(`from_${filter.slug}`) || '';
        const toValue = getUrlSearchParam(`to_${filter.slug}`) || '';

        filtersContainer.insertAdjacentHTML("beforeend", `
            <div class="filter py-4 transition-all duration-300 border-b border-gray-100">
                <button type="button" 
                    class="w-full flex items-center gap-x-1.5 text-secondary text-sm font-bold cursor-default mb-2">
                    <svg class="main-svg size-4 text-secondary rotate-180">
                        <use href="#chevron-down"></use>
                    </svg>
                    ${filter.name}
                </button>
                <div class="transition-[max-height] duration-300">
                    <div class="grid grid-cols-12 pt-1">
                        <div class="col-span-2 relative flex items-center flex-col gap-y-3 pt-2 text-secondary/40 text-xs">
                            <span>از</span>
                            <div class="flex flex-col gap-y-1">
                                <span class="price-label-dots w-1 h-1 bg-gray-300 rounded-full"></span>
                                <span class="price-label-dots w-1 h-1 bg-gray-300 rounded-full"></span>
                                <span class="price-label-dots w-1 h-1 bg-gray-300 rounded-full"></span>
                            </div>
                            <span>تا</span>
                        </div>
                        <div class="col-span-10 flex flex-col gap-y-3">
                            <div class="price-filter-input-container relative">
                                <input id="from_${filter.slug}" type="text" value="${fromValue}" autocomplete="off"
                                    placeholder="مثلاً ۵۰"
                                    class="dynamic-text-filters w-full h-10 pl-13 pr-3 rounded-md text-secondary text-sm border border-secondary/30 hover:border-secondary/60 focus:border-red-400/50 outline-none transition-all">
                                <p class="h-10 flex items-center absolute top-0 left-3 text-xs text-secondary/60"></p>
                            </div>
                            <div class="price-filter-input-container relative">
                                <input id="to_${filter.slug}" type="text" value="${toValue}" autocomplete="off"
                                    placeholder="مثلاً ۱۰۰"
                                    class="dynamic-text-filters w-full h-10 pl-13 pr-3 rounded-md text-secondary text-sm border border-secondary/30 hover:border-secondary/60 focus:border-red-400/50 outline-none transition-all">
                                <p class="h-10 flex items-center absolute top-0 left-3 text-xs text-secondary/60"></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `);
    } 
    // اگر فیلتر یک TextBox معمولی باشد
    else {
        const currentValue = getUrlSearchParam(filter.slug) || '';
        filtersContainer.insertAdjacentHTML("beforeend", `
            <div class="filter py-4 px-1.5 border-b border-gray-100">
                <label class="block mb-2 text-xs text-secondary font-bold">${filter.name}</label>
                <input type="text" 
                       id="${filter.slug}" 
					   autocomplete="off"
                       value="${currentValue}" 
                       placeholder="${filter.name} را وارد کنید..."
                       class="dynamic-text-filters w-full bg-gray-100/50 border border-gray-200 rounded-lg py-2.5 px-3 text-sm focus:outline-none focus:border-red-400/50 transition-all">
            </div>
        `);
    }
}else if (filter.type === "checkbox") {
            const isActive = getUrlSearchParam(filter.slug) === 'true' || getUrlSearchParam(filter.slug) === '1';
            filtersContainer.insertAdjacentHTML("beforeend", `
                <div class="flex justify-between items-center py-3 px-1.5 border-b border-gray-100">
                    <label for="${filter.slug}">
                        <span class="text-xs text-secondary">${filter.name}</span>
                    </label>
                    <label class="switch">
                        <input id="${filter.slug}" class="dynamic-checkbox-filters" type="checkbox" ${isActive ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>
            `);
        }
		
		
		
		
		
		
		
		
		
    });
}

const showSubCategoriesInMenu = (id, categories, parent) => {
    const category = categories.find(category => category._id === id);

    parent.innerHTML = '';

    category.subCategories.forEach((subCategory) => {
        parent.insertAdjacentHTML("beforeend",
            `
                <div class="flex flex-col break-inside-avoid py-3">
                    <h3 class="subCategory-item text-primary text-sm hover:text-red" data-id="${subCategory._id}">${subCategory.title}</h3>
                    <ul class="flex flex-col gap-y-1.5 pt-4 text-xs text-secondary/80 *:hover:text-red">
                        ${subCategory.subCategories.map((subSubCategory) => 
                            `
                                <li class="subCategory-item" data-id="${subSubCategory._id}">${subSubCategory.title}</li>
                            `
                        ).join("")}
                    </ul>
                </div>
            `
        )
    })
}

const showCategoriesForNewPost = (categories, parent, backTo, backToId) => {

    const showDescriptionBtn = document.querySelector('#showDescriptionBtn');

    if (backTo && backToId) {
        parent.innerHTML = `
            <button data-id="${backToId}" type="button" class="backBtn">
                <span class="flex items-center gap-x-3">
                    <svg class="size-4">
                        <use href="#arrow-right"></use>
                    </svg>
                    <span class="text-sm">بازگشت به ${backTo}</span>
                </span>
            </button>
        `
    } else {
        parent.innerHTML = '';
    }

    categories.forEach((category) => {
        parent.insertAdjacentHTML("beforeend",
            `
                <button data-id="${category._id}" type="button" class="category w-full flex flex-col text-secondary cursor-pointer py-4 pr-2 hover:text-primary">
                    <span class="flex items-center justify-between">
                        <span class="text-base">${category.title}</span>
                        <svg class="size-5 rotate-90">
                            <use href="#chevron-down"></use>
                        </svg>
                    </span>
                    <span class="categoryDescription text-[10px] text-secondary/50 text-start pt-2 ${showDescriptionBtn.checked ? '' : 'hidden'}">${category.description}</span>
                </button>
            `
        );
    });
}

const getAllSubCategories = async () => {
    try {
        const res = await fetch(`${baseUrl}/v1/category/sub`);

        return (await res.json()).data.categories;

    } catch (error) {
        console.error(error);
    }
}

const getSubCategoryById = async (id) => {
    try {
        const res = await fetch(`${baseUrl}/v1/category/sub/${id}`);

        return (await res.json()).data.category;

    } catch (error) {
        console.error(error);
    }
}

window.categoryClickHandler = categoryClickHandler;
window.deleteUrlSearchParam = deleteUrlSearchParam;

export {
    getCategories,
    showCategories,
    showSubCategoriesInMenu,
    showCategoriesForNewPost,
    getAllSubCategories,
    getSubCategoryById
}
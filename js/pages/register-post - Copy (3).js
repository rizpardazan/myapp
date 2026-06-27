import {getSubCategoryById, getCategories} from "../utils/categories.js"; // getCategories اضافه شد
import {getUrlSearchParam, showToast} from "../utils/utils.js";
import {getAllLocations} from "../utils/cities.js";
import {createPost} from "../utils/posts.js";

window.addEventListener('load', async () => {

    const loader = document.querySelector('#loader');
    const subCategoryTitle = document.querySelector('#subCategoryTitle');
    
    // عناصر مربوط به فیلدها
    const dynamicFieldsContainer = document.querySelector('#dynamicFieldsContainer');
    const newPostCity = document.querySelector('#newPostCity');
    const newPostNeighborhood = document.querySelector('#newPostNeighborhood');
    // ... بقیه عناصر ...
    const selectedImagesContainer = document.querySelector('#selectedImagesContainer');
    const title = document.querySelector('#title');
    const price = document.querySelector('#price');
    const description = document.querySelector('#description');
    const exchange = document.querySelector('#exchange');
    const postSubmitBtn = document.querySelector('#postSubmitBtn');
    const pageBack = document.querySelector('#pageBack');
    const mapCoordsDisplay = document.querySelector('#map-coords');
// متغیر جدید برای کانتینر فیلدهای Trade
    const categoryTradeFieldsContainer = document.querySelector('#categoryTradeFieldsContainer');
	// متغیر برای ذخیره مقادیر فیلدهای trade
    let tradeFieldsData = {};
    // متغیر برای ذخیره لیست تمام آیتم های Trade که فعال هستند (برای ساختاردهی نهایی)
    let activeTradeItems = new Set(); 
    // متغیر برای ذخیره تمام زیردسته‌بندی‌ها/دسته‌بندی‌ها برای بازخوانی اطلاعات (فقط برای این هدف)
    let allCategoriesData = []; 

    // عناصر مربوط به ویزارد
    const step1 = document.querySelector('#wizard-step-1');
    const step2 = document.querySelector('#wizard-step-2');
    const step3 = document.querySelector('#wizard-step-3');
    const step1NextBtn = document.querySelector('#step1NextBtn');
    const step2BackBtn = document.querySelector('#step2BackBtn');
    const step2NextBtn = document.querySelector('#step2NextBtn');
    const step3BackBtn = document.querySelector('#step3BackBtn');
    const stepIndicators = [
        document.querySelector('#step-1-indicator'),
        document.querySelector('#step-2-indicator'),
        document.querySelector('#step-3-indicator')
    ];
    const steps = [step1, step2, step3];

    let dynamicFields = {};
    let selectedCityId = null;
    let selectedNeighborhoodId = "-1";
    let selectedImages = [];
    let mapView = {x: 38.07407586603276, y: 46.298284134336015}
    let currentStep = 1;

    const categoryId = getUrlSearchParam('category');
    const subCategory = await getSubCategoryById(categoryId);

    loader.classList.add('hidden');

    // ... (توابع updateStepUI, validateStep1, validateStep2, nextStep, prevStep و منطق فیلدهای داینامیک و نقشه - بدون تغییر) ...

    const updateStepUI = (step) => {
        steps.forEach((s, index) => {
            if (index + 1 === step) {
                s.classList.remove('hidden');
            } else {
                s.classList.add('hidden');
            }
        });

        stepIndicators.forEach((indicator, index) => {
            if (index + 1 === step) {
                indicator.classList.add('border-red', 'text-red');
                indicator.classList.remove('border-secondary/20', 'text-secondary');
            } else {
                indicator.classList.remove('border-red', 'text-red');
                indicator.classList.add('border-secondary/20', 'text-secondary');
            }
        });
    }

    const validateStep1 = () => {
        if (title.value.trim().length < 5) {
            showToast('عنوان آگهی باید حداقل ۵ کاراکتر باشد.', 'error');
            return false;
        }
        if (selectedImages.length === 0) {
            showToast('لطفا حداقل یک عکس برای آگهی انتخاب کنید.', 'error');
            return false;
        }
        // ******************** اصلاح: چک کردن محله به -1 ********************
        if (!selectedCityId || selectedNeighborhoodId === "-1" || !selectedNeighborhoodId) {
            showToast('لطفا شهر و محله را انتخاب کنید.', 'error');
            return false;
        }
        if (price.value.trim() === '' || isNaN(parseInt(price.value.trim())) || parseInt(price.value.trim()) < 0) {
            showToast('لطفا قیمت آگهی را به درستی وارد کنید.', 'error');
            return false;
        }
        if (!mapView || !mapView.x || !mapView.y) {
            showToast('لطفا موقعیت آگهی را روی نقشه مشخص کنید.', 'error');
            return false;
        }
        if (description.value.trim().length < 10) {
            showToast('توضیحات آگهی باید حداقل ۱۰ کاراکتر باشد.', 'error');
            return false;
        }
        return true;
    }

    const validateStep2 = () => {
        let isValid = true;
        // ... validation logic for step 2 ...
        return isValid;
    }

    const nextStep = () => {
        if (currentStep === 1) {
            if (validateStep1()) {
                currentStep = 2;
                updateStepUI(currentStep);
            }
        } else if (currentStep === 2) {
            if (validateStep2()) {
                currentStep = 3;
                updateStepUI(currentStep);
            }
        }
    }

    const prevStep = () => {
        if (currentStep > 1) {
            currentStep--;
            updateStepUI(currentStep);
        }
    }

    step1NextBtn.addEventListener('click', nextStep);
    step2BackBtn.addEventListener('click', prevStep);
    step2NextBtn.addEventListener('click', nextStep);
    step3BackBtn.addEventListener('click', prevStep);

    subCategoryTitle.innerHTML = subCategory.title;
    updateStepUI(currentStep);

    // ******************************* نمایش و تنظیم فیلدهای داینامیک *******************************
    subCategory.productFields.forEach((dynamicField) => {
        if (dynamicField.type === 'selectbox') {
            dynamicFields[dynamicField.slug] = null;
        } else if (dynamicField.type === 'checkbox') {
            dynamicFields[dynamicField.slug] = false;
        } else if (dynamicField.type === 'textbox') {
            dynamicFields[dynamicField.slug] = '';
        }

        dynamicFieldsContainer.insertAdjacentHTML("beforeend",
    `
        ${dynamicField.type === 'selectbox' ? 
            `
            <div class="text-secondary">
                <h3 class="font-bold text-sm pb-3">${dynamicField.description}</h3>
                <select data-slug="${dynamicField.slug}" 
                        class="selectbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0 cursor-pointer">
                    <option value="" class="hidden">${dynamicField.name}</option>
                    ${dynamicField.options.map(option => `<option value="${option}">${option}</option>`).join("")}
                </select>
            </div>
            ` 
        : dynamicField.type === 'checkbox' ?
            `
            <div class="flex items-center justify-between text-secondary bg-bgGray p-4 rounded-lg shadow-one border border-secondary/20">
                <label for="${dynamicField.slug}">
                    <span class="text-sm font-bold text-secondary">${dynamicField.name}</span>
                </label>
                <!-- استفاده از ساختار Tailwind برای سوییچ -->
                <input type="checkbox" id="${dynamicField.slug}" data-slug="${dynamicField.slug}" class="hidden peer">
                <label for="${dynamicField.slug}" class="relative inline-flex items-center cursor-pointer">
                    <!-- مسیر سوییچ (بدنه) -->
                    <div class="w-12 h-6 bg-gray-300 rounded-full 
                                peer-focus:ring-2 peer-focus:ring-red-500/50 
                                peer-checked:bg-red 
                                transition-colors duration-300 
                                shadow-inner">
                    </div>
                    <!-- دایره سوییچ (توگلر) -->
                    <div class="absolute w-5 h-5 bg-white rounded-full border border-gray-400 
                                top-[3px] rtl:right-[3px] left-[3px] 
                                transition-all duration-300 
                                shadow-md 
                                peer-checked:translate-x-[22px] 
                                peer-checked:border-red-600">
                    </div>
                </label>
            </div>
            `
        :
            dynamicField.type === 'textbox' ?
            `
            <div class="flex flex-col text-secondary">
                <label for="${dynamicField.slug}" class="text-sm font-bold pb-1">${dynamicField.name}</label>
                <input type="text" id="${dynamicField.slug}" data-slug="${dynamicField.slug}" 
                       class="textbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0">
            </div>
            ` : ''
        }
    `
);

    });

    dynamicFieldsContainer.addEventListener('change', (event) => {
        const target = event.target;
        if (target.matches('.selectbox')) {
            dynamicFields[target.dataset.slug] = target.value;
        } else if (target.matches('input[type="checkbox"]')) {
             if (target.id === 'exchange') {
                dynamicFields['exchange'] = target.checked;
             } else if (target.dataset.slug) {
                dynamicFields[target.dataset.slug] = target.checked;
             }
        } else if (target.matches('.textbox')) {
            dynamicFields[target.dataset.slug] = target.value;
        }
    });


    // ******************************* تنظیمات نقشه Leaflet *******************************
	
	const map = L.map('map').setView([mapView.x, mapView.y], 13);

    let icon = L.icon({
        iconUrl: './images/marker-icon-2x-red.png',
        iconSize: [20, 25],
        iconAnchor: [17, 35]
    });

    let mapMarker = L.marker(map.getCenter(), {icon: icon}).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(map);

    map.on("move", () => {
        const targetLatLng = map.getCenter(); // مرکز نقشه

        mapMarker.setLatLng(targetLatLng); // جابجا کردن مارکر

        mapView = {
            x: targetLatLng.lat,
            y: targetLatLng.lng,
        };
    });
	
	
	
	
    // ******************************* تنظیمات شهر و محله (Choices.js) *******************************
    const {provinces, cities, neighborhoods} = await getAllLocations();

    // ایجاد ساختار گروهی برای Choices.js
    const groupedCities = provinces.map(province => {
        // فیلتر کردن شهرهای مربوط به استان جاری
        const provinceCities = cities
            .filter(city => city.province_id === province.id)
            .map(city => ({
                value: city.id, 
                label: city.name,
            }));
        
        // بازگرداندن به فرمت گروه Choices.js
        return {
            label: province.name,
            id: province.id,
            disabled: false,
            choices: provinceCities,
        };
    });
    
    // اضافه کردن گزینه پیش‌فرض (شهر را انتخاب کنید) در ابتدای لیست
    groupedCities.unshift({
        value: '', 
        label: 'شهر را انتخاب کنید', 
        selected: true, 
        disabled: true,
        choices: [], // این گزینه به عنوان گروه نباید شهر داشته باشد
    });


    const defaultChoicesConfig = {
        allowHTML: true,
        removeItemButton: true,
        itemSelectText: '',
        classNames: {
        //    containerOuter: [],
            containerInner: ['w-full', 'bg-bgGray', 'rounded', 'shadow-one', 'text-secondary', 'border', 'border-secondary/20', 'outline-0', 'p-2', 'text-sm'], 
            input: ['text-sm', 'text-secondary', '!mt-0', '!mb-0', '!p-0'],
            listDropdown: ['!bg-bgGray', '!text-secondary', '!shadow-lg', '!mt-1'],
        }
    };

    const newPostCitySelectBox = new Choices(newPostCity, defaultChoicesConfig);
    
    // ******************** تغییرات: ایجاد نمونه بدون هیچ گزینه پیش‌فرضی ********************
    // تنظیمات Choices.js برای فیلد محله مرحله ۱ (تک انتخابی)
    const newPostNeighborhoodSelectBox = new Choices(newPostNeighborhood, {
        ...defaultChoicesConfig,
        placeholder: true,
        placeholderValue: 'محله را انتخاب کنید',
        removeItemButton: false, // برای فیلدهای تک انتخابی نیاز نیست
    });


    // استفاده از آرایه groupedCities و فعال کردن گروه‌بندی (true)
    newPostCitySelectBox.setChoices(groupedCities, 'value', 'label', true); 
    
    /**
     * @description تمام فیلدهای انتخاب محله در بخش Trade (مرحله 3) را با گزینه‌های جدید به‌روز می‌کند.
     * @param {Array<object>} neighborhoodsChoices - آرایه‌ای از آبجکت‌های محله‌ها به فرمت Choices.js
     */
    const updateTradeNeighborhoodSelects = (neighborhoodsChoices) => {
        const selectElements = categoryTradeFieldsContainer.querySelectorAll('.trade-neighborhood-select');

        selectElements.forEach(selectElement => {
            // پیدا کردن نمونه Choices.js ذخیره شده روی المنت
            if (selectElement.choicesInstance) {
                const choicesInstance = selectElement.choicesInstance;
                
                // 1. پاک کردن گزینه‌های موجود (همه چیز شامل placeholder)
                choicesInstance.clearChoices(true, true);
                
                // 2. تنظیم گزینه‌های جدید (بدون گزینه پیش‌فرض اضافی)
                choicesInstance.setChoices(neighborhoodsChoices, 'value', 'label', false);
                
                // ************** تغییر: تنظیم مقادیر انتخاب شده قبلی (برای حالت چند انتخابی) **************
                const fieldSlug = selectElement.dataset.fieldSlug;
                if (tradeFieldsData[fieldSlug] && Array.isArray(tradeFieldsData[fieldSlug])) {
                    // اگر داده‌ها قبلاً به صورت آرایه ذخیره شده‌اند، آن‌ها را دوباره انتخاب کن
                    choicesInstance.setChoiceByValue(tradeFieldsData[fieldSlug]);
                } else {
                    // در غیر این صورت (یا اگر داده‌ای نبود)، مطمئن شوید که هیچ چیز انتخاب نشده باشد
                    choicesInstance.setChoiceByValue([]);
                }
            }
        });
    };


    newPostCity.addEventListener('change', (event) => {
        const cityId = event.target.value;
        selectedCityId = cityId;

        const cityNeighborhood = neighborhoods.filter((neighborhood) => neighborhood.city_id === +cityId);

        // آماده‌سازی گزینه‌ها
        const NeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
            value: neighborhood.id,
            label: neighborhood.name
        }));

        // 1. به‌روزرسانی فیلد محله مرحله 1 (تک انتخابی)
        newPostNeighborhoodSelectBox.clearChoices(true, true);
        newPostNeighborhoodSelectBox.clearChoices();
        newPostNeighborhoodSelectBox.setChoices(NeighborhoodsChoices, 'value', 'label', false);
        
        // اطمینان از عدم انتخاب هیچ گزینه‌ای در مرحله ۱
        selectedNeighborhoodId = "-1"; 
        
        // 2. به‌روزرسانی فیلدهای محله مرحله 3 (TRADE)
        updateTradeNeighborhoodSelects(NeighborhoodsChoices);
    });

    newPostNeighborhood.addEventListener('change', (event) => {
        // فیلد محله مرحله ۱ همیشه تک انتخابی است.
        selectedNeighborhoodId = event.target.value || "-1"; // اگر خالی شد، -1 ذخیره شود
    });
//trade
// تابع کمکی برای ساخت HTML فیلدهای فرم بر اساس نوع
    const generateTradeFieldHTML = (field) => {
        const id = `trade-input-${field._id}`;
        let html = '';
        const label = `<label for="${id}" class="text-sm font-bold pb-1">${field.name}</label>`;

        switch (field.type) {
            case 'textbox':
                html = `
                    <div class="flex flex-col text-secondary">
                        ${label}
                        <input type="text" id="${id}" data-field-slug="${field.slug}" placeholder="${field.name}" class="p-2 border border-secondary/20 rounded outline-0 text-sm bg-white" />
                    </div>
                `;
                break;
            case 'selectbox':
                html = `
                    <div class="flex flex-col text-secondary">
                        ${label}
                        <!-- ******************** اصلاح: افزودن attribute چند انتخابی (multiple) ******************** -->
                        <select id="${id}" data-field-slug="${field.slug}" class="trade-dynamic-select w-full" multiple>
                            ${field.options.map(option => `<option value="${option}">${option}</option>`).join('')}
                        </select>
                    </div>
                `;
                break;
            case 'checkbox':
                html = `
                    <div class="flex items-center gap-2 text-secondary">
                        <input type="checkbox" id="${id}" data-field-slug="${field.slug}" class="size-4 text-red focus:ring-red border-gray-300 rounded" />
                        ${label}
                    </div>
                `;
                break;
            default:
                html = '';
        }

        return html;
    }

    // تابع برای تولید بخش HTML مربوط به یک دسته/زیردسته دارای فیلد Trade
    // neighborhoodsAll: آرایه‌ای از تمام محله‌ها برای فیلد انتخابی جدید (فقط برای ایجاد HTML اولیه لازم است)
    const renderCategoryTradeSection = (item, parentContainer, neighborhoodsAll) => {
        const itemId = item._id;
        const itemTitle = item.title;
        const tradeFields = item.trade;
        const checkboxId = `trade-toggle-${itemId}`;
        const fieldsContainerId = `trade-fields-${itemId}`;

        // ID های جدید برای فیلدهای مشترک
        const neighborhoodSelectId = `trade-neighborhood-${itemId}`;
        const priceFromId = `trade-price-from-${itemId}`;
        const priceToId = `trade-price-to-${itemId}`;
        
        // گزینه‌های محله‌ها برای Selectbox - در ابتدا باید خالی باشد تا Choices.js آن را مدیریت کند.
        const neighborhoodOptions = ``;


        const sectionHTML = `
            <div id="trade-item-${itemId}" class="p-4 bg-white rounded shadow-one">
                <div class="flex items-center justify-between border-b pb-3 mb-3">
                    <label for="${checkboxId}" class="flex-1 text-secondary font-bold cursor-pointer">${itemTitle}</label>
                    
                    <!-- شروع: سوییچ Tailwind CSS اصلاح شده -->
                    <input type="checkbox" id="${checkboxId}" class="hidden peer">
                    <label for="${checkboxId}" class="relative inline-flex items-center cursor-pointer">
                        <!-- مسیر سوییچ (بدنه) -->
                        <div class="w-12 h-6 bg-gray-300 rounded-full 
                                    peer-focus:ring-2 peer-focus:ring-red-500/50 
                                    peer-checked:bg-red 
                                    transition-colors duration-300 
                                    shadow-inner">
                        </div>
                        <!-- دایره سوییچ (توگلر) -->
                        <div class="absolute w-5 h-5 bg-white rounded-full border border-gray-400 
                                    top-[3px] rtl:right-[3px] left-[3px] 
                                    transition-all duration-300 
                                    shadow-md 
                                    peer-checked:translate-x-[22px] 
                                    peer-checked:border-red-600">
                        </div>
                    </label>
                    <!-- پایان: سوییچ Tailwind CSS اصلاح شده -->
                   
                </div>
                
                <div id="${fieldsContainerId}" class="hidden flex flex-col gap-y-4 pt-3">
                    
                    <!-- فیلد جدید: انتخاب محله معاوضه -->
                    <div class="flex flex-col text-secondary">
                        <label for="${neighborhoodSelectId}" class="text-sm font-bold pb-1">محله‌های معاوضه (چند انتخابی)</label>
                        <!-- ******************** اصلاح: افزودن attribute چند انتخابی ******************** -->
                        <select id="${neighborhoodSelectId}" 
                                data-field-slug="${itemId}_neighborhood"
                                class="trade-neighborhood-select w-full p-2 border border-secondary/20 rounded outline-0 text-sm bg-white"
                                multiple>
                            ${neighborhoodOptions}
                        </select>
                    </div>

                    <!-- فیلد جدید: محدوده قیمت -->
                    <div class="flex flex-col text-secondary">
                        <label class="text-sm font-bold pb-1">محدوده قیمت پیشنهادی</label>
                        <div class="flex gap-x-2">
                            <div class="flex-1">
                                <input type="number" id="${priceFromId}" 
                                       data-field-slug="${itemId}_price_from"
                                       placeholder="از قیمت" 
                                       class="trade-price-input p-2 border border-secondary/20 rounded outline-0 text-sm w-full" />
                            </div>
                            <div class="flex-1">
                                <input type="number" id="${priceToId}" 
                                       data-field-slug="${itemId}_price_to"
                                       placeholder="تا قیمت" 
                                       class="trade-price-input p-2 border border-secondary/20 rounded outline-0 text-sm w-full" />
                            </div>
                        </div>
                    </div>

                    <!-- فیلدهای دینامیک موجود Trade -->
                    ${tradeFields.map(field => generateTradeFieldHTML(field)).join('')}
                </div>
            </div>
        `;

        parentContainer.insertAdjacentHTML('beforeend', sectionHTML);

        // افزودن Listener برای سوئیچ و فیلدها
        const checkbox = document.getElementById(checkboxId);
        const fieldsContainer = document.getElementById(fieldsContainerId);
        
        // Listener برای نمایش/پنهان‌سازی کانتینر فیلدها
        checkbox.addEventListener('change', (e) => {
            fieldsContainer.classList.toggle('hidden', !e.target.checked);
            
            const itemId = item._id;
            const neighborhoodSelect = document.getElementById(neighborhoodSelectId);
            const neighborhoodSlug = neighborhoodSelect.dataset.fieldSlug;
            
            if (e.target.checked) {
                // ******************** اصلاح: اضافه کردن آیتم به Set فعال ********************
                activeTradeItems.add(itemId); 
                
                // در صورت فعال شدن، مقدار پیش‌فرض را به tradeFieldsData اضافه کنید
                // فیلد محله: اگر قبلا محله اصلی انتخاب شده، آن را به عنوان اولین آیتم در آرایه قرار می دهیم.
                tradeFieldsData[neighborhoodSlug] = tradeFieldsData[neighborhoodSlug] || (selectedNeighborhoodId !== "-1" ? [selectedNeighborhoodId] : []); 
                
                // به‌روزرسانی UI محله‌ها بر اساس این آرایه پیش‌فرض
                if (neighborhoodSelect.choicesInstance) {
                    neighborhoodSelect.choicesInstance.setChoiceByValue(tradeFieldsData[neighborhoodSlug]);
                }
                
                tradeFieldsData[`${itemId}_price_from`] = document.getElementById(priceFromId).value;
                tradeFieldsData[`${itemId}_price_to`] = document.getElementById(priceToId).value;
                
                // مقداردهی اولیه برای فیلدهای دینامیک Trade
                tradeFields.forEach(field => {
                    const inputElement = document.getElementById(`trade-input-${field._id}`);
                    if (inputElement) {
                         const fieldSlug = field.slug;
                         
                         if (field.type === 'selectbox' && inputElement.choicesInstance) {
                             // برای Selectbox چند انتخابی، آرایه خالی یا مقدار قبلی را تنظیم کنید
                             tradeFieldsData[fieldSlug] = tradeFieldsData[fieldSlug] || []; 
                             inputElement.choicesInstance.setChoiceByValue(tradeFieldsData[fieldSlug]);
                         } else {
                             // مقدار فعلی را بارگذاری کنید
                             tradeFieldsData[fieldSlug] = inputElement.type === 'checkbox' ? inputElement.checked : inputElement.value;
                         }
                    }
                });
            } else {
                // ******************** اصلاح: حذف آیتم از Set فعال ********************
                activeTradeItems.delete(itemId); 
                
                // پاکسازی داده‌ها هنگام غیرفعال شدن سوییچ
                delete tradeFieldsData[neighborhoodSlug];
                delete tradeFieldsData[`${itemId}_price_from`];
                delete tradeFieldsData[`${itemId}_price_to`];
                tradeFields.forEach(field => {
                    delete tradeFieldsData[field.slug];
                });
            }
        });
        
        // Listener برای فیلدهای جدید محدوده قیمت
        document.getElementById(priceFromId)?.addEventListener('input', (e) => {
            if (checkbox.checked) tradeFieldsData[`${itemId}_price_from`] = e.target.value;
        });
        document.getElementById(priceToId)?.addEventListener('input', (e) => {
            if (checkbox.checked) tradeFieldsData[`${itemId}_price_to`] = e.target.value;
        });
        
        // Listener برای فیلدهای دینامیک موجود (غیر از Selectbox که در initChoicesForTradeFields اضافه می‌شود)
        tradeFields.forEach(field => {
            const inputElement = document.getElementById(`trade-input-${field._id}`);
            if (inputElement) {
                if (field.type === 'checkbox') {
                    inputElement.addEventListener('change', (e) => {
                        if (checkbox.checked) tradeFieldsData[field.slug] = e.target.checked;
                    });
                } else if (field.type === 'textbox') {
                     inputElement.addEventListener('input', (e) => {
                        if (checkbox.checked) tradeFieldsData[field.slug] = e.target.value;
                    });
                } 
                // توجه: Selectboxها در initChoicesForTradeFields Listener خواهند داشت.
            }
        });
    };
    
    // تابع اصلی برای بارگذاری و رندر کردن همه فیلدهای Trade
    const renderTradeFieldsForStep3 = (categories, allNeighborhoods) => {
        categoryTradeFieldsContainer.innerHTML = '';
        allCategoriesData = categories; // ذخیره داده‌ها برای استفاده در تابع submit
        
        categories.forEach(category => {
            // ۱. بررسی دسته‌بندی اصلی
            if (category.trade && category.trade.length > 0) {
                renderCategoryTradeSection(category, categoryTradeFieldsContainer, allNeighborhoods);
            }

            // ۲. بررسی زیردسته‌بندی‌ها
            if (category.subCategories && category.subCategories.length > 0) {
                category.subCategories.forEach(subCategory => {
                    if (subCategory.trade && subCategory.trade.length > 0) {
                        renderCategoryTradeSection(subCategory, categoryTradeFieldsContainer, allNeighborhoods);
                    }
                });
            }
        });
    }

    // تابع برای اعمال Choices.js بر روی Selectbox های تولید شده
    const initChoicesForTradeFields = () => {
        
        // 1. اعمال Choices.js بر روی Selectbox های Trade Neighborhood
        const neighborhoodSelectboxes = categoryTradeFieldsContainer.querySelectorAll('.trade-neighborhood-select');
        neighborhoodSelectboxes.forEach(selectElement => {
            // ******************** اصلاح: تنظیمات Choices.js برای فیلدهای محله Trade ********************
            const choices = new Choices(selectElement, {
                ...defaultChoicesConfig,
                // ******* فعال کردن حالت چند انتخابی *******
                removeItemButton: true, // دکمه حذف برای آیتم‌های انتخابی فعال می‌شود
                placeholder: true,
                placeholderValue: 'محله‌ها را انتخاب کنید (چند انتخابی)',
            });
            selectElement.choicesInstance = choices; // ذخیره کردن نمونه Choices.js
            
            // Listener برای ذخیره مقدار انتخاب شده
            selectElement.addEventListener('change', (e) => {
                 const slug = selectElement.dataset.fieldSlug;
                 // فقط اگر سوییچ فعال است، داده را به‌روز کن
                 const toggleId = `trade-toggle-${slug.split('_')[0]}`;
                 const toggle = document.getElementById(toggleId);

                 // ******************** اصلاح: ذخیره آرایه‌ای از مقادیر انتخاب شده ********************
                 if (toggle && toggle.checked) {
                     // در حالت چند انتخابی، Choices.js یک آرایه از اشیاء برمی‌گرداند.
                     // ما فقط به مقادیر (value) آن‌ها نیاز داریم.
                     const selectedValues = e.detail.value.map(item => item.value);
                     tradeFieldsData[slug] = selectedValues; 
                 }
            });
        });

        // 2. اعمال Choices.js بر روی Selectbox های دینامیک (Trade Fields)
        const dynamicSelectboxes = categoryTradeFieldsContainer.querySelectorAll('.trade-dynamic-select');
        dynamicSelectboxes.forEach(selectElement => {
            if (!selectElement.choicesInstance) {
                const config = {
                    ...defaultChoicesConfig, 
                    // ******************** فعال کردن حالت چند انتخابی و دکمه حذف ********************
                    removeItemButton: true, 
                    placeholder: true,
                    placeholderValue: selectElement.querySelector('option')?.value || 'انتخاب کنید',
                }
                const choices = new Choices(selectElement, config);
                selectElement.choicesInstance = choices;
                
                 // Listener برای Selectbox های دینامیک موجود
                 selectElement.addEventListener('change', (e) => {
                     const slug = selectElement.dataset.fieldSlug;
                     
                     const itemId = selectElement.closest('[id^="trade-item-"]').id.split('-')[2];
                     const toggleId = `trade-toggle-${itemId}`;
                     const toggle = document.getElementById(toggleId);
                     
                     if (toggle && toggle.checked) {
                          // ******************** اصلاح: ذخیره آرایه‌ای از مقادیر انتخاب شده ********************
                         const selectedValues = e.detail.value.map(item => item.value);
                         tradeFieldsData[slug] = selectedValues;
                     }
                 });
            }
        });
    }

categoryTradeFieldsContainer.addEventListener('change', (event) => {
    const target = event.target;
    const fieldSlug = target.dataset.fieldSlug;

    if (!fieldSlug) return;

    if (target.matches('input[type="checkbox"]')) {
        tradeFieldsData[fieldSlug] = target.checked;
    } 
    else if (target.matches('input[type="text"]')) {
        tradeFieldsData[fieldSlug] = target.value.trim();
    } 
    else if (target.matches('select')) {
        tradeFieldsData[fieldSlug] = Array.from(target.selectedOptions).map(opt => opt.value);
    }
});

    // --- بخش فراخوانی و اجرای منطق در زمان بارگذاری ---

    // بارگیری تمام دسته‌بندی‌ها و رندر فیلدهای trade
    const categoriesResponse = await getCategories();
    
    // تشخیص داده شد که API مستقیماً آرایه دسته‌بندی‌ها را برمی‌گرداند.
    const categories = categoriesResponse; 

    // 2. بررسی می‌کنیم که آیا categories یک آرایه است و حداقل یک آیتم دارد.
    if (Array.isArray(categories) && categories.length > 0) {
        renderTradeFieldsForStep3(categories, neighborhoods); // neighborhoods به تابع ارسال می‌شود
        // اعمال Choices.js پس از درج HTML
        initChoicesForTradeFields(); 
    } else {
        showToast('خطا در بارگیری دسته‌بندی‌ها.', 'error');
    }
	//trade

    // ******************************* مدیریت عکس‌ها و ارسال فرم (بدون تغییر) *******************************
    const showImages = (images, parent) => {

        parent.innerHTML = `
            <div class="">
                <input type="file" id="newPostImagesInput" class="hidden" accept="image/*" multiple>
                <label for="newPostImagesInput"
                       class="!size-25 flex flex-col gap-2 items-center justify-center rounded border border-dashed border-red cursor-pointer">
                    <svg class="size-5 text-red">
                        <use href="#image"></use> 
                    </svg>
                    <span class="text-xs text-red">انتخاب عکس</span>
                </label>
            </div>
        `

        images.forEach((image) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                parent.insertAdjacentHTML("beforeend",
                    `
                    <div class="group relative !size-25 cursor-pointer">
                        <img src="${reader.result}" class="size-full rounded object-cover group-hover:opacity-40" alt="">
                        <div class="absolute inset-0 hidden group-hover:flex items-center justify-center bg-black/50 rounded">
                            <svg id="selectedImageDeleteBtn" data-name="${image.name}" class="size-5 text-white">
                                <use href="#trash"></use>
                            </svg>
                        </div>
                    </div>    
                `
                );
            }
            reader.readAsDataURL(image)
        })
    }
    
    showImages(selectedImages, selectedImagesContainer);

    selectedImagesContainer.addEventListener('change', (event) => {
        const target = event.target;
        if (target.matches('#newPostImagesInput')) {
            if (selectedImages.length + target.files.length <= 10) {
                selectedImages.push(...target.files);
                showImages(selectedImages, selectedImagesContainer);
            } else {
                showToast('حداکثر ۱۰ عکس می‌توانید انتخاب کنید.', 'error');
            }
        }
    });
    
    selectedImagesContainer.addEventListener('click', (event) => {
        const target = event.target;
        if (target.matches('#selectedImageDeleteBtn')) {
            const imageName = target.dataset.name;
            selectedImages = selectedImages.filter(image => image.name !== imageName);
            showImages(selectedImages, selectedImagesContainer);
        }
    });
    
    
    /**
     * @description داده‌های tradeFieldsData را از یک آبجکت مسطح به یک آرایه ساختاریافته تبدیل می‌کند.
     * هر عضو آرایه یک شیء است که مربوط به یک زیردسته معاوضه فعال است.
     * @param {Object} flatData - داده‌های کلید-مقدار مسطح شده از فیلدهای Trade.
     * @returns {Array<Object>} - آرایه‌ای از اشیاء ساختار یافته برای ذخیره‌سازی در دیتابیس.
     */
    const restructureTradeData = (flatData) => {
        const structuredData = [];
        
        // 1. تکرار بر روی آیتم‌های Trade فعال شده
        activeTradeItems.forEach(itemId => {
            
            // 2. پیدا کردن شیء اصلی آیتم (برای پیدا کردن نام و slug فیلدهای داینامیک)
            let itemDetails = null;
            for (const category of allCategoriesData) {
                if (category._id === itemId) {
                    itemDetails = category;
                    break;
                }
                if (category.subCategories) {
                    itemDetails = category.subCategories.find(sub => sub._id === itemId);
                    if (itemDetails) break;
                }
            }
            
            if (!itemDetails) {
                // اگر جزئیات آیتم پیدا نشد (نباید اتفاق بیفتد)
                console.error(`Trade item details not found for ID: ${itemId}`);
                return; 
            }

            // 3. ایجاد شیء ساختار یافته برای این آیتم
            const tradeItem = {
                _id: itemId,
                title: itemDetails.title,
                neighborhoods: flatData[`${itemId}_neighborhood`] || [], // یک آرایه از IDs
                priceRange: {
                    from: flatData[`${itemId}_price_from`] || '',
                    to: flatData[`${itemId}_price_to`] || '',
                },
                fields: {}
            };
            
            // 4. استخراج فیلدهای داینامیک (fields)
            if (itemDetails.trade) {
                itemDetails.trade.forEach(field => {
                    const value = flatData[field.slug];
                    
                    if (value !== undefined && value !== null) {
                        if (field.type === 'checkbox') {
                            // برای Checkbox (boolean)
                            tradeItem.fields[field.slug] = value; 
                        } else if (field.type === 'textbox') {
                            // برای Textbox (string)
                            if (typeof value === 'string' && value.trim() !== '') {
                                tradeItem.fields[field.slug] = value.trim();
                            }
                        } else if (field.type === 'selectbox') {
                            // برای Selectbox (می‌تواند string یا Array باشد)
                            if (Array.isArray(value) && value.length > 0) {
                                tradeItem.fields[field.slug] = value; // آرایه برای چند انتخابی
                            } else if (typeof value === 'string' && value !== '') {
                                tradeItem.fields[field.slug] = value; // رشته برای تک انتخابی (اگر بعداً تغییر نکند)
                            }
                        }
                    }
                });
            }

            structuredData.push(tradeItem);
        });
        
        return structuredData;
    }
    
    // ******************************* نهایی کردن و ارسال فرم *******************************
    document.querySelector('#postRegistrationForm').addEventListener('submit', async (event) => {
    event.preventDefault();

    // 1. Trade → تبدیل به ساختار استاندارد
    const structuredTradeData = restructureTradeData(tradeFieldsData);

    // 2. ترکیب فیلدهای پویا + Trade
    const combinedDynamicData = { 
        ...dynamicFields,
        trade: structuredTradeData
    };

    // 3. اعتبارسنجی
    let allFieldsFull = true;
    for (const field in dynamicFields) {
        if (!dynamicFields[field] || dynamicFields[field] === "") {
            allFieldsFull = false;
        }
    }

    if (
        allFieldsFull &&
        title.value.trim() !== "" &&
        price.value.trim() !== "" &&
        description.value.trim() !== "" &&
        selectedCityId !== null &&
        selectedNeighborhoodId !== "-1"
    ) {
        postSubmitBtn.innerHTML = '<div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div>';
        postSubmitBtn.setAttribute('disabled', 'true');

        await createPost(
            title.value.trim(),
            price.value.trim(),
            description.value.trim(),
            selectedCityId,
            selectedNeighborhoodId,
            categoryId,
            exchange.checked,
            selectedImages,
            JSON.stringify(mapView),
            JSON.stringify(combinedDynamicData) // Trade + dynamic fields
        );

    } else {
        showToast('همه فیلد ها را پر کنید.', 'warning', 2000);
    }

    postSubmitBtn.innerHTML = 'تایید';
    postSubmitBtn.removeAttribute('disabled');
});


	
	
	
	
	
	
	
	
	
	
	
	
	
    // دکمه بازگشت
    pageBack.addEventListener('click', () => {
        history.back();

    })
});
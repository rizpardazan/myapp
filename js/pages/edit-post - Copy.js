import {getSubCategoryById, getCategories} from "../utils/categories.js"; // getCategories اضافه شد
import {getAllLocations} from "../utils/cities.js";
// import {createPost} from "../utils/posts.js"; // تابع ثبت حذف شد
import {getUrlSearchParam, showToast, baseUrl, getToken} from "../utils/utils.js"; // اضافه شدن baseUrl و getToken

// ******************************* توابع API و Utility *******************************

const getPostDetails = async (postId) => {
    try {
        const token = getToken();
        const res = await fetch(`${baseUrl}/v1/post/${postId}`, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        if (!res.ok) {
            showToast('خطا در دریافت اطلاعات آگهی.', 'error');
            return null;
        }
        // فرض می‌کنیم دادهٔ آگهی در post.data.post است
        return (await res.json()).data?.post; 
    } catch (error) {
        console.error(error);
        showToast('خطا در اتصال به سرور.', 'error');
        return null;
    }
}

/**
 * به‌روزرسانی آگهی موجود
 */
const updatePost = async (postId, title, price, description, cityId, neighborhoodId, categoryId, exchange, images, map, dynamicData) => {
    try {
        const res = await fetch(`${baseUrl}/v1/post/${postId}`, {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${getToken()}`,
                "content-type": "application/json"
            },
            body: JSON.stringify({
                title,
                price,
                description,
                city_id: cityId,
                neighborhood_id: neighborhoodId,
                category_id: categoryId,
                exchange,
                // فقط نام فایل‌های موجود برای به‌روزرسانی ارسال می‌شوند
                images: images.map(img => img.filename), 
                map,
                dynamicData
            })
        });

        if (res.ok) {
            showToast('آگهی با موفقیت ویرایش شد.', 'success', 3000);
            setTimeout(() => {
                window.location.href = `./post.html?id=${postId}`;
            }, 3000);
        } else {
            const errorData = await res.json();
            showToast(errorData.message || 'خطا در ویرایش آگهی.', 'error');
        }
        return res.ok;
    } catch (error) {
        console.error(error);
        showToast('خطا در اتصال به سرور.', 'error');
        return false;
    }
}
// ******************************* تابع رندرینگ تصاویر *******************************

const showImages = (images, parent) => {
    // 1. ساختاردهی HTML برای دکمه آپلود و تصاویر موجود
    let imagesHtml = `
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
    `;

    if (!images || images.length === 0) {
        // در این نسخه نیازی به پیام مجزا برای "عدم وجود عکس" نیست، چون همیشه دکمه آپلود نمایش داده می‌شود.
    }
    
    images.forEach((img, index) => {
        const imagePath = getImageSource(img); // استفاده از تابع موجود برای دریافت مسیر عکس

        if (imagePath) {
             imagesHtml +=
                `<div class="relative size-25 bg-gray-100 rounded overflow-hidden">
                    <img src="${imagePath}" 
                         alt="تصویر آگهی" class="object-cover size-full">
                    <button type="button" data-index="${index}" class="remove-image absolute top-1 left-1 size-5 bg-red/80 text-white rounded-full flex items-center justify-center text-xs">
                        <svg class="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>`;
        }
    });
    
    // 2. بازنویسی کامل محتوای DOM
    parent.innerHTML = imagesHtml;
    
    // 3. اتصال مجدد Listener برای انتخاب عکس جدید
    const newPostImagesInput = parent.querySelector('#newPostImagesInput');
    newPostImagesInput?.addEventListener('change', (e) => {
        // console.log('Image selection re-attached and triggered.'); // خط اشکال‌زدایی 
        
        const files = Array.from(e.target.files);
        files.forEach(file => {
            if (selectedImages.length < 10) { 
                selectedImages.push(file);
            } else {
                showToast('حداکثر ۱۰ عکس مجاز است.', 'warning');
                return;
            }
        });
        // فراخوانی مجدد showImages برای رندر دوباره با عکس جدید
        showImages(selectedImages, parent); 
        e.target.value = ''; 
    });
    
    // 4. اتصال مجدد Listener برای حذف تصاویر
    parent.querySelectorAll('.remove-image').forEach(button => {
        button.addEventListener('click', (e) => {
            const indexToRemove = parseInt(e.currentTarget.dataset.index);
            selectedImages.splice(indexToRemove, 1);
            showImages(selectedImages, parent); // فراخوانی مجدد برای رندر بدون عکس حذف شده
        });
    });
}
/**
 * [MOCK] تابع شبیه‌سازی آپلود تصویر (در اپ واقعی باید از طریق POST Form Data انجام شود)
 * @param {File} file - فایل تصویری جدید
 */
const uploadImage = async (file) => {
    showToast(`در حال شبیه‌سازی بارگذاری فایل: ${file.name}...`, 'info', 1000);
    await new Promise(resolve => setTimeout(resolve, 500)); 
    
    // بازگشت آبجکتی که سرور پس از آپلود موفق برمی‌گرداند
    return {
        filename: 'new_uploaded_' + file.name.replace(/[^a-zA-Z0-9.]/g, ''),
        path: 'uploads/new_uploaded/' + file.name.replace(/[^a-zA-Z0-9.]/g, '')
    };
}


/**
 * تعیین منبع (src) تصویر بر اساس نوع آن (File جدید یا Object موجود)
 */
const getImageSource = (imageObject) => {
    const baseDomain = 'https://divar.php-dev.ir';

    // 1. اگر فایل جدید است (Blob/File)
    if (imageObject instanceof File || imageObject instanceof Blob) {
        // استفاده از URL موقت مرورگر برای پیش‌نمایش
        return URL.createObjectURL(imageObject);
    } 
    
    // 2. اگر آبجکت موجود از API است
    if (imageObject && imageObject.path) {
        const fullUrl = imageObject.path.startsWith('http') 
            ? imageObject.path 
            : baseDomain + '/' + imageObject.path.replace(/^\//, ''); 
        return fullUrl;
    }

    return '';
}

let selectedImages = []; 
let allCategoriesData = []; 

// ******************************* تابع رندرینگ تصاویر *******************************



// ******************************* منطق اصلی *******************************

window.addEventListener('load', async () => {

    const loader = document.querySelector('#loader');
    
    // --- دریافت داده‌های آگهی برای ویرایش ---
    const postId = getUrlSearchParam('id');
    if (!postId) {
        showToast('شناسه آگهی یافت نشد. لطفا از طریق لینک صحیح وارد شوید.', 'error');
        loader.classList.add('hidden');
        return;
    }
    
    const postData = await getPostDetails(postId); 
    if (!postData) {
        loader.classList.add('hidden');
        return;
    }
    
    const categoryId = postData.category?._id;
    if (!categoryId) { 
        showToast('دسته بندی آگهی یافت نشد.', 'error');
        loader.classList.add('hidden');
        return;
    }
    loader.classList.add('hidden');
    // ******************** تعریف عناصر DOM ********************
    const subCategoryTitle = document.querySelector('#subCategoryTitle');
    const dynamicFieldsContainer = document.querySelector('#dynamicFieldsContainer');
    const newPostCity = document.querySelector('#newPostCity');
    const newPostNeighborhood = document.querySelector('#newPostNeighborhood');
    const selectedImagesContainer = document.querySelector('#selectedImagesContainer');
    const title = document.querySelector('#title');
    const price = document.querySelector('#price');
    const description = document.querySelector('#description');
    const exchange = document.querySelector('#exchange');
    const postSubmitBtn = document.querySelector('#postSubmitBtn');
    const newPostImagesInput = document.querySelector('#newPostImagesInput');
    const mapCoordsDisplay = document.querySelector('#map-coords');
    const mapContainer = document.querySelector('#map-container');
    const categoryTradeFieldsContainer = document.querySelector('#categoryTradeFieldsContainer');
    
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

    // ******************** متغیرهای وضعیت (مقداردهی اولیه از postData) ********************
    let currentStep = 1;
    const subCategory = await getSubCategoryById(categoryId);
    let selectedCityId = postData.city?.id || null;
    let selectedNeighborhoodId = postData.neighborhood?.id || '-1';
    selectedImages = postData.pics || []; 
   // let mapView = postData.map ? JSON.parse(postData.map) : {x: 38.07407586603276, y: 46.298284134336015}; 
	// خط ۲۱۵ (اصلاح شده)
    let mapView = postData.map || {x: 38.07407586603276, y: 46.298284134336015};
    // متغیر mapMarker: ابتدا با null تعریف می‌شود
    let mapMarker = null; 
    let mapObject = null;
    let tradeFieldsData = {};
    let activeTradeItems = new Set();
    
    let dynamicFields = postData.dynamicFields.reduce((acc, field) => {
        acc[field.slug] = field.data; // ⬅️ اصلاح شده: از field.data به جای field.value استفاده شد
        return acc;
    }, {});
    
    if (postData.tradeData && Array.isArray(postData.tradeData)) {
        postData.tradeData.forEach(item => {
            const itemId = item.tradeWith?._id; 
            if (!itemId) return;

            activeTradeItems.add(itemId.toString()); 
            
            if (item.priceRange) {
                tradeFieldsData[`${itemId}_price_from`] = item.priceRange.from || '';
                tradeFieldsData[`${itemId}_price_to`] = item.priceRange.to || '';
            }
            
            if (item.neighborhoods && Array.isArray(item.neighborhoods)) {
                tradeFieldsData[`${itemId}_neighborhood`] = item.neighborhoods.map(n => n.id.toString()); 
            } else {
                 tradeFieldsData[`${itemId}_neighborhood`] = [];
            }

            if (item.fields) {
                for (const fieldSlug in item.fields) {
                    tradeFieldsData[fieldSlug] = item.fields[fieldSlug];
                }
            }
        });
    }

    // ******************** توابع Wizard UI ********************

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
                indicator.classList.add('border-b-2', 'border-red', 'text-red');
                indicator.classList.remove('border-secondary/20', 'text-secondary');
            } else {
                indicator.classList.remove('border-b-2', 'border-red', 'text-red');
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
        // اعتبارسنجی فیلدهای داینامیک را اینجا اضافه کنید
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
    
    // ******************** پر کردن فیلدهای متنی و چک‌باکس ********************
    title.value = postData.title || '';
    price.value = postData.price || '';
    description.value = postData.description || '';
    exchange.checked = postData.exchange;
    
    // ******************** نمایش تصاویر موجود ********************
    showImages(selectedImages, selectedImagesContainer); 
    
    // ******************** مدیریت تصاویر جدید ********************
   // newPostImagesInput.addEventListener('change', (e) => {
	// ******************** مدیریت تصاویر جدید ********************
    // ** اصلاح قبلی: اضافه شدن Optional Chaining برای جلوگیری از خطای null **
    

    // ******************** رندر و مقداردهی اولیه فیلدهای داینامیک اصلی ********************
// ******************** رندر و مقداردهی اولیه فیلدهای داینامیک اصلی ********************

dynamicFieldsContainer.innerHTML = ''; // اطمینان از خالی شدن کانتینر قبل از رندر

subCategory.productFields.forEach((dynamicField) => {
    
    // مقداردهی اولیه اگر از قبل وجود نداشته باشد (برای اطمینان از عدم خطای undefined)
    if (dynamicField.type === 'selectbox') {
        dynamicFields[dynamicField.slug] = dynamicFields[dynamicField.slug] || null;
    } else if (dynamicField.type === 'checkbox') {
        dynamicFields[dynamicField.slug] = dynamicFields[dynamicField.slug] !== undefined ? dynamicFields[dynamicField.slug] : false;
    } else if (dynamicField.type === 'textbox') {
        dynamicFields[dynamicField.slug] = dynamicFields[dynamicField.slug] || '';
    }
    
    const currentValue = dynamicFields[dynamicField.slug];

    dynamicFieldsContainer.insertAdjacentHTML("beforeend",
    `
        ${dynamicField.type === 'selectbox' ? 
            `
            <div class="text-secondary">
                <h3 class=" text-sm pb-3">${dynamicField.description}</h3>
                <select data-slug="${dynamicField.slug}" 
                            class="selectbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0 cursor-pointer">
                    <option value="" class="hidden">${dynamicField.name}</option>
                    ${dynamicField.options.map(option => 
                            // تقویت FIX: اطمینان از تبدیل به رشته برای مقایسه دقیق
                            `<option value="${option}" ${String(currentValue) === String(option) ? 'selected' : ''}>${option}</option>`
                        ).join("")}
                </select>
            </div>
            ` 
        : dynamicField.type === 'checkbox' ?
            `
            <div class="flex items-center justify-between text-secondary bg-bgGray p-4 rounded-lg shadow-one border border-secondary/20">
                <label for="${dynamicField.slug}">
                    <span class="text-sm  text-secondary">${dynamicField.name}</span>
                </label>
             
				
				<label class="switch">
								<input id="${dynamicField.slug}" data-slug="${dynamicField.slug}"  class="checkbox" type="checkbox" ${!!currentValue ? 'checked' : ''}>
								<span class="slider"></span>
							</label>
            </div>
            `
        :
        dynamicField.type === 'textbox' ?
		
		
            `
            <div class="flex flex-col text-secondary">
                <label for="${dynamicField.slug}" class="text-sm  pb-1">${dynamicField.name}</label>
                <input type="text" id="${dynamicField.slug}" data-slug="${dynamicField.slug}" 
                        value="${currentValue || ''}" class="textbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0">
            </div>
            ` : ''
        }
    `);
});


dynamicFieldsContainer.addEventListener('change', (event) => {
    const target = event.target;
    if (target.matches('.selectbox')) {
        dynamicFields[target.dataset.slug] = target.value;
    } else if (target.matches('input[type="checkbox"]')) {
         if (target.id === 'exchange') {
             // exchange اصلی
         } else if (target.dataset.slug) {
             dynamicFields[target.dataset.slug] = target.checked;
         }
    } else if (target.matches('.textbox')) {
        dynamicFields[target.dataset.slug] = target.value;
    }
});

// ******************** توجه: حذف بلوک‌های کد تکراری و متداخل زیر: ********************
/*
// بلوک مقداردهی مجدد فیلدهای داینامیک بر اساس postData که باید حذف شود
dynamicFieldsContainer.querySelectorAll('[data-slug]').forEach(input => {
    // ...
});

// شنونده رویداد change تکراری که باید حذف شود
dynamicFieldsContainer.addEventListener('change', (event) => {
    // ...
});
*/

    // ******************** تنظیمات نقشه Leaflet ********************
    
    const map = L.map('map').setView([mapView.x, mapView.y], 13);
    
    let icon = L.icon({
        iconUrl: './images/marker-icon-2x-red.png',
        iconSize: [20, 25],
        iconAnchor: [17, 35]
    });

    // **************** اصلاح: حذف "let" برای جلوگیری از خطای redeclare ****************
    mapMarker = L.marker([mapView.x, mapView.y], {icon: icon}).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(map);

    map.on("move", () => {
        const targetLatLng = map.getCenter();
        mapMarker.setLatLng(targetLatLng);

       mapView = {
            x: targetLatLng.lat,
            y: targetLatLng.lng,
        };
        // اصلاح ۱: بررسی وجود عنصر قبل از دسترسی به textContent
        if (mapCoordsDisplay) { 
            mapCoordsDisplay.textContent = `موقعیت: ${mapView.x.toFixed(4)}, ${mapView.y.toFixed(4)}`;
        }
    });

// ...
// اصلاح ۲: بررسی وجود عنصر قبل از دسترسی به textContent
if (mapCoordsDisplay) { 
    mapCoordsDisplay.textContent = `موقعیت: ${mapView.x.toFixed(4)}, ${mapView.y.toFixed(4)}`; // خط ۴۸۱
}
const {provinces, cities, neighborhoods} = await getAllLocations();
    // ******************** تنظیمات شهر و محله (Choices.js) ********************
    // تابع کمکی برای ساخت HTML فیلدهای فرم بر اساس نوع
    const generateTradeFieldHTML = (field) => { /* ... (باید تعریف شود) ... */ };
    // تابع برای تولید بخش HTML مربوط به یک دسته/زیردسته دارای فیلد Trade
    const renderCategoryTradeSection = (item, parentContainer, neighborhoodsAll) => { /* ... (باید تعریف شود) ... */ };
    // تابع اصلی برای بارگذاری و رندر کردن همه فیلدهای Trade
    const renderTradeFieldsForStep3 = (categories, allNeighborhoods) => { /* ... (باید تعریف شود) ... */ };
    // تابع برای اعمال Choices.js بر روی Selectbox های تولید شده
    const initChoicesForTradeFields = () => { /* ... (باید تعریف شود) ... */ };
    // تابع برای آپدیت محله‌های Trade
    const updateTradeNeighborhoodSelects = (neighborhoodsChoices) => { /* ... (باید تعریف شود) ... */ };

    // ایجاد ساختار گروهی برای Choices.js
    const groupedCities = provinces.map(province => {
        const provinceCities = cities
            .filter(city => city.province_id === province.id)
            .map(city => ({
                value: city.id.toString(), // اصلاح ۱: تبدیل به رشته
                label: city.name,
            }));
        return {
            label: province.name,
            id: province.id,
            disabled: false,
            choices: provinceCities,
        };
    });
    
    // اضافه کردن گزینه پیش‌فرض
    groupedCities.unshift({
        value: '', 
        label: 'شهر را انتخاب کنید', 
        selected: true, 
        disabled: true,
        choices: [],
    });

    const defaultChoicesConfig = {
        allowHTML: true,
        removeItemButton: true,
        itemSelectText: '',
        classNames: {
            containerInner: ['w-full', 'bg-bgGray', 'rounded', 'shadow-one', 'text-secondary', 'border', 'border-secondary/20', 'outline-0', 'p-2', 'text-sm'], 
            input: ['text-sm', 'text-secondary', '!mt-0', '!mb-0', '!p-0'],
            listDropdown: ['!bg-bgGray', '!text-secondary', '!shadow-lg', '!mt-1'],
        }
    };

    const newPostCitySelectBox = new Choices(newPostCity, defaultChoicesConfig);
    const newPostNeighborhoodSelectBox = new Choices(newPostNeighborhood, {
        ...defaultChoicesConfig,
        placeholder: true,
        placeholderValue: 'محله را انتخاب کنید',
        removeItemButton: false, 
    });

    // تنظیم گزینه‌های شهر و انتخاب مقدار موجود
    newPostCitySelectBox.setChoices(groupedCities, 'value', 'label', true);
    if (selectedCityId) {
        newPostCitySelectBox.setChoiceByValue(selectedCityId.toString());
        
        // فیلتر محله‌ها برای شهر انتخاب شده
        const cityNeighborhood = neighborhoods.filter((neighborhood) => neighborhood.city_id === +selectedCityId);
        const NeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
            value: neighborhood.id.toString(), // اصلاح ۲: تبدیل به رشته
            label: neighborhood.name
        }));
        
        // تنظیم گزینه‌های محله و انتخاب مقدار موجود
        newPostNeighborhoodSelectBox.setChoices(NeighborhoodsChoices, 'value', 'label', false);
        if (selectedNeighborhoodId && selectedNeighborhoodId !== '-1') {
            newPostNeighborhoodSelectBox.setChoiceByValue(selectedNeighborhoodId.toString());
        }
    }
    
    // ******************** مدیریت Event Listeners برای شهر و محله ********************
    
    newPostCity.addEventListener('change', (event) => {
        const cityId = event.target.value;
        selectedCityId = cityId;

        const cityNeighborhood = neighborhoods.filter((neighborhood) => neighborhood.city_id === +cityId);
        const NeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
            value: neighborhood.id.toString(), // اصلاح ۳: تبدیل به رشته
            label: neighborhood.name
        }));

        newPostNeighborhoodSelectBox.clearChoices(true, true);
        newPostNeighborhoodSelectBox.setChoices(NeighborhoodsChoices, 'value', 'label', false);
        selectedNeighborhoodId = "-1"; 
        
        // به‌روزرسانی فیلدهای محله مرحله 3 (TRADE)
        // updateTradeNeighborhoodSelects(NeighborhoodsChoices); 
    });

    newPostNeighborhood.addEventListener('change', (event) => {
        selectedNeighborhoodId = event.target.value || "-1"; 
    });
    
    // ******************** منطق نهایی ثبت فرم (Submit) ********************

    document.querySelector('#postRegistrationForm')?.addEventListener('submit', async (e) => {
	e.preventDefault();

        if (!validateStep1() || !validateStep2()) {
            showToast('لطفا اطلاعات را تکمیل و اعتبارسنجی را بررسی کنید.', 'error', 3000);
            return;
        }

        const newImagesToUpload = selectedImages.filter(img => img instanceof File);
        let finalImageArray = selectedImages.filter(img => !(img instanceof File));

        postSubmitBtn.innerHTML = '<div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div>';
        postSubmitBtn.setAttribute('disabled', 'true');

        if (newImagesToUpload.length > 0) {
            try {
                const uploadPromises = newImagesToUpload.map(uploadImage);
                const uploadedResults = await Promise.all(uploadPromises);

                uploadedResults.forEach(result => {
                    if (result && result.filename) {
                        finalImageArray.push(result);
                    }
                });
            } catch (error) {
                showToast('خطا در بارگذاری تصاویر جدید.', 'error');
                postSubmitBtn.innerHTML = 'ثبت تغییرات آگهی';
                postSubmitBtn.removeAttribute('disabled');
                return;
            }
        }
        
        // ** توجه: این تابع Mock است. منطق کامل باید در اینجا قرار گیرد. **
        const structuredTradeData = (flatData) => {
            return Array.from(activeTradeItems).map(itemId => {
                return {
                    tradeWith: {_id: itemId},
                    priceRange: {
                        from: flatData[`${itemId}_price_from`] || '',
                        to: flatData[`${itemId}_price_to`] || ''
                    },
                    neighborhoods: flatData[`${itemId}_neighborhood`] ? 
                                     flatData[`${itemId}_neighborhood`].map(id => ({id: parseInt(id)})) : [],
                    fields: Object.keys(flatData).reduce((acc, key) => {
                        // در اینجا فیلدهای اضافی داینامیک Trade را فیلتر کنید
                        // به دلیل عدم وجود توابع کامل Trade، این منطق ممکن است نیاز به بازبینی داشته باشد
                        return acc; 
                    }, {})
                };
            });
        }
        
        const structuredTrade = structuredTradeData(tradeFieldsData);
        const combinedDynamicData = { 
            ...dynamicFields,
            trade: structuredTrade
        };
        
        const success = await updatePost(
            postId, 
            title.value.trim(),
            price.value.trim(),
            description.value.trim(),
            selectedCityId,
            selectedNeighborhoodId,
            categoryId,
            exchange.checked,
            finalImageArray, 
            JSON.stringify(mapView),
            JSON.stringify(combinedDynamicData)
        );

        postSubmitBtn.innerHTML = 'ثبت تغییرات آگهی';
        postSubmitBtn.removeAttribute('disabled');
    });
});
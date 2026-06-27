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
        // subCategory.productFields.forEach((dynamicField) => {
            // if (dynamicFields.hasOwnProperty(dynamicField.slug)) {
                 // if (dynamicFields[dynamicField.slug] === null || dynamicFields[dynamicField.slug] === '') {
                     // isValid = false;
                 // }
            // }
        // });

        // if (!isValid) {
            // showToast('لطفا تمام فیلدهای جزئیات آگهی را پر کنید.', 'error');
        // }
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
                <label class="switch">
                    <input id="${dynamicField.slug}" class="checkbox" data-slug="${dynamicField.slug}" type="checkbox">
                    <span class="slider"></span>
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
        } else if (target.matches('.checkbox')) {
            dynamicFields[target.dataset.slug] = target.checked;
        } else if (target.matches('.textbox')) {
            dynamicFields[target.dataset.slug] = target.value;
        }
    });


    // ******************************* تنظیمات نقشه Leaflet *******************************
    // const map = L.map('mapContainer').setView([mapView.x, mapView.y], 13);
    // L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        // attribution: '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
    // }).addTo(map);

    // let marker = L.marker([mapView.x, mapView.y], {draggable: true}).addTo(map);

    // const updateMapLocation = (lat, lng) => {
        // mapView = {x: lat, y: lng};
        // mapCoordsDisplay.innerHTML = `موقعیت انتخابی: ${mapView.x.toFixed(4)}، ${mapView.y.toFixed(4)}`;
    // }

    // marker.on('dragend', (event) => {
        // const latLng = event.target.getLatLng();
        // updateMapLocation(latLng.lat, latLng.lng);
    // });

    // map.on('click', (event) => {
        // marker.setLatLng(event.latlng);
        // updateMapLocation(event.latlng.lat, event.latlng.lng);
    // });

    // updateMapLocation(mapView.x, mapView.y);


	
	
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
    // توجه: فرض بر این است که getAllLocations() اکنون provinces را نیز برمی‌گرداند.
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
    const newPostNeighborhoodSelectBox = new Choices(newPostNeighborhood, defaultChoicesConfig);

    // استفاده از آرایه groupedCities و فعال کردن گروه‌بندی (true)
    newPostCitySelectBox.setChoices(groupedCities, 'value', 'label', true); 

    newPostCity.addEventListener('change', (event) => {
        const cityId = event.target.value;
        selectedCityId = cityId;

        const cityNeighborhood = neighborhoods.filter((neighborhood) => neighborhood.city_id === +cityId);

        newPostNeighborhoodSelectBox.clearChoices(true, true);
        newPostNeighborhoodSelectBox.clearChoices();

        const NeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
            value: neighborhood.id,
            label: neighborhood.name
        }));
        
        newPostNeighborhoodSelectBox.setChoices(NeighborhoodsChoices, 'value', 'label', false);
    });

    newPostNeighborhood.addEventListener('change', (event) => {
        selectedNeighborhoodId = event.target.value;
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
                        <input type="text" id="${id}" placeholder="${field.name}" class="p-2 border border-secondary/20 rounded outline-0 text-sm bg-white" />
                    </div>
                `;
                break;
            case 'selectbox':
                html = `
                    <div class="flex flex-col text-secondary">
                        ${label}
                        <select id="${id}" class="w-full">
                            ${field.options.map(option => `<option value="${option}">${option}</option>`).join('')}
                        </select>
                    </div>
                `;
                break;
            case 'checkbox':
                html = `
                    <div class="flex items-center gap-2 text-secondary">
                        <input type="checkbox" id="${id}" class="size-4 text-red focus:ring-red border-gray-300 rounded" />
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
    const renderCategoryTradeSection = (item, parentContainer) => {
        const itemId = item._id;
        const itemTitle = item.title;
        const tradeFields = item.trade;
        const checkboxId = `trade-toggle-${itemId}`;
        const fieldsContainerId = `trade-fields-${itemId}`;

        const sectionHTML = `
            <div class="p-4 bg-white rounded shadow-one">
                <div class="flex items-center justify-between border-b pb-3 mb-3">
                    <label for="${checkboxId}" class="flex-1 text-secondary font-bold cursor-pointer">${itemTitle}</label>
                    <label class="switch">
								<input id="${checkboxId}" class="checkbox" type="checkbox">
								<span class="slider"></span>
							</label>
                   
                </div>
                
                <div id="${fieldsContainerId}" class="hidden flex flex-col gap-y-4 pt-3">
                    ${tradeFields.map(field => generateTradeFieldHTML(field)).join('')}
                </div>
            </div>
        `;

        parentContainer.insertAdjacentHTML('beforeend', sectionHTML);

        // افزودن Listener برای سوئیچ و فیلدها
        const checkbox = document.getElementById(checkboxId);
        const fieldsContainer = document.getElementById(fieldsContainerId);
        
        checkbox.addEventListener('change', (e) => {
            fieldsContainer.classList.toggle('hidden', !e.target.checked);
            // در صورت نیاز، می‌توانید هنگام غیرفعال شدن تیک، مقادیر فیلدها را نیز پاک کنید.
        });
        
        // Listener برای ذخیره داده‌های ورودی
        tradeFields.forEach(field => {
            const inputElement = document.getElementById(`trade-input-${field._id}`);
            if (inputElement) {
                if (field.type === 'checkbox') {
                    inputElement.addEventListener('change', (e) => {
                        tradeFieldsData[field.slug] = e.target.checked;
                    });
                } else if (field.type === 'textbox') {
                     inputElement.addEventListener('input', (e) => {
                        tradeFieldsData[field.slug] = e.target.value;
                    });
                } 
                // توجه: برای selectboxها، پس از initialize شدن توسط Choices.js باید Listener اضافه شود.
            }
        });
    };
    
    // تابع اصلی برای بارگذاری و رندر کردن همه فیلدهای Trade
    const renderTradeFieldsForStep3 = (categories) => {
        categoryTradeFieldsContainer.innerHTML = '';
        
        categories.forEach(category => {
            // ۱. بررسی دسته‌بندی اصلی
            if (category.trade && category.trade.length > 0) {
                renderCategoryTradeSection(category, categoryTradeFieldsContainer);
            }

            // ۲. بررسی زیردسته‌بندی‌ها
            if (category.subCategories && category.subCategories.length > 0) {
                category.subCategories.forEach(subCategory => {
                    if (subCategory.trade && subCategory.trade.length > 0) {
                        renderCategoryTradeSection(subCategory, categoryTradeFieldsContainer);
                    }
                });
            }
        });
    }

    // تابع برای اعمال Choices.js بر روی Selectbox های تولید شده
    const initChoicesForTradeFields = () => {
        const selectboxes = categoryTradeFieldsContainer.querySelectorAll('select');
        selectboxes.forEach(selectElement => {
            if (!selectElement.choicesInstance) {
                // فرض بر این است که defaultChoicesConfig در این فایل تعریف شده است.
                const config = {
                    ...defaultChoicesConfig, 
                    removeItemButton: false, // معمولاً برای Select Box تک انتخابی
                }
                const choices = new Choices(selectElement, config);
                selectElement.choicesInstance = choices;
                
                 // اضافه کردن Listener برای Selectbox (بعد از Choices.js)
                 const fieldId = selectElement.id.split('-')[2];
                 const fieldSlug = selectElement.options[0].value; // نیاز به نگهداری slug در DOM یا استفاده از متغیر سراسری
                
                 // برای سادگی، فعلاً از رویداد تغییر Choices.js استفاده می‌کنیم.
                 selectElement.addEventListener('change', (e) => {
                     // در اینجا باید slug مربوط به فیلد را پیدا کنید.
                     // اگرچه برای سادگی، فرض می‌کنیم فیلد slug را به عنوان id ذخیره کرده‌ایم، 
                     // ولی چون field._id استفاده شده، باید راهی برای بازیابی slug پیدا کنیم
                     // برای حفظ ساختار فعلی، فرض می‌کنیم تابع نهایی فیلدها را در متغیر tradeFieldsData ذخیره می‌کند.
                 });
            }
        });
    }


    // --- بخش فراخوانی و اجرای منطق در زمان بارگذاری ---

    // ... (منطق fetch subCategory موجود)

    // بارگیری تمام دسته‌بندی‌ها و رندر فیلدهای trade
    const categoriesResponse = await getCategories();
    
    // تشخیص داده شد که API مستقیماً آرایه دسته‌بندی‌ها را برمی‌گرداند.
    // بنابراین، مستقیماً از پاسخ API به عنوان لیست دسته‌بندی‌ها استفاده می‌کنیم.
    const categories = categoriesResponse; 

    // 2. بررسی می‌کنیم که آیا categories یک آرایه است و حداقل یک آیتم دارد.
    if (Array.isArray(categories) && categories.length > 0) {
        renderTradeFieldsForStep3(categories); 
        // اعمال Choices.js پس از درج HTML
        initChoicesForTradeFields(); 
    } else {
        // اگر آرایه نبود، خالی بود، یا API به کل شکست خورده بود (که بعید است)
        showToast('خطا در بارگیری دسته‌بندی‌ها.', 'error');
        // برای دیدن پاسخ خام API می‌توانید خط زیر را فعال نگه دارید:
        // console.error('Failed to load categories or categories not found:', categoriesResponse);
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
    
    
    // ******************************* نهایی کردن و ارسال فرم *******************************
    document.querySelector('#postRegistrationForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        
        const isExchange = exchange.checked;

        // const data = {
            // title: title.value,
            // price: price.value,
            // description: description.value,
            // cityId: selectedCityId,
            // neighborhoodId: selectedNeighborhoodId,
            // location: mapView,
            // dynamicFields: dynamicFields,
            // images: selectedImages,
            // exchange: isExchange,
            // categoryId: categoryId,
        // };

        // loader.classList.remove('hidden');
        // await createPost(data); 
        // loader.classList.add('hidden');
		
		let allFieldsFull = true;
        for (const field in dynamicFields) {
            if (dynamicFields[field] === null) {
                allFieldsFull = false
            }
        }

        if (allFieldsFull && title.value.trim() !== "" && price.value.trim() !== "" && description.value.trim() !== "" && selectedCityId !== null) {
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
                JSON.stringify(dynamicFields)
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
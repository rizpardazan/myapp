import {getSubCategoryById, getCategories} from "../utils/categories.js"; // getCategories اضافه شد
import {getAllLocations} from "../utils/cities.js";
// import {createPost} from "../utils/posts.js"; // تابع ثبت حذف شد
import {getUrlSearchParam, showToast, baseUrl, getToken} from "../utils/utils.js"; // اضافه شدن baseUrl و getToken
import {updatePost} from "../utils/posts.js";
// ******************************* توابع API و Utility *******************************
	
const formatPrice = (num) => {
		return num.toString().replace(/\B(?=(\d{3})+(?!\\d))/g, ",");
	};
	// در فایل register-post.js
	const priceInWordsDisplay = document.querySelector('#priceInWords');
	
	price.addEventListener('input', (e) => {
		// ۱. حذف تمام کاراکترهای غیر عددی و کاماها
		let rawValue = e.target.value.replace(/,/g, '').replace(/[^0-9]/g, '');
		
		if (rawValue) {
			const numericValue = parseInt(rawValue);
			// ۲. فرمت کردن با جداکننده هزارگان
			e.target.value = formatNumber(numericValue);
			// ۳. نمایش معادل حروفی
			priceInWordsDisplay.innerHTML = numberToPersianWords(numericValue);
			} else {
			e.target.value = '';
			priceInWordsDisplay.innerHTML = '';
		}
	});	
	// تابع برای سه‌رقم سه‌رقم جدا کردن
	const formatNumber = (num) => {
		return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	};
	
	// تابع برای تبدیل عدد به حروف فارسی (نسخه ساده و کاربردی)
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
// ******************************* تابع کمکی برای فیلدهای Trade (حاوی مقدار اولیه) *******************************
const generateTradeFieldHTMLWithInitialValue = (field, initialValue) => {
    const id = `trade-input-${field._id}`;
    let html = '';
    const label = `<label for="${id}" class="text-sm   pb-1">${field.name}</label>`;

    switch (field.type) {
        case 'textbox':
            html = `
                <div class="flex flex-col text-secondary">
                    ${label}
                    <input type="text" id="${id}" data-field-slug="${field.slug}" placeholder="${field.name}" 
                           value="${initialValue || ''}" 
                           class="p-2 border border-secondary/20 rounded outline-0 text-sm bg-white" />
                </div>
            `;
            break;
        case 'selectbox':
            // مقدار اولیه در Choices.js تنظیم می‌شود، اما selected attribute برای حالت بدون JS هم مفید است.
            html = `
                <div class="flex flex-col text-secondary">
                    ${label}
                    <select id="${id}" data-field-slug="${field.slug}" class="trade-dynamic-select w-full" multiple>
                        ${field.options.map(option => 
                            `<option value="${option}" ${Array.isArray(initialValue) && initialValue.includes(option) ? 'selected' : ''}>${option}</option>`
                        ).join('')}
                    </select>
                </div>
            `;
            break;
        case 'checkbox':
            html = `
                <div class="flex items-center gap-2 text-secondary">
                    <input type="checkbox" id="${id}" data-field-slug="${field.slug}" 
                           ${initialValue === true ? 'checked' : ''} 
                           class="size-4 text-red focus:ring-red border-gray-300 rounded" />
                    ${label}
                </div>
            `;
            break;
        default:
            html = '';
    }
    return html;
}
/**
 * به‌روزرسانی آگهی موجود
 */
const updatePostw = async (postId, title, price, description, cityId, neighborhoodId, categoryId, exchange, images, map, dynamicData) => {
    try {
        const res = await fetch(`${baseUrl}/v1/post/${postId}/update`, {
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
              //  window.location.href = `./post.html?id=${postId}`;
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
 //showToast(`در حال شبیه‌سازی بارگذاری فایل: ${file.name}...`, 'info', 1000);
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
	// متغیرهای مورد نیاز برای مدیریت مودال
	const bottomSheet = document.querySelector('#bottomSheet');
	const bottomSheetPanel = document.querySelector('#bottomSheetPanel');
	const bsItems = document.querySelector('#bs-items');
	const bsTitle = document.querySelector('#bs-title');
	const bsSearch = document.querySelector('#bs-search');
	const bsApply = document.querySelector('#bs-apply');
	const bsClose = document.querySelector('#bs-close');
	const bottomSheetOverlay = document.querySelector('#bottomSheetOverlay');
	
	let currentActiveField = null; // نگه داشتن فیلدی که مودال برای آن باز شده
	
	// تابع باز کردن مودال (مشابه منطق main.js)
	const openFieldModal = (fieldData, currentValues, onSelect) => {
		bsTitle.textContent = fieldData.title;
		bsItems.innerHTML = ''; // پاکسازی لیست قبلی
		bsSearch.value = '';
		
		// نمایش مودال
		bottomSheet.classList.remove('hidden');
		setTimeout(() => bottomSheetPanel.classList.remove('translate-y-full'), 10);
		
		// تبدیل مقادیر فعلی به رشته برای مقایسه دقیق
		let selectedValues = (currentValues || []).map(val => String(val));
		
		// ایجاد لیست UL
		const ul = document.createElement('ul');
		ul.className = "space-y-1 p-2";
		
		fieldData.options.forEach(option => {
			const isSelected = selectedValues.includes(String(option.value));
			
			const li = document.createElement('li');
			// استفاده از کلاس‌هایی که فرستادید برای حالت انتخاب شده و عادی
			li.className = `tw-selectbox-option flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
            isSelected ? 'bg-red-50' : 'hover:bg-gray-100'
			}`;
			li.dataset.value = option.value;
			
			li.innerHTML = `
            <span class="text-sm ${isSelected ? 'text-gray-900 font-bold' : 'text-gray-700'}">${option.label}</span>
            ${isSelected ? `
			<svg class="w-5 h-5 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
			<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
			</svg>
            ` : ''}
			`;
			
			// مدیریت انتخاب/عدم انتخاب با کلیک روی هر ردیف
			li.addEventListener('click', () => {
				const val = String(option.value);
				if (selectedValues.includes(val)) {
					selectedValues = selectedValues.filter(v => v !== val); // حذف اگر قبلا بود
					} else {
					selectedValues.push(val); // اضافه کردن
				}
				// بازخوانی مودال برای نمایش تغییرات (تیک‌ها)
				openFieldModal(fieldData, selectedValues, onSelect);
			});
			
			ul.appendChild(li);
		});
		
		bsItems.appendChild(ul);
		const applyBtn = document.getElementById('bs-apply') || document.getElementById('apply-filter-btn');
		
		if (applyBtn) {
			applyBtn.onclick = (e) => {
				e.preventDefault();
				onSelect(selectedValues);
				closeFieldModal();
			};
		}
		// دکمه اعمال فیلتر (bsApply یا همان apply-filter-btn در HTML شما)
		// const applyBtn = document.getElementById('apply-filter-btn');
		// applyBtn.onclick = () => {
        // onSelect(selectedValues);
        // closeFieldModal();
		// };
	};
	bsSearch.addEventListener('input', (e) => {
		const term = e.target.value.toLowerCase();
		const items = bsItems.querySelectorAll('li');
		
		items.forEach(item => {
			const text = item.querySelector('span').textContent.toLowerCase();
			if (text.includes(term)) {
				item.classList.remove('hidden');
				item.classList.add('flex');
				} else {
				item.classList.add('hidden');
				item.classList.remove('flex');
			}
		});
	});
	const closeFieldModal = () => {
		bottomSheetPanel.classList.add('translate-y-full');
		setTimeout(() => bottomSheet.classList.add('hidden'), 300);
	};
	
	bsClose.onclick = closeFieldModal;
	bottomSheetOverlay.onclick = closeFieldModal;
	let globalNeighborhoodsChoices = [];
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
            const itemId = item._id;
            if (!itemId) return;

            activeTradeItems.add(itemId.toString()); 
            
            if (item.priceRange) {
                tradeFieldsData[`${itemId}_price_from`] = item.priceRange.from || '';
                tradeFieldsData[`${itemId}_price_to`] = item.priceRange.to || '';
            }
            
            if (item.neighborhoods && Array.isArray(item.neighborhoods)) {
                tradeFieldsData[`${itemId}_neighborhood`] = (item.neighborhoods || []).map(n => {
    if (n == null) return null;
    if (typeof n === 'object') return String(n.id ?? n.value ?? n); // شیء: ابتدا id، بعد value، در نهایت خود شیء
    return String(n); // عدد یا رشته
}).filter(v => v !== null);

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
        if (price.value.trim() === '' ) {
            showToast('لطفا قیمت آگهی را به درستی وارد کنید.', 'error');
            return false;
		}
        if (!mapView || !mapView.x || !mapView.y) {
            showToast('لطفا موقعیت آگهی را روی نقشه مشخص کنید.', 'error');
            return false;
		}
        // if (description.value.trim().length < 10) {
		// showToast('توضیحات آگهی باید حداقل ۱۰ کاراکتر باشد.', 'error');
		// return false;
        // }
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

function renderDynamicFields(subCategory, dynamicFields, dynamicFieldsContainer) {
    // پاک کردن کانتینر قبل از رندر مجدد
    dynamicFieldsContainer.innerHTML = '';

    subCategory.productFields.forEach((dynamicField) => {
        // تشخیص نوع انتخاب (Multi یا Single) - مدیریت تبدیل String به Number
        const isMulti = Number(dynamicField.is_multiselect) === 1;

        // ۱. مدیریت مقادیر اولیه برای صفحه ویرایش
        if (dynamicField.type === 'selectbox') {
            // اگر از قبل مقداری داشت (آرایه برای مالتی، رشته برای معمولی) همان را نگه دار، وگرنه پیش‌فرض
            if (dynamicFields[dynamicField.slug] === undefined || dynamicFields[dynamicField.slug] === null) {
                dynamicFields[dynamicField.slug] = isMulti ? [] : null;
            }
        } else if (dynamicField.type === 'checkbox') {
            dynamicFields[dynamicField.slug] = dynamicFields[dynamicField.slug] !== undefined ? dynamicFields[dynamicField.slug] : false;
        } else if (dynamicField.type === 'textbox') {
            dynamicFields[dynamicField.slug] = dynamicFields[dynamicField.slug] || '';
        }

        const currentValue = dynamicFields[dynamicField.slug];
        let fieldHTML = '';

        if (dynamicField.type === 'selectbox') {
            if (isMulti) {
                // حالت مولتی‌سلکت در ویرایش: نمایش مقادیر قبلی در بدو ورود
                const initialLabel = (Array.isArray(currentValue) && currentValue.length > 0) 
                    ? currentValue.join('، ') 
                    : 'انتخاب کنید...';
                const labelClass = (Array.isArray(currentValue) && currentValue.length > 0) ? 'text-primary' : 'opacity-70';

                // fieldHTML = `
                    // <div class="text-secondary mb-4">
                        // <h3 class="text-sm pb-3">${dynamicField.description || ''}</h3>
                        // <div id="modal-trigger-${dynamicField.slug}" 
                             // class="cursor-pointer w-full p-3 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 flex justify-between items-center transition-all">
                            // <div class="flex flex-col">
                                // <span class="text-[10px] text-secondary/50 mb-1">${dynamicField.name}</span>
                                // <span id="label-${dynamicField.slug}" class="text-sm font-medium ${labelClass}">${initialLabel}</span>
                            // </div>
                            // <svg class="size-5 opacity-50"><use href="#chevron-down"></use></svg>
                        // </div>
                    // </div>`;
				fieldHTML = `
                <div class="text-secondary">
                    <h3 class="text-sm pb-3">${dynamicField.description || dynamicField.name}</h3>
                    <div id="modal-trigger-${dynamicField.slug}" 
                         class="cursor-pointer w-full p-3 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 flex justify-between items-center">
                        <span id="label-${dynamicField.slug}" class="opacity-70">${dynamicField.name}</span>
                        <svg class="size-5 opacity-50"><use href="#chevron-down"></use></svg>
                    </div>
                </div>`;
            } else {
                // حالت معمولی
                fieldHTML = `
                    <div class="text-secondary mb-4">
                        <h3 class="text-sm pb-3">${dynamicField.description || ''}</h3>
                        <select data-slug="${dynamicField.slug}" 
                                class="selectbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0 cursor-pointer">
                            <option value="" class="hidden">${dynamicField.name}</option>
                            ${dynamicField.options.map(option => 
                                `<option value="${option}" ${String(currentValue) === String(option) ? 'selected' : ''}>${option}</option>`
                            ).join("")}
                        </select>
                    </div>`;
            }
        } else if (dynamicField.type === 'checkbox') {
            fieldHTML = `
                <div class="flex items-center justify-between text-secondary bg-bgGray p-4 rounded-lg shadow-one border border-secondary/20 mb-4">
                    <label for="${dynamicField.slug}">
                        <span class="text-sm text-secondary">${dynamicField.name}</span>
                    </label>
                    <label class="switch">
                        <input id="${dynamicField.slug}" data-slug="${dynamicField.slug}" class="checkbox" type="checkbox" ${!!currentValue ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>`;
        } else if (dynamicField.type === 'textbox') {
            fieldHTML = `
                <div class="flex flex-col text-secondary mb-4">
                    <label for="${dynamicField.slug}" class="text-sm pb-1">${dynamicField.name}</label>
                    <input type="text" id="${dynamicField.slug}" data-slug="${dynamicField.slug}" value="${currentValue || ''}" 
                        class="textbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0">
                </div>`;
        }

        dynamicFieldsContainer.insertAdjacentHTML("beforeend", fieldHTML);

        // افزودن EventListener برای مودال‌های مولتی‌سلکت در صفحه ویرایش
        if (dynamicField.type === 'selectbox' && isMulti) {
            const trigger = document.getElementById(`modal-trigger-${dynamicField.slug}`);
            const labelSpan = document.getElementById(`label-${dynamicField.slug}`);

            trigger.addEventListener('click', () => {
                const fieldData = {
                    title: dynamicField.name,
                    options: dynamicField.options.map(opt => ({ label: opt, value: opt }))
                };

                // ارسال مقادیر فعلی (currentValue) به مودال برای نمایش تیک‌های قبلی
                openFieldModal(fieldData, dynamicFields[dynamicField.slug], (selectedValues) => {
                    dynamicFields[dynamicField.slug] = selectedValues;
                    
                    if (selectedValues && selectedValues.length > 0) {
                        labelSpan.textContent = selectedValues.join('، ');
                        labelSpan.classList.add('text-primary');
                        labelSpan.classList.remove('opacity-70');
                    } else {
                        labelSpan.textContent = 'انتخاب کنید...';
                        labelSpan.classList.remove('text-primary');
                        labelSpan.classList.add('opacity-70');
                    }
                });
            });
        }
    });
}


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
    // تابع اصلی برای بارگذاری و رندر کردن همه فیلدهای Trade
    // تابع برای اعمال Choices.js بر روی Selectbox های تولید شده
     // تابع برای آپدیت محله‌های Trade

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
		
        // آماده‌سازی گزینه‌ها
        const NeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
            value: neighborhood.id,
            label: neighborhood.name
		}));
		globalNeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
			value: neighborhood.id,
			label: neighborhood.name
		}));
        // 1. به‌روزرسانی فیلد محله مرحله 1 (تک انتخابی)
        newPostNeighborhoodSelectBox.clearChoices(true, true);
        newPostNeighborhoodSelectBox.clearChoices();
        newPostNeighborhoodSelectBox.setChoices(globalNeighborhoodsChoices, 'value', 'label', false);
        
        // اطمینان از عدم انتخاب هیچ گزینه‌ای در مرحله ۱
        selectedNeighborhoodId = "-1"; 
        
        // 2. به‌روزرسانی فیلدهای محله مرحله 3 (TRADE)
        updateTradeNeighborhoodSelects(globalNeighborhoodsChoices);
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

        // const newImagesToUpload = selectedImages.filter(img => img instanceof File);
        // let finalImageArray = selectedImages.filter(img => !(img instanceof File));

        postSubmitBtn.innerHTML = '<div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div>';
        postSubmitBtn.setAttribute('disabled', 'true');

        // if (newImagesToUpload.length > 0) {
            // try {
                // const uploadPromises = newImagesToUpload.map(uploadImage);
                // const uploadedResults = await Promise.all(uploadPromises);

                // uploadedResults.forEach(result => {
                    // if (result && result.filename) {
                        // finalImageArray.push(result);
                    // }
                // });
            // } catch (error) {
                // showToast('خطا در بارگذاری تصاویر جدید.', 'error');
                // postSubmitBtn.innerHTML = 'ثبت تغییرات آگهی';
                // postSubmitBtn.removeAttribute('disabled');
                // return;
            // }
        // }
        
        // ** توجه: این تابع Mock است. منطق کامل باید در اینجا قرار گیرد. **
        const structuredTradeData = (flatData) => {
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
					// حذف کاما با استفاده از regex و اطمینان از رشته بودن مقدار
					from: String(flatData[`${itemId}_price_from`] || '').replace(/,/g, ''),
					to: String(flatData[`${itemId}_price_to`] || '').replace(/,/g, ''),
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
            selectedImages, 
            JSON.stringify(mapView),
            JSON.stringify(combinedDynamicData)
        );

        postSubmitBtn.innerHTML = 'ثبت تغییرات';
        postSubmitBtn.removeAttribute('disabled');
    });
	
	//trade
// تابع کمکی برای ساخت HTML فیلدهای فرم بر اساس نوع
    const generateTradeFieldHTML = (field) => {
        const id = `trade-input-${field._id}`;
        let html = '';
        const label = `<label for="${id}" class="text-sm   pb-1">${field.name}</label>`;
		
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
            <div id="${id}" data-field-slug="${field.slug}" 
			class="trade-selectbox-trigger w-full p-2 text-sm bg-white rounded border border-secondary/20 flex justify-between items-center cursor-pointer min-h-[40px]">
			<span class="selected-text text-gray-400">انتخاب کنید...</span>
			<svg class="size-4 opacity-50"><use href="#chevron-down"></use></svg>
            </div>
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
				e.target.value = formatPrice(value);
				
				// ۳. نمایش به حروف (تبدیل رشته به عدد برای تابع)
				wordsDisplay.textContent = numberToPersianWords(parseInt(value)) + ' تومان';
				} else {
				wordsDisplay.textContent = '';
			}
		});
	};
    // تابع برای تولید بخش HTML مربوط به یک دسته/زیردسته دارای فیلد Trade
    // neighborhoodsAll: آرایه‌ای از تمام محله‌ها برای فیلد انتخابی جدید (فقط برای ایجاد HTML اولیه لازم است)
// تابع برای تولید بخش HTML مربوط به یک دسته/زیردسته دارای فیلد Trade
// neighborhoodsAll: آرایه‌ای از تمام محله‌ها برای فیلد انتخابی جدید 
const renderCategoryTradeSection = (item, parentContainer, neighborhoodsAll) => {
    const itemId = item._id;
    const itemTitle = item.title;
    const tradeFields = item.trade;
    const checkboxId = `trade-toggle-${itemId}`;
    const fieldsContainerId = `trade-fields-${itemId}`;

    // ID های فیلدها
    const neighborhoodSelectId = `trade-neighborhood-${itemId}`;
    const priceFromId = `trade-price-from-${itemId}`;
    const priceToId = `trade-price-to-${itemId}`;

    // ۱. بررسی وضعیت اولیه (آیا این آیتم قبلاً فعال بوده؟)
    const isChecked = activeTradeItems.has(itemId.toString());
    const hiddenClass = isChecked ? '' : 'hidden';

    // ۲. دریافت مقادیر قبلی از دیتای اصلی
    const initialPriceFrom = tradeFieldsData[`${itemId}_price_from`] || '';
    const initialPriceTo = tradeFieldsData[`${itemId}_price_to`] || '';
    
    // مدیریت نمایش متن محله‌های انتخاب شده
    const selectedNeighborhoods = tradeFieldsData[`${itemId}_neighborhood`] || [];
    const neighborhoodText = selectedNeighborhoods.length > 0 
        ? `${selectedNeighborhoods.length} مورد انتخاب شد` 
        : "انتخاب محله...";

    const sectionHTML = `
        <div id="trade-item-${itemId}" class="p-4 bg-white rounded shadow-one mb-4">
            <div class="flex items-center justify-between border-b pb-3 mb-3">
                <label for="${checkboxId}" class="flex-1 text-secondary cursor-pointer font-bold">${itemTitle}</label>
                <label class="switch">
                    <input id="${checkboxId}" class="checkbox" type="checkbox" ${isChecked ? 'checked' : ''}>
                    <span class="slider"></span>
                </label>
            </div>
            
            <div id="${fieldsContainerId}" class="flex flex-col gap-y-4 pt-3 ${hiddenClass}">
                
                <div class="flex flex-col text-secondary">
                    <label class="text-sm pb-1">محله‌های معاوضه (چند انتخابی)</label>
                    <div id="${neighborhoodSelectId}" 
                         data-field-slug="${itemId}_neighborhood"
                         class="trade-neighborhood-trigger w-full p-2 text-sm bg-white rounded border border-secondary/20 flex justify-between items-center cursor-pointer min-h-[40px]">
                        <span class="selected-text ${selectedNeighborhoods.length === 0 ? 'text-gray-400' : ''}">${neighborhoodText}</span>
                        <svg class="size-4 opacity-50"><use href="#chevron-down"></use></svg>
                    </div>
                </div>
                
                <div class="flex flex-col text-secondary">
                    <label class="text-sm pb-1">محدوده قیمت پیشنهادی</label>
                    <div class="flex gap-x-2">
                        <div class="flex-1">
                            <input type="text" id="${priceFromId}" 
                                   data-field-slug="${itemId}_price_from"
                                   placeholder="از قیمت" 
                                   value="${formatPrice(initialPriceFrom)}"
                                   class="trade-price-input p-2 border border-secondary/20 rounded outline-0 text-sm w-full" />
                        </div>
                        <div class="flex-1">
                            <input type="text" id="${priceToId}" 
                                   data-field-slug="${itemId}_price_to"
                                   placeholder="تا قیمت" 
                                   value="${formatPrice(initialPriceTo)}"
                                   class="trade-price-input p-2 border border-secondary/20 rounded outline-0 text-sm w-full" />
                        </div>
                    </div>
                </div>
                
                ${tradeFields.map(field => {
                    const fieldSlug = field.slug;
                    const initialValue = tradeFieldsData[fieldSlug] !== undefined 
                        ? tradeFieldsData[fieldSlug] 
                        : (field.type === 'checkbox' ? false : (field.type === 'selectbox' ? [] : ''));
                    
                    return generateTradeFieldHTMLWithInitialValue(field, initialValue);
                }).join('')}
            </div>
        </div>
    `;

    parentContainer.insertAdjacentHTML('beforeend', sectionHTML);

    const checkbox = document.getElementById(checkboxId);
    const fieldsContainer = document.getElementById(fieldsContainerId);

    // ۳. منطق قیمت (فرمت‌دهی و نمایش حروف)
    const setupTradePriceLogic = (inputId) => {
        const inputEl = document.getElementById(inputId);
        if (!inputEl) return;
        
        const wordsDisplay = document.createElement('div');
        wordsDisplay.className = "text-[10px] text-gray-500 mt-1 pr-1 h-4";
        inputEl.parentNode.appendChild(wordsDisplay);

        // نمایش مقدار اولیه به حروف اگر وجود داشت
        const initialRawValue = inputEl.value.replace(/\D/g, '');
        if (initialRawValue) {
            wordsDisplay.textContent = numberToPersianWords(parseInt(initialRawValue)) + ' تومان';
        }
        
        inputEl.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value) {
                if (checkbox.checked) tradeFieldsData[inputEl.dataset.fieldSlug] = value;
                e.target.value = formatPrice(value);
                wordsDisplay.textContent = numberToPersianWords(parseInt(value)) + ' تومان';
            } else {
                if (checkbox.checked) tradeFieldsData[inputEl.dataset.fieldSlug] = "";
                wordsDisplay.textContent = '';
            }
        });
    };

    setupTradePriceLogic(priceFromId);
    setupTradePriceLogic(priceToId);

    // ۴. مدیریت سوئیچ اصلی (نمایش/پنهان‌سازی و پاکسازی)
    checkbox.addEventListener('change', (e) => {
        fieldsContainer.classList.toggle('hidden', !e.target.checked);
        if (e.target.checked) {
            activeTradeItems.add(itemId.toString());
            // ذخیره مقادیر فعلی در آبجکت دیتا
            tradeFieldsData[`${itemId}_price_from`] = document.getElementById(priceFromId).value.replace(/\D/g, '');
            tradeFieldsData[`${itemId}_price_to`] = document.getElementById(priceToId).value.replace(/\D/g, '');
        } else {
            activeTradeItems.delete(itemId.toString());
            // پاکسازی داده‌ها
            delete tradeFieldsData[`${itemId}_neighborhood`];
            delete tradeFieldsData[`${itemId}_price_from`];
            delete tradeFieldsData[`${itemId}_price_to`];
            tradeFields.forEach(f => delete tradeFieldsData[f.slug]);
        }
    });

    // ۵. فعال‌سازی مودال محله
    const nbTrigger = document.getElementById(neighborhoodSelectId);
    nbTrigger.addEventListener('click', () => {
        if (!checkbox.checked) return;
        
        if (!globalNeighborhoodsChoices || globalNeighborhoodsChoices.length === 0) {
            showToast('لطفا ابتدا شهر را انتخاب کنید.', 'warning');
            return;
        }
        
        openFieldModal({
            title: "انتخاب محله‌های معاوضه",
            options: globalNeighborhoodsChoices
        }, tradeFieldsData[nbTrigger.dataset.fieldSlug] || [], (selected) => {
            tradeFieldsData[nbTrigger.dataset.fieldSlug] = selected;
            const textSpan = nbTrigger.querySelector('.selected-text');
            textSpan.textContent = selected.length > 0 ? `${selected.length} مورد انتخاب شد` : "انتخاب محله...";
            textSpan.classList.toggle('text-gray-400', selected.length === 0);
        });
    });

    // ۶. Listener برای فیلدهای دینامیک (Textbox و Checkbox و مودال Selectbox)
    tradeFields.forEach(field => {
        const inputId = `trade-input-${field._id}`;
        const inputElement = document.getElementById(inputId);
        if (!inputElement) return;

        if (field.type === 'selectbox') {
            inputElement.addEventListener('click', () => {
                if (!checkbox.checked) return;
                openFieldModal({
                    title: field.name,
                    options: field.options.map(opt => ({ label: opt, value: opt }))
                }, tradeFieldsData[field.slug] || [], (selected) => {
                    tradeFieldsData[field.slug] = selected;
                    const textSpan = inputElement.querySelector('.selected-text');
                    textSpan.textContent = selected.length > 0 ? `${selected.length} مورد انتخاب شد` : "انتخاب کنید...";
                    textSpan.classList.toggle('text-gray-400', selected.length === 0);
                });
            });
        } else if (field.type === 'checkbox') {
            inputElement.addEventListener('change', (e) => {
                if (checkbox.checked) tradeFieldsData[field.slug] = e.target.checked;
            });
        } else if (field.type === 'textbox') {
            inputElement.addEventListener('input', (e) => {
                if (checkbox.checked) tradeFieldsData[field.slug] = e.target.value;
            });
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
// تابع برای اعمال Choices.js بر روی Selectbox های تولید شده
const initChoicesForTradeFields = () => {
        
        /**
			* @description تابع کمکی برای استخراج مقادیر از رویداد Choices.js و تبدیل به آرایه
			* @param {object} eventDetail - آبجکت detail از رویداد Choices.js
			* @returns {Array<string>} - آرایه‌ای از مقادیر انتخاب شده (value)
		*/
        const extractValuesFromChoicesEvent = (eventDetail) => {
            const value = eventDetail.value;
            // اگر آرایه بود (چند انتخابی)، آن را نگاشت (map) کن
            if (Array.isArray(value)) {
                return value.map(item => item.value);
			} 
            // اگر آبجکت بود (تک انتخابی که یک عنصر به آن اضافه شده یا حذف شده)، آن را به آرایه تبدیل و نگاشت کن
            else if (typeof value === 'object' && value !== null && value.value) {
                return [value.value];
			} 
            // اگر رشته بود (تک انتخابی و مقدار جدید)، آن را به آرایه تبدیل کن
            else if (typeof value === 'string' && value !== '') {
                return [value];
			}
            // اگر حذف شده و هیچ چیز باقی نمانده
            return [];
		};
		
        // 1. اعمال Choices.js بر روی Selectbox های Trade Neighborhood
        const neighborhoodSelectboxes = categoryTradeFieldsContainer.querySelectorAll('.trade-neighborhood-select');
        neighborhoodSelectboxes.forEach(selectElement => {
            const choices = new Choices(selectElement, {
                ...defaultChoicesConfig,
                removeItemButton: true, 
                placeholder: true,
                placeholderValue: 'انتخاب کنید',
			});
            selectElement.choicesInstance = choices;
            
            // *************** اصلاح کلیدی: پاک کردن مقدار پیش فرض بلافاصله پس از مقداردهی اولیه ***************
            // این کار تضمین می کند که هیچ آیتمی به طور پیش فرض انتخاب نشده باشد، حتی اگر Choices.js آن را در HTML انتخاب کند.
            choices.setChoiceByValue([]);
			
			
            // Listener برای ذخیره مقدار انتخاب شده
            selectElement.addEventListener('change', (e) => {
				const slug = selectElement.dataset.fieldSlug;
				const toggleId = `trade-toggle-${slug.split('_')[0]}`;
				const toggle = document.getElementById(toggleId);
				
				if (toggle && toggle.checked) {
					const selectedValues = extractValuesFromChoicesEvent(e.detail);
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
                    removeItemButton: true, 
                    placeholder: true,
                    placeholderValue:  'انتخاب کنید',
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
						const selectedValues = extractValuesFromChoicesEvent(e.detail);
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
		
		// Checkbox
		if (target.type === "checkbox") {
			tradeFieldsData[fieldSlug] = target.checked;
			return;
		}
		
		// Text input
		if (target.type === "text") {
			tradeFieldsData[fieldSlug] = target.value.trim();
			return;
		}
		
		// Select (single یا multiple)
		if (target.tagName === "SELECT") {
			
			// اگر multiple باشد
			if (target.multiple) {
				const selected = Array.from(target.selectedOptions).map(opt => opt.value);
				tradeFieldsData[fieldSlug] = selected;
			}
			
			// اگر single-select باشد
			else {
				tradeFieldsData[fieldSlug] = target.value;
			}
			
			return;
		}
	});
	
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

	
	
	
	
	
	
if (postData && postData.city.id) {
	
        // ۱. دریافت CityId از آگهی لود شده و به‌روزرسانی متغیر داخلی
        const cityId = String(postData.city.id); // مطمئن می‌شویم که رشته است
        selectedCityId = cityId;

        // ۲. فیلتر کردن محله‌ها بر اساس cityId
        // (از +cityId برای تطبیق با نوع عددی city_id در آرایه neighborhoods استفاده شده است)
        // const cityNeighborhood = neighborhoods.filter((neighborhood) => {
             // return neighborhood.city_id === +cityId;
        // });

        // ۳. آماده‌سازی گزینه‌ها برای Choices.js
        // const NeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
            // value: String(neighborhood.id),
            // label: neighborhood.name
        // }));
 const cityNeighborhood = neighborhoods.filter((neighborhood) => neighborhood.city_id === +cityId);
        const NeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
            value: neighborhood.id.toString(), // اصلاح ۳: تبدیل به رشته
            label: neighborhood.name
        }));
        // ۴. به‌روزرسانی فیلد محله مرحله ۱ (فقط لیست را فیلتر می‌کند)
       // newPostNeighborhoodSelectBox.clearChoices(true, true);
      //  newPostNeighborhoodSelectBox.setChoices(NeighborhoodsChoices, 'value', 'label', false);

        // ۵. انتخاب مجدد محله‌ای که قبلاً در آگهی ثبت شده بود (مهم برای صفحه ویرایش)
        if (postData.neighborhood_id) {
          //  newPostNeighborhoodSelectBox.setChoiceByValue(String(postData.neighborhood_id));
            selectedNeighborhoodId = String(postData.neighborhood_id);
        } else {
             // اگر محله‌ای ثبت نشده بود، گزینه پیش‌فرض انتخاب شود
            // selectedNeighborhoodId = "-1";
        }
        
        // ۶. به‌روزرسانی فیلدهای محله مرحله 3 (TRADE)
        updateTradeNeighborhoodSelects(NeighborhoodsChoices);
    }
	
	
	
if (postData && postData.pics && postData.pics.length > 0) {
    // تصاویر موجود را به آرایه selectedImages اضافه می‌کنیم
    // این آرایه اکنون هم شامل تصاویر موجود و هم فایل‌های جدیدی است که بعداً اضافه می‌شوند
    selectedImages = [...postData.pics]; 
    
    // اگر تابع renderSelectedImages دارید، باید آن را فراخوانی کنید تا تصاویر موجود نمایش داده شوند
   // renderSelectedImages(); 
}	
	

	if (subCategory) {
        // ۱. پر کردن آبجکت dynamicFields با مقادیر موجود در دیتابیس
        dynamicFields = postData.dynamicFields || {};

        // ۲. رندر کردن فیلدها با مقادیر پر شده
        renderDynamicFields(subCategory, dynamicFields, dynamicFieldsContainer);
        
        // ۳. آپدیت کردن تایتل مرحله ۲
        subCategoryTitle.innerHTML = subCategory.title;
    }
	
		
	
	
	
	
	
	
});
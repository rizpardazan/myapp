import {getSubCategoryById, getCategories} from "../utils/categories.js"; // getCategories اضافه شد
import {getAllLocations} from "../utils/cities.js";
// import {createPost} from "../utils/posts.js"; // تابع ثبت حذف شد
import {getUrlSearchParam, showToast, baseUrl, getToken} from "../utils/utils.js"; // اضافه شدن baseUrl و getToken
import {updatePost} from "../utils/posts.js";
import {getMe, isLogin} from "../utils/auth.js";
const pageBack = document.querySelector('#pageBack');	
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
const objectUrlCache = new WeakMap();
// تابع برای سه‌رقم سه‌رقم جدا کردن
const formatNumber = (num) => {
	return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	
};
const getImageSource = (imageObject) => {

    const baseDomain = 'https://admin.nisak.ir';

    if (!imageObject) return '';

    // فایل جدید
    if (imageObject instanceof File || imageObject instanceof Blob) {

        if (!objectUrlCache.has(imageObject)) {
            objectUrlCache.set(
                imageObject,
                URL.createObjectURL(imageObject)
            );
        }

        return objectUrlCache.get(imageObject);
    }

    const path = imageObject.path || imageObject.patch;
    if (!path) return '';

    if (path.startsWith('http')) return path;

    return `${baseDomain}/${path.replace(/^\//, '')}`;
};
function renderDynamicFields(subCategory, dynamicFields, dynamicFieldsContainer) {
    dynamicFieldsContainer.innerHTML = '';

    subCategory.productFields.forEach((dynamicField) => {
        const slug = dynamicField.slug;
        const isMulti = Number(dynamicField.is_multiselect) === 1;
        
        // دریافت مقدار فعلی از دیتایی که در مرحله قبل استخراج کردیم
        let currentValue = dynamicFields[slug];

        // اگر مقدار در API وجود نداشت (مثلاً برای آگهی‌های قدیمی یا فیلد جدید)، مقدار پیش‌فرض ست شود
        if (currentValue === undefined || currentValue === null) {
            if (dynamicField.type === 'checkbox') {
                currentValue = false;
            } else if (dynamicField.type === 'selectbox' && isMulti) {
                currentValue = [];
            } else {
                currentValue = '';
            }
            // ذخیره مقدار پیش‌فرض در آبجکت اصلی
            dynamicFields[slug] = currentValue;
        }

        let fieldHTML = '';

        // --- بخش Textbox ---
        if (dynamicField.type === 'textbox') {
            fieldHTML = `
                <div class="flex flex-col text-secondary mb-4">
                    <label class="text-sm pb-1">${dynamicField.name}</label>
                    <input type="text" data-slug="${slug}" value="${currentValue}" 
                        class="dynamic-input-text w-full p-2 text-sm bg-bgGray rounded shadow-one border border-secondary/20 outline-0">
                </div>`;
        } 
        // --- بخش Checkbox ---
        else if (dynamicField.type === 'checkbox') {
            // دقت کنید: در API شما مقدار چک‌باکس true/false است
            const isChecked = currentValue === true || currentValue === "true";
            fieldHTML = `
                <div class="flex items-center justify-between text-secondary bg-bgGray p-4 rounded-lg shadow-one border border-secondary/20 mb-4">
                    <span>${dynamicField.name}</span>
                    <label class="switch">
                        <input type="checkbox" data-slug="${slug}" class="dynamic-input-check" ${isChecked ? 'checked' : ''}>
                        <span class="slider"></span>
                    </label>
                </div>`;
        }
        // --- بخش Selectbox ---
        else if (dynamicField.type === 'selectbox') {
            if (isMulti) {
                // نمایش مقادیر انتخاب شده قبلی (آرایه)
                const labelText = (Array.isArray(currentValue) && currentValue.length > 0) 
                    ? currentValue.join('، ') 
                    : "انتخاب کنید";
                
                fieldHTML = `
                <div class="text-secondary mb-4">
                    <h3 class="text-sm pb-3">${dynamicField.name}</h3>
                    <div id="modal-trigger-${slug}" class="cursor-pointer w-full p-3 text-sm bg-bgGray rounded border border-secondary/20 flex justify-between items-center">
                        <span id="label-${slug}" class="${currentValue.length > 0 ? 'text-primary' : 'opacity-70'}">${labelText}</span>
                        <svg class="size-5 opacity-50"><use href="#chevron-down"></use></svg>
                    </div>
                </div>`;
            } else {
                // تک انتخابی
                fieldHTML = `
                <div class="text-secondary mb-4">
                    <h3 class="text-sm pb-3">${dynamicField.name}</h3>
                    <select data-slug="${slug}" class="dynamic-input-select w-full p-2 text-sm bg-bgGray rounded border border-secondary/20 outline-0">
                        <option value="">انتخاب کنید</option>
                        ${dynamicField.options.map(opt => `<option value="${opt}" ${String(currentValue) === String(opt) ? 'selected' : ''}>${opt}</option>`).join('')}
                    </select>
                </div>`;
            }
        }

        dynamicFieldsContainer.insertAdjacentHTML("beforeend", fieldHTML);

        // اضافه کردن Event Listener ها برای ذخیره تغییرات در همان لحظه
        const element = dynamicFieldsContainer.lastElementChild;
        
        // برای Textbox
        const textInput = element.querySelector('.dynamic-input-text');
        if (textInput) {
            textInput.addEventListener('input', (e) => dynamicFields[slug] = e.target.value);
        }

        // برای Checkbox
        const checkInput = element.querySelector('.dynamic-input-check');
        if (checkInput) {
            checkInput.addEventListener('change', (e) => dynamicFields[slug] = e.target.checked);
        }

        // برای Select تک انتخابی
        const selectInput = element.querySelector('.dynamic-input-select');
        if (selectInput) {
            selectInput.addEventListener('change', (e) => dynamicFields[slug] = e.target.value);
        }

        // برای Multi Select (مودال)
        if (isMulti) {
            const trigger = document.getElementById(`modal-trigger-${slug}`);
            trigger.addEventListener('click', () => {
                const modalData = {
                    title: dynamicField.name,
                    options: dynamicField.options.map(o => ({ label: o, value: o }))
                };
                openFieldModal(modalData, dynamicFields[slug], (selected) => {
                    dynamicFields[slug] = selected;
                    const lb = document.getElementById(`label-${slug}`);
                    lb.textContent = selected.length > 0 ? selected.join('، ') : "انتخاب کنید";
                    lb.classList.toggle('text-primary', selected.length > 0);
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


window.addEventListener('load', async () => {
	if (!await isLogin()) {
		location.href = `/`;
		return;
	}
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
	// مطمئن شوید این متغیر در ابتدای فایل تعریف شده است
	let globalNeighborhoodsChoices = [];
	
	
	// در بخش لودر، جایی که postData را دارید:
	
	
    const categoryId = postData.category?._id;
    if (!categoryId) { 
        showToast('دسته بندی آگهی یافت نشد.', 'error');
        loader.classList.add('hidden');
        return;
	}
    loader.classList.add('hidden');
    const priceInWordsDisplay = document.querySelector('#priceInWords');
    const metrPriceInWordsDisplay = document.querySelector('#metrPriceInWords');
	
    const subCategoryTitle = document.querySelector('#subCategoryTitle');
	
    // عناصر مربوط به فیلدها
    const dynamicFieldsContainer = document.querySelector('#dynamicFieldsContainer');
    const newPostCity = document.querySelector('#newPostCity');
    const newPostNeighborhood = document.querySelector('#newPostNeighborhood');
	
    const selectedImagesContainer = document.querySelector('#selectedImagesContainer');
    const title = document.querySelector('#title');
    const price = document.querySelector('#price');
    const description = document.querySelector('#description');
    const exchange = document.querySelector('#exchange');
    const allowPriceUpdate = document.querySelector('#allowPriceUpdate');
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
	
	
    const subCategory = await getSubCategoryById(categoryId);
	// ******************** متغیرهای وضعیت (مقداردهی اولیه از postData) ********************
	 selectedCityId = postData.city?.id || null;
     selectedNeighborhoodId = postData.neighborhood?.id || '-1';
    selectedImages = postData.pics || []; 
	// let mapView = postData.map ? JSON.parse(postData.map) : {x: 38.07407586603276, y: 46.298284134336015}; 
	// خط ۲۱۵ (اصلاح شده)
     mapView = postData.map || {x: 38.07407586603276, y: 46.298284134336015};
    // متغیر mapMarker: ابتدا با null تعریف می‌شود
    let mapMarker = null; 
    let mapObject = null;
   
    
    
    // استخراج دیتای فیلدهای داینامیک از پاسخ API
	
	if (postData.dynamicFields && Array.isArray(postData.dynamicFields)) {
		dynamicFields = postData.dynamicFields.reduce((acc, field) => {
			// ذخیره مقدار موجود در دیتابیس (کلید data) بر اساس slug
			acc[field.slug] = field.data; 
			return acc;
		}, {});
	}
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
	
	
	
	
	
    loader.classList.add('hidden');
	// متغیرهای مورد نیاز برای مدیریت مودال
	const bottomSheet = document.querySelector('#bottomSheet');
	const bottomSheetPanel = document.querySelector('#bottomSheetPanel');
	const bsItems = document.querySelector('#bs-items');
	const bsTitle = document.querySelector('#bs-title');
	const bsSearch = document.querySelector('#bs-search');
	const clearBtn = document.getElementById('bs-search-clear');
	const bsApply = document.querySelector('#bs-apply');
	const bsClose = document.querySelector('#bs-close');
	const bottomSheetOverlay = document.querySelector('#bottomSheetOverlay');
	const titleInput = document.getElementById('title');
	const errorText  = document.getElementById('titleError');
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
	titleInput.addEventListener('input', function () {
		if (this.value.length >= 50) {
			// برش متن از کاراکتر ۰ تا ۵۰
			this.value = this.value.substring(0, 50);
			
			// نمایش متن خطا
			errorText.classList.remove('hidden');
			} else {
			// پنهان کردن خطا در صورتی که طول مجاز است
			errorText.classList.add('hidden');
		}
	});
	let currentActiveField = null; // نگه داشتن فیلدی که مودال برای آن باز شده
	function normalizePersian(text) {
		return text
        ?.toString()
        .replace(/آ/g, 'ا')
        .replace(/أ/g, 'ا')
        .replace(/إ/g, 'ا')
        .replace(/ي/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/\u200c/g, '') // حذف نیم‌فاصله
        .trim()
        .toLowerCase();
	}
	/**
		* ایجاد Choices.js حرفه‌ای برای single و multiple select
		* - single select: بعد از انتخاب، search ریست شود و dropdown باز بماند
		* - multiple select: بعد از انتخاب، search ریست شود و dropdown باز بماند
		* 
		* @param {HTMLElement} selectElement عنصر select
		* @param {Object} customConfig کانفیگ اضافه برای Choices.js
		* @returns {Choices} instance ساخته شده
	*/
	function createAdvancedChoices(selectElement, customConfig = {}) {
		const defaultChoicesConfig = {
			allowHTML: true,
			removeItemButton: true,
			itemSelectText: '',
			searchPlaceholderValue: ' 🔍 جستجو ',
			searchResultLimit: -1,
			classNames: {
				
				containerInner: ['w-full', 'bg-bgGray', 'rounded', 'shadow-one', 'text-secondary', 'border', 'border-secondary/20', 'outline-0', 'p-2', 'text-sm'], 
				input: ['text-sm', 'text-secondary', '!mt-0', '!mb-0', '!p-0'],
				listDropdown: ['!bg-bgGray', '!text-secondary', '!shadow-lg', '!mt-1'],
			}
		};
		const instance = new Choices(selectElement, {
			...defaultChoicesConfig,
			searchEnabled: true,
			removeItemButton: selectElement.multiple, // فقط برای multiple
			shouldSort: false,
			closeOnSelect: false,   // dropdown بسته نشود
			placeholder: true,
			placeholderValue: selectElement.placeholder || 'انتخاب کنید',
			...customConfig
		});
		
		// listener برای reset search و dropdown بعد از انتخاب
		selectElement.addEventListener('choice', () => {
			
			// پاک کردن مقدار search
			instance.clearInput();
			
			// گرفتن input واقعی choices
			const searchInput = instance.containerOuter.element.querySelector('.choices__input--cloned');
			
			if (searchInput) {
				// ترفند ریست فیلتر
				searchInput.value = ' ';
				searchInput.dispatchEvent(new Event('input', { bubbles: true }));
				
				searchInput.value = '';
				searchInput.dispatchEvent(new Event('input', { bubbles: true }));
			}
			
			// باز نگه داشتن dropdown
			instance.showDropdown();
		});
		
		return instance;
	}	
	// تابع باز کردن مودال (مشابه منطق main.js)
	const openFieldModal = (fieldData, currentValues, onSelect) => {
		const bsDeletAll = document.getElementById('bs-delet-all');
		const selectedBsContainer = document.getElementById('selected-bs-container');
		
		bsTitle.textContent = fieldData.title;
		bsSearch.value = '';
		
		// نمایش مودال (انیمیشن از بالا طبق درخواست قبلی شما)
		bottomSheet.classList.remove('hidden');
		setTimeout(() => bottomSheetPanel.classList.remove('-translate-y-full'), 10);
		
		let selectedValues = (currentValues || []).map(val => String(val));
		
		// --- تابع کمکی برای رندر کردن تگ‌های انتخاب شده در بالا ---
		const renderSelectedTags = () => {
			selectedBsContainer.innerHTML = '';
			
			if (selectedValues.length > 0) {
				bsDeletAll.classList.remove('hidden');
				selectedValues.forEach(val => {
					const option = fieldData.options.find(opt => String(opt.value) === val);
					if (option) {
						const tag = document.createElement('div');
						// استایل تگ: کل تگ قابل کلیک است
						tag.className = "flex items-center gap-x-2 bg-secondary/10  text-secondary/80 px-3 py-1 rounded-full text-xm whitespace-nowrap border border-red-100 cursor-pointer hover:bg-red-100 transition-all";
						
						tag.innerHTML = `
						<span>${option.label}</span>
						<span class=" cursor-pointer text-red text-xl">x</span>
						`;
						
						// با کلیک روی کل تگ (اسم یا ضربدر)، آیتم حذف می‌شود
						tag.onclick = (e) => {
							toggleSelection(val);
						};
						
						selectedBsContainer.appendChild(tag);
					}
				});
				} else {
				bsDeletAll.classList.add('hidden');
			}
		};
		
		// --- تابع کمکی برای رندر کردن لیست آیتم‌ها ---
		const renderList = () => {
			// ۱. همیشه ابتدا لیست را کامل رندر می‌کنیم تا استایل‌های انتخاب شده (Selected) آپدیت شوند
			bsItems.innerHTML = '';
			const ul = document.createElement('ul');
			ul.className = "space-y-1 p-2";
			
			fieldData.options.forEach(option => {
				const val = String(option.value);
				const isSelected = selectedValues.includes(val);
				
				const li = document.createElement('li');
				li.className = `flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
				isSelected ? 'bg-red-50' : 'hover:bg-gray-100'
				}`;
				
				li.innerHTML = `
				<span class="text-sm ${isSelected ? 'text-gray-900 font-bold' : 'text-gray-700'}">${option.label}</span>
				${isSelected ? `
				<svg class="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
				</svg>
				` : ''}
				`;
				
				li.onclick = () => toggleSelection(val);
				ul.appendChild(li);
			});
			bsItems.appendChild(ul);
			
			// ۲. حالا اگر در کادر جستجو متنی وجود دارد، آیتم‌های رندر شده را فیلتر می‌کنیم
			const term = normalizePersian(bsSearch.value || "").trim();
			const items = bsItems.querySelectorAll('li');
			const clearBtn = document.getElementById('clear-search-btn'); // اطمینان از وجود دکمه پاکسازی
			
			// مدیریت دکمه پاکسازی
			if (clearBtn) {
				if (term.length > 0) {
					clearBtn.classList.remove('hidden');
					} else {
					clearBtn.classList.add('hidden');
				}
			}
			
			// فیلتر کردن بصری آیتم‌ها
			if (term.length > 0) {
				items.forEach(item => {
					const text = normalizePersian(item.querySelector('span').textContent);
					if (text.includes(term)) {
						item.classList.remove('hidden');
						item.classList.add('flex');
						} else {
						item.classList.add('hidden');
						item.classList.remove('flex');
					}
				});
			}
		};
		
		// --- تابع مدیریت انتخاب و حذف ---
		const toggleSelection = (val) => {
			if (selectedValues.includes(val)) {
				selectedValues = selectedValues.filter(v => v !== val);
				} else {
				selectedValues.push(val);
			}
			renderSelectedTags();
			renderList();
		};
		
		// --- مدیریت دکمه حذف همه ---
		bsDeletAll.onclick = () => {
			selectedValues = [];
			renderSelectedTags();
			renderList();
		};
		
		// دکمه تایید
		const applyBtn = document.getElementById('bs-apply') || document.getElementById('apply-filter-btn');
		if (applyBtn) {
			applyBtn.onclick = (e) => {
				e.preventDefault();
				onSelect(selectedValues);
				closeFieldModal(); // مطمئن شوید این تابع کلاس -translate-y-full را برمیگرداند
			};
		}
		
		// رندر اولیه
		renderSelectedTags();
		renderList();
	};
	//bsSearch.addEventListener('input', (e) => {
	//	const term = e.target.value.toLowerCase();
	//	const items = bsItems.querySelectorAll('li');
	
	//	items.forEach(item => {
	//		const text = item.querySelector('span').textContent.toLowerCase();
	//		if (text.includes(term)) {
	//			item.classList.remove('hidden');
	//			item.classList.add('flex');
	//			} else {
	//			item.classList.add('hidden');
	//			item.classList.remove('flex');
	//		}
	//	});
//});
clearBtn.addEventListener('click', function () {
    bsSearch.value = '';
    bsSearch.dispatchEvent(new Event('input')); // برای اینکه فیلتر دوباره اجرا شود
    bsSearch.focus();
});
bsSearch.addEventListener('input', (e) => {
	
    const term = normalizePersian(e.target.value);
    const items = bsItems.querySelectorAll('li');
	if (term.length > 0) {
        clearBtn.classList.remove('hidden');
		} else {
        clearBtn.classList.add('hidden');
	}
    items.forEach(item => {
		
        const text = normalizePersian(
		item.querySelector('span').textContent
        );
		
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
    const modal = document.getElementById('bottomSheet');
    const panel = document.getElementById('bottomSheetPanel');
    
    // ۱. برگرداندن پنل به وضعیت خارج از صفحه (بالا)
    panel.classList.remove('translate-y-0');
    panel.classList.add('-translate-y-full');
    
    // ۲. صبر برای اتمام انیمیشن و سپس مخفی کردن کامل
    setTimeout(() => {
        modal.classList.add('hidden');
        // ۳. ریست کردن اسکرول لیست برای دفعه بعد
        document.getElementById('bs-items').scrollTop = 0;
	}, 300); // زمان ۳۰۰ میلی‌ثانیه مطابق با duration-300 در CSS شما
};

bsClose.onclick = closeFieldModal;
bottomSheetOverlay.onclick = closeFieldModal;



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
			indicator.classList.add('border-b-2', 'border-red', 'text-red');
			indicator.classList.remove('border-secondary/20', 'text-secondary');
			} else {
			indicator.classList.remove('border-b-2', 'border-red', 'text-red');
			indicator.classList.add('border-secondary/20', 'text-secondary');
		}
	});
}

const validateStep1 = () => {
	// if (title.value.trim().length < 5) {
	// showToast('عنوان آگهی باید حداقل ۵ کاراکتر باشد.', 'error');
	// return false;
	// }
	// if (title.value.trim().length > 50) {
	// showToast('عنوان آگهی حداکثر میتواند 50 کاراکتر باشد', 'error');
	// return false;
	// }
	// if (selectedImages.length === 0) {
	// showToast('لطفا حداقل یک عکس برای آگهی انتخاب کنید.', 'error');
	// return false;
	// }
	
	if (!selectedCityId || selectedNeighborhoodId === "-1" || !selectedNeighborhoodId) {
		showToast('لطفا شهر و منطقه را انتخاب کنید.', 'error');
		return false;
	}
	// if (price.value.trim() === '' ) {
	// showToast('لطفا قیمت آگهی را به درستی وارد کنید.', 'error');
	// return false;
	// }
	if (!mapView || !mapView.x || !mapView.y) {
		showToast('لطفا موقعیت آگهی را روی نقشه مشخص کنید.', 'error');
		return false;
	}
	// if (description.value.trim().length < 10) {
	// showToast('توضیحات آگهی باید حداقل ۱۰ کاراکتر باشد.', 'error');
	// return false;
	// }
	//if (description.value.trim().length > 50) {
	// showToast('توضیحات آگهی باید حداقل ۱۰ کاراکتر باشد.', 'error');
	// return false;
	// }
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
// ******************** پر کردن فیلدهای متنی و چک‌باکس ********************
    title.value = postData.title || '';
    price.value = formatNumber(postData.price) || '';
    description.value = postData.description || '';
    exchange.checked = postData.exchange;
	
// ******************************* نمایش و تنظیم فیلدهای داینامیک *******************************
subCategory.productFields.forEach((dynamicField) => {
	// تبدیل مقدار به عدد برای اطمینان از صحت شرط
	const isMulti = Number(dynamicField.is_multiselect) === 1;
	
	// مقداردهی اولیه
	if (dynamicField.type === 'selectbox') {
		dynamicFields[dynamicField.slug] = isMulti ? [] : null;
		} else if (dynamicField.type === 'checkbox') {
		dynamicFields[dynamicField.slug] = false;
		} else if (dynamicField.type === 'textbox') {
		dynamicFields[dynamicField.slug] = '';
	}
	
	let fieldHTML = '';
	
	if (dynamicField.type === 'selectbox') {
		if (isMulti) {
			// حالت مولتی‌سلکت (باز شدن مودال)
			fieldHTML = `
			<div class="text-secondary">
			<h3 class="text-sm pb-3">${dynamicField.description || dynamicField.name}</h3>
			<div id="modal-trigger-${dynamicField.slug}" 
			class="cursor-pointer w-full p-3 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 flex justify-between items-center">
			<span id="label-${dynamicField.slug}" class="opacity-70">  - - -  </span>
			<svg class="size-5 opacity-50"><use href="#chevron-down"></use></svg>
			</div>
			</div>`;
			} else {
			// حالت معمولی با استفاده از Choices.js
			fieldHTML = `
			<div class="text-secondary">
			<h3 class="text-sm pb-3">${dynamicField.description || dynamicField.name}</h3>
			<select data-slug="${dynamicField.slug}" 
			class="selectbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0 cursor-pointer" 
			name="${dynamicField.slug}" id="${dynamicField.slug}">
			
			${dynamicField.options.map(option => `<option value="${option}">${option}</option>`).join("")}
			</select>
			</div>`;
		}
		
		} else if (dynamicField.type === 'checkbox') {
		fieldHTML = `
		<div class="flex items-center justify-between text-secondary bg-bgGray p-4 rounded-lg shadow-one border border-secondary/20">
		<label for="${dynamicField.slug}">
		<span class="text-sm text-secondary">${dynamicField.name}</span>
		</label>
		<label class="switch">
		<input id="${dynamicField.slug}" autocomplete="off" data-slug="${dynamicField.slug}" class="checkbox" type="checkbox">
		<span class="slider"></span>
		</label>
		</div>`;
		} else if (dynamicField.type === 'textbox') {
		let ftype='text';
		if(dynamicField.is_range==true){ftype='number';}
		
		fieldHTML = `
		<div class="flex flex-col text-secondary">
        <label for="${dynamicField.slug}" class="text-sm pb-1">${dynamicField.name}</label>
        <input 
		type="${ftype}" 
		autocomplete="off"
		inputmode="numeric" 
		pattern="[0-9]*"
		id="${dynamicField.slug}" 
		data-slug="${dynamicField.slug}" 
		placeholder=' - - - '
		oninput="this.value = this.value.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^0-9]/g, '')"
		class="textbox w-full p-2 text-sm bg-bgGray rounded shadow-one text-secondary border border-secondary/20 outline-0">
		</div>`;
	}
	
	dynamicFieldsContainer.insertAdjacentHTML("beforeend", fieldHTML);
	
	// اتصال رویداد کلیک برای مودال
	if (dynamicField.type === 'selectbox' && isMulti) {
		const trigger = document.getElementById(`modal-trigger-${dynamicField.slug}`);
		const labelSpan = document.getElementById(`label-${dynamicField.slug}`);
		
		trigger.addEventListener('click', () => {
			// تبدیل آرایه گزینه‌ها به فرمت مطلوب تابع openFieldModal
			const fieldData = {
				title: dynamicField.name,
				options: dynamicField.options.map(opt => ({ label: opt, value: opt }))
			};
			
			// استفاده از تابع موجود در register-post.js شما
			openFieldModal(fieldData, dynamicFields[dynamicField.slug], (selectedValues) => {
				dynamicFields[dynamicField.slug] = selectedValues;
				
				if (selectedValues.length > 0) {
					labelSpan.textContent = selectedValues.join('، ');
					labelSpan.classList.remove('opacity-70');
					} else {
					labelSpan.textContent = dynamicField.name;
					labelSpan.classList.add('opacity-70');
				}
			});
		});
	}
});
// در قسمتی که انتخاب‌ها ایجاد شده‌اند (مثلاً در createPost یا بعد از فرم‌سازی)
document.querySelectorAll('.selectbox').forEach(select => {
	createAdvancedChoices(select);
	// const defaultChoicesConfig = {
	// allowHTML: true,
	// removeItemButton: true,
	// itemSelectText: '',
	// searchPlaceholderValue: ' 🔍 جستجو ',
	// searchResultLimit: -1,
	// classNames: {
	
	// containerInner: ['w-full', 'bg-bgGray', 'rounded', 'shadow-one', 'text-secondary', 'border', 'border-secondary/20', 'outline-0', 'p-2', 'text-sm'], 
	// input: ['text-sm', 'text-secondary', '!mt-0', '!mb-0', '!p-0'],
	// listDropdown: ['!bg-bgGray', '!text-secondary', '!shadow-lg', '!mt-1'],
	// }
	// };
	// new Choices(select, {
	// ...defaultChoicesConfig,
	// shouldSort: true,
	// placeholder: true,
	// placeholderValue: 'انتخاب کنید',
	// removeItemButton: false, // برای فیلدهای تک انتخابی نیاز نیست
	
	
	
	// });
});

dynamicFieldsContainer.addEventListener('change', (event) => {
	const target = event.target;
	if (target.matches('.selectbox')) {
		dynamicFields[target.dataset.slug] = target.value;
		} else if (target.matches('input[type="checkbox"]')) {
		if (target.id === 'exchange') {
			dynamicFields['exchange'] = target.checked;
			} else if (target.id === 'allowPriceUpdate') {
			dynamicFields['allowPriceUpdate'] = target.checked;
			} else if (target.dataset.slug) {
			dynamicFields[target.dataset.slug] = target.checked;
		}
		} else if (target.matches('.textbox')) {
		dynamicFields[target.dataset.slug] = target.value;
	}
});


// ******************************* تنظیمات نقشه Leaflet *******************************

// const map = L.map('map').setView([mapView.x, mapView.y], 13);

// let icon = L.icon({
// iconUrl: './images/marker-icon-2x-red.png',
// iconSize: [20, 25],
// iconAnchor: [17, 35]
// });

// let mapMarker = L.marker(map.getCenter(), {icon: icon}).addTo(map);

// L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(map);
	
	// map.on("move", () => {
	// const targetLatLng = map.getCenter(); // مرکز نقشه
	
	// mapMarker.setLatLng(targetLatLng); // جابجا کردن مارکر
	
	// mapView = {
	// x: targetLatLng.lat,
	// y: targetLatLng.lng,
	// };
	// });
	
	var app = new Mapp({
		element: "#app",
		presets: {
			latlng: {
				lat: mapView.x,
				lng: mapView.y
			},
			zoom: 13
		},
		apiKey: "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImp0aSI6Ijk2MmYzZTljNjZmMWVlNTA2NzlmY2U0YWNiYzhjMjU4NWUyM2RlNmI4MjRmNzczZGEzYmI0MWFjMWMwM2ZlYWE5YTEyZGE2YzBjMjk5MDk1In0.eyJhdWQiOiIzNjQ3NSIsImp0aSI6Ijk2MmYzZTljNjZmMWVlNTA2NzlmY2U0YWNiYzhjMjU4NWUyM2RlNmI4MjRmNzczZGEzYmI0MWFjMWMwM2ZlYWE5YTEyZGE2YzBjMjk5MDk1IiwiaWF0IjoxNzY4ODMzNjc3LCJuYmYiOjE3Njg4MzM2NzcsImV4cCI6MTc3MTMzOTI3Nywic3ViIjoiIiwic2NvcGVzIjpbImJhc2ljIl19.oN4-pPk07shH0GeNkTJR8tXS01-IKATUI79b1k6jM4ya9FvADHyvZMFphXDkwo-Emp1jqZSrJ4j7XJiwfYyMQGk9jBmv9MWK4Jbvj7bxuWG4lBzfVd0zEN9r3BKtBX7MUuEk7xFUsMejF1QlhbrjT413-Kq9GzkIzaogOmBmJFJJ8-_piWvVWiSMZn9szoVIhCblGf58E1H-9cu9du-iLyXaeNLUXGvyV46UYDYnLN2dKCHEvQyz_BJ59mmHbA3Fylf2GQpLxOBRhWgxpWQ_VfnH3gEwoVAhOIc7mJKxX0gvaUFJ7HVcBoaJbiDY07xfsXihg0Mtj2V4IQztiSZ3lA"
	});
	// تنظیم برای جابه‌جایی با دو انگشت در موبایل
	if ('ontouchstart' in window) {
		app.map.dragging.disable();
		
		// ساخت المان پیام به صورت داینامیک
		const hint = document.createElement('div');
		hint.className = 'map-gesture-hint';
		hint.innerHTML = `
        <div class="hint-icon">✌️</div>
        <div style="direction: rtl; padding: 0 20px;">برای جابه‌جایی نقشه از دو انگشت استفاده کنید</div>
		`;
		document.getElementById('app').appendChild(hint);
		
		app.map.on('touchstart', function (e) {
			// اگر تعداد انگشت‌ها ۱ بود، پیام را نشان بده
			if (e.originalEvent.touches.length === 1) {
				hint.classList.add('show');
			} 
			// اگر ۲ انگشت یا بیشتر بود، پیام را مخفی و قابلیت کشیدن را فعال کن
			else if (e.originalEvent.touches.length >= 2) {
				app.map.dragging.enable();
				hint.classList.remove('show');
			}
		});
		
		app.map.on('touchend', function (e) {
			app.map.dragging.disable();
			hint.classList.remove('show');
		});
	}
	app.addLayers();
	
	// Add in a crosshair for the map
	var crosshairIcon = L.icon({
		iconUrl: './images/marker-icon-2x-red.png',
		iconSize:     [20, 25], // size of the icon
		iconAnchor:   [17, 35], // point of the icon which will correspond to marker's location
	});
	
	var crosshairMarker = new L.marker(app.map.getCenter(), {icon: crosshairIcon, clickable:false});
	crosshairMarker.addTo(app.map);
	
	// Move the crosshair to the center of the map when the user pans
	app.map.on('move', function(e) {
		const targetLatLng = app.map.getCenter();
		crosshairMarker.setLatLng(app.map.getCenter());
		mapView = {
			x: targetLatLng.lat,
			y: targetLatLng.lng,
		};
	});
	
	crosshairMarker.on('click', function(event){
		console.log(event.latlng)
	});
	
	
	// ******************************* تنظیمات شهر و منطقه (Choices.js) *******************************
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
		searchPlaceholderValue: ' 🔍 جستجو ',
		searchResultLimit: -1,
		classNames: {
			//    containerOuter: [],
			containerInner: ['w-full', 'bg-bgGray', 'rounded', 'shadow-one', 'text-secondary', 'border', 'border-secondary/20', 'outline-0', 'p-2', 'text-sm'], 
			input: ['text-sm', 'text-secondary', '!mt-0', '!mb-0', '!p-0'],
			listDropdown: ['!bg-bgGray', '!text-secondary', '!shadow-lg', '!mt-1'],
		}
	};
	
	const newPostCitySelectBox = new Choices(newPostCity, defaultChoicesConfig);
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
	// ******************** تغییرات: ایجاد نمونه بدون هیچ گزینه پیش‌فرضی ********************
	// تنظیمات Choices.js برای فیلد منطقه مرحله ۱ (تک انتخابی)
	//const newPostNeighborhoodSelectBox = new Choices(newPostNeighborhood, {
	//	...defaultChoicesConfig,
	//	placeholder: true,
	//	placeholderValue: 'منطقه را انتخاب کنید',
	//	removeItemButton: false, // برای فیلدهای تک انتخابی نیاز نیست
//});
//const newPostNeighborhoodSelectBox = new Choices(newPostNeighborhood, {
//	...defaultChoicesConfig,
//	searchEnabled: true,
//	searchFields: ['label', 'searchText']
//});
const newPostNeighborhoodSelectBox = createAdvancedChoices(newPostNeighborhood);

// استفاده از آرایه groupedCities و فعال کردن گروه‌بندی (true)
newPostCitySelectBox.setChoices(groupedCities, 'value', 'label', true); 

/**
	* @description تمام فیلدهای انتخاب منطقه در بخش Trade (مرحله 3) را با گزینه‌های جدید به‌روز می‌کند.
	* @param {Array<object>} neighborhoodsChoices - آرایه‌ای از آبجکت‌های منطقهها به فرمت Choices.js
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
	globalNeighborhoodsChoices = cityNeighborhood
	.sort((a, b) => 
	a.name.localeCompare(b.name, 'fa', { sensitivity: 'base' })
	)
	.map(neighborhood => ({
		value: neighborhood.id,
		label: neighborhood.name
	}));
	const normalizedChoices = cityNeighborhood
	.sort((a, b) =>
	a.name.localeCompare(b.name, 'fa', { sensitivity: 'base' })
	)
	.map(neighborhood => {
		
		const original = neighborhood.name;
		const normalized = normalizePersian(original);
		
		return {
			value: neighborhood.id,
			
			// 👇 نسخه نمایشی + نسخه نرمال مخفی
			label: original + ' ' + normalized
		};
	});
	
	
	// 1. به‌روزرسانی فیلد منطقه مرحله 1 (تک انتخابی)
	newPostNeighborhoodSelectBox.clearChoices(true, true);
	newPostNeighborhoodSelectBox.clearChoices();
	newPostNeighborhoodSelectBox.setChoices(globalNeighborhoodsChoices, 'value', 'label', false);
	const originalSearch = Choices.prototype._searchChoices;
	
	Choices.prototype._searchChoices = function (value) {
		
		// مقدار سرچ کاربر را نرمال می‌کنیم
		const normalizedValue = normalizePersian(value);
		
		// به صورت موقت label ها را نرمال می‌کنیم
		this._store.choices.forEach(choice => {
			choice._normalizedLabel = normalizePersian(choice.label);
		});
		
		// فیلتر دستی انجام می‌دهیم
		this._store.choices.forEach(choice => {
			choice.active = choice._normalizedLabel.includes(normalizedValue);
		});
		
		this._render();
	};
	
	
	
	// اطمینان از عدم انتخاب هیچ گزینه‌ای در مرحله ۱
	selectedNeighborhoodId = "-1"; 
	
	// 2. به‌روزرسانی فیلدهای منطقه مرحله 3 (TRADE)
	updateTradeNeighborhoodSelects(globalNeighborhoodsChoices);
});

newPostNeighborhood.addEventListener('change', (event) => {
	// فیلد منطقه مرحله ۱ همیشه تک انتخابی است.
	selectedNeighborhoodId = event.target.value || "-1"; // اگر خالی شد، -1 ذخیره شود
});
//trade
// تابع کمکی برای ساخت HTML فیلدهای فرم بر اساس نوع
const generateTradeFieldHTML = (field) => {
	const id = `trade-input-${field._id}`;
	let html = '';
	const label = `<label for="${id}" class="text-sm   pb-1">${field.name}</label>`;
	
	switch (field.type) {
		case 'textbox':
		const inputType = field.input_type || 'text'; 
		const inputMode = inputType === 'number' ? 'inputmode="numeric"' : '';
		
		if (field.is_range === true || field.is_range === 1) {
			
			html = `
			<div class="flex-col text-secondary mb-4 flex">
			${label}
			<div class="flex gap-x-2">
			<div class="flex-1">
            <input type="text" inputmode="numeric" autocomplete="off"
            id="from_${id}" 
            data-field-slug="from_${field.slug}" 
            placeholder="از ${field.name}" 
            class="trade-price-input p-2 border border-secondary/20 rounded outline-0 text-sm w-full bg-white" />
			</div>
			<div class="flex-1">
            <input type="text" inputmode="numeric" autocomplete="off"
            id="to_${id}" 
            data-field-slug="to_${field.slug}" 
            placeholder="تا ${field.name}" 
            class="trade-price-input p-2 border border-secondary/20 rounded outline-0 text-sm w-full bg-white" />
			</div>
			</div>
			</div>
			`;
			} else {
			html = `
			<div class="flex flex-col text-secondary mb-4">
			${label}
			<input type="${inputType}" ${inputMode} autocomplete="off"
			id="${id}" 
			data-field-slug="${field.slug}" 
			placeholder="${field.name}" 
			class="p-2 border border-secondary/20 rounded outline-0 text-sm bg-white" />
			</div>
			`;
		}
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
		<input type="checkbox" autocomplete="off" id="${id}" data-field-slug="${field.slug}" class="size-4 text-red focus:ring-red border-gray-300 rounded" />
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
// neighborhoodsAll: آرایه‌ای از تمام منطقهها برای فیلد انتخابی جدید (فقط برای ایجاد HTML اولیه لازم است)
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
			e.target.value = formatNumber(value);
			
			// ۳. نمایش به حروف (تبدیل رشته به عدد برای تابع)
			wordsDisplay.textContent = numberToPersianWords(parseInt(value)) + ' تومان';
			} else {
			wordsDisplay.textContent = '';
		}
	});
};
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
	
	const neighborhoodOptions = ``;
	const setupPriceRangeValidation = () => {
		
		const fromInput = document.getElementById(priceFromId);
		const toInput   = document.getElementById(priceToId);
		const cardEl    = document.getElementById(`trade-item-${itemId}`);
		
		if (!fromInput || !toInput || !cardEl) return;
		
		// ساخت پیام خطا
		const errorEl = document.createElement('div');
		errorEl.className = "text-xs text-red-600 mt-1 hidden";
		toInput.parentNode.appendChild(errorEl);
		
		const scrollToError = () => {
			cardEl.scrollIntoView({
				behavior: 'smooth',
				block: 'center'
			});
		};
		
		const validate = () => {
			
			const fromRaw = fromInput.value.replace(/\D/g, '');
			const toRaw   = toInput.value.replace(/\D/g, '');
			
			const fromValue = parseInt(fromRaw) || 0;
			const toValue   = parseInt(toRaw) || 0;
			
			if (!fromValue || !toValue) {
				removeError();
				return true;
			}
			
			if (toValue <= fromValue) {
				
				// پیام داینامیک با مقدار فرمت شده
				errorEl.textContent = `قیمت نمی‌تواند کمتر از ${formatNumber(fromRaw)} تومان باشد`;
				
				showError();
				scrollToError();
				return false;
				
				} else {
				removeError();
				return true;
			}
		};
		
		const showError = () => {
			
			// قرمز شدن فیلد
			toInput.classList.add('border-red-500');
			
			// نمایش پیام
			errorEl.classList.remove('hidden');
			
			// بک‌گراند ملایم کل کارت
			cardEl.classList.add('bg-red-50', 'border-red-300');
			cardEl.classList.remove('border-secondary/70', 'bg-white');
		};
		
		const removeError = () => {
			
			toInput.classList.remove('border-red-500');
			errorEl.classList.add('hidden');
			
			cardEl.classList.remove('bg-red-50', 'border-red-300');
			cardEl.classList.add('border-secondary/70', 'bg-white');
		};
		
		fromInput.addEventListener('blur', validate);
		toInput.addEventListener('blur', validate);
		
		return validate;
	};
	
	
	
	
	
	const sectionHTML = `
	<div id="trade-item-${itemId}" class="p-4 bg-white rounded  border border-secondary/70 rounded ">
	<div class="flex items-center justify-between border-b border-secondary/50 pb-3 mb-3">
	<label for="${checkboxId}" class="flex-1 text-secondary   cursor-pointer">${itemTitle}</label>
	
	
	<label class="switch">
	<input id="${checkboxId}" class="checkbox" type="checkbox">
	<span class="slider"></span>
	</label>
	</div>
	
	<div id="${fieldsContainerId}" class="hidden flex flex-col gap-y-4 pt-3">
	
	<!-- فیلد جدید: انتخاب منطقه معاوضه -->
	<div class="flex flex-col text-secondary">
	<label class="text-sm pb-1">منطقه های معاوضه (چند انتخابی)</label>
	<div id="${neighborhoodSelectId}" 
	data-field-slug="${itemId}_neighborhood"
	class="trade-neighborhood-trigger w-full p-2 text-sm bg-white rounded border border-secondary/20 flex justify-between items-center cursor-pointer min-h-[40px]">
	<span class="selected-text text-gray-400">انتخاب منطقه...</span>
	<svg class="size-4 opacity-50"><use href="#chevron-down"></use></svg>
	</div>
	</div>
	
	<!-- فیلد جدید: محدوده قیمت -->
	<div class="flex flex-col text-secondary">
	<label class="text-sm   pb-1">محدوده قیمت پیشنهادی</label>
	<div class="flex gap-x-2">
	<div class="flex-1">
	<input type="text" id="${priceFromId}"  autocomplete="off"
	data-field-slug="${itemId}_price_from"
	placeholder="از قیمت" 
	class="trade-price-input p-2 border border-secondary/20 rounded outline-0 text-sm w-full" />
	</div>
	<div class="flex-1">
	<input type="text" id="${priceToId}"  autocomplete="off"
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
	// تابع کمکی برای راه‌اندازی فیلد قیمت در لحظه ساخته شدن
	const setupTradePriceLogic = (inputId) => {
		const inputEl = document.getElementById(inputId);
		if (!inputEl) return;
		
		// نقشه تبدیل اعداد فارسی به انگلیسی
		const p2e = s => s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
		
		const wordsDisplay = document.createElement('div');
		wordsDisplay.className = "text-[10px] text-gray-500 mt-1 pr-1 h-4";
		inputEl.parentNode.appendChild(wordsDisplay);
		
		inputEl.addEventListener('input', (e) => {
			// ۱. ابتدا تبدیل اعداد فارسی به انگلیسی، سپس حذف هر چیزی که عدد نیست
			let value = p2e(e.target.value).replace(/\D/g, '');
			
			if (value) {
				// ۲. ذخیره مقدار عددی در دیتای اصلی
				if (checkbox.checked) {
					tradeFieldsData[inputEl.dataset.fieldSlug] = value;
				}
				
				// ذخیره موقعیت مکان‌نما (برای جلوگیری از پریدن Cursor به انتها)
				const start = e.target.selectionStart;
				const oldLen = e.target.value.length;
				
				// ۳. نمایش با فرمت ۳ رقم (انگلیسی)
				e.target.value = formatNumber(value);
				
				// اصلاح موقعیت مکان‌نما
				const newLen = e.target.value.length;
				const pos = start + (newLen - oldLen);
				e.target.setSelectionRange(pos, pos);
				
				// ۴. نمایش به حروف (فارسی)
				wordsDisplay.textContent = numberToPersianWords(parseInt(value)) + ' تومان';
				} else {
				if (checkbox.checked) tradeFieldsData[inputEl.dataset.fieldSlug] = "";
				e.target.value = "";
				wordsDisplay.textContent = '';
			}
		});
	};
	
	// فراخوانی برای هر دو فیلد
	setupTradePriceLogic(priceFromId);
	setupTradePriceLogic(priceToId);
	const validatePriceRange = setupPriceRangeValidation();
	
	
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
			activeTradeItems.add(itemId); 
			
			// مقداردهی اولیه برای منطقه ها: همیشه آرایه خالی در صورت عدم وجود مقدار قبلی
			// *************** اصلاح: مقدار پیش فرض همیشه آرایه خالی است ***************
			tradeFieldsData[neighborhoodSlug] = tradeFieldsData[neighborhoodSlug] || []; 
			if (neighborhoodSelect.choicesInstance) {
				// چون این یک Multi-Select است، همیشه باید یک آرایه را برای setChoiceByValue ارسال کنیم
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
		}
		
	});
	
	// فعال‌سازی مودال برای منطقه
	const nbTrigger = document.getElementById(neighborhoodSelectId);
	nbTrigger.addEventListener('click', () => {
		if (!checkbox.checked) return; 
		
		// استفاده از متغیر سراسری که در مرحله ۱ پر شده است
		const fieldData = {
			title: "انتخاب منطقه های معاوضه",
			options: globalNeighborhoodsChoices // تغییر نام از NeighborhoodsChoices به این متغیر
		};
		
		if (globalNeighborhoodsChoices.length === 0) {
			showToast('لطفا ابتدا شهر را در مرحله اول انتخاب کنید.', 'warning');
			return;
		}
		
		openFieldModal(fieldData, tradeFieldsData[nbTrigger.dataset.fieldSlug] || [], (selected) => {
			tradeFieldsData[nbTrigger.dataset.fieldSlug] = selected;
			const textSpan = nbTrigger.querySelector('.selected-text');
			textSpan.textContent = selected.length > 0 ? `${selected.length} مورد انتخاب شد` : "انتخاب منطقه...";
			textSpan.classList.toggle('text-gray-400', selected.length === 0);
		});
	});
	
	// فعال‌سازی مودال برای سایر فیلدهای Selectbox داینامیک در معاوضه
	tradeFields.forEach(field => {
		if (field.type === 'selectbox') {
			const dynTrigger = document.getElementById(`trade-input-${field._id}`);
			dynTrigger.addEventListener('click', () => {
				if (!checkbox.checked) return;
				
				const fieldData = {
					title: field.name,
					options: field.options.map(opt => ({ label: opt, value: opt }))
				};
				
				openFieldModal(fieldData, tradeFieldsData[field.slug] || [], (selected) => {
					tradeFieldsData[field.slug] = selected;
					const textSpan = dynTrigger.querySelector('.selected-text');
					textSpan.textContent = selected.length > 0 ? `${selected.length} مورد انتخاب شد` : "انتخاب کنید...";
					textSpan.classList.toggle('text-gray-400', selected.length === 0);
				});
			});
		}
	});
	// تابع اصلی برای تبدیل اعداد فارسی به انگلیسی
	const convertPersianToEnglish = (selector) => {
		const inputs = document.querySelectorAll(selector);
		
		inputs.forEach(input => {
			input.addEventListener('input', (e) => {
				const persianDigits = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
				const arabicDigits  = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
				
				let value = e.target.value;
				
				for (let i = 0; i < 10; i++) {
					value = value.replace(persianDigits[i], i).replace(arabicDigits[i], i);
				}
				
				e.target.value = value;
			});
		});
	};
	
	// فراخوانی برای فیلدهای مورد نظر شما
	convertPersianToEnglish('.trade-price-input, [id^="from_"], [id^="to_"]');
	const cardEl = document.getElementById(`trade-item-${itemId}`);
	
	cardEl.addEventListener('blur', function (e) {
		
		const target = e.target;
		
		// فقط روی فیلدهای رنج داینامیک کار کن
		if (target.id.startsWith('from_') || target.id.startsWith('to_')) {
			
			const idBase = target.id.replace('from_', '').replace('to_', '');
			
			const fromInput = document.getElementById(`from_${idBase}`);
			const toInput   = document.getElementById(`to_${idBase}`);
			
			if (!fromInput || !toInput) return;
			
			const fromValue = parseFloat(fromInput.value) || 0;
			const toValue   = parseFloat(toInput.value) || 0;
			
			// حذف خطای قبلی اگر وجود دارد
			const oldError = toInput.parentNode.querySelector('.range-error');
			if (oldError) oldError.remove();
			
			toInput.classList.remove('border-red-500');
			cardEl.classList.remove('bg-red-50', 'border-red-300');
			cardEl.classList.add('border-secondary/70', 'bg-white');
			
			if (!fromValue || !toValue) return;
			
			if (toValue <= fromValue) {
				
				// ساخت پیام خطا
				const errorEl = document.createElement('div');
				errorEl.className = "range-error text-xs text-red-600 mt-1";
				errorEl.textContent = `${toInput.placeholder} نمی‌تواند کمتر از ${fromValue} باشد`;
				
				toInput.parentNode.appendChild(errorEl);
				
				// استایل خطا
				toInput.classList.add('border-red-500');
				cardEl.classList.add('bg-red-50', 'border-red-300');
				cardEl.classList.remove('border-secondary/70', 'bg-white');
				// اسکرول نرم
				cardEl.scrollIntoView({
					behavior: 'smooth',
					block: 'center'
				});
			}
			
		}
		
	}, true); // ← خیلی مهم: true برای capture
	
	
	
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
	// if (target.type === "text") {
	
	// tradeFieldsData[fieldSlug] = target.value.trim();
	// return;
	// }
	if (target.tagName === "INPUT" && (target.type === "text" || target.type === "number")) {
		const value = target.value.trim();
		
		if (value !== "") {
			// اگر نوع فیلد عدد است، آن را به عدد تبدیل کن تا در دیتابیس درست ذخیره شود
			tradeFieldsData[fieldSlug] = target.type === "number" ? Number(value) : value;
			} else {
			delete tradeFieldsData[fieldSlug];
		}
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
        dynamicFields = {}; 
		if (postData.dynamicFields && Array.isArray(postData.dynamicFields)) {
        postData.dynamicFields.forEach(field => {
            dynamicFields[field.slug] = field.data;
        });
    }

    // حالا تابع رندر را با این آبجکت صدا می‌زنیم
    renderDynamicFields(subCategory, dynamicFields, dynamicFieldsContainer);
    }
// آی‌دی شهر آگهی (تبدیل به عدد برای مطابقت با ساختار دیتابیس شما)
const cityId = +postData.city.id; 
selectedCityId = cityId;

if (neighborhoods && Array.isArray(neighborhoods)) {
    // فیلتر کردن محله‌ها بر اساس شهر آگهی
    const cityNeighborhood = neighborhoods.filter((neighborhood) => neighborhood.city_id === cityId);

    // آماده‌سازی گزینه‌ها برای استفاده در سراسر فایل
    globalNeighborhoodsChoices = cityNeighborhood.map(neighborhood => ({
        value: neighborhood._id || neighborhood.id, // با توجه به دیتابیس یکی از این دو است
        label: neighborhood.name
    }));

    // ۱. به‌روزرسانی سلکت‌باکس مرحله اول (مکان آگهی)
    if (newPostNeighborhoodSelectBox) {
        newPostNeighborhoodSelectBox.clearChoices();
        newPostNeighborhoodSelectBox.setChoices(globalNeighborhoodsChoices, 'value', 'label', false);
        
        // انتخاب خودکار محله فعلی آگهی در مرحله اول
        if (postData.neighborhood_id) {
            newPostNeighborhoodSelectBox.setChoiceByValue(String(postData.neighborhood_id));
            selectedNeighborhoodId = postData.neighborhood_id;
        }
    }

    // ۲. به‌روزرسانی فیلدهای محله در مرحله سوم (Trade)
    // حالا وقتی کاربر به مرحله ۳ برود، لیست محله‌ها از قبل آماده است
    updateTradeNeighborhoodSelects(globalNeighborhoodsChoices);
}	


let sortableInstance;
let isDragging = false;

//////////////////////////////////////////////////////////
// مقداردهی اولیه (فقط یک بار اجرا شود)
//////////////////////////////////////////////////////////

function initImageManager(parent) {

    // ساخت دکمه آپلود فقط یک بار
    if (!parent.querySelector('.static-item')) {

        const uploadWrapper = document.createElement('div');
        uploadWrapper.className = "static-item no-drag";

        uploadWrapper.innerHTML = `
            <input type="file" id="newPostImagesInput" class="hidden" accept="image/*" multiple>
            <label for="newPostImagesInput"
                class="!size-25 flex flex-col gap-2 items-center justify-center rounded border border-dashed border-red-500 cursor-pointer">
                <svg class="size-5 text-red-500"><use href="#image"></use></svg>
                <span class="text-xs text-red-500 font-bold">انتخاب عکس</span>
            </label>
        `;

        parent.appendChild(uploadWrapper);
    }

    // Sortable فقط یک بار ساخته شود
    if (!sortableInstance) {
        sortableInstance = new Sortable(parent, {
            animation: 250,
            draggable: '.can-drag',
            filter: '.static-item',
            preventOnFilter: false,
            ghostClass: 'sortable-ghost',
            dragClass: 'sortable-drag',

            onStart() {
                isDragging = true;
            },

            onEnd() {
                isDragging = false;

                const newOrder = [];

                parent.querySelectorAll('.image-card').forEach(card => {
                    const id = card.dataset.id;
                    const found = selectedImages.find(img => getImageId(img) === id);
                    if (found) newOrder.push(found);
                });

                selectedImages = newOrder;
                updateMainBadge(parent);
            }
        });
    }
}

//////////////////////////////////////////////////////////
// ساخت کارت تصویر
//////////////////////////////////////////////////////////

function createImageCard(imageObject, index) {

    const card = document.createElement('div');

    card.className = `
        image-card relative size-25 bg-gray-100 rounded overflow-hidden
        transition-all duration-200 border border-gray-200 can-drag cursor-move
    `;

    card.dataset.id = getImageId(imageObject);
    card.dataset.index = index;

    const img = document.createElement('img');
    img.src = getImageSource(imageObject);
    img.className = "object-cover size-full pointer-events-none select-none";
    card.appendChild(img);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = "button";
    deleteBtn.className =
        "delete-btn absolute top-1 left-1 size-5 bg-red/80 hover:bg-red-500 text-white rounded-full flex items-center justify-center text-xs z-20";

    deleteBtn.innerHTML = `
        <svg class="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M6 18L18 6M6 6l12 12"/>
        </svg>
    `;

    card.appendChild(deleteBtn);

    return card;
}

//////////////////////////////////////////////////////////
// همگام‌سازی DOM با آرایه بدون رندر کامل
//////////////////////////////////////////////////////////

function syncImages(parent, images) {

    const existingCards = parent.querySelectorAll('.image-card');
    const existingMap = {};

    existingCards.forEach(card => {
        existingMap[card.dataset.id] = card;
    });

    const fragment = document.createDocumentFragment();

    // اول upload ثابت را اضافه می‌کنیم
    const upload = parent.querySelector('.static-item');
    if (upload) fragment.appendChild(upload);

    images.forEach((img, index) => {

        const id = getImageId(img);
        let card = existingMap[id];

        if (!card) {
            card = createImageCard(img, index);
        }

        card.dataset.index = index;
        fragment.appendChild(card);
    });

    parent.innerHTML = '';
    parent.appendChild(fragment);

    updateMainBadge(parent);
}

//////////////////////////////////////////////////////////
// آپدیت عکس اصلی بدون رندر مجدد
//////////////////////////////////////////////////////////

function updateMainBadge(parent) {

    const cards = parent.querySelectorAll('.image-card');

    cards.forEach((card, i) => {

        card.classList.remove('is-main', 'border-2', 'border-red-500');

        const oldBadge = card.querySelector('.main-badge');
        if (oldBadge) oldBadge.remove();

        if (i === 0) {
            card.classList.add('is-main', 'border-2', 'border-red-500');

            const badge = document.createElement('span');
            badge.className =
                "main-badge absolute top-0 right-0 bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-bl z-10";
            badge.textContent = "عکس اصلی";

            card.appendChild(badge);
        }
    });
}

//////////////////////////////////////////////////////////
// ابزارها
//////////////////////////////////////////////////////////

function getImageId(item) {
    if (item instanceof File) {
        return `${item.name}-${item.lastModified}`;
    }
    return item._id || item.filename || item.id;
}

//////////////////////////////////////////////////////////
// ایونت‌ها
//////////////////////////////////////////////////////////

selectedImagesContainer.addEventListener('change', function (e) {

    if (e.target.matches('#newPostImagesInput')) {

        const files = Array.from(e.target.files);

        if (selectedImages.length + files.length > 10) {
            showToast('حداکثر ۱۰ عکس می‌توانید انتخاب کنید.', 'error');
            return;
        }

        selectedImages.push(...files);
        syncImages(selectedImagesContainer, selectedImages);
    }
});

selectedImagesContainer.addEventListener('click', function (e) {

    const card = e.target.closest('.image-card');
    if (!card) return;

    const index = parseInt(card.dataset.index);

    // حذف
    if (e.target.closest('.delete-btn')) {
        selectedImages.splice(index, 1);
        syncImages(selectedImagesContainer, selectedImages);
        return;
    }

    if (isDragging) return;

    // تنظیم عکس اصلی
    if (index !== 0) {
        const [newMain] = selectedImages.splice(index, 1);
        selectedImages.unshift(newMain);

        syncImages(selectedImagesContainer, selectedImages);

        if (window.showToast) {
            showToast('تصویر اصلی تغییر کرد', 'success');
        }
    }
});

//////////////////////////////////////////////////////////
// شروع
//////////////////////////////////////////////////////////

initImageManager(selectedImagesContainer);
syncImages(selectedImagesContainer, selectedImages);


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
				// حذف کاما با استفاده از regex و اطمینان از رشته بودن مقدار
				from: String(flatData[`${itemId}_price_from`] || '').replace(/,/g, ''),
				to: String(flatData[`${itemId}_price_to`] || '').replace(/,/g, ''),
			},
			fields: {}
		};
		
		// 4. استخراج فیلدهای داینامیک (fields)
		if (itemDetails.trade) {
			itemDetails.trade.forEach(field => {
				// ۱. بررسی اگر فیلد از نوع textbox و بصورت بازه (Range) باشد
				if (field.type === 'textbox' && (field.is_range === true || field.is_range === 1)) {
					const fromValue = flatData[`from_${field.slug}`];
					const toValue = flatData[`to_${field.slug}`];
					
					// ذخیره مقدار "از" اگر پر شده باشد
					if (fromValue !== undefined && fromValue !== null && fromValue.toString().trim() !== '') {
						tradeItem.fields[`from_${field.slug}`] = fromValue.toString().trim();
					}
					
					// ذخیره مقدار "تا" اگر پر شده باشد
					if (toValue !== undefined && toValue !== null && toValue.toString().trim() !== '') {
						tradeItem.fields[`to_${field.slug}`] = toValue.toString().trim();
					}
				} 
				// ۲. سایر فیلدها (غیر بازه‌ای)
				else {
					const value = flatData[field.slug];
					
					if (value !== undefined && value !== null) {
						if (field.type === 'checkbox') {
							tradeItem.fields[field.slug] = value;
						} 
						else if (field.type === 'textbox') {
							if (typeof value === 'string' && value.trim() !== '') {
								tradeItem.fields[field.slug] = value.trim();
							}
						} 
						else if (field.type === 'selectbox') {
							if (Array.isArray(value) && value.length > 0) {
								tradeItem.fields[field.slug] = value;
								} else if (typeof value === 'string' && value !== '') {
								tradeItem.fields[field.slug] = value;
							}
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
	let requiredFieldsMissing = [];
	subCategory.productFields.forEach(field => {
		if (field.required) {
			const value = dynamicFields[field.slug];
			// چک کردن برای رشته خالی، آرایه خالی (در مورد Selectbox چند انتخابی) یا مقدار undefined
			if (!value || (Array.isArray(value) && value.length === 0) || (typeof value === 'string' && value.trim() === "")) {
				requiredFieldsMissing.push(field.name);
			}
		}
	});
	if (requiredFieldsMissing.length > 0) {
		showToast(`لطفاً فیلد "${requiredFieldsMissing[0]}" را تکمیل کنید.`, 'warning', 3000);
		return; // توقف عملیات ارسال
	}
	// 3. اعتبارسنجی
	let allFieldsFull = true;
	for (const field in dynamicFields) {
		if (!dynamicFields[field] || dynamicFields[field] === "") {
			allFieldsFull = false;
		}
	}
	
	if (
	// allFieldsFull &&
	title.value.trim() !== "" &&
	price.value.trim() !== "" &&
	//  description.value.trim() !== "" &&
	selectedCityId !== null &&
	selectedNeighborhoodId !== "-1"
	) {
		const cleanPrice = price.value.replace(/,/g, ''); // حذف کاماها قبل از ارسال
		
		if (cleanPrice === '') {
			showToast('لطفا قیمت را وارد کنید', 'error');
			return;
		}
		postSubmitBtn.innerHTML = '<div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div>';
		postSubmitBtn.setAttribute('disabled', 'true');
		
		await createPost(
		title.value.trim(),
		cleanPrice,
		description.value.trim(),
		selectedCityId,
		selectedNeighborhoodId,
		categoryId,
		exchange.checked,
		allowPriceUpdate.checked,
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


// در فایل register-post.js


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



const bsCancel = document.getElementById('bs-cancel');

// تابع بستن مودال (احتمالاً نام تابع شما closeBottomSheet است)
const closeBottomSheet = () => {
    const bottomSheet = document.getElementById('bottomSheet');
    const bottomSheetPanel = document.getElementById('bottomSheetPanel');
    
    // اجرای انیمیشن خروج
    bottomSheetPanel.classList.add('-translate-y-full');
    
    setTimeout(() => {
        bottomSheet.classList.add('hidden');
	}, 300); // همزمان با duration انیمیشن شما در CSS
};

// افزودن رویداد کلیک به دکمه انصراف
bsCancel?.addEventListener('click', (e) => {
    e.preventDefault(); // جلوگیری از سابمیت احتمالی فرم
    closeBottomSheet();
});






// دکمه بازگشت
pageBack.addEventListener('click', () => {
	history.back();
	
})
});	
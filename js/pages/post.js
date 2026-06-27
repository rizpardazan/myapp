import {
    baseUrl,
	getToken,
    calculateRelativeTime,
    getFromLocalStorage,
    getUrlSearchParam,
    numberToPersianWords,
    saveToLocalStorage,
    showToast
} from "../utils/utils.js";
import {createNote, deleteNote, editNote, getPostById, handleBookmark} from "../utils/posts.js";
import {isLogin,getMe} from "../utils/auth.js";
import {openLoginModal} from "../utils/login.js";
import {swiperMain, swiperThumbs, swiperMobile} from "../swiper.js";

window.addEventListener('load', async () => {
    const loader = document.querySelector('#loader');
    const breadcrumbContainer = document.querySelector('#breadcrumb-container');
    const title = document.querySelector('#title');
    const time = document.querySelector('#time');
    const location = document.querySelector('#post-location');
    const detailsContainer = document.querySelector('#details-container');
    const description = document.querySelector('#description');
    const shareElms = document.querySelectorAll('.share-post');
    const postNote = document.querySelector('#post-note');
    const noteDeleteBtn = document.querySelector('#note-delete-btn');
    const bookmarkContainerLaptop = document.querySelector('#bookmark-container-laptop');
    const bookmarkContainerMobile = document.querySelector('#bookmark-container-mobile');
    const mobileNoteBtn = document.querySelector('#mobile-note');
    const noteContainer = document.querySelector('#note-container');
    const backToAllPosts = document.querySelector('#backToAllPosts');
    const showPhoneLaptop = document.querySelector('#show-phone-laptop');
    const phoneContainerLaptop = document.querySelector('#phoneContainerLaptop');
    const postPhoneNumber = document.querySelector('#postPhoneNumber');
    const postPhoneNumberCopy = document.querySelector('#postPhoneNumberCopy');
    const postNumberMobile = document.querySelector('#postNumberMobile');
    const postPhotosContainerLaptop = document.querySelector('#postPhotosContainerLaptop');
    const postPhotosContainerSwiperMobile = document.querySelector('.postPhotosContainerSwiperMobile');
    const postPhotosContainerMain = document.querySelector('.postPhotosContainerMain');
    const postPhotosContainerThumbs = document.querySelector('.postPhotosContainerThumbs');
    const map = document.querySelector('#map');
	const postOwner = document.querySelector('#post-owner');
	const ownerName = document.querySelector('#ownerName');
	let mPrice = 0;
    const id = getUrlSearchParam('id');
    //let post = (await getPostById(id)).data.post;
	// ۱. گرفتن پارامترهای URL
	const urlParams = new URLSearchParams(window.location.search);
	const idp = urlParams.get('id');
	const fromMutual = urlParams.get('from_mutual');
	
	// ۲. بررسی اینکه from_mutual وجود دارد و عددی است
	// (تابع !isNaN چک می‌کند که مقدار معتبر عددی باشد)
	const fromMutualParam = (fromMutual && !isNaN(fromMutual)) ? fromMutual : null;
	
	// ۳. فراخوانی تابع با پارامتر جدید
	let postResponse = await getPostById(idp, fromMutualParam);
	let post = postResponse.data.post;
	document.title = 'نیساک - '+post.title; 
    loader.classList.add('hidden');
	const chatBtnDesktop = document.querySelector('#chatBtnDesktop');
	const chatBtn = document.querySelector('#chatBtn');
    // کانتینر breadcrumbs
	//const breadcrumbContainer = document.querySelector("#breadcrumbContainer");
	let isBookmarked = false;
	// پاک کردن محتوا قبلی
	breadcrumbContainer.innerHTML = "";
	
	// گرفتن کلیدهای breadcrumb به ترتیب
	const breadcrumbKeys = Object.keys(post.breadcrumbs);
	const getLoggedInUserId = () => {
		const user = getFromLocalStorage('user');
		// ساختار احتمالی: { token: '...', user: { _id: '...' } }
		return user && user.user ? user.user._id : null;	
	};
	// پیمایش داینامیک همه سطوح
	breadcrumbKeys.forEach((key, index) => {
		const crumb = post.breadcrumbs[key];
		
		// اگر آخرین عنصر نباشد، لینک و فلش اضافه شود
		if (index < breadcrumbKeys.length) {
			breadcrumbContainer.insertAdjacentHTML("beforeend", `
            <li class="group flex items-center gap-x-2 *:transition-all *:duration-300">
			<a href="main.html?category=${crumb._id}" class="text-xs group-hover:text-primary">
			${crumb.title}
			</a>
			<svg class="size-4 rotate-90 group-hover:rotate-270 group-hover:text-primary transition-transform duration-300">
			<use href="#chevron-down"></use>
			</svg>
            </li>
			`);
		}
	});
	
	// آخرین عنصر: عنوان پست
	breadcrumbContainer.insertAdjacentHTML("beforeend", `
    <li>
	<span class="text-xs text-secondary/50 max-lg:hidden">${post.title}</span>
    </li>
	`);
	
	
    // show title time location description
    title.innerHTML = post.title;
    time.innerHTML = calculateRelativeTime(post.createdAt);
    location.innerHTML = ` در ${post.city.name}  , ${post.neighborhood ? post.neighborhood?.name : ''}`;
    description.innerHTML = post.description;
	
	if(post.creator.realstate==1){
		postOwner.classList.remove('hidden');	
		ownerName.innerHTML = post.creator.name;
	}
    const categoriesInBreadcrumbs = Object.values(post.breadcrumbs);
    // فرض بر این است که آی‌دی دسته‌بندی مورد نظر همان آی‌دی آخرین و عمیق‌ترین دسته‌بندی در breadcrumbs است.
    const subCategoryId = categoriesInBreadcrumbs.length > 0
	? String(categoriesInBreadcrumbs[categoriesInBreadcrumbs.length - 1]._id)
	: null;
	// --- المان‌های جدید برای بلوک خلاصه (Summary Block) ---
    const summaryDetailsBlock = document.querySelector('#summary-details-block');
    const summaryPriceValue = document.querySelector('#summary-price-value');
    const summaryPriceName = document.querySelector('#summary-price-name');
    const summaryExchangeValue = document.querySelector('#summary-exchange-value');
    const summaryExchangeName = document.querySelector('#summary-exchange-name');
    const summaryField3Value = document.querySelector('#summary-field3-value');
    const summaryField3Name = document.querySelector('#summary-field3-name');
	const roundKeepFirst3 = (num) => {
		const len = Math.floor(Math.log10(num)) + 1;
		const power = Math.pow(10, len - 3);
		return Math.round(num / power) * power;
	};
	
	
    // --------------------------------------------------------
    const postId = getUrlSearchParam('id');
	const token = getToken();
	let currentUserId = '';
    let currentUserPhone = '';
	if (getToken()) {
		
		try {
			const userResponse = await getMe();
			
			if (userResponse) {
				
				currentUserId = userResponse._id;
				currentUserPhone = userResponse.phone;
				
				if (Array.isArray(userResponse.bookmarks)) {
					
					const isBookmarkedP = userResponse.bookmarks.includes(String(postId));
					
					if (isBookmarkedP) {
						isBookmarked = true;
					}
				}
			}
			
			
			} catch (e) {
			console.error("Failed to get user info:", e);
		}
	}
	
	// شرط جدید: اگر شماره کاربر با شماره آگهی‌دهنده یکی بود
	if (currentUserPhone === post.creator.phone) {
		chatBtn?.classList.add('hidden');
		chatBtnDesktop?.classList.add('hidden');
		} else {
		chatBtn?.classList.remove('hidden');
		chatBtnDesktop?.classList.remove('hidden');
		// بقیه کدهای مربوط به ست کردن Attributeها و Event Listenerها
		chatBtn.setAttribute("data-post-id", post._id);
		chatBtn.setAttribute("data-seller-id", post.creator._id);
		chatBtnDesktop.setAttribute("data-post-id", post._id);
		chatBtnDesktop.setAttribute("data-seller-id", post.creator._id);
		
		
	}
	if(subCategoryId==12 ||subCategoryId==13 ||subCategoryId==14 ||subCategoryId==30){
		let slug1='12-2931'; //متراژ
		let slug2='12-7051'; //سال ساخت
		let slug3='12-7161'; // تعداد اتاق
		if(subCategoryId==12){
			slug1='12-9765';
			slug2='12-0325';
			slug3='12-4910';
		}
		if(subCategoryId==13){
			slug1='13-9779';
			slug2='13-5079';
			slug3='13-6023';
		}
		if(subCategoryId==14){
			slug1='14-5238';
			slug2='14-5261';
			slug3='14-5314';
		}
		if(subCategoryId==30){
			slug1='30-9798';
			slug2='30-5413';
			slug3='30-5427';
		}
		summaryDetailsBlock.classList.remove('hidden');	
		const fieldPrice = post.dynamicFields.find(f => f.slug === slug1);
		//summaryPriceName.innerHTML = fieldPrice.name;
		//summaryPriceValue.innerHTML = fieldPrice.data;
		if(fieldPrice){
			summaryPriceName.innerHTML = fieldPrice.name;
			summaryPriceValue.innerHTML = fieldPrice.data;
			mPrice=post.price/parseInt(fieldPrice.data);
			mPrice=parseInt(mPrice);
		}
		
		const fieldExchange = post.dynamicFields.find(f => f.slug === slug2);
		if(fieldExchange){
			summaryExchangeName.innerHTML = fieldExchange.name;
			summaryExchangeValue.innerHTML = fieldExchange.data;
		}
		const fieldField3 = post.dynamicFields.find(f => f.slug === slug3);
		if(fieldField3){
			summaryField3Name.innerHTML = fieldField3.name;
			summaryField3Value.innerHTML = fieldField3.data;
		}
		
		const targetSlugs = [slug1, slug2, slug3];
		post.dynamicFields = post.dynamicFields.filter(field => !targetSlugs.includes(field.slug));
	}
	
	if(subCategoryId==12){	
        detailsContainer.insertAdjacentHTML("beforeend", `
		<div class="flex items-center justify-between py-1" style="
		border-bottom: 0px;
		">
		<h3 class="text-sm text-secondary ">قیمت</h3>
		<p class="text-sm text-primary">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان'}</p>
		
		</div>
		<div class="items-center justify-between pb-3 text-left" style="
		border-top: 0px;
		">
		<p class="text-xs text-secondary ">${numberToPersianWords(post.price)}</p>
		</div>
		<div class="flex items-center justify-between py-1" style="
		border-bottom: 0px;
		">
		<h3 class="text-sm text-secondary ">قیمت هر متر</h3>
		<p class="text-sm text-primary">${mPrice === 0 ? '-' : parseInt(roundKeepFirst3(mPrice)).toLocaleString() + ' تومان'}</p>
		
		</div>
		<div class="items-center justify-between pb-3 text-left" style="
		border-top: 0px;
		">
		<p class="text-xs text-secondary ">${numberToPersianWords(roundKeepFirst3(mPrice))}</p>
		</div>
		
        `);
		}else{
		detailsContainer.insertAdjacentHTML("beforeend", `
		<div class="flex items-center justify-between py-1" style="
		border-bottom: 0px;
		">
		<h3 class="text-sm text-secondary ">قیمت</h3>
		<p class="text-sm text-primary">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان'}</p>
		
		</div>
		<div class="items-center justify-between pb-3 text-left" style="
		border-top: 0px;
		">
		<p class="text-xs text-secondary ">${numberToPersianWords(post.price)}</p>
		</div>
		
        `);
	}
    // show details
    // post.dynamicFields.forEach((field) => {
	// if (field.data != null && field.data !== '') {
	
	// let displayData = field.data;
	
	// if (Array.isArray(displayData)) {
	// displayData = displayData.join(' / ');
	// } else if (typeof displayData === 'string') {
	// displayData = displayData.replace(/,/g, ' / ');
	// } else if (typeof displayData === 'boolean') {
	// displayData = displayData ? '<span class="text-green-600 mr-1"><svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg></span>' : '<span class="text-red-600 mr-1"><svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v2a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v2a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" /></svg></span>';
	// } else {
	// displayData = String(displayData);
	// }
	
	// detailsContainer.insertAdjacentHTML("beforeend", `
	// <div class="flex items-center justify-between py-3">
	// <h3 class="text-sm text-secondary" style="padding-left: 10px;">${field.name}</h3>
	// <p class="text-sm text-primary">${displayData}</p>
	// </div>
	// `);
	// }
	
	
	// });
    post.dynamicFields.forEach((field) => {
		
		// ⛔ اگر بولین false بود → رد کن
		if (typeof field.data === 'boolean' && field.data === false) {
			return;
		}
		
		if (field.data != null && field.data !== '') {
			
			let displayData = field.data;
			
			if (Array.isArray(displayData)) {
				displayData = displayData.join(' / ');
				
				} else if (typeof displayData === 'string') {
				displayData = displayData.replace(/,/g, ' / ');
				
				} else if (typeof displayData === 'boolean') {
				
				// اینجا فقط true باقی می‌ماند
				displayData = `
                <span class="text-green-600 mr-1">
				<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
				<path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
				</svg>
                </span>
				`;
				
				} else {
				displayData = String(displayData);
			}
			
			detailsContainer.insertAdjacentHTML("beforeend", `
            <div class="flex items-center justify-between py-3">
			<h3 class="text-sm text-secondary" style="padding-left: 10px;">
			${field.name}
			</h3>
			<p class="text-sm text-primary">${displayData}</p>
            </div>
			`);
		}
		
	});
	
    // share
	shareElms.forEach((share) => {
		
		share.addEventListener('click', async () => {
			
			const shareData = {
				title: document.title,
				text: '',
				url: window.location.href
			};
			
			// جلوگیری از کلیک پشت سر هم
			share.style.pointerEvents = 'none';
			
			try {
				
				// 📱 اگر مرورگر از Web Share پشتیبانی کند
				if (navigator.share && navigator.canShare?.(shareData) !== false) {
					
					await navigator.share(shareData);
					return;
				}
				
				// 💻 fallback اول: Clipboard API
				if (navigator.clipboard && window.isSecureContext) {
					
					await navigator.clipboard.writeText(shareData.url);
					showToast('لینک اشتراک‌گذاری کپی شد', 'success', 3000);
					return;
				}
				
				// 🔁 fallback نهایی (برای مرورگرهای قدیمی)
				const tempInput = document.createElement('input');
				tempInput.value = shareData.url;
				document.body.appendChild(tempInput);
				tempInput.select();
				document.execCommand('copy');
				document.body.removeChild(tempInput);
				
				showToast('لینک اشتراک‌گذاری کپی شد', 'success', 3000);
				
				} catch (err) {
				
				// اگر کاربر share را cancel کند خطا نده
				if (err.name !== 'AbortError') {
					console.error(err);
					showToast('امکان اشتراک‌گذاری وجود ندارد', 'error', 3000);
				}
				
				} finally {
				
				share.style.pointerEvents = 'auto';
			}
			
		});
		
	});
	
    // shareElms.forEach((share) => {
	// share.addEventListener('click', async () => {
	// window.location
	// if (document.body.with < 1024) {
	// try {
	// await navigator.share({
	// title: document.title.innerText,
	// text: "",
	// url: location.href
	// })
	// } catch (err) {
	// }
	// } else {
	// await navigator.clipboard.writeText(window.location.href);
	// showToast('لینک اشتراک گذاری کپی شد', 'error', 3000);
	
	// }
	// });
	// });
	
    // note
    const postLastNote = post.note?.content;
    if (postLastNote?.trim()) {
        postNote.value = post.note.content.trim();
        noteDeleteBtn.classList.remove('hidden');
	}
	
    let noteId = post.note?._id;
	
    postNote.addEventListener('click', async () => {
        if (!await isLogin()) {
            openLoginModal()
		}
	});
	
    postNote.addEventListener('blur', async (event) => {
        const noteText = event.target.value;
		
        post = (await getPostById(id)).data.post;
        noteId = post.note?._id
		
        if (noteId) {
            if (noteText.trim() !== "") {
                await editNote(noteId, noteText);
				}else {
                await deleteNote(noteId);
			}
			} else {
            if (noteText.trim() !== "") {
                await createNote(post._id, noteText);
			}
		}
		
        noteText !== "" ? noteDeleteBtn.classList.remove('hidden') : '';
	});
	
    postNote.addEventListener('keyup', () => {
        if (postNote.value.trim() !== '') {
            noteDeleteBtn.classList.remove('hidden');
			} else {
            noteDeleteBtn.classList.add('hidden');
		}
	})
	
    noteDeleteBtn.addEventListener('click', async () => {
        await deleteNote(noteId)
        postNote.value = '';
        noteDeleteBtn.classList.add('hidden');
	});
	
    mobileNoteBtn.addEventListener('click', async () => {
        if (!await isLogin()) {
            openLoginModal();
            return;
		}
		
        noteContainer.classList.remove('max-lg:hidden');
        noteContainer.scrollIntoView({behavior: "smooth"});
		
	});
	
    // bookmark
	// let isBookmarked = post?.bookmarked;
	
    if (isBookmarked) {
        bookmarkContainerLaptop.innerHTML = `
		<svg class="size-5">
		<use href="#bookmark-solid"></use>
		</svg>
        `;
        bookmarkContainerMobile.innerHTML = `
		<svg class="size-5">
		<use href="#bookmark-solid"></use>
		</svg>
        `;
		} else {
        bookmarkContainerLaptop.innerHTML = `
		<svg class="size-5">
		<use href="#bookmark"></use>
		</svg>
        `;
        bookmarkContainerMobile.innerHTML = `
		<svg class="size-5">
		<use href="#bookmark"></use>
		</svg>
        `;
	}
	
	bookmarkContainerLaptop.addEventListener('click', async () => {
		await bookmarkOperation(bookmarkContainerLaptop);
	});
	
	bookmarkContainerMobile.addEventListener('click', async () => {
		await bookmarkOperation(bookmarkContainerMobile);
	});
	
	const bookmarkOperation = async (container) => {
		
		if (!await isLogin()) {
			openLoginModal();
			return;
		}
		
		// جلوگیری از کلیک پشت سر هم
		container.style.pointerEvents = 'none';
		
		// ذخیره آیکن قبلی برای rollback
		const originalHTML = container.innerHTML;
		
		// نمایش لودر
		container.innerHTML = `
        <svg class="animate-spin h-5 w-5 text-red mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
		<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
		<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
		`;
		
		try {
			
			if (isBookmarked) {
				
				await handleBookmark(post._id, 'remove');
				
				container.innerHTML = `
                <svg class="size-5">
				<use href="#bookmark"></use>
                </svg>
				`;
				
				showToast('نشان حذف شد', 'error', 3000);
				isBookmarked = false;
				
				} else {
				
				await handleBookmark(post._id, 'add');
				
				container.innerHTML = `
                <svg class="size-5">
				<use href="#bookmark-solid"></use>
                </svg>
				`;
				
				showToast('نشان شد', 'success', 3000);
				isBookmarked = true;
			}
			
			} catch (error) {
			
			console.error(error);
			
			// بازگرداندن وضعیت قبلی در صورت خطا
			container.innerHTML = originalHTML;
			showToast('خطا در انجام عملیات', 'error', 3000);
			
			} finally {
			
			container.style.pointerEvents = 'auto';
		}
	};
	
	// انتخاب کانتینر بنر املاک
	const realEstateContainer = document.querySelector('#realestate-banner-container');
	
	// بررسی شرط: اگر آگهی‌دهنده املاک بود
	if (post.creator && (post.creator.realstate == 1 || post.creator.realstate == true)) {
		
		realEstateContainer.innerHTML = `
		<section class="post-page__section--padded mb-6">
		<div class="bg-gradient-to-r from-[#ff7575] to-[#be3737] rounded-xl shadow-lg overflow-hidden transition-all duration-300 hover:shadow-xl transform hover:scale-105">
        <a href="/pro.html?u=${post.creator._id}" class="block p-3">
		<div class="flex items-center justify-between">
		<div class="flex items-center gap-6">
		<div class="flex-shrink-0 relative">
		<div class="w-16 h-16 rounded-full overflow-hidden bg-white shadow-lg flex items-center justify-center transform hover:scale-105 transition-transform duration-300">
		<img 
		decoding="auto" 
		class="w-12 h-12 object-contain rounded-full" 
		src="/images/business_real_estate_agency.png" 
		alt="${post.creator.name}"
		>
		</div>
		</div>
		<div class="flex-1">
		<h3 class="text-xl font-bold text-white mb-2">${post.creator.name}</h3>
		<p class="text-sm text-[#fff565]">همهٔ آگهی‌های کسب وکار</p>
		</div>
		</div>
		<button class="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors duration-300">
		<svg class="size-5 rotate-90">
		<use href="#chevron-down-yello"></use>
		</svg>
		</button>
		
		</div>
        </a>
		
		</div>
		</section>
		
		
		
		
		`;
	}
	
    // Map
    map.innerHTML = `
	<div style="position:relative">
    <iframe
	class="w-full rounded"
	height="350"
	style="border:0; width: 100%;"
	loading="lazy"
	id="map-iframe"
	src="https://map.ir/iframe/lat/${post.map.x}/lng/${post.map.y}/z/15/p/مکان آگهی">
    </iframe>
	
    <a href="javascript:void(0);" 
	onclick="openNavigation(${post.map.x}, ${post.map.y})"
	style="
	position:absolute;
	top:0; left:0;
	width:100%; height:100%;
	background:transparent;
	cursor: pointer;
	display: block;
	text-decoration: none;
	">
    </a>
	</div>
    `;
	
    // backToAllPosts
    backToAllPosts.addEventListener('click', () => {
        history.back()
	});
	
    // phone number
    showPhoneLaptop.addEventListener('click', async () => {
        if (!await isLogin()) {
            openLoginModal();
            return;
		}
		
        postPhoneNumber.innerHTML = post.creator.phone;
		
        phoneContainerLaptop.classList.replace('max-h-0', 'max-h-34.5');
        showPhoneLaptop.setAttribute('disabled', 'true');
        showPhoneLaptop.classList.replace('cursor-pointer', 'cursor-not-allowed');
        showPhoneLaptop.classList.replace('bg-red', 'bg-[#404040]');
        showPhoneLaptop.classList.add('text-secondary');
        showPhoneLaptop.classList.add('text-secondary');
        showPhoneLaptop.classList.remove('hover:bg-red/90');
	});
	
    postPhoneNumberCopy.addEventListener('click', () => {
        navigator.clipboard.writeText(`${post.creator.phone}`);
        showToast('شماره تماس کپی شد.', 'success', 2000)
	});
	
    postNumberMobile.addEventListener('click', async () => {
		const originalBtnHtml = postNumberMobile.innerHTML;
		postNumberMobile.disabled = true;
		postNumberMobile.innerHTML = `
		<svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
		<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
		<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
		</svg>
		<span></span>
		`;
        if (!await isLogin()) {
            openLoginModal();
			postNumberMobile.disabled = false;
			postNumberMobile.innerHTML = originalBtnHtml;
            return;
		}
		
        const showNumberTemplate = `
		<div class="space-y-4 my-4 mt-10">
		
		<div class="flex items-center justify-between">
		<p class="text-secondary/80">شماره تماس: </p>
		<div class="flex items-center gap-x-3 text-sm text-secondary">
		<span>${post.creator.phone}</span>
		<a href="tel:${post.creator.phone}" title="تماس" class="text-green-600 hover:text-green-700 transition-colors">
		<svg class="w-6 h-6">
		<use href="#phone-icon"></use>
		</svg>
		</a>
		<svg id="postPhoneNumberCopyMobile" class="size-6 text-secondary hover:text-primary cursor-pointer">
		<use href="#copy"></use>
		</svg>
		</div>
		</div>
		
		
		
		
		</div>
		<div class="bg-[#f0faff] text-secondary text-xs p-2 rounded">
		<span>درخواست بیعانه، از نشانه‌های کلاهبرداری</span>
		<p  class="pt-2">برای هر نوع پرداخت (بیعانه یا کل مبلغ)، از «پرداخت امن» استفاده کنید.</p>
		</div>
		</div>
        `;
		
        Swal.fire({
            title: '',
            html: showNumberTemplate,
            showConfirmButton: false,
            showCloseButton: true,
            customClass: {
                popup: 'rounded-2xl !bg-[#ffffff] !py-2 !max-sm:max-w-80',
                title: '!text-primary',
                closeButton: '!text-secondary hover:!text-red'
			}
		});
		postNumberMobile.disabled = false;
		postNumberMobile.innerHTML = originalBtnHtml;
        const postPhoneNumberCopyMobile = document.querySelector('#postPhoneNumberCopyMobile');
        postPhoneNumberCopyMobile.addEventListener('click', () => {
            console.log(post.creator.phone)
            navigator.clipboard.writeText(`${post.creator.phone}`);
		});
		
	});
	
    // post photo
    if (post.pics.length === 0){
        postPhotosContainerLaptop.classList.add('hidden');
        postPhotosContainerMobile.classList.add('hidden');
	}
    // post.js
	
	// ... کدهای قبلی
    
    // کانتینر عکس‌های اصلی (جایی که عکس‌ها قرار می‌گیرند)
	//  const postPhotosContainerMain = document.querySelector('#post-photos-container-main');
    // کانتینر عکس‌های موبایل (اگر از PhotoSwipe برای موبایل هم استفاده می‌کنید)
	//   const postPhotosContainerSwiperMobile = document.querySelector('#post-photos-container-swiper-mobile');
	
    // ...
	
	post.pics.forEach((pic, index) => {
		// گرفتن رشته اصلی چه آبجکت باشد چه استرینگ
		const picString = typeof pic === 'string' ? pic : pic.path;
		
		// جلوگیری از خطا در صورت خالی بودن دیتای عکس
		if (!picString || typeof picString !== 'string') return;
		
		// جدا کردن مسیر، عرض و ارتفاع از رشته
		const [path, width, height] = picString.split(':');
		
		// ساختار PhotoSwipe
		const photoSwipeItem = `
		<div class="swiper-slide">
        <a href="${baseUrl}/${path}" data-pswp-width="${width || 1200}" data-pswp-height="${height || 1617}" target="_blank">
		<img src="${baseUrl}/${path}" class="w-full h-full object-cover" alt="post pic"/>
        </a>
		</div>
		`;
		
		// افزودن به کانتینر اصلی دسکتاپ
		postPhotosContainerMain.insertAdjacentHTML('beforeend', photoSwipeItem);
		
		// افزودن به کانتینر موبایل
		postPhotosContainerSwiperMobile.insertAdjacentHTML('beforeend', photoSwipeItem);
		
		// کانتینر بندانگشتی
		postPhotosContainerThumbs.insertAdjacentHTML('beforeend',
		`
		<div class="swiper-slide !h-17 cursor-pointer ${index === 0 ? 'swiper-slide-thumb-active' : ''}">
        <img src="${baseUrl}/${path}" class="w-full h-full object-cover rounded" alt="post pic"/>
		</div>
		`
		);
	});
	
	
	
	
	
    // ...
	
    swiperMain.update();
    swiperThumbs.update();
    swiperMobile.update();
	// post.js - اضافه کردن در انتهای فایل یا پس از تعریف و به‌روزرسانی Swiperها
	
    // **************** مقداردهی اولیه PhotoSwipe برای دسکتاپ ****************
    new PhotoSwipeLightbox({
        gallery: '.postPhotosContainerMain',	
        children: 'a', // سلکتور برای لینک‌هایی که PhotoSwipe باید آن‌ها را باز کند
        pswpModule: PhotoSwipe,
		tap: 'close',
		
        allowClickOn: (target) => {
            return !target.closest('.swiper-button-next') && !target.closest('.swiper-button-prev');
		}
	}).init();
	
    // **************** مقداردهی اولیه PhotoSwipe برای موبایل ****************
    new PhotoSwipeLightbox({
		gallery: '.postPhotosContainerSwiperMobile',
		children: 'a',
		pswpModule: PhotoSwipe,
		
		tap: 'close', // ۱. با یک لمس/کلیک بسته شود
		doubleTap: 'zoom', // ۲. زوم با دو لمس انجام شود (جداسازی وظایف)
		clickToCloseNonZoomable: true, // ۳. اطمینان از بسته‌شدن با کلیک روی پس‌زمینه
		
		allowClickOn: (target) => {
			return !target.closest('.swiper-button-next') && !target.closest('.swiper-button-prev');
		}
	}).init();
    
    // ... (بقیه کدهای post.js)
	
    // **************** مقداردهی اولیه PhotoSwipe ****************
    
    // برای کانتینر دسکتاپ (postPhotosContainerMain)
    
	
	
    // ... بقیه کدهای post.js
	
    swiperMain.update();
    swiperThumbs.update();
    swiperMobile.update();
	
	
    // add to recent
    const recentSeen = getFromLocalStorage('recent');
	
    if (recentSeen) {
        const isSeenBefore = recentSeen.find((recent) => recent === post._id);
        if (!isSeenBefore) {
            recentSeen.length === 10 ? recentSeen.shift() : '';
            saveToLocalStorage('recent', [...recentSeen, post._id]);
		}
		}else {
        saveToLocalStorage('recent', [post._id]);
	}
	
	//const chatBtn = document.getElementById("chatBtn");
	//const chatBtnDesktop = document.getElementById("chatBtnDesktop");
	
	//  if (chatBtn && post) {
	//     chatBtn.setAttribute("data-post-id", post._id);
	//     chatBtn.setAttribute("data-seller-id", post.creator._id);
	// chatBtnDesktop.setAttribute("data-post-id", post._id);
	//    chatBtnDesktop.setAttribute("data-seller-id", post.creator._id);
	// }
    
	
	chatBtn.setAttribute("data-post-id", post._id);
	chatBtn.setAttribute("data-seller-id", post.creator._id);
    chatBtnDesktop.setAttribute("data-post-id", post._id);
	chatBtnDesktop.setAttribute("data-seller-id", post.creator._id);
	
	
	chatBtnDesktop?.addEventListener('click', async (e) => {
		const postId = e.currentTarget.dataset.postId;
    	const sellerId = e.currentTarget.dataset.sellerId;
    	const postTitle = title.textContent.trim();
		const token = getToken();
		
		if (!await isLogin()) {
            openLoginModal();
			return;
		} 
		
		if (!postId || !sellerId) {
			showToast('اطلاعات آگهی یا فروشنده ناقص است', 'error', 3000);
			return;
		}
    	
    	// FIX: هدایت مستقیم به صفحه چت با پارامترهای آگهی و فروشنده
    	const url = new URL(window.location.origin + '/chat.html');
    	url.searchParams.set('post_id', postId); // برای ساخت گفتگو در اولین پیام
    	url.searchParams.set('seller_id', sellerId); // برای ساخت گفتگو در اولین پیام
    	url.searchParams.set('post_title', postTitle); // برای نمایش عنوان در هدر چت
    	window.location.href = url.toString();
	});
	
	
	chatBtn?.addEventListener('click', async (e) => {
    	const postId = e.currentTarget.dataset.postId;
    	const sellerId = e.currentTarget.dataset.sellerId;
    	const postTitle = title.textContent.trim(); // فرض می‌شود عنوان آگهی از المان title گرفته می‌شود
    	const token = getToken();
		if (!await isLogin()) {
            openLoginModal();
			return;
		} 
    	
		
    	if (!postId || !sellerId) {
			showToast('اطلاعات آگهی یا فروشنده ناقص است', 'error', 3000);
			return;
		}
    	
    	// FIX: هدایت مستقیم به صفحه چت با پارامترهای آگهی و فروشنده
    	const url = new URL(window.location.origin + '/chat.html');
    	url.searchParams.set('post_id', postId); // برای ساخت گفتگو در اولین پیام
    	url.searchParams.set('seller_id', sellerId); // برای ساخت گفتگو در اولین پیام
    	url.searchParams.set('post_title', postTitle); // برای نمایش عنوان در هدر چت
    	window.location.href = url.toString();
	});
	
	
	
	// post.js - تعریف تابع خارج از window.addEventListener('load')
	
	/**
		* دریافت لیست آگهی‌های مرتبط از بک‌اند
		* @param {string} currentPostId - شناسه آگهی جاری
		* @param {Array} tradeCriteria - آرایه trade از category_fields
		* @returns {Promise<Array>} لیست آگهی‌های مرتبط
	*/
	const fetchRelatedPosts = async (currentPostId, tradeCriteria) => {
		const token = getToken();
		const headers = {
			'Content-Type': 'application/json',
			// ارسال توکن برای احراز هویت در endpoint جدید
			...(token ? { 'Authorization': `Bearer ${token}` } : {})
		};
		
		try {
			// فرض می‌کنیم endpoint جدید برای دریافت آگهی‌های مرتبط به صورت POST تعریف شده است
			const response = await fetch(`${baseUrl}/posts/related/${currentPostId}`, {
				method: 'POST',
				headers: headers,
				body: JSON.stringify({ trade_criteria: tradeCriteria }) // ارسال معیارها
			});
			
			if (!response.ok) {
				// در صورت خطا، نمایش پیام و بازگرداندن آرایه خالی
				showToast('خطا در دریافت آگهی‌های مرتبط', 'error', 3000);
				return [];
			}
			
			const data = await response.json();
			return data.posts || []; // فرض می‌کنیم بک‌اند لیست آگهی‌ها را در 'posts' برمی‌گرداند
			} catch (error) {
			console.error("Failed to fetch related posts:", error);
			showToast('خطای شبکه در دریافت آگهی‌ها', 'error', 3000);
			return [];
		}
	};
	
	
	
	
	//const currentUserId = getLoggedInUserId();
	
	// --- منطق جدید: نمایش آگهی‌های مرتبط ---
	const relatedPostsContainer = document.querySelector('#related-posts-container');
	const relatedPostsList = document.querySelector('#related-posts-list');
	const noRelatedPostsEl = document.querySelector('#no-related-posts');
	const formatPrice = (price) => {
		// از متد toLocaleString برای نمایش قیمت استفاده می‌کنیم که متناسب با ساختار بک‌اند جدید شماست
		return price ? price.toLocaleString('fa-IR') + ' تومان ' : 'توافقی';
	};
	
	// ************** منطق جدید: پیاده‌سازی Load More **************
	
	const POSTS_PER_PAGE = 3; // تعداد آگهی‌های نمایش داده شده در هر بار لود
	let relatedPostsState = {}; // شیء برای نگهداری وضعیت هر گروه: { categoryId: { allPosts: [], currentPage: 1 } }
	// NEW HELPER FUNCTION: تابع تنظیم مجدد ارتفاع آکاردئون پس از Load More
	const adjustAccordionBodyHeight = (categoryId) => {
		const bodyId = `accordion-${categoryId}-body`;
		const body = document.getElementById(bodyId);
		
		// تنها در صورتی ارتفاع را تنظیم کن که آکاردئون باز باشد (دارای کلاس is-open)
		if (body && body.classList.contains('is-open')) {
			// برای تضمین محاسبات دقیق scrollHeight
			body.style.maxHeight = 'none'; 
			
			// محاسبه و تنظیم ارتفاع جدید بر اساس محتوای اضافه شده
			body.style.maxHeight = body.scrollHeight + "px";
		}
	};
	// تابع کمکی برای رندر یک مجموعه از پست‌ها
	// آی‌دی آگهی جاری (id) را به عنوان آرگومان سوم به تابع اضافه می‌کنیم
	const renderPostsChunk = (posts, categoryId, currentPostId) => {
    const parentElement = document.querySelector(`#posts-grid-${categoryId}`);
    if (!parentElement) return;
    
    const postHtml = posts.map(p => {
        const isNotViewed = p.isViewed === 0;
        
        // افزودن شناسه پست به کارت برای دسترسی راحت‌تر در جاوااسکریپت
        const cardClasses = isNotViewed 
            ? 'ad-card  p-1 mutual-card-new' 
            : 'ad-card';
        const cardClassesInter = isNotViewed 
            ? 'bg-red-50  rounded-lg p-1 mutual-card-new' 
            : '';
        
        const imageUrl = p.thumbnailUrl;
        const imageHtml = imageUrl && imageUrl !== 'default.jpg' 
        ? `<img class="size-full" src="${baseUrl}/${imageUrl}" alt="${p.title}">`
        : `<div class="w-full h-full flex items-center justify-center bg-stone-900/40"><img src="/images/no-camera.png" alt="بدون عکس"></div>`;
        
        return `
        <div class="${cardClasses}" id="mutual-card-${p._id}">
        <article>
        <a target="_blank" href="post.html?id=${p._id}&from_mutual=${currentPostId}" 
           class="content mutual-post-link ${cardClassesInter}" 
           data-post-id="${p._id}" 
           data-category-id="${categoryId}" id="mutual-card-inter-${p._id}">
        <div class="info">
        <h3 class="title text-base">${p.title}</h3>
        <div class="card-footer">
        <div class="details">
        <p>${p.dynamicFields?.[0]?.data || ''}</p>
        <p class="text-sm" style="padding-bottom: 0px;">
        ${p.price === 0 ? 'توافقی' : p.price.toLocaleString() + ' تومان '}
        </p>
        </div>
        <div class="time-location">
        <span class="red-text">${calculateRelativeTime(p.createdAt)}</span>
        <span>در ${p.city.name}, ${p.neighborhood?.name}</span>
        </div>
        </div>
        </div>
        <div class="image relative"> 
        ${p.pics.length ? `<img class="size-full " src="${baseUrl}/${p.pics[0]}" alt="">` : imageHtml}
        </div>
        </a>
        </article>
        </div>
        `;
    }).join('');
    
    parentElement.insertAdjacentHTML("beforeend", postHtml);
    
    // فعال کردن شنونده کلیک روی لینک‌های تولید شده جدید
    bindMutualLinksClick();
};
const bindMutualLinksClick = () => {
	
    document.querySelectorAll('.mutual-post-link').forEach(link => {
        // برای جلوگیری از بایند شدن چندباره رویداد
        if (link.dataset.bound) return;
        link.dataset.bound = "true";

        link.addEventListener('click', function(e) {
            const postId = this.dataset.postId;
            const categoryId = this.dataset.categoryId;
            
            // ۱. پیدا کردن کارت و تغییر استایل دکوراسیون قرمز به عادی
            const card = document.getElementById(`mutual-card-inter-${postId}`);
            if (card && card.classList.contains('mutual-card-new')) {
                card.className = 'content mutual-post-link '; // حذف کلاس‌های قرمز
                
                // ۲. پیدا کردن بج تعداد جدید در هدر آکاردئون مربوطه و کم کردن تعداد آن
                const header = document.getElementById(`accordion-${categoryId}-header`);
                if (header) {
                    const badge = header.querySelector('.bg-red');
                    if (badge) {
                        let count = parseInt(badge.textContent.trim());
                        count = isNaN(count) ? 0 : count - 1;
                        
                        if (count > 0) {
                            badge.innerHTML = `${count} جدید`;
                        } else {
                            badge.remove(); // اگر صفر شد کلا نشان قرمز حذف شود
                        }
                    }
                }
            }
        });
    });
};	
	// تابع مدیریت Load More
	const handleLoadMore = (e) => {
		const button = e.currentTarget;
		const categoryId = button.dataset.categoryId;
		const groupState = relatedPostsState[categoryId];
		
		if (!groupState) return;
		
		groupState.currentPage++;
		const start = (groupState.currentPage - 1) * POSTS_PER_PAGE;
		const end = groupState.currentPage * POSTS_PER_PAGE;
		
		// slice کردن پست‌های بعدی
		const postsToRender = groupState.allPosts.slice(start, end);
		
		// رندر پست‌ها
		renderPostsChunk(postsToRender, categoryId, id);
		adjustAccordionBodyHeight(categoryId);
		// به‌روزرسانی متن دکمه یا مخفی کردن آن
		const totalPosts = groupState.allPosts.length;
		const postsLoaded = groupState.currentPage * POSTS_PER_PAGE;
		const postsRemaining = totalPosts - postsLoaded;
		
		if (postsLoaded >= totalPosts) {
			button.classList.add('hidden');
			} else {
			// button.innerHTML = `مشاهده آگهی‌های بیشتر (${postsRemaining} مورد باقی مانده)`;
			button.innerHTML = `مشاهده آگهی های بیشتر`;
		}
	};
	
	// تابع باز و بسته کردن (Toggle) آکاردئون
	const toggleAccordion = (header) => {
		const bodyId = header.getAttribute('data-target');
		const body = document.getElementById(bodyId);
		const icon = header.querySelector('.accordion-icon');
		
		// بستن همه آکاردئون‌های دیگر
		document.querySelectorAll('.accordion-header').forEach(otherHeader => {
			if (otherHeader !== header) {
				const otherBody = document.getElementById(otherHeader.getAttribute('data-target'));
				const otherIcon = otherHeader.querySelector('.accordion-icon');
				
				if (otherBody.classList.contains('is-open')) {
					otherBody.style.maxHeight = 0;
					otherBody.classList.remove('is-open');
					otherIcon.classList.remove('rotate-180');
				}
			}
		});
		
		// باز یا بسته کردن آکاردئون فعلی
		if (body.classList.contains('is-open')) {
			// بستن
			body.style.maxHeight = 0;
			body.classList.remove('is-open');
			icon.classList.remove('rotate-180');
			} else {
			// باز کردن: ارتفاع را بر اساس محتوا تنظیم کن
			body.style.maxHeight = body.scrollHeight + "px"; 
			body.classList.add('is-open');
			icon.classList.add('rotate-180');
		}
	};
	
	try {
		if (post.status === 'published' && currentUserId && currentUserId === post.creator._id) {
			
			const tradeCriteria = post.tradeData;    
			
			if (tradeCriteria && Array.isArray(tradeCriteria) && tradeCriteria.length > 0) {
				
				relatedPostsContainer.classList.remove('hidden');
				
				const relatedPostsGroups = await fetchRelatedPosts(id, tradeCriteria);    
				
				// 4. رندر کردن آگهی‌ها
				if (relatedPostsGroups && relatedPostsGroups.length > 0) {
					
					relatedPostsList.className = 'space-y-2'; 
					let allPostsHtml = '';
					relatedPostsState = {}; // ریست کردن وضعیت
					
					relatedPostsGroups.forEach((group, index) => {
						const categoryId = group._id;
						const groupId = `accordion-${categoryId}`;
						
						// ذخیره وضعیت گروه در State
						relatedPostsState[categoryId] = {
							allPosts: group.posts,
							currentPage: 1
						};
						
						const totalPosts = group.posts.length;
						const hasMore = totalPosts > POSTS_PER_PAGE;
						const postsRemaining = totalPosts - POSTS_PER_PAGE;
						
						// محاسبه تعداد آگهی‌هایی که هنوز بازدید نشده‌اند (isViewed === 0)
						const unviewedCount = group.posts.filter(p => p.isViewed === 0).length;
						
						// ******* ساختار آکاردئون *******
						
						// 1. هدر آکاردئون (با استایل جذاب)
						allPostsHtml += `
						<div id="${groupId}-header" class="bg-card p-2 rounded-lg border-r-4 border-red/60 shadow-sm cursor-pointer transition duration-300 hover:bg-card/70 accordion-header" data-target="${groupId}-body">
                        <div class="flex justify-between items-center">
						<h3 class="text-secondary text-sm flex items-center gap-2">
						<span class="text-red">
						<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7L4 7M10 17L10 11M14 17L14 11M4 7V17a2 2 0 002 2h12a2 2 0 002-2V7M4 7L10 3L14 3L20 7"></path>
						</svg>
						</span>
						<span>معاوضه در دسته: ${group.title}</span> 
						<span class="text-secondary/70 text-sm font-normal" style='display:none;'>(${totalPosts} آگهی)</span>
						</h3>
						
						<div class="flex items-center gap-2">
						${unviewedCount > 0 ? `
						<span class="bg-red text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-sm animate-pulse">
						${unviewedCount} جدید
						</span>
						` : ''}
						<svg class="w-6 h-6 text-red transform transition-transform duration-300 accordion-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
						</svg>
						</div>
                        </div>
						</div>
						<div id="${groupId}-body" class="accordion-body overflow-hidden transition-all duration-500 max-h-0">
                        <div class="bg-bgGray">
						<div id="posts-grid-${categoryId}" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-1 pt-2">
						</div>
						
						${hasMore ? `
						<button id="load-more-${categoryId}" data-category-id="${categoryId}" class="w-full text-center text-red text-sm py-2 mt-2 border border-red rounded-lg transition duration-300 hover:bg-red/10 load-more-btn">
						مشاهده آگهی های بیشتر
						</button>
						` : ''}
                        </div>
						</div>
						`;
					});
					
					relatedPostsList.innerHTML = allPostsHtml;
					
					// ******* اجرای منطق جاوااسکریپت *******
					
					// 1. اضافه کردن پست‌های اولیه (Chunk) به Gridها
					relatedPostsGroups.forEach(group => {
						const categoryId = group._id;
						const initialPosts = relatedPostsState[categoryId].allPosts.slice(0, POSTS_PER_PAGE);
						renderPostsChunk(initialPosts, categoryId, id);
					});
					
					// 2. اضافه کردن شنونده کلیک به هدرها (آکاردئون)
					document.querySelectorAll('.accordion-header').forEach(header => {
						header.addEventListener('click', () => toggleAccordion(header));
					});
					
					// 3. اضافه کردن شنونده کلیک به دکمه‌های Load More
					document.querySelectorAll('.load-more-btn').forEach(button => {
						button.addEventListener('click', handleLoadMore);
					});
					
					} else {
					relatedPostsList.className = 'flex items-center justify-center mt-20';
					noRelatedPostsEl.classList.remove('hidden');
					relatedPostsList.innerHTML = ''; 
				}
			}
		}
		} catch (e) {
		console.error("Global error in related posts logic:", e);
	}
	
	
});
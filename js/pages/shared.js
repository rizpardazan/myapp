import {getSocials} from "../utils/socials.js";
import {
    deleteUrlSearchParam,
    getFromLocalStorage,
    getUrlSearchParam,
    setUrlSearchParam,
} from "../utils/utils.js";
import {getCategories, showSubCategoriesInMenu} from "../utils/categories.js";
import {getMe, isLogin} from "../utils/auth.js";
import {openLoginModal} from "../utils/login.js";
import {filterPosts} from "/js/pages/main.js";
const body = document.body;
// menu categories
const categoriesMenu = document.querySelector('#categories-menu');
const categoriesDropdownMenu = document.querySelector('#categories-dropdown-menu');
const categoryMenuContainer = document.querySelector('#category-menu-container');
const subCategoryMenuContainer = document.querySelector('#subcategory-menu-container');
const categoryMenuBtn = document.querySelector('#category-menu-btn');
const categoriesMenuBackToAllPosts = document.querySelector('#categories-menu-back-to-all-posts');
const categoryMenuOverlay = document.querySelector('#category-menu-overlay');
const mobileNavbarMyDivarBtn = document.querySelector('#mobile-navbar-myNisak');
const mobileMyDivar = document.querySelector('#mobile-myNisak');
const myNisakProfileBackBtn = document.querySelector('#myNisakProfileBackBtn');
const mobileSearchModal = document.querySelector('#mobile-search-modal');

const mobileBottomNavbarBookmarks = document.querySelector('#mobileBottomNavbarBookmarks');

window.addEventListener('load', async () => {
    // showSocialAccounts();
    globalSearchHandler();
    showCityNameInNavbar();
	
    // my Divar Menu
    await showDivarMenu();
	
    //------------------------------
    // menu categories
	
    const categories = await getCategories();
	
    // show category menu modal
    categoryMenuBtn?.addEventListener('click', () => {
        categoriesDropdownMenu?.classList.toggle('hidden');
        categoryMenuOverlay?.classList.toggle('hidden');
	});
	
    // hide categories menu modal
    categoryMenuOverlay?.addEventListener('click', () => {
        categoriesDropdownMenu?.classList.toggle('hidden');
        categoryMenuOverlay?.classList.toggle('hidden');
	});
	
    // show main categories
    categories.forEach((category, index) => {
        categoryMenuContainer?.insertAdjacentHTML("beforeend",
		`
		<li class="category-item flex items-center justify-between ${index === 0 ? 'bg-secondary/5 text-primary/80' : ''}" data-id="${category._id}">
		<span class="text-xs">${category.title}</span>
		<svg class="size-4 rotate-90">
		<use href="#chevron-down"></use>
		</svg>
		</li>
		`
        );
	});
	
    // show sub categories
    const categoryItems = document.querySelectorAll('.category-item');
    if (categoryItems.length) {
        categoryItems?.forEach((categoryItem) => {
            categoryItem.addEventListener('mouseenter', (event) => {
                const target = event.target;
                const id = event.target.dataset.id;
				
                categoryItems.forEach(item => item.classList.remove('bg-secondary/5', 'text-primary/80'));
                target.classList.add('bg-secondary/5', 'text-primary/80');
				
                showSubCategoriesInMenu(id, categories, subCategoryMenuContainer);
			});
		});
        showSubCategoriesInMenu(categories[0]._id, categories, subCategoryMenuContainer);
	}
	
    // go to selected category
    categoriesDropdownMenu?.addEventListener('click', (event) => {
        const subCategoryItem = event.target.closest('.subCategory-item');
        if (!subCategoryItem) return;
		
        const id = subCategoryItem.dataset.id;
		
        setUrlSearchParam('category', id);
	});
	
    
	
	
	
	
});

// const showSocialAccounts = async () => {
//     const SocialResponse = await getSocials();
//
//     const socialContainer = document.querySelector('#socials-container');
//
//     SocialResponse.data.socials.forEach((social) => {
//         socialContainer?.insertAdjacentHTML("beforeend",
//             `
//                 <a href="${social.link}">
//                     <img src="${baseUrl}/${social.icon.path}" class="size-5" alt="${social.name}">
//                 </a>
//             `
//         )
//     })
// }

const globalSearchHandler = () => {
    const globalSearchLaptopInput = document.querySelector('#global-search-laptop-input');
    const laptopSearchModal = document.querySelector('#laptop-search-modal');
    const globalSearchIcon = document.querySelector('#global-search-icon');
    const globalSearchXIcon = document.querySelector('#global-search-x-icon');
    const globalSearchIconMob = document.querySelector('#global-search-icon-mob');
    const globalSearchXIconMob = document.querySelector('#global-search-x-icon-mob');
    const mostSearched = document.querySelectorAll('.most-searched');
    const mobileSearchInput = document.querySelector('#mobile-search-input');
    const mobileSearchXIcon = document.querySelector('#mobile-search-input-full');
    const mobilSearchIcon = document.querySelector('#mobile-search-input-empty');
    const mobileSearchTop = document.querySelector('#mobile-search-top');
    const searchOverlay = document.querySelector('#search-modal-overlay');
    const mostSearchedItems = ["آپارتمان", "حیاط", "پیش فروش", "زمین ویلایی", "مغازه"];
	const mobileSearchForm = document.getElementById('mobile-search-form');

    let globalSearchValue = getUrlSearchParam('search');
	
    globalSearchLaptopInput?.addEventListener('keyup', (event) => {
        if (event.keyCode === 13 && event.target.value.trim()) {
            setUrlSearchParam("search", event.target.value.trim(),false);
			
			laptopSearchModal.classList.add('hidden');
			searchOverlay.classList.add('hidden');
			filterPosts();
		}
		
        if (event.target.value.trim() !== "") {
            globalSearchXIcon.classList.remove('hidden');
            globalSearchIcon.classList.add('hidden');
			} else {
            globalSearchXIcon.classList.add('hidden');
            globalSearchIcon.classList.remove('hidden');
		}
	});
	
mobileSearchForm?.addEventListener('submit', (e) => {
    e.preventDefault(); // جلوگیری از رفرش شدن صفحه (بسیار مهم)
    
    const value = mobileSearchInput.value.trim();
    if (value) {
	globalSearchValue=value;
        setUrlSearchParam("search", value, false);
        mobileSearchModal.classList.add('hidden');
         mobileSearchTop.innerHTML = globalSearchValue;
        mobileSearchInput.value = globalSearchValue;
        // بستن کیبورد در موبایل
        mobileSearchInput.blur();
        globalSearchXIconMob.classList.remove('hidden');
        globalSearchIconMob.classList.add('hidden');
        filterPosts();
    }
});

// ۲. مدیریت آیکون‌ها و تایپ (KeyUp)
mobileSearchInput?.addEventListener('input', (e) => {
    const value = e.target.value.trim();
    
    if (value !== "") {
        mobileSearchXIcon.classList.remove('hidden');
        mobilSearchIcon.classList.add('hidden');
    } else {
        mobileSearchXIcon.classList.add('hidden');
        mobilSearchIcon.classList.remove('hidden');
    }
});
	
    if (globalSearchValue) {
        globalSearchLaptopInput.value = globalSearchValue;
        globalSearchXIcon.classList.remove('hidden');
        globalSearchIcon.classList.add('hidden');
        globalSearchXIconMob.classList.remove('hidden');
        globalSearchIconMob.classList.add('hidden');
		
        mobileSearchTop.innerHTML = globalSearchValue;
        mobileSearchInput.value = globalSearchValue;
        mobileSearchXIcon.classList.remove('hidden');
        mobilSearchIcon.classList.add('hidden');
	}
	
    globalSearchXIcon?.addEventListener('click', () => {
        globalSearchLaptopInput.value = "";
        globalSearchXIcon.classList.add('hidden');
        globalSearchIcon.classList.remove('hidden');
        laptopSearchModal.classList.add('hidden');
		searchOverlay.classList.add('hidden');
        globalSearchValue ? deleteUrlSearchParam('search', false) : "";
		
		//  laptopSearchModal.classList.remove('hidden');
		//  searchOverlay.classList.remove('hidden');
		//  globalSearchLaptopInput?.classList.remove('bg-bgGray', 'shadow-one');
		filterPosts();
		body.style.overflowY = '';
	});
	
    mobileSearchXIcon?.addEventListener('click', () => {
        mobileSearchInput.value = "";
        mobileSearchXIcon.classList.add('hidden');
        mobilSearchIcon.classList.remove('hidden');
		
        globalSearchValue ? deleteUrlSearchParam('search',false) : "";
		body.style.overflowY = '';
	});
	globalSearchXIconMob?.addEventListener('click', (e) => {
    e.stopPropagation(); // جلوگیری از انتشار کلیک به لایه‌های بالاتر
    
    mobileSearchInput.value = "";
    mobileSearchInput.blur(); 
    
    globalSearchValue = '';
    deleteUrlSearchParam('search', false);
    
    globalSearchXIconMob.classList.add('hidden');
    globalSearchIconMob.classList.remove('hidden');
    
    // حالا این خط باید درست عمل کند
    mobileSearchModal.classList.add('hidden');
    
    mobileSearchTop.innerHTML = 'جستجو در همه اگهی ها';
	body.style.overflowY = '';
    filterPosts();
});
	
    globalSearchLaptopInput?.addEventListener('click', () => {
        laptopSearchModal.classList.remove('hidden');
        searchOverlay.classList.remove('hidden');
        globalSearchLaptopInput?.classList.add('bg-bgGray', 'shadow-one');
	});
	
    searchOverlay?.addEventListener('click', (e) => {
        if (!e.target.closest('.search-input')) {
            laptopSearchModal.classList.add('hidden');
            searchOverlay.classList.add('hidden');
            globalSearchLaptopInput?.classList.remove('bg-bgGray', 'shadow-one');
		}
	});
	
    mostSearched?.forEach((elm) => {
        mostSearchedItems.forEach((item) => {
            elm.insertAdjacentHTML('beforeend',
			`
			<li class="most-searched-item h-7 flex items-center text-secondary cursor-pointer text-sm border border-secondary/50 px-3 py-1 rounded-full">
			${item}
			</li>
            `
            );
		})
	});
	
    const mostSearchedElms = document.querySelectorAll('.most-searched-item');
	
    mostSearchedElms?.forEach((elm) => {
        elm.addEventListener('click', (e) => {
            setUrlSearchParam('search', e.currentTarget.innerText,false);
			globalSearchValue=e.currentTarget.innerText;
			globalSearchXIconMob.classList.remove('hidden');
			globalSearchIconMob.classList.add('hidden');
			mobileSearchModal.classList.add('hidden');
			laptopSearchModal.classList.add('hidden');
			searchOverlay.classList.add('hidden');
			mobileSearchTop.innerHTML = globalSearchValue;
			globalSearchLaptopInput.value = globalSearchValue;
			globalSearchXIcon.classList.remove('hidden');
            globalSearchIcon.classList.add('hidden');
			filterPosts();
			
		});
	})
}

const showCityNameInNavbar = () => {
    const cityNameNavbar = document.querySelectorAll('.cityNameNavbar');
    const cities = getFromLocalStorage('cities');
	
    if (cityNameNavbar) {
        cityNameNavbar.forEach((elm) => {
            elm.innerHTML = cities.length === 1 ? cities[0].name : `${cities.length} شهر `;
		});
	}
	
}

const showDivarMenu = async () => {
    const loginBtn = document.querySelector('#login-btn');
    const logoutBtn = document.querySelector('#logoutBtn');
    const userInfo = document.querySelector('#userInfo');
    const userProfile = document.querySelector('#userProfile');
    const phoneNumberNavbar = document.querySelector('#phoneNumberNavbar');
    const verify = document.querySelector('#verify');
    const loginBtnMobile = document.querySelector('#loginBtnMobile');
    const userInfoMobile = document.querySelector('#userInfoMobile');
    const phoneNumberMydivarMobile = document.querySelector('#phoneNumberMydivarMobile');
    const verifyMobile = document.querySelector('#verifyMobile');
    const logoutBtnMobile = document.querySelector('#logoutBtnMobile');
	
    if (await isLogin()) {
        const user = await getMe();
        loginBtn?.classList.add('hidden');
        logoutBtn?.classList.remove('hidden');
        userInfo?.classList.remove('hidden', 'cursor-pointer');
        userProfile?.classList.remove('hidden', 'cursor-pointer');
        verify?.classList.remove('hidden');
        phoneNumberNavbar && (phoneNumberNavbar.innerHTML = `تلفن ${user.phone}`);
		
        // mobile my divar
        loginBtnMobile?.classList.add('hidden');
        logoutBtnMobile?.classList.remove('hidden');
        userInfoMobile?.classList.remove('hidden', 'cursor-pointer');
        verifyMobile?.classList.remove('hidden');
        phoneNumberMydivarMobile && (phoneNumberMydivarMobile.innerHTML = `تلفن ${user.phone}`);
		} else {
        loginBtn?.classList.remove('hidden');
        logoutBtn?.classList.add('hidden');
        userInfo?.classList.add('hidden');
        userProfile?.classList.add('hidden');
        verify?.classList.add('hidden');
		
        // my divar mobile
        loginBtnMobile?.classList.remove('hidden');
        logoutBtnMobile?.classList.add('hidden');
        userInfoMobile?.classList.add('hidden');
        verifyMobile?.classList.add('hidden');
	}
	userProfile?.addEventListener('click', async () => {
        if (!await isLogin()) {
            openLoginModal();
            userProfile.classList.replace('text-red', 'text-secondary')
            return;
		}
		
        location.href = 'my-nisak/profile-edit.html';
	});
    document.addEventListener('click', async (event) => {
        const item = event.target.closest('.my-nisak-item');
        if (!item) return;
		
        if (!await isLogin()) {
            openLoginModal();
            return;
		}
		
        location.href = `/my-nisak/${item.dataset.page}.html`;
	});
	
}
// mobileBottomNavbarBookmarks Btn
document.addEventListener('click', async (event) => {
	const BookmarksBtn = event.target.closest('.mobileBottomNavbarBookmarks');;
	if (!BookmarksBtn) return;
	
	// ۱. ذخیره محتوای اصلی دکمه برای بازگشت به حالت اول
	const originalContent = BookmarksBtn.innerHTML;
	
	// ۲. نمایش لودر (می‌توانید از کلاس‌های Tailwind یا یک SVG ساده استفاده کنید)
	BookmarksBtn.innerHTML = `
	<svg class="animate-spin h-5 w-5 text-red mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
	<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
	<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
	</svg>
	`;
	BookmarksBtn.style.pointerEvents = 'none'; // غیرفعال کردن کلیک مجدد
	
	try {
		if (!await isLogin()) {
			openLoginModal();
			// چون مدال باز شده و صفحه عوض نشده، دکمه را به حالت اول برمی‌گردانیم
			BookmarksBtn.innerHTML = originalContent;
			BookmarksBtn.style.pointerEvents = 'auto';
			} else {
			location.href = '/my-nisak/bookmarks.html';
			
			// در صورتی که به هر دلیلی (مثل کندی شبکه) صفحه لود نشد، 
			// بعد از چند ثانیه دکمه را به حالت اول برمی‌گردانیم
			setTimeout(() => {
				BookmarksBtn.innerHTML = originalContent;
				BookmarksBtn.style.pointerEvents = 'auto';
			}, 5000); 
		}
		} catch (error) {
		// در صورت بروز هرگونه خطای غیرمنتظره در کد
		BookmarksBtn.innerHTML = originalContent;
		BookmarksBtn.style.pointerEvents = 'auto';
	}
});
// back to all posts
categoriesMenuBackToAllPosts?.addEventListener('click', () => {
	location.href = '/main.html'
});

// new post Btn
document.addEventListener('click', async (event) => {
	const newPostBtn = event.target.closest('.newPostBtn');
	if (!newPostBtn) return;
	
	// ۱. ذخیره محتوای اصلی دکمه برای بازگشت به حالت اول
	const originalContent = newPostBtn.innerHTML;
	
	// ۲. نمایش لودر (می‌توانید از کلاس‌های Tailwind یا یک SVG ساده استفاده کنید)
	newPostBtn.innerHTML = `
	<svg class="animate-spin h-5 w-5 text-red mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
	<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
	<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
	</svg>
	`;
	newPostBtn.style.pointerEvents = 'none'; // غیرفعال کردن کلیک مجدد
	
	try {
		if (!await isLogin()) {
			openLoginModal();
			// چون مدال باز شده و صفحه عوض نشده، دکمه را به حالت اول برمی‌گردانیم
			newPostBtn.innerHTML = originalContent;
			newPostBtn.style.pointerEvents = 'auto';
			} else {
			location.href = '/new-post.html';
			
			// در صورتی که به هر دلیلی (مثل کندی شبکه) صفحه لود نشد، 
			// بعد از چند ثانیه دکمه را به حالت اول برمی‌گردانیم
			setTimeout(() => {
				newPostBtn.innerHTML = originalContent;
				newPostBtn.style.pointerEvents = 'auto';
			}, 5000); 
		}
		} catch (error) {
		// در صورت بروز هرگونه خطای غیرمنتظره در کد
		newPostBtn.innerHTML = originalContent;
		newPostBtn.style.pointerEvents = 'auto';
	}
});    

document.addEventListener('click', async (event) => {
	const myNisakProfileBack = event.target.closest('.myNisakProfileBackBtn');
	if (!myNisakProfileBack) return;
	mobileMyDivar.classList.add('hidden');
	mobileMyDivar.style.display = 'none';
	
});    



document.addEventListener('click', async (event) => {
	const chatareaBtn = event.target.closest('.chatareaBtn');
	if (!chatareaBtn) return;
	
	// ۱. ذخیره محتوای اصلی (متن یا آیکون) دکمه
	const originalContent = chatareaBtn.innerHTML;
	
	// ۲. نمایش لودر داخل دکمه
	chatareaBtn.innerHTML = `
	<svg class="animate-spin h-5 w-5 text-red mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
	<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
	<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
	</svg>
	`;
	chatareaBtn.style.pointerEvents = 'none'; // جلوگیری از کلیک دوباره
	
	try {
		if (!await isLogin()) {
			openLoginModal();
			// بازگشت به حالت اول چون انتقال به صفحه بعد کنسل شد
			chatareaBtn.innerHTML = originalContent;
			chatareaBtn.style.pointerEvents = 'auto';
			} else {
			// هدایت به صفحه چت
			location.href = '/chat.html';
			
			// احتیاط: اگر اینترنت ضعیف بود و صفحه لود نشد، بعد از ۵ ثانیه دکمه را برگردان
			setTimeout(() => {
				chatareaBtn.innerHTML = originalContent;
				chatareaBtn.style.pointerEvents = 'auto';
			}, 5000);
		}
		} catch (error) {
		// در صورت بروز خطا در تابع isLogin یا هر بخش دیگر
		console.error("Error:", error);
		chatareaBtn.innerHTML = originalContent;
		chatareaBtn.style.pointerEvents = 'auto';
	}
});
// mobile bottom navbar bookmarks btn
document.addEventListener('DOMContentLoaded', () => {
	
	if(mobileNavbarMyDivarBtn){
		mobileNavbarMyDivarBtn.addEventListener('click', async () => {
			document.addEventListener('click', async (event) => {
				// 1️⃣ اگر منو باز است، ببند و خارج شو
				const mobileNavbarMyDivarBtn = event.target.closest('.mobile-navbar-myNisak');
				const isVisible = window.getComputedStyle(mobileMyDivar).display !== 'none';
				
				if (isVisible) {
					mobileMyDivar.classList.add('hidden');
					mobileMyDivar.style.display = 'none';
					return;
					}else{
					
					
					// 2️⃣ منو بسته است → ادامه بده
					const originalContent = mobileNavbarMyDivarBtn.innerHTML;
					
					mobileNavbarMyDivarBtn.innerHTML = `
					<svg class="animate-spin h-5 w-5 text-red mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
					<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
					<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
					</svg>
					`;
					mobileNavbarMyDivarBtn.style.pointerEvents = 'none';
					
					try {
						const loggedIn = await isLogin();
						
						if (!loggedIn) {
							openLoginModal();
							} else {
							// فقط اینجا باز شود
							mobileMyDivar.classList.remove('hidden');
							mobileMyDivar.style.display = 'block';
						}
						} catch (error) {
						
						} finally {
						mobileNavbarMyDivarBtn.innerHTML = originalContent;
						mobileNavbarMyDivarBtn.style.pointerEvents = 'auto';
					}
				}
			});
		});
	}
});


export {
    showCityNameInNavbar,
    showDivarMenu
}

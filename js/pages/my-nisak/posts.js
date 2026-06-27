import {getUserPosts} from "../../utils/posts.js";
import {baseUrl, calculateRelativeTime, getToken, showToast,numberToPersianWords} from "../../utils/utils.js";
import {getMe, isLogin} from "../../utils/auth.js";


const postSearchInput = document.querySelector('#postSearchInput');
const clearSearchBtn = document.querySelector('#clearSearchBtn'); // اضافه شد
function normalizePersianText(str) {
    if (!str) return '';
    
    return str
        // تبدیل اعداد عربی به انگلیسی
        .replace(/[\u0660-\u0669]/g, (d) => d.charCodeAt(0) - 1632)
        // تبدیل اعداد فارسی به انگلیسی
        .replace(/[\u06f0-\u06f9]/g, (d) => d.charCodeAt(0) - 1776)
        // تبدیل «ي» عربی به «ی» فارسی
        .replace(/ي/g, 'ی')
        // تبدیل «ك» عربی به «ک» فارسی
        .replace(/ك/g, 'ک');
}
let activeSort = 'all';
let searchQuery = '';
window.addEventListener('load', async () => {
	let searchTimer = null;

postSearchInput?.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    
    const value = e.target.value;
    
    // نمایش یا پنهان کردن دکمه ضربدر بر اساس وجود متن
    if (value.trim().length > 0) {
        clearSearchBtn?.classList.remove('hidden');
    } else {
        clearSearchBtn?.classList.add('hidden');
    }

    searchTimer = setTimeout(() => {
        // 🌟 نرمال‌سازی متن ورودی برای حل مشکل کیبورد فارسی/عربی
        searchQuery = normalizePersianText(value);
        
        applyFiltersAndRender();
    }, 200);
});
clearSearchBtn?.addEventListener('click', () => {
        postSearchInput.value = ''; // خالی کردن فیلد
        searchQuery = ''; // خالی کردن متغیر جستجو
        clearSearchBtn.classList.add('hidden'); // پنهان کردن خود دکمه ضربدر
        postSearchInput.focus(); // فوکوس مجدد روی فیلد
        applyFiltersAndRender(); // بروزرسانی مجدد لیست آگهی‌ها
    });
	 // --- 1. افزودن HTML مودال به صفحه ---
    const modalHTML = `
        <div id="deleteConfirmModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 transition-opacity opacity-0 pointer-events-none">
            <div class="bg-white rounded-lg shadow-xl p-6 w-11/12 max-w-sm transform scale-95 transition-transform">
                <h3 class="text-lg font-bold text-gray-900">حذف آگهی</h3>
                <p class="mt-2 text-sm text-gray-600">آیا از حذف این آگهی مطمئن هستید؟ این عمل غیرقابل بازگشت است.</p>
                <div class="mt-6 flex justify-end gap-x-4">
                    <button id="cancelDeleteBtn" class="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">انصراف</button>
                    <button id="confirmDeleteBtn" class="px-4 py-2 w-32 flex justify-center items-center bg-red-600 text-white rounded-md hover:bg-red-700">تایید و حذف</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    // --- پایان بخش افزودن مودال ---
    const loader = document.querySelector('#loader');
    const postSortBtns = document.querySelectorAll('.postSort');
    const myPostsContainer = document.querySelector('#myPostsContainer');

const applyFiltersAndRender = () => {
  let shownPosts = posts;

  // فیلتر تب وضعیت
  if (activeSort !== 'all') {
    shownPosts = shownPosts.filter(p => p.status === activeSort);
  }

  // فیلتر جستجوی عنوان
  const q = searchQuery.trim().toLowerCase();
  if (q) {
    shownPosts = shownPosts.filter(p => (p.title || '').toLowerCase().includes(q));
  }

  showUserPosts(shownPosts, myPostsContainer);
};

    let {posts} = await getUserPosts(1, 100);
   // showUserPosts(posts, myPostsContainer)
applyFiltersAndRender();
    loader.classList.add('hidden');
	
	// --- 2. منطق مودال ---
    const deleteModal = document.querySelector('#deleteConfirmModal');
    const confirmDeleteBtn = document.querySelector('#confirmDeleteBtn');
    const cancelDeleteBtn = document.querySelector('#cancelDeleteBtn');
 let postToDelete = { id: null, element: null }; // برای ذخیره اطلاعات آگهی جهت حذف

    const showDeleteModal = () => {
        deleteModal.classList.remove('opacity-0', 'pointer-events-none');
        deleteModal.querySelector('div:last-child').classList.remove('scale-95');
    };

    const hideDeleteModal = () => {
        deleteModal.classList.add('opacity-0', 'pointer-events-none');
        deleteModal.querySelector('div:last-child').classList.add('scale-95');
        // بازنشانی دکمه تایید
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.innerHTML = 'تایید و حذف';
    };

    // بستن مودال با کلیک روی دکمه انصراف یا پس‌زمینه
    cancelDeleteBtn.addEventListener('click', hideDeleteModal);
    deleteModal.addEventListener('click', (event) => {
        if (event.target === deleteModal) {
            hideDeleteModal();
        }
    });
 myPostsContainer.addEventListener('click', (event) => {
        // مدیریت کلیک دکمه ویرایش یا ثبت مجدد
        const editBtn = event.target.closest('.edit-post-btn, .re-register-post-btn');
        if (editBtn) {
            const postId = editBtn.dataset.postId;
            window.location.href = `../edit-post.html?id=${postId}`;
			return;
        }
        const deleteBtn = event.target.closest('.delete-post-btn');
        if (!deleteBtn) return;

        // ذخیره اطلاعات آگهی و نمایش مودال
        postToDelete.id = deleteBtn.dataset.postId;
        postToDelete.element = deleteBtn.closest('article');
        showDeleteModal();
		
    });
	
	confirmDeleteBtn.addEventListener('click', async () => {
        if (!postToDelete.id) return;

        const originalButtonHTML = confirmDeleteBtn.innerHTML;
        confirmDeleteBtn.disabled = true;
        // نمایش لودر
        confirmDeleteBtn.innerHTML = `
            <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
        `;

        const result = await deletePostAPI(postToDelete.id);

        if (result.success) {
            hideDeleteModal();
            showToast('آگهی با موفقیت حذف شد', 'success');
            // حذف از DOM
            postToDelete.element.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            postToDelete.element.style.opacity = '0';
            postToDelete.element.style.transform = 'translateX(20px)';
            setTimeout(() => {
                postToDelete.element.remove();
                posts = posts.filter(p => p._id !== postToDelete.id);
                if (posts.length === 0) {
                    document.querySelector('#noPost').classList.remove('hidden');
                    myPostsContainer.classList.add('hidden');
                }
            }, 400);
        } else {
            hideDeleteModal();
            showToast(result.message || 'حذف آگهی ناموفق بود', 'error');
        }
        
        // بازنشانی دکمه در هر صورت (این کار در hideDeleteModal هم انجام می‌شود)
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.innerHTML = originalButtonHTML;
    });
	
	
    // posts sort
    postSortBtns.forEach((btn) => {
        btn.addEventListener('click', async () => {
            postSortBtns.forEach(btn => btn.classList.remove('border-b-3', 'text-red'));
            btn.classList.add('border-b-3', 'text-red');

          //  const sortType = btn.dataset.sort;
          //  let shownPosts = posts;

           // if (sortType !== 'all'){
           //     shownPosts = posts.filter((post) => post.status === sortType);
           // }

          //  showUserPosts(shownPosts, myPostsContainer)
		  activeSort = btn.dataset.sort;   // فقط state را آپدیت کن
    applyFiltersAndRender(); 
        });
    });
	
});
const deletePostAPI = async (postId) => {
	const token = getToken();
	if (!await isLogin()) {
           showToast('برای حذف آگهی، لطفا ابتدا وارد شوید', 'error');
        return { success: false };
        } 
    

    try {
        const response = await fetch(`${baseUrl}/v1/post/${postId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'خطا در ارتباط با سرور');
        }

        return result; // باید شامل { success: true, message: '...' } باشد

    } catch (error) {
        console.error("Failed to delete post:", error);
        return { success: false, message: error.message };
    }
};

const showUserPosts = (posts, parent) => {
    const noPost = document.querySelector('#noPost');

    parent.innerHTML = '';
    if (posts.length){
        noPost.classList.add('hidden');
        parent.classList.remove('hidden');

        posts.forEach((post) => {
            parent.insertAdjacentHTML("beforeend",
                `
                    <article class="border-b border-secondary/20 p-4">
					<div  class="flex justify-between flex-col lg:flex-row gap-2">
                        <a href="${post.status === 'published' ? `../post.html?id=${post._id}` : `../post-preview.html?id=${post._id}`} " >
                            <div class="flex items-start gap-x-4">
                                <div class="size-25">
                                    ${
                                        post.pics.length ?
										
                                        `
                                            <img class="size-full rounded" src="${baseUrl}/${post.pics[0].path.split(':')[0]}" alt="">
                                        `
                                        :
                                        `
                                            <div class="size-full flex items-center justify-center bg-stone-900/40 rounded">
                                               <img src="../images/no-camera.png" alt="">
                                            </div> 
                                        `
                                    }
                                </div>
								
                                <div class="text-secondary text-sm overflow-hidden">
                                    <h1 class=" text-base   py-1">${post.title}</h1>
                                    <p class="text-sm pt-6">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان '}</p>
									<p style="
    margin-bottom: 5px;
    padding-top: 0px;
">${numberToPersianWords(post.price)}</p>
                                    <span class="text-xs pt-2">${calculateRelativeTime(post.createdAt)}</span>
                                    <span class="text-secondary text-sm"> در ${post.city.name}, ${post.neighborhood?.name}</span>
                                </div>
                            </div>
							 </a>
                            <div class="flex lg:flex-col justify-between">
                                <div class="flex items-start gap-x-2 pt-1 ">
                                    <h3 class="text-secondary text-base text-sm hidden">وضعیت آگهی:</h3>
                                    ${
                                        post.status === 'published' ? '<span class="text-sm text-green-500   pt-px">تایید شده</span>' : ''
                                    }
                                    ${
                                        post.status === 'rejected' ? '<span class="text-sm text-red   pt-px">رد شده</span>' : ''
                                    }
                                    ${
                                        post.status === 'pending' ? '<span class="text-sm text-orange-400   pt-px">در صف انتشار</span>' : ''
                                    }
                               ${
                                        post.status === 'deleted' ? '<span class="text-sm text-red   pt-px">حذف شده</span>' : ''
                                    }
                                </div>
                                <div class="flex justify-end">
                                    ${
                                        post.status === 'deleted' ? 
                                        `
                                        <button class="re-register-post-btn h-10 w-28 flex items-center justify-center border border-red text-red px-4 rounded cursor-pointer hover:bg-red hover:text-white transition-colors text-sm" data-post-id="${post._id}">ثبت مجدد</button>
                                        ` 
                                        : 
                                        `
                                        <button class="edit-post-btn h-10 w-28 flex ml-2 items-center justify-center border border-red text-red px-4 rounded cursor-pointer hover:bg-red hover:text-white transition-colors text-sm" data-post-id="${post._id}">ویرایش </button>
                                        <button class="delete-post-btn h-10 w-28 flex items-center justify-center border border-red text-red px-4 rounded cursor-pointer hover:bg-red hover:text-white transition-colors text-sm" data-post-id="${post._id}">حذف </button>
                                        `
                                    }
                                </div>
                            </div>
                            </div>
                       
                    </article>
                `
            )
        })
    }else {
        noPost.classList.remove('hidden');
        parent.classList.add('hidden');
    }
}
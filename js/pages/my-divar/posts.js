import { getUserPosts } from "../../utils/posts.js";
import { baseUrl, calculateRelativeTime, getToken, showToast, numberToPersianWords } from "../../utils/utils.js";
import { getMe, isLogin } from "../../utils/auth.js";

window.addEventListener('load', async () => {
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
    
    const loader = document.querySelector('#loader');
    const postSortBtns = document.querySelectorAll('.postSort');
    const myPostsContainer = document.querySelector('#myPostsContainer');

    let { posts } = await getUserPosts(1, 100);
    showUserPosts(posts, myPostsContainer);

    loader.classList.add('hidden');
	
    // --- 2. منطق مودال ---
    const deleteModal = document.querySelector('#deleteConfirmModal');
    const confirmDeleteBtn = document.querySelector('#confirmDeleteBtn');
    const cancelDeleteBtn = document.querySelector('#cancelDeleteBtn');
    let postToDelete = { id: null, element: null };

    const showDeleteModal = () => {
        deleteModal.classList.remove('opacity-0', 'pointer-events-none');
        deleteModal.querySelector('div:last-child').classList.remove('scale-95');
    };

    const hideDeleteModal = () => {
        deleteModal.classList.add('opacity-0', 'pointer-events-none');
        deleteModal.querySelector('div:last-child').classList.add('scale-95');
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.innerHTML = 'تایید و حذف';
    };

    cancelDeleteBtn.addEventListener('click', hideDeleteModal);
    deleteModal.addEventListener('click', (event) => {
        if (event.target === deleteModal) hideDeleteModal();
    });

    myPostsContainer.addEventListener('click', (event) => {
        const editBtn = event.target.closest('.edit-post-btn');
        if (editBtn) {
            const postId = editBtn.dataset.postId;
            window.location.href = `../edit-post.html?id=${postId}`;
            return;
        }
        
        const deleteBtn = event.target.closest('.delete-post-btn');
        if (!deleteBtn) return;

        postToDelete.id = deleteBtn.dataset.postId;
        postToDelete.element = deleteBtn.closest('article');
        showDeleteModal();
    });
	
    confirmDeleteBtn.addEventListener('click', async () => {
        if (!postToDelete.id) return;

        const originalButtonHTML = confirmDeleteBtn.innerHTML;
        confirmDeleteBtn.disabled = true;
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
            
            postToDelete.element.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            postToDelete.element.style.opacity = '0';
            postToDelete.element.style.transform = 'translateX(20px)';
            
            setTimeout(() => {
                postToDelete.element.remove();
                
                // نکته: اگر سرور سافت دلیت میکند و میخواهید در لیست بماند، این خط را بنویسید:
                // posts = posts.map(p => p._id === postToDelete.id ? {...p, status: 'deleted'} : p);
                
                // اگر کاملا پاک می‌شود (کد فعلی شما):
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
        
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.innerHTML = originalButtonHTML;
    });
	
    // فیلتر کردن پست‌ها
    postSortBtns.forEach((btn) => {
        btn.addEventListener('click', async () => {
            postSortBtns.forEach(b => b.classList.remove('border-b-3', 'text-red'));
            btn.classList.add('border-b-3', 'text-red');

            const sortType = btn.dataset.sort;
            let shownPosts = posts;

            if (sortType !== 'all'){
                shownPosts = posts.filter((post) => post.status === sortType);
            }

            showUserPosts(shownPosts, myPostsContainer);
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
        if (!response.ok) throw new Error(result.message || 'خطا در ارتباط با سرور');
        return result;
    } catch (error) {
        console.error("Failed to delete post:", error);
        return { success: false, message: error.message };
    }
};

// تابع نمایش پست‌ها (اصلاح تگ‌های دیو اضافی)
const showUserPosts = (posts, parent) => {
    const noPost = document.querySelector('#noPost');

    parent.innerHTML = '';
    if (posts && posts.length) {
        noPost.classList.add('hidden');
        parent.classList.remove('hidden');

        posts.forEach((post) => {
            // ۱. بررسی دقیق وضعیت آگهی و ساخت واژه مناسب
            let statusHTML = '';
            if (post.status === 'published') {
			alert('1'):
                statusHTML = '<span class="text-sm text-green-500 pt-px">تایید شده</span>';
            } else if (post.status === 'rejected') {
                statusHTML = '<span class="text-sm text-red-500 pt-px">رد شده</span>';
            } else if (post.status === 'pending') {
                statusHTML = '<span class="text-sm text-orange-400 pt-px">در صف انتظار</span>';
            } else if (post.status === 'deleted') {
			alert('df'):
                statusHTML = '<span class="text-sm text-red-600 font-bold pt-px">حذف شده</span>';
            }

            // ۲. رندر تمیز کامپوننت بدون دیوهای بسته اضافی
            parent.insertAdjacentHTML("beforeend", `
                <article class="border-b border-secondary/20 p-4">
                    <div class="flex justify-between flex-col lg:flex-row gap-2">
                        
                        <a href="${post.status === 'published' ? `../post.html?id=${post._id}` : `#`}" class="flex-1">
                            <div class="flex items-start gap-x-4">
                                <div class="size-25 flex-shrink-0">
                                    ${post.pics && post.pics.length ?
                                        `<img class="size-full rounded object-cover" src="${baseUrl}/${post.pics[0].path}" alt="">` :
                                        `<div class="size-full flex items-center justify-center bg-stone-900/40 rounded">
                                            <img src="../images/no-camera.png" alt="">
                                        </div>`
                                    }
                                </div>
                                
                                <div class="text-secondary text-sm overflow-hidden">
                                    <h1 class="text-base font-bold py-1">${post.title}</h1>
                                    <p class="text-sm pt-4">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان '}</p>
                                    <p class="text-xs text-gray-500 my-1">${numberToPersianWords(post.price)}</p>
                                    <div class="flex flex-wrap gap-x-2 text-xs text-gray-400 pt-1">
                                        <span>${calculateRelativeTime(post.createdAt)}</span>
                                        <span>در ${post.city?.name || 'نامشخص'}${post.neighborhood?.name ? `، ${post.neighborhood.name}` : ''}</span>
                                    </div>
                                </div>
                            </div>
                        </a>
                        
                        <div class="flex lg:flex-col justify-between items-end lg:items-stretch gap-2">
                            <div class="flex items-center gap-x-2 pt-1">
                                ${statusHTML}
                            </div>
                            <div class="flex justify-end gap-x-2">
                                <button class="edit-post-btn h-10 w-24 flex items-center justify-center border border-red text-red rounded cursor-pointer hover:bg-red hover:text-white transition-colors text-sm" data-post-id="${post._id}">ویرایش</button>
                                <button class="delete-post-btn h-10 w-24 flex items-center justify-center border border-red text-red rounded cursor-pointer hover:bg-red hover:text-white transition-colors text-sm" data-post-id="${post._id}">حذف</button>
                            </div>
                        </div>

                    </div>
                </article>
            `);
        });
    } else {
        noPost.classList.remove('hidden');
        parent.classList.add('hidden');
    }
};
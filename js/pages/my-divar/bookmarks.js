import {getBookmarkedPosts, handleBookmark} from "../../utils/posts.js";
import {calculateRelativeTime, baseUrl, showQuestionModal,numberToPersianWords} from "../../utils/utils.js";
import Pagination from "../../utils/pagination.js";

window.addEventListener('load', async () => {
    const loader = document.querySelector('#loader');
    const myBookmarksContainer = document.querySelector('#myBookmarksContainer');
	
    let {posts, paginationData} = await getBookmarkedPosts();
	
    loader.classList.add('hidden');
	
    // showPosts
    showBookmarkedPosts(posts, myBookmarksContainer);
	
    const pagination = new Pagination({
        container: '#paginationContainer',
        page: +paginationData.page,
        totalPages: paginationData.totalPages,
        onPageChange: async (newPage) => {
            ({posts, paginationData} = await getBookmarkedPosts(newPage));
            showBookmarkedPosts(posts, myBookmarksContainer);
            document.documentElement.scrollTo({
                top: 0,
                behavior: "smooth"
			})
		}
	});
	
    myBookmarksContainer.addEventListener('click', (event) => {
        const deleteBtn = event.target.closest('.deleteBookmark');
        if (!deleteBtn) return;
		
        showQuestionModal('نشان حذف شود؟', async () => {
            await handleBookmark(deleteBtn.dataset.id, 'remove');
            posts = posts.filter(post => post._id !== deleteBtn.dataset.id);
			
            if (posts.length === 0 && +paginationData.page > 1) {
                ({posts, paginationData} = await getBookmarkedPosts(+paginationData.page - 1));
				}else {
                ({posts, paginationData} = await getBookmarkedPosts(+paginationData.page));
			}
			
            pagination.reset(+paginationData.page, paginationData.totalPages);
            showBookmarkedPosts(posts, myBookmarksContainer);
		})
	});
});

const showBookmarkedPosts = (posts, parent) => {
    const noBookmark = document.querySelector('#noBookmark');
    const paginationContainer = document.querySelector('#paginationContainer');
	
    if (posts.length) {
        noBookmark.classList.add('hidden');
        paginationContainer.classList.remove('hidden');
        parent.classList.remove('hidden');
		
        parent.innerHTML = '';
		
        posts.forEach((post) => {
            parent.insertAdjacentHTML("beforeend",
			`
			<div class="ad-card">
			<article>
			<a href="post.html?id=${post._id}" class="content">
			<div class="info">
			<h3 class="title  text-base">${post.title}</h3>
			<div class="card-footer">
			<div class="details">
			<p>${post.dynamicFields?.[0]?.data || ''}</p>
			<p class="text-sm" style="
    padding-bottom: 0px;
">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان '}</p>
			<p style="
    margin-bottom: 5px;
    padding-top: 0px;
">${numberToPersianWords(post.price)}</p>
			</div>
			<div class="time-location">
			<span class="red-text">${calculateRelativeTime(post.createdAt)}</span>
			<span> در ${post.city.name}${post.neighborhood?.name !== 'not found' && post.neighborhood?.name !== 'تمام شهر' ? ', ' + post.neighborhood?.name : ""}</span>
			</div>
			 ${post.creator?.realstate == 1 || post.creator?.realstate === true ? `
    <div class="time-location mt-1">
        <span class="red-text">${post.creator.name}</span>
    </div>
    ` : ''}
			</div>
			</div>
			<div class="image relative"> 
			
			${post.creator?.realstate == 1 || post.creator?.realstate === true ? `
			<div class="absolute top-1 left-1 bg-white/80 p-0 rounded-sm shadow-md z-10 w-9 h-9 flex items-center justify-center">
            <img src="/images/realstate.svg" class="w-full h-full object-contain" alt="icon" style="
			padding: 0px;
			margin: 0px;
			">
			</div>
			` : ''}
			
			${
			post.pics.length ?
			`
            <img class="size-full " src="${baseUrl}/${post.pics[0].path}" alt="">
			`
			:
			`
            <div class="w-full flex items-center justify-center bg-stone-900/40">
                                               <img src="images/no-camera.png" alt="">
                                            </div> 

			`
			}
			</div>
			</a>
			<div class="w-full p-4">
			<button data-id="${post._id}" class="deleteBookmark w-full flex items-center justify-center gap-x-2 border border-secondary/50 text-secondary py-2 cursor-pointer hover:bg-secondary/5">
			<svg class="size-5">
			<use href="#trash"></use>
			</svg>
			<span class="text-sm">حذف نشان</span>
			</button>
			</div>

			</article>
			</div>
            `
            );
		});
		
		} else {
        noBookmark.classList.remove('hidden');
        parent.classList.add('hidden');
        paginationContainer.classList.add('hidden');
	}
	
}
import {baseUrl, calculateRelativeTime, getToken, getUrlSearchParam, showToast,numberToPersianWords} from "./utils.js";
import {prepareCities,prepareNeighborhoods} from "./cities.js";

// const getPosts = async (page = 1, limit = 12) => {
// const cities = prepareCities();
// const neighborhoods = prepareNeighborhoods();
// const params = new URLSearchParams();




// if (cities) params.append('city', cities);
// if (page) params.append('page', page);
// if (limit) params.append('limit', limit);
// if (neighborhoods) params.append('neighborhoods', neighborhoods);
// const categoryId = getUrlSearchParam('category');
// if (categoryId) params.append('categoryId', categoryId);

// const search = getUrlSearchParam('search');
// if (search) params.append('search', search);

// const exchange = getUrlSearchParam('exchange');
// if (exchange) params.append('exchange', exchange);

// const minPrice = getUrlSearchParam('minPrice');
// const maxPrice = getUrlSearchParam('maxPrice');
// if (minPrice || maxPrice) params.append('price', `${minPrice || ''}-${maxPrice || ''}`);

// const api = `${baseUrl}/v1/post?${params.toString()}`;

// try {
// const res = await fetch(api, {
// method: 'GET',
// headers: {
// 'Content-Type': 'application/json',
// Authorization: getToken() ? `Bearer ${getToken()}` : ''
// },
// credentials: 'include'
// });

// if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

// return await res.json();
// } catch (error) {
// console.error(error);
// }
// }
const getPosts = async (page = 1, limit = 24) => {
    const cities = prepareCities();
    const neighborhoods = prepareNeighborhoods();
    const params = new URLSearchParams();
	
    // ===== پارامترهای استاتیک =====
    const staticParams = [
        'category',
        'search',
        'exchange',
        'minPrice',
        'maxPrice',
        'page',
        'limit',
        'city',
        'neighborhoods'
	];
	
    if (cities) params.append('city', cities);
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);
    if (neighborhoods) params.append('neighborhoods', neighborhoods);
	
    const categoryId = getUrlSearchParam('category');
    if (categoryId) params.append('categoryId', categoryId);
	
    const search = getUrlSearchParam('search');
    if (search) params.append('search', search);
	
    const exchange = getUrlSearchParam('exchange');
    if (exchange) params.append('exchange', exchange);
	
    const minPrice = getUrlSearchParam('minPrice');
    const maxPrice = getUrlSearchParam('maxPrice');
    if (minPrice || maxPrice) {
        params.append('price', `${minPrice || ''}-${maxPrice || ''}`);
	}
	
    // ===== پارامترهای داینامیک =====
    const urlParams = new URLSearchParams(window.location.search);
	
    urlParams.forEach((value, key) => {
        if (!staticParams.includes(key)) {
            params.append(key, value);
		}
	});
	
    const api = `${baseUrl}/v1/post?${params.toString()}`;
	
    try {
        const res = await fetch(api, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                Authorization: getToken() ? `Bearer ${getToken()}` : ''
			},
            credentials: 'include'
		});
		
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return await res.json();
		
		} catch (error) {
        console.error(error);
	}
};

const getBissPosts = async (page = 1, limit = 21) => {
	
	
    const params = new URLSearchParams();
	
    
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);
	
    const u = getUrlSearchParam('u');
    if (u) params.append('u', u);
	
	
	
    const api = `${baseUrl}/v1/post?${params.toString()}`;
	
    try {
        const res = await fetch(api, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                Authorization: getToken() ? `Bearer ${getToken()}` : ''
			},
            credentials: 'include'
		});
		
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
		
        return await res.json();
		} catch (error) {
        console.error(error);
	}
}

function toPersianDigits(str) {
    const id = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    return str.toString().replace(/[0-9]/g, function (w) {
        return id[+w];
	});
}

// برای اعمال روی تمام متن‌های مورد نظر:
function convertAllNumbers() {
    const elements = document.querySelectorAll('.details p, .red-text, .time-location span');
    elements.forEach(el => {
        el.innerText = toPersianDigits(el.innerText);
	});
}

// اجرا بعد از لود شدن صفحه

const showPosts = (posts, parent, append = false) => {
	
    if (!append) {
        parent && (parent.innerHTML = "");
	}
	
    if (posts.length) {
        parent && (parent.className = 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3');
        posts.forEach((post) => {
			
			// استخراج مسیر صحیح عکس اول (حذف ابعاد اضافه شده با دو نقطه)
			let firstPicPath = "";
			if (post.pics && post.pics.length > 0) {
				const firstPic = post.pics[0];
				// بررسی اینکه عکس رشته است یا آبجکت
				const picString = typeof firstPic === 'string' ? firstPic : firstPic.path;
				if (picString) {
					// جدا کردن رشته با : و گرفتن بخش اول که همان مسیر فایل است
					firstPicPath = picString.split(':')[0];
				}
			}

            parent?.insertAdjacentHTML("beforeend",
			`
			<div class="ad-card">
			<article>
			<a href="post.html?id=${post._id}" class="content">
			<div class="info">
			<h3 class="title  text-base">${post.title}</h3>
			<div class="card-footer">
			<div class="details">
			<p>${post.dynamicFields?.[0]?.data || ''}</p>
			<p class="text-base" style="
			padding-bottom: 0px;
			">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان '}</p>
			<p class="text-xm" style="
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
			<div class="absolute top-1 left-1 bg-white/80 p-0 rounded-sm shadow-md z-10 w-9 h-9 flex items-center justify-center" style="display:none">
            <img src="images/realstate.svg" class="w-full h-full object-contain" alt="icon" style="
			padding: 0px;
			margin: 0px;
			">
			</div>
			` : ''}
			
			${
			firstPicPath ?
			`
            <img class="size-full smart-image" src="${baseUrl}/${firstPicPath}" alt="">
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
			</article>
			</div>
            `
            );
		});
		} else {
        parent && (parent.className = 'flex items-center justify-center mt-20');
        parent?.insertAdjacentHTML("beforeend",
		`
		<span class="font-bold text-red text-xl">آگهی یافت نشد.</span>
		`
        )
	}
	convertAllNumbers();
}


const getPostById = async (id, fromMutual = null) => {
    try {
        // ۱. ساخت آدرس پایه
        let url = `${baseUrl}/v1/post/${id}`;
        
        // ۲. اگر fromMutual معتبر ارسال شده بود، آن را به آدرس اضافه کن
        if (fromMutual) {
            url += `?from_mutual=${fromMutual}`;
        }

        const res = await fetch(url, {
            headers: {
                Authorization: getToken() ? `Bearer ${getToken()}` : ''
            }
        });
        
        return await res.json();
    } catch (error) {
        console.error(error);
    }
}

const getAndShowPosts = async (parent) => {
    const posts = await getPosts();
    showPosts(posts.data.posts, parent);
}

const createNote = async (postId, noteText) => {
    try {
        return await fetch(`${baseUrl}/v1/note/`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${getToken()}`,
                "content-type": "application/json"
			},
            body: JSON.stringify({
                postId: postId,
                content: noteText
			})
		});
		} catch (error) {
        console.error(error);
	}
}

const editNote = async (noteId, noteText) => {
    try {
        return await fetch(`${baseUrl}/v1/note/${noteId}`, {
            method: 'PUT',
            headers: {
                Authorization: `Bearer ${getToken()}`,
                "content-type": "application/json"
			},
            body: JSON.stringify({content: noteText})
		});
		} catch (error) {
        console.error(error);
	}
}

const deleteNote = async (noteId) => {
    try {
        await fetch(`${baseUrl}/v1/note/${noteId}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${getToken()}`,
			}
		});
		} catch (error) {
        console.error(error);
	}
}

const handleBookmark = async (postId, mood) => {
    const token = getToken();
    if (!token) return;
    try {
        if (mood === 'add') {
            return await fetch(`${baseUrl}/v1/bookmark/${postId}`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
				}
			});
			} else if (mood === 'remove') {
            return await fetch(`${baseUrl}/v1/bookmark/${postId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
				},
			});
		}
		
		} catch (error) {
        console.error(error);
	}
}

const createPost = async (title, price, description, cityId, neighborhoodId, categoryId, exchange,allowPriceUpdate, images, map, dynamicFields) => {
	
    const formData = new FormData();
    formData.append("city", cityId);
    formData.append("neighborhood", neighborhoodId);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("price", price);
    formData.append("exchange", exchange);
    formData.append("allowPriceUpdate", allowPriceUpdate);
    formData.append("map", map);
    formData.append("categoryFields", dynamicFields);
	
    images.forEach(image => {
        formData.append("pics[]", image); // هر فایل جداگانه
	});
	
    try {
        const res = await fetch(`${baseUrl}/v1/post/create/${categoryId}`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${getToken()}`
			},
            body: formData
		});
		
        if (res.status === 201) {
            showToast('آگهی با موفقیت ثبت شد.', 'success', 2000);
			setTimeout(() => {
				
				window.location.assign('my-nisak/posts.html');
			}, 2000);
			} else {
            showToast('آگهی ثبت نشد.', 'error', 3000);
		}
		} catch (err) {
        console.log(err)
	}
}

//const createPost = async (title, price, description, cityId, neighborhoodId, categoryId, exchange, images, map, dynamicFields) => {
const updatePost = async (postId, title, price, description, cityId, neighborhoodId, categoryId, exchange, images, map, dynamicData) => {
    const formData = new FormData();
    formData.append("city", cityId);
    formData.append("neighborhood", neighborhoodId);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("price", price);
    formData.append("exchange", exchange);
    formData.append("map", map);
    formData.append("categoryFields", dynamicData);
	
    // images.forEach(image => {
	// formData.append("pics[]", image); // هر فایل جداگانه
    // });
	// **شروع منطق اصلاح شده برای تصاویر**
    images.forEach((item, index) => {
        
        // ۱. اگر آیتم یک فایل جدید است (مثلاً یک File Object)
        if (item instanceof File) {
            // ارسال مستقیم فایل باینری
            formData.append(`pics[${index}]`, item); 
		} 
        // ۲. اگر یک آبجکت تصویر موجود است (دارای خاصیت _id که از API دریافت شده)
        else if (typeof item === 'object' && item !== null && item.hasOwnProperty('_id')) {
            // تبدیل آبجکت به رشته JSON و ارسال آن
            // سرور شما این رشته را دریافت کرده و باید آن را Deserialize کند
            formData.append(`pics[${index}]`, JSON.stringify({
                _id: item._id, 
                path: item.path,
                filename: item.filename
                // فیلدهای دیگری که سرور برای شناسایی تصویر موجود نیاز دارد
			}));
		}
        // اگر آیتم‌های دیگری در آرایه هست که نمی‌خواهید ارسال شوند، می‌توانید اینجا نادیده بگیرید
	});
    // **پایان منطق اصلاح شده برای تصاویر**
    try {
        const res = await fetch(`${baseUrl}/v1/post/${postId}/update`, {
            method: 'post',
            headers: {
                Authorization: `Bearer ${getToken()}`
			},
            body: formData
		});
		
        if (res.status === 200) {
            showToast('آگهی با موفقیت بروزرسانی شد.', 'success', 2000);
			setTimeout(() => {
				
					window.location.assign('my-nisak/posts.html');
			}, 2000);
			} else {
            showToast('آگهی بروزرسانی نشد.', 'error', 2000);
		}
		} catch (err) {
        console.log(err)
	}
}


const getBookmarkedPosts = async (page = 1, limit = 10) => {
    try {
        const res = await fetch(`${baseUrl}/v1/user/bookmarks?page=${page}&limit=${limit}`, {
            headers: {
                Authorization: `Bearer ${getToken()}`
			}
		});
		
        const responseData = await res.json();
		
        return {posts: responseData.data.posts, paginationData: responseData.data.pagination}
		} catch (error) {
        console.error(error);
	}
	
}

const getUserNotes = async (page = 1, limit = 10) => {
    try {
        const res = await fetch(`${baseUrl}/v1/user/notes?page=${page}&limit=${limit}`, {
            headers: {
                Authorization: `Bearer ${getToken()}`
			}
		});
		
        const responseData = await res.json();
		
        return {posts: responseData.data.posts, paginationData: responseData.data.pagination}
		
		} catch (error) {
        console.error(error);
	}
	
}

const getUserPosts = async (page = 1, limit = 10) => {
    try {
        const res = await fetch(`${baseUrl}/v1/user/posts?page=${page}&limit=${limit}`, {
            headers: {
                Authorization: `Bearer ${getToken()}`
			}
		});
		
        const responseData = await res.json();
		
        return {posts: responseData.data.posts, paginationData: responseData.data.pagination};
		} catch (error) {
        console.error(error);
	}
}

export {
    getPosts,
    showPosts,
    getPostById,
    getAndShowPosts,
    createNote,
    editNote,
    deleteNote,
    handleBookmark,
    createPost,
    getBookmarkedPosts,
    getUserNotes,
    updatePost,
    getUserPosts,
    getBissPosts
}


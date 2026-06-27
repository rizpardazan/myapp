import {
    baseUrl,
	getToken,
    calculateRelativeTime,
    getFromLocalStorage,
    getUrlSearchParam,
    saveToLocalStorage,
    showToast
} from "../utils/utils.js";
import {createNote, deleteNote, editNote, getPostById, handleBookmark} from "../utils/posts.js";
import {isLogin} from "../utils/auth.js";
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
let mPrice = 0;
    const id = getUrlSearchParam('id');
    let post = (await getPostById(id)).data.post;

    loader.classList.add('hidden');

    // کانتینر breadcrumbs
//const breadcrumbContainer = document.querySelector("#breadcrumbContainer");

// پاک کردن محتوا قبلی
breadcrumbContainer.innerHTML = "";

// گرفتن کلیدهای breadcrumb به ترتیب
const breadcrumbKeys = Object.keys(post.breadcrumbs);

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
    location.innerHTML = ` در ${post.city.name}  , ${post.neighborhood ? post.neighborhood?.name : ''}`;
    description.innerHTML = post.description;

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

    // --------------------------------------------------------
    
if(subCategoryId==12){
    let slug1='12-6995';
    let slug2='12-7001';
    let slug3='12-7000';
    if(subCategoryId==12){
         slug1='12-6995';
         slug2='12-7001';
         slug3='12-7000';
    }
  summaryDetailsBlock.classList.remove('hidden');  
const fieldPrice = post.dynamicFields.find(f => f.slug === slug1);
summaryPriceName.innerHTML = fieldPrice.name;
summaryPriceValue.innerHTML = fieldPrice.data;
mPrice=post.price/parseInt(fieldPrice.data);

const fieldExchange = post.dynamicFields.find(f => f.slug === slug2);
summaryExchangeName.innerHTML = fieldExchange.name;
summaryExchangeValue.innerHTML = fieldExchange.data;
const fieldField3 = post.dynamicFields.find(f => f.slug === slug3);
summaryField3Name.innerHTML = fieldField3.name;
summaryField3Value.innerHTML = fieldField3.data;

const targetSlugs = [slug1, slug2, slug3];
post.dynamicFields = post.dynamicFields.filter(field => !targetSlugs.includes(field.slug));
}

if(subCategoryId==12){ 
        detailsContainer.insertAdjacentHTML("beforeend", `
            <div class="flex items-center justify-between py-3">
                <h3 class="text-sm text-secondary ">قیمت</h3>
                <p class="text-sm text-primary">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان'}</p>
            </div>
            <div class="flex items-center justify-between py-3">
                <h3 class="text-sm text-secondary ">قیمت هر متر</h3>
                <p class="text-sm text-primary">${post.price === 0 ? 'توافقی' : parseInt(mPrice).toLocaleString() + ' تومان'}</p>
            </div>
            
        `);
    }else{
    detailsContainer.insertAdjacentHTML("beforeend", `
            <div class="flex items-center justify-between py-3">
                <h3 class="text-sm text-secondary ">قیمت</h3>
                <p class="text-sm text-primary">${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان'}</p>
            </div>
            
        `);
    }
    // show details
    post.dynamicFields.forEach((field) => {
        detailsContainer.insertAdjacentHTML("beforeend",
            `
            
                <div class="flex items-center justify-between py-3">
                    <h3 class="text-sm text-secondary ">${field.name}</h3>
                    <p class="text-sm text-primary">${field.data === true || field.data === false ? field.data === true ? 'بله' : 'خیر' : field.data}</p>
                </div>
            `
        );
    });
    
    // share
    shareElms.forEach((share) => {
        share.addEventListener('click', async () => {
            window.location
            if (document.body.with < 1024) {
                try {
                    await navigator.share({
                        title: document.title.innerText,
                        text: "",
                        url: location.href
                    })
                } catch (err) {
                }
            } else {
                await navigator.clipboard.writeText(window.location.href);
                alert('لینک اشتراک گذاری کپی شد.');
            }
        });
    });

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
    let isBookmarked = post?.bookmarked;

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

        if (isBookmarked) {
            await handleBookmark(post._id, 'remove');
            container.innerHTML = `
                        <svg class="size-5">
                            <use href="#bookmark"></use>
                        </svg>
                    `;
            isBookmarked = false;
        } else {
            await handleBookmark(post._id, 'add');
            container.innerHTML = `
                        <svg class="size-5">
                            <use href="#bookmark-solid"></use>
                        </svg>
                    `;
            isBookmarked = true;
        }
    }


    // Map
    map.innerHTML = `
        <iframe
          class="w-full rounded"
          height="350"
          style="border:0"
          loading="lazy"
          allowfullscreen
          referrerpolicy="no-referrer-when-downgrade"
          src="https://www.google.com/maps?q=${post.map.x},${post.map.y}&hl=fa&z=13&output=embed">
        </iframe>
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
        if (!await isLogin()) {
            openLoginModal();
            return;
        }

        const showNumberTemplate = `
            <div class="space-y-4 my-4">
                <div class="flex items-center justify-between pt-6">
                    <span class="text-secondary text-sm">شماره موبایل</span>
                    <div class="flex items-center gap-x-3">
                        <p id="" class="text-red pt-px text-sm">${post.creator.phone}</p>
                        <svg id="postPhoneNumberCopyMobile" class="size-6 text-secondary hover:text-primary cursor-pointer">
                            <use href="#copy"></use>
                        </svg>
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
  //  const postPhotosContainerMain = document.querySelector('#post-photos-container-main');
    // کانتینر عکس‌های موبایل (اگر از PhotoSwipe برای موبایل هم استفاده می‌کنید)
 //   const postPhotosContainerSwiperMobile = document.querySelector('#post-photos-container-swiper-mobile');

    // ...

post.pics.forEach((pic, index) => {
        // ساختار PhotoSwipe: تگ <a> با ویژگی‌های ابعاد برای نمایش تمام صفحه
        const photoSwipeItem = `
            <div class="swiper-slide">
                <a href="${baseUrl}/${pic.path}" data-pswp-width="${pic.width || 1200}" data-pswp-height="${pic.height || 800}" target="_blank">
                    <img src="${baseUrl}/${pic.path}" class="w-full h-full object-cover" alt="post pic"/>
                </a>
            </div>
        `;
        
        // افزودن به کانتینر اصلی دسکتاپ
        postPhotosContainerMain.insertAdjacentHTML('beforeend', photoSwipeItem);
        
        // افزودن به کانتینر موبایل
        postPhotosContainerSwiperMobile.insertAdjacentHTML('beforeend', photoSwipeItem);

        // کانتینر بندانگشتی (نیازی به ساختار PhotoSwipe ندارد)
        postPhotosContainerThumbs.insertAdjacentHTML('beforeend',
            `
                <div class="swiper-slide !h-17  cursor-pointer ${index === 0 ? 'swiper-slide-thumb-active' : ''}">
                    <img src="${baseUrl}/${pic.path}" class="w-full h-full object-cover rounded" alt="post pic"/>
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
        // PhotoSwipeLightbox روی کانتینر اصلی دسکتاپ (با استفاده از کلاس)
        gallery: '.postPhotosContainerMain', 
        children: 'a', // سلکتور برای لینک‌هایی که PhotoSwipe باید آن‌ها را باز کند
        pswpModule: PhotoSwipe,
		tap: 'close',
        // اجازه کلیک روی هر چیزی که دکمه‌های پیش‌فرض Swiper نیست
        allowClickOn: (target) => {
            return !target.closest('.swiper-button-next') && !target.closest('.swiper-button-prev');
        }
    }).init();

    // **************** مقداردهی اولیه PhotoSwipe برای موبایل ****************
    new PhotoSwipeLightbox({
        // PhotoSwipeLightbox روی کانتینر موبایل (با استفاده از کلاس)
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

  //  if (chatBtn && post) {
   //     chatBtn.setAttribute("data-post-id", post._id);
   //     chatBtn.setAttribute("data-seller-id", post.creator._id);
   // chatBtnDesktop.setAttribute("data-post-id", post._id);
    //    chatBtnDesktop.setAttribute("data-seller-id", post.creator._id);
   // }
   
   const chatBtnDesktop = document.querySelector('#chatBtnDesktop');
  const chatBtn = document.querySelector('#chatBtn');
  chatBtn.setAttribute("data-post-id", post._id);
        chatBtn.setAttribute("data-seller-id", post.creator._id);
    chatBtnDesktop.setAttribute("data-post-id", post._id);
        chatBtnDesktop.setAttribute("data-seller-id", post.creator._id);
  
  
chatBtnDesktop?.addEventListener('click', async (e) => {
  const postId = e.currentTarget.dataset.postId;
  const sellerId = e.currentTarget.dataset.sellerId;
  const token = getToken();

  if (!token) {
    showToast('برای ارسال پیام ابتدا وارد شوید', 'warning', 3000);
    // redirect to login page if you have one
    return;
  }

  try {
    const res = await fetch(`${baseUrl}/chat/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        post_id: postId,
        seller_id: sellerId
      })
    });

    const json = await res.json();
    if (!json.success) {
      showToast(json.error || 'خطا در ایجاد گفتگو', 'error', 3000);
      return;
    }

    const conversation = json.data.conversation;
    // redirect to chat page with conversationId and postId
    const url = new URL(window.location.origin + '/6526/chat/chat.html');
    url.searchParams.set('conversation_id', conversation.id);
    url.searchParams.set('post_id', postId);
    url.searchParams.set('seller_id', sellerId);
    window.location.href = url.toString();

  } catch (err) {
    console.error(err);
    showToast('خطای شبکه', 'error', 3000);
  }
});


chatBtn?.addEventListener('click', async (e) => {
        const postId = e.currentTarget.dataset.postId;
        const sellerId = e.currentTarget.dataset.sellerId;
        const postTitle = title.textContent.trim(); // فرض می‌شود عنوان آگهی از المان title گرفته می‌شود
        const token = getToken();

        if (!token) {
            showToast('برای ارسال پیام ابتدا وارد شوید', 'warning', 3000);
            return;
        }

        if (!postId || !sellerId) {
             showToast('اطلاعات آگهی یا فروشنده ناقص است', 'error', 3000);
             return;
        }
        
        // FIX: هدایت مستقیم به صفحه چت با پارامترهای آگهی و فروشنده
        const url = new URL(window.location.origin + '/chat/chat_integrated.html');
        url.searchParams.set('post_id', postId); // برای ساخت گفتگو در اولین پیام
        url.searchParams.set('seller_id', sellerId); // برای ساخت گفتگو در اولین پیام
        url.searchParams.set('post_title', postTitle); // برای نمایش عنوان در هدر چت
        window.location.href = url.toString();
    });

});

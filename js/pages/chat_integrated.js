import { baseUrl, getToken, calculateRelativeTime, showToast } from "../utils/utils.js";
let selectedConversationId = null;
let currentPostId = null;
let currentSellerId = null;
let is_system = null;
let conversationsMap = new Map(); 
// key = conversationId
// value = { unread_count, last_message_at, last_message_id }
// دریافت پارامترها از URL
const urlParams = new URLSearchParams(window.location.search);
const initialConvId = urlParams.get('conversation_id');
const initialPostId = urlParams.get('post_id');
const initialSellerId = urlParams.get('seller_id');
const topBack = document.querySelector('#topBack'); 
const mainSec = document.querySelector('#mainSec');
let firstLoad=0;
if (initialConvId) {
    selectedConversationId = parseInt(initialConvId);
}
if (initialPostId) {
    currentPostId = parseInt(initialPostId);
	
	mainSec.classList.remove('mt-15');
	topBack.classList.remove('z-9999');
	topBack.classList.add('z-50');
	
}
if (initialSellerId) {
    currentSellerId = parseInt(initialSellerId);
}
// === Variables for Reply/Edit ===
let editMessageId = null;
let replyToMessageId = null;
const actionPreviewBox = document.querySelector('#actionPreviewBox');
const actionPreviewLabel = document.querySelector('#actionPreviewLabel');
const actionPreviewText = document.querySelector('#actionPreviewText');
const cancelActionBtn = document.querySelector('#cancelActionBtn');

if (cancelActionBtn) {
    cancelActionBtn.addEventListener('click', resetChatAction);
}

function resetChatAction() {
    editMessageId = null;
    replyToMessageId = null;
    actionPreviewBox.classList.add('hidden');
    messageInput.value = "";
}
let fetchingOlder = false;
// === DOM Elements for Conversations List ===
const conversationsContainer = document.querySelector('#conversationsContainer');
const conversationsListEl = document.querySelector('#conversationsList');
const loadingEl = document.querySelector('#loading');

// === DOM Elements for Chat Window (from chat.html) ===
const chatContainer = document.querySelector('#chatContainer');
const messagesWrapper = document.querySelector('#messagesWrapper');
const messagesEl = document.querySelector('#messages');

const sendForm = document.querySelector('#sendForm');
const messageInput = document.querySelector('#messageInput');
const imageInput = document.querySelector('#imageInput');
const otherNameEl = document.querySelector('#otherName');
const otherNamePicEl = document.querySelector('#otherNamePic');
const postImageEl = document.querySelector('#otherNamePic');
const quickSuggestions = document.querySelector('#quickSuggestionsContainer');
const sendButton = document.querySelector('#sendButton');
const sendingSpinner = document.querySelector('#sendingSpinner');
const backButton = document.querySelector('#backButton');
const chatFooter = document.querySelector('#chatFooter'); 

// === FIX: DOM Elements for Image Modal ===
const callIcon = document.querySelector('#callIcon');
const adInfo = document.querySelector('#adInfo');
const userName = document.querySelector('#userName');

const imageModal = document.querySelector('#imageModal');
const modalImage = document.querySelector('#modalImage');
const closeModalButton = document.querySelector('#closeModalButton');
const backToAllPosts = document.querySelector('#backToAllPosts');
backToAllPosts.addEventListener('click', () => {
	history.back()
});
// === State Variables ===
const token = getToken();
let conversationPollInterval = null; 
let chatPollInterval = null;        
//let selectedConversationId = null;
//let currentPostId = null;
//let currentSellerId = null;

//let fetchingOlder = false;
let currentPage = 1;
let endedPages = false;
let otherUser = null;
function updateConversationsList(newItems) {
	const newIds = new Set();
	
	// ۱. ابتدا ایجاد یا به‌روزرسانی المان‌ها در حافظه و نقشه (Map)
	newItems.forEach(conv => {
		newIds.add(conv.id);
		
		const existing = conversationsMap.get(conv.id);
		const lastMessageId = conv.last_message ? conv.last_message.id : null;
		const unread = conv.unread_count || 0;
		const lastAt = conv.last_message_at;
		
		// 🟢 اگر قبلاً وجود نداشته → المنت را می‌سازیم و موقتاً اضافه می‌کنیم
		if (!existing) {
			const el = createConversationElement(conv);
			conversationsListEl.appendChild(el); // اول فقط اضافه می‌کنیم، ترتیب را در مرحله بعد درست می‌کنیم
			
			conversationsMap.set(conv.id, {
				unread_count: unread,
				last_message_at: lastAt,
				last_message_id: lastMessageId
			});
			return;
		}
		
		// 🟡 اگر وجود داشته و تغییر کرده → آپدیت محتوا
		const hasChanged =
		existing.unread_count !== unread ||
		existing.last_message_id !== lastMessageId ||
		existing.last_message_at !== lastAt;
		
		if (hasChanged) {
			const el = conversationsListEl.querySelector(`[data-conv-id="${conv.id}"]`);
			if (el) {
				updateConversationItem(conv);
			}
			
			conversationsMap.set(conv.id, {
				unread_count: unread,
				last_message_at: lastAt,
				last_message_id: lastMessageId
			});
		}
	});
	
	// 🔴 ۲. جادوی اصلی: مرتب‌سازی مجدد ساختار HTML بر اساس ترتیب دقیق آرایه سورت‌شده
	newItems.forEach(conv => {
		const el = conversationsListEl.querySelector(`[data-conv-id="${conv.id}"]`);
		if (el) {
			// با appendChild کردن مجدد، المان‌ها دقیقاً به ترتیب آرایه سورت‌شده پشت سر هم چیده می‌شوند
			conversationsListEl.appendChild(el); 
		}
	});
	
	// ❌ ۳. حذف گفتگوهایی که دیگر وجود ندارند
	conversationsMap.forEach((value, id) => {
		if (!newIds.has(id)) {
			const el = conversationsListEl.querySelector(`[data-conv-id="${id}"]`);
			if (el) el.remove();
			conversationsMap.delete(id);
		}
	});
}
function updateConversationItem(conv) {
	const item = document.querySelector(`.conversation-item[data-conv-id='${conv.id}']`);
	if (!item) return;
	
	const last = conv.last_message;
	const unread = conv.unread_count || 0;
	
	// بررسی اینکه آیا آخرین پیام سیستمی است یا خیر
	const isSystem = last && last.is_system;
	
	// ۱. تعیین عنوان گفتگو و بروزرسانی آن در DOM و Dataset
	const conversationTitle = isSystem ? 'پستچی نیساک' : (conv.post_title || 'آگهی نامشخص');
	const titleDiv = item.querySelector('div.text-sm.font-medium');
	if (titleDiv) {
		titleDiv.textContent = conversationTitle;
	}
	item.dataset.postTitle = conversationTitle; // هماهنگی برای کلیک‌های بعدی
	
	// ۲. بروزرسانی هوشمند تصویر (لوگو برای سیستم / عکس آگهی برای بقیه)
	const imgEl = item.querySelector('img');
	if (imgEl) {
		if (isSystem) {
			imgEl.src = 'images/logo.png';
			imgEl.setAttribute('onerror', "this.onerror=null; this.src='images/logo.png';");
			} else {
			const firstPostPic = conv.post_pics && conv.post_pics.length > 0 ? conv.post_pics[0] : null;
			const postImageUrl = firstPostPic ? `${baseUrl}/${firstPostPic}` : 'images/profile-placeholder.jpg';
			imgEl.src = postImageUrl;
			imgEl.setAttribute('onerror', "this.onerror=null; this.src='images/profile-placeholder.jpg';");
		}
	}
	
	// ۳. بروزرسانی متن پیام آخر (نمایش متن واقعی پیام به جای عبارت ثابت)
	const msgDiv = item.querySelector('div.text-xs.truncate');
	if (msgDiv) {
		msgDiv.textContent = last 
		? (last.message || (last.image ? '📷 عکس' : ''))
		: 'شروع گفتگو';
		msgDiv.className = `text-xs truncate ${unread > 0 ? 'font-medium text-gray-900' : 'text-gray-600'}`;
	}
	
	// بروزرسانی تاریخ
	const dateDiv = item.querySelector('div.text-xs.text-gray-400');
	if (dateDiv) {
		const formattedDate = formatConversationDate(conv.last_message_at);
		dateDiv.textContent = formattedDate;
	}
	
	// بروزرسانی تعداد پیام‌های خوانده نشده
	const unreadDiv = item.querySelector('div.bg-red-500');
	if (unread > 0) {
		if (unreadDiv) {
			unreadDiv.textContent = unread;
			} else {
			const badge = document.createElement('div');
			badge.className = 'mt-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-xs text-white-im';
			badge.textContent = unread;
			item.querySelector('div.flex.flex-col.items-end').appendChild(badge);
		}
		} else if (unreadDiv) {
		unreadDiv.remove();
	}
	
	// انتقال آیتم به بالای لیست
	const parent = item.parentNode;
	if (parent.firstChild !== item) {
		parent.prepend(item);
	}
}
function createConversationElement(conv, isSelected = false) {
	const other = conv.other_user || {};
	const last = conv.last_message;
	const unread = conv.unread_count || 0;
	
	// =========================
	// تابع فرمت تاریخ هوشمند
	// =========================
	const formatConversationDate = (dateString) => {
		if (!dateString) return '';
		
		const date = new Date(dateString);
		const now = new Date();
		
		const isToday =
		date.getFullYear() === now.getFullYear() &&
		date.getMonth() === now.getMonth() &&
		date.getDate() === now.getDate();
		
		if (isToday) {
			return date.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
			} else {
			return date.toLocaleDateString('fa-IR');
		}
	};
	
	const formattedDate = formatConversationDate(conv.last_message_at);
	
	// =========================
	// انتخاب رنگ پس‌زمینه
	// =========================
	const bgColor = isSelected ? 'bg-blue-50' : 'bg-white';
	const hoverBg = isSelected ? '' : 'hover:bg-gray-50';
	const isSystem = last && last.is_system;
	
	let postImageUrl = 'images/profile-placeholder.jpg';
	if (isSystem) {
		postImageUrl = 'images/logo.png';
		} else {
		const firstPostPic = conv.post_pics && conv.post_pics.length > 0 ? conv.post_pics[0] : null;
		postImageUrl = firstPostPic ? `${baseUrl}/${firstPostPic.split(':')[0]}` : 'images/profile-placeholder.jpg';
	}
	
	const conversationTitle = isSystem ? 'پستچی نیساک' : (conv.post_title || 'آگهی نامشخص');
	
	let finalBgColor = bgColor;
	let finalHoverBg = hoverBg;
	let finalBorderColor = isSelected ? 'border-blue-400' : 'border-gray-200';
	
	if (isSystem) {
		finalBgColor = 'conversation-system-bg';
		finalHoverBg = 'conversation-system-hover';
		finalBorderColor = isSelected ? 'conversation-system-selected' : 'conversation-system-normal';
	}
	
	// =========================
	// ایجاد عنصر <a>
	// =========================
	const div = document.createElement('a');
	div.href = "#";
	div.dataset.convId = conv.id;
	div.dataset.postId = conv.post_id;
	div.dataset.sellerId = other.id;
	div.dataset.is_system = conv.is_system;
	div.dataset.postTitle = conversationTitle; 
	
	const pinClass = isSystem ? 'conversation-system-pinned' : 'conversation-normal-item';
	div.className = `conversation-item block ${finalBgColor} ${pinClass} rounded-xl p-3 mb-1.5 transition-all border-y border-l ${finalBorderColor} ${finalHoverBg} select-none`; // کلمه select-none برای جلوگیری از انتخاب متن هنگام نگه داشتن انگشت
	
	div.innerHTML = `
    <div class="flex items-center gap-3">
		<div class="relative flex-shrink-0">
			<img src="${postImageUrl}" alt="تصویر آگهی" class="w-14 h-14 object-cover rounded-lg border ${isSystem ? 'border-red-200' : 'border-gray-200'}" onerror="this.onerror=null; this.src='${isSystem ? 'images/logo.png' : 'images/profile-placeholder.jpg'}';" />
			${isSystem ? `<span class="absolute -top-1 -right-1 flex h-3 w-3"><span class="animate-ping absolute inline-flex h-full w-full rounded-full [background-color:#a62626] opacity-75"></span><span class="relative inline-flex rounded-full h-3 w-3 [background-color:#a62626]"></span></span>` : ''}
		</div>
		
		<div class="flex-1 min-w-0">
			<div class="text-sm text-gray-900 flex items-center gap-1.5 truncate">
				<span class="${isSystem ? '[color:#a62626]' : ''}">${conversationTitle}</span>
			</div>
			<div class="flex justify-between items-center mt-1">
				<div class="text-xs truncate ${unread > 0 ? 'text-gray-900' : 'text-red-950/80 font-medium'}">
					${last ? (last.message ? escapeHtml(last.message) : (last.image ? '📷 عکس' : '')) : 'شروع گفتگو'}
				</div>
			</div>
		</div>
		
		<div class="flex flex-col items-end justify-between h-14 flex-shrink-0">
			<div class="text-[11px] ${isSystem ? 'text-red-800/70 font-medium' : 'text-gray-400'}"></div>
			${unread > 0 
				? `<div class="ltr ml-3 text-right flex flex-col items-end flex-shrink-0"><div class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-xs" style="color:#fff !important;">${unread}</div><div class="text-xs text-gray-400 flex-shrink-0 ms-2 pt-2">${formattedDate}</div></div>` 
				: `<div class="text-xs text-gray-400 flex-shrink-0 ms-2">${formattedDate}</div>`
			}
		</div>
    </div>
	`;
	
	// ==========================================
	// 🌟 پیاده‌سازی لمس طولانی (Long Press) 🌟
	// ==========================================
	let pressTimer;
	let isLongPress = false;
	let touchX = 0;
	let touchY = 0;

	const startPress = (e) => {
		if (e.type === 'mousedown' && e.button !== 0) return; // فقط کلیک چپ در دسکتاپ
		
		isLongPress = false;
		// ذخیره مختصات کلیک/لمس برای باز شدن منو در همان نقطه
		touchX = e.clientX || (e.touches && e.touches[0].clientX);
		touchY = e.clientY || (e.touches && e.touches[0].clientY);

		// اگر کاربر ۶۰۰ میلی‌ثانیه دستش را نگه دارد، منو باز می‌شود
		pressTimer = setTimeout(() => {
			isLongPress = true;
			showContextMenuConv(touchX, touchY, conv.id, div);
		}, 600);
	};

	const cancelPress = () => {
		clearTimeout(pressTimer);
	};

	// رویدادهای موبایل (لمسی)
	div.addEventListener('touchstart', startPress, { passive: true });
	div.addEventListener('touchend', cancelPress);
	div.addEventListener('touchmove', cancelPress); // اگر کاربر انگشتش را تکان داد لغو شود

	// رویدادهای دسکتاپ (ماوس)
	div.addEventListener('mousedown', startPress);
	div.addEventListener('mouseup', cancelPress);
	div.addEventListener('mouseleave', cancelPress);
	
	// پشتیبانی از راست‌کلیک استاندارد در دسکتاپ
	div.addEventListener('contextmenu', (e) => {
		e.preventDefault();
		showContextMenuConv(e.clientX, e.clientY, conv.id, div);
	});

	// =========================
	// رویداد کلیک عادی
	// =========================
	div.addEventListener('click', (e) => {
		e.preventDefault();
		
		// اگر لمس طولانی رخ داده باشد، چت باز نشود
		if (isLongPress) {
			isLongPress = false;
			return;
		}
		
		selectConversation({
			id: conv.id,
			is_system: conv.is_system,
			post_id: conv.post_id,
			other_user: { id: other.id },
			post_title: conversationTitle
		});
	});
	
	return div;
}

// ========================================================
// 🌟 توابع کمکی ساخت منو و مودال تایید (خارج از تابع اصلی) 🌟
// ========================================================

// ۱. نمایش منوی حذف گفتگو در محل لمس/کلیک
function showContextMenuConv(x, y, convId, element) {
	// حذف منوهای قبلی اگر باز مانده باشند
	const oldMenu = document.getElementById('custom-context-menu');
	if (oldMenu) oldMenu.remove();

	const menu = document.createElement('div');
	menu.id = 'custom-context-menu';
	// استایل‌دهی با تلویند
	menu.className = 'fixed bg-white border border-gray-200 rounded-xl shadow-xl py-1 z-50 min-w-[140px] text-right overflow-hidden transition-all duration-200 scale-100 origin-top-right';
	
	// تنظیم موقعیت منو بر اساس کلیک کاربر
	menu.style.top = `${y}px`;
	menu.style.left = `${x - 120}px`; // کمی جابجایی به چپ برای همترازی بهتر

	const deleteBtn = document.createElement('button');
	deleteBtn.className = 'w-full text-right px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center justify-between gap-2 font-medium';
	deleteBtn.innerHTML = `
		<span>حذف گفتگو</span>
		<svg class="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
	`;
	
	deleteBtn.addEventListener('click', (e) => {
		e.stopPropagation();
		menu.remove();
		showDeleteModal(convId, element);
	});

	menu.appendChild(deleteBtn);
	document.body.appendChild(menu);

	// بستن منو با کلیک روی هرجای دیگر از صفحه
	const closeMenu = () => {
		menu.remove();
		document.removeEventListener('click', closeMenu);
	};
	setTimeout(() => document.addEventListener('click', closeMenu), 50);
}

// ۲. نمایش مودال تایید حذف
function showDeleteModal(convId, element) {
	const modal = document.createElement('div');
	modal.className = 'fixed inset-0 bg-black flex items-center justify-center z-50 p-4 backdrop-blur-xs';
	modal.innerHTML = `
		<div class="bg-white rounded-2xl p-6 max-w-xs w-full text-center shadow-2xl transform scale-95 transition-all">
			<div class="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
				<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
			</div>
			<h3 class="text-base  text-gray-900 mb-1">حذف گفتگو</h3>
			<p class="text-xs text-gray-500 mb-5 leading-relaxed">آیا از حذف این گفتگو مطمئن هستید؟ این عمل غیرقابل بازگشت است.</p>
			<div class="flex gap-2.5 justify-center">
				<button id="cancelDelete" class="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors w-full cursor-pointer">انصراف</button>
				<button id="confirmDelete" class="px-4 py-2 text-xs font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors w-full cursor-pointer">حذف گفتگو</button>
			</div>
		</div>
	`;

	document.body.appendChild(modal);

	// دکمه انصراف
	modal.querySelector('#cancelDelete').addEventListener('click', () => {
		modal.remove();
	});

	// دکمه تایید حذف
// دکمه تایید حذف در جاوا اسکریپت
modal.querySelector('#confirmDelete').addEventListener('click', async () => {
    try {
        // 🌟 اصلاح آدرس: اضافه کردن baseUrl برای ارسال درخواست به ساب‌دامنه ادمین
        const response = await fetch(`${baseUrl}/conversations/${convId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json', // به لاراول می‌گوید پاسخ را حتماً JSON بفرستد
                'Authorization': `Bearer ${token}`
            }
        });

        // 🌟 ابتدا وضعیت پاسخ بررسی می‌شود تا در صورت خطای ۴۰۵ یا ۴۰۴ کد کرش نکند
        if (!response.ok) {
            throw new Error(`خطای سرور (${response.status}): متد حذف پشتیبانی نمی‌شود یا دسترسی ندارید.`);
        }

        const result = await response.json();

        // اگر حذف در سرور موفقیت‌آمیز بود
        element.remove();
        modal.remove();
        
        console.log(result.message);

    } catch (error) {
        alert(error.message || 'خطایی در ارتباط با سرور رخ داد.');
        console.error(error);
    }
});
}
function updateConversationElement(el, conv) {
	
	const unread = conv.unread_count || 0;
	const last = conv.last_message;
	
	const lastText = el.querySelector('.truncate');
	if (lastText) {
		lastText.textContent =
		last ? (last.message || (last.image ? '📷 عکس' : '')) : 'شروع گفتگو';
	}
	
	const badge = el.querySelector('.bg-red-500');
	
	if (unread > 0) {
		if (badge) {
			badge.textContent = unread;
			} else {
			const span = document.createElement('span');
			span.className = "text-xs bg-red-500 text-white px-2 rounded-full";
			span.textContent = unread;
			el.querySelector('.flex.items-end').appendChild(span);
		}
		} else {
		if (badge) badge.remove();
	}
}


const formatConversationDate = (dateString) => {
    if (!dateString) return '';
	
    const date = new Date(dateString);
    const now = new Date();
	
    const isToday =
	date.getFullYear() === now.getFullYear() &&
	date.getMonth() === now.getMonth() &&
	date.getDate() === now.getDate();
	
    if (isToday) {
        // فقط ساعت
        return date.toLocaleTimeString('fa-IR', {
            hour: '2-digit',
            minute: '2-digit'
		});
		} else {
        // فقط تاریخ
        return date.toLocaleDateString('fa-IR');
	}
};

if (backButton) {
	
	//mainSec.classList.add('mt-15');
	topBack.classList.add('z-9999');
	topBack.classList.remove('z-50');
	backButton.addEventListener('click', handleBack);
	if (initialPostId) {
		mainSec.classList.remove('mt-15');
		topBack.classList.remove('z-9999');
		topBack.classList.add('z-50');
	}
	
}


// === Initialization ===
if (!token) {
	conversationsListEl.innerHTML = `<div class="p-4 bg-white rounded shadow text-center text-gray-600">لطفاً وارد شوید</div>`;
	loadingEl.classList.add('hidden');
	} else {
	
	
	
	
	
	
	
	
	
	
	
	
	
	// 1. Load Conversations List
	fetchConversations();
	conversationPollInterval = setInterval(fetchConversations, 5000); // Poll list
	
	// FIX: نمایش Placeholder در بارگذاری اولیه
	// بررسی کنید آیا مکالمه‌ای برای انتخاب اولیه وجود دارد یا از صفحه آگهی آمده است.
	if (selectedConversationId) {
		// اگر conv_id در URL بود، مستقیم به حالت چت میرود
		selectConversation({ 
			id: selectedConversationId, 
			post_id: currentPostId, 
			other_user: { id: currentSellerId } 
		});
		} else if (currentPostId && currentSellerId) {
		// اگر conv_id نبود، اما postId/sellerId بود (از دکمه چت آگهی آمده)
		renderAdChatPlaceholder(currentPostId, currentSellerId); // تابع جدید
		} else {
		// حالت عادی: placeholder انتخاب گفتگو
		renderEmptyChatPlaceholder(); 
	}
	
	// FIX: نمایش Placeholder در بارگذاری اولیه
	//renderEmptyChatPlaceholder(); 
	
	// 2. Setup Chat event listeners
	//sendForm.addEventListener('submit', (e) => onSend(e)); 
	imageInput.addEventListener('change', onImageSelect); 
	if (quickSuggestions) {
		quickSuggestions.addEventListener('click', onQuickSuggestionClick);
	}
	
	// 3. Setup Infinite Scroll for Messages
	messagesWrapper.addEventListener('scroll', async (e) => {
		if (messagesWrapper.scrollTop < 50 && !fetchingOlder && !endedPages) {
			fetchingOlder = true;
			currentPage++;
			await loadMessages(false, currentPage); 
			fetchingOlder = false;
		}
	});
	
	// 4. Setup Back Button Listener
	if (backButton) {
		
		//mainSec.classList.add('mt-15');
		topBack.classList.add('z-9999');
		topBack.classList.remove('z-50');
		backButton.addEventListener('click', handleBack);
		if (initialPostId) {
			mainSec.classList.remove('mt-15');
			topBack.classList.remove('z-9999');
			topBack.classList.add('z-50');
		}
		
	}
	
	// 5. Setup Image Modal Listeners
	messagesEl.addEventListener('click', handleImageClick); 
	
	if (closeModalButton) {
		closeModalButton.addEventListener('click', closeImageModal);
	}
	if (imageModal) {
		imageModal.addEventListener('click', (e) => {
			if (e.target.id === 'imageModal' || e.target.id === 'modalImage') {
				closeImageModal();
			}
		});
	}
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && imageModal && !imageModal.classList.contains('hidden')) {
			closeImageModal();
		}
	});
}
// chat_integrated.js - بخش Empty Chat/Modal Logic (بعد از renderEmptyChatPlaceholder)
// === Initialization ===
// تابع اصلی برای راه‌اندازی منطق چت
async function initializeChat() {
    if (!token) {
        conversationsListEl.innerHTML = `<div class="p-4 bg-white rounded shadow text-center text-gray-600">لطفاً وارد شوید</div>`;
        loadingEl.classList.add('hidden');
        return;
	}
	
    // 2. ابتدا لیست مکالمات را دریافت می‌کنیم
    const conversations = await fetchConversations();
    conversationPollInterval = setInterval(fetchConversations, 5000); // Poll list
	
    // 3. بررسی می‌کنیم آیا کاربر از صفحه آگهی آمده است
    if (initialPostId) {
        // در لیست مکالمات به دنبال مکالمه‌ای برای این آگهی می‌گردیم
        const existingConv = conversations.find(conv => conv.post_id === parseInt(initialPostId));
		
        if (existingConv) {
            // اگر مکالمه وجود داشت، آن را انتخاب و باز می‌کنیم
            selectConversation({
                id: existingConv.id,
                post_id: existingConv.post_id,
                other_user: { id: existingConv.other_user.id },
                post_title: existingConv.post_title
			});
			} else {
            // اگر مکالمه وجود نداشت، صفحه "شروع گفتگو" را نمایش می‌دهیم
            currentPostId = parseInt(initialPostId);
            currentSellerId = parseInt(initialSellerId);
            renderAdChatPlaceholder(currentPostId, currentSellerId);
		}
		} else if (initialConvId) {
        // اگر مستقیماً با ID مکالمه آمده بود، آن را انتخاب می‌کنیم
        selectedConversationId = parseInt(initialConvId);
        selectConversation({
            id: selectedConversationId,
            post_id: null, // این موارد بعداً در loadMessages پر می‌شوند
            other_user: { id: null }
		});
		} else {
        // در غیر این صورت، صفحه خالی اولیه را نمایش می‌دهیم
        renderEmptyChatPlaceholder();
	}
	
    // Setup event listeners (این بخش بدون تغییر است و به اینجا منتقل شده)
    setupEventListeners();
}
// تابع برای تنظیم event listener ها
function setupEventListeners() {
    sendForm.addEventListener('submit', (e) => onSend(e));
    imageInput.addEventListener('change', onImageSelect);
    if (quickSuggestions) {
        quickSuggestions.addEventListener('click', onQuickSuggestionClick);
	}
    messagesWrapper.addEventListener('scroll', async (e) => {
        if (messagesWrapper.scrollTop < 50 && !fetchingOlder && !endedPages) {
            fetchingOlder = true;
            currentPage++;
            await loadMessages(false, currentPage);
            fetchingOlder = false;
		}
	});
    if (backButton) {
		
		//mainSec.classList.add('mt-15');
		topBack.classList.add('z-9999');
		topBack.classList.remove('z-50');
		if (initialPostId) {
			mainSec.classList.remove('mt-15');
			topBack.classList.remove('z-9999');
			topBack.classList.add('z-50');
		}
        backButton.addEventListener('click', handleBack);
		
	}
    messagesEl.addEventListener('click', handleImageClick);
    if (closeModalButton) {
        closeModalButton.addEventListener('click', closeImageModal);
	}
    // ... (بقیه event listener های مودال تصویر)
}
/**
	* نمایش پیام خوش آمدگویی خاص برای حالتی که از صفحه آگهی آمده‌ایم
*/
function renderAdChatPlaceholder(postId, sellerId) {
	
    // تنظیم هدر موقت
    otherNameEl.textContent = 'شروع گفتگو';
    postImageEl.src = "images/profile-placeholder.jpg";
    postImageEl.classList.remove('hidden'); 
    
    // نمایش پیام ویژه
    messagesEl.innerHTML = `
	<div id='firstChatMessage' class="h-full flex items-center justify-center">
	<div class="text-center text-gray-500 p-8 bg-white/70 backdrop-blur-sm rounded-lg shadow-xl border border-gray-200">
	<svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 mx-auto mb-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
	<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
	</svg>
	<p class="text-lg text-gray-700">اولین پیام خود را ارسال کنید</p>
	<p class="text-sm mt-1">با ارسال اولین پیام، گفتگوی شما با این آگهی آغاز خواهد شد.</p>
	</div>
	</div>
    `;
    
    // نمایش فوتر (برای ارسال پیام)
    if (chatFooter) {
        chatFooter.classList.remove('hidden');
	}
    
    // مطمئن می‌شویم که chatContainer نمایش داده شود
    chatContainer.classList.remove('hidden');
    conversationsContainer.classList.add('hidden');
    mainSec.classList.remove('mt-15');
	//topBack.classList.remove('z-9999');
	topBack.classList.add('z-50');
	//alert('l');
    // در این حالت selectedConversationId نال است اما currentPostId و currentSellerId مقدار دارند.
}
// ===================================
// === Empty Chat/Modal Logic ===
// ===================================

/**
	* نمایش پیام خوش آمدگویی یا انتخاب مکالمه در پنجره چت
*/
function renderEmptyChatPlaceholder() {
    // تنظیم هدر به حالت پیش‌فرض
    renderConversationHeader(null, true); 
	
    // نمایش یک پیام در مرکز messagesEl
    messagesEl.innerHTML = `
	<div class="h-full flex items-center justify-center">
	<div class="text-center text-gray-500 p-8 bg-white/70 backdrop-blur-sm rounded-lg shadow-xl border border-gray-200">
	<svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 mx-auto mb-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
	<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
	</svg>
	<p class="text-sm   text-gray-700">لطفاً یک گفتگو را انتخاب کنید</p>
	<p class="text-xs mt-1">برای مشاهده و ارسال پیام، از لیست سمت راست یک گفتگو را انتخاب نمایید.</p>
	</div>
	</div>
    `;
    
    // مخفی کردن فوتر (بخش ورودی پیام)
    if (chatFooter) {
        chatFooter.classList.add('hidden');
	}
    
    // اطمینان از نمایش ظرف چت در دسکتاپ
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (!isMobile) {
		
        chatContainer.classList.remove('hidden');
		
	}
}

function showImageModal(imageUrl) {
    if (modalImage && imageModal) {
        modalImage.src = imageUrl;
        
        // ۱. پنهان کردن دکمه پیش‌فرض و قدیمی HTML برای جلوگیری از تداخل در دسکتاپ
        const oldCloseBtn = document.querySelector('#closeModalButton');
        if (oldCloseBtn) {
            oldCloseBtn.style.display = 'none'; 
		}
		
        // ۲. پیدا کردن یا ایجاد کانتینر دکمه‌ها دقیقاً درون پدربخشِ تصویر (باکس نسبی)
        const imageWrapper = modalImage.parentElement;
        let controlsContainer = document.querySelector('#modalControlsContainer');
        
        if (!controlsContainer && imageWrapper) {
            controlsContainer = document.createElement('div');
            controlsContainer.id = 'modalControlsContainer';
            // استفاده از کلاس‌های مطلق برای تنظیم دقیق در بالای سمت چپ تصویر در دسکتاپ و موبایل
            controlsContainer.className = 'absolute top-4 left-4 flex items-center gap-2.5 z-50';
            // درج کانتینر قبل از تصویر یا به عنوان فرزند باکس تصویر
            imageWrapper.appendChild(controlsContainer);
		}
		
        // ۳. رندر کردن آیکون‌های جدید و شکیل با بک‌گراند تیره و بلور هوشمند
        if (controlsContainer) {
            controlsContainer.innerHTML = `
			<button id="modalDownloadBtnTop" title="دانلود تصویر"
			class="w-10 h-10 flex items-center justify-center ml-2 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/20 shadow-lg backdrop-blur-md transition-all duration-200 cursor-pointer">
			<svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
			<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v1m-4-4l-4 4m0 0l-4-4m4 4V4" />
			</svg>
			</button>
			
			<button id="modalCloseBtnTop" title="بستن"
			class="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/20 shadow-lg backdrop-blur-md transition-all duration-200 cursor-pointer">
			<svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
			<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
			</svg>
			</button>
            `;
			
            // ۴. مدیریت رویداد دانلود (Blob Fetch) برای دانلود مستقیم بدون باز شدن تب جدید
    document.querySelector('#modalDownloadBtnTop').addEventListener('click', async (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    
    // غیرفعال کردن دکمه و نمایش بارگذاری (مثلاً با کاهش شفافیت)
    btn.style.opacity = '0.5';
    btn.style.pointerEvents = 'none';

    try {
        // ۱. دور زدن کش با پارامتر تصادفی
        const fetchUrl = imageUrl + (imageUrl.includes('?') ? '&' : '?') + 't=' + new Date().getTime();
        
        // ۲. دریافت عکس با fetch
        const response = await fetch(fetchUrl, {
            method: 'GET',
            mode: 'cors', // درخواست CORS صریح
            cache: 'no-store' // جلوگیری از خواندن کش قدیمی
        });
        
        if (!response.ok) throw new Error('Network error or CORS issues');
        const blob = await response.blob();
        
        // ۳. استخراج نام فایل از URL (و حذف پارامترها)
        let fileName = imageUrl.substring(imageUrl.lastIndexOf('/') + 1) || 'image.jpg';
        fileName = fileName.split('?')[0]; 
        
        // ۴. ایجاد Blob URL
        const blobUrl = window.URL.createObjectURL(blob);
        
        // ۵. ایجاد لینک موقت و تنظیم دقیق ویژگی‌ها
        const tempLink = document.createElement('a');
        tempLink.style.display = 'none'; // مخفی کردن لینک
        tempLink.href = blobUrl;
        tempLink.setAttribute('download', fileName);
        
        // ۶. اضافه کردن به سند و کلیک شبیه‌سازی‌شده
        document.body.appendChild(tempLink);
        tempLink.click();
        
        // ۷. تاخیر بسیار مهم: این زمان به مرورگر موبایل اجازه می‌دهد دانلود را شروع کند.
        // بلافاصله حذف کردن، دانلود را در موبایل مختل می‌کند.
        setTimeout(() => {
            if (document.body.contains(tempLink)) {
                document.body.removeChild(tempLink);
            }
            // باطل کردن Blob URL برای آزاد کردن حافظه
            window.URL.revokeObjectURL(blobUrl);
        }, 3000); // ۳ ثانیه تاخیر برای اطمینان بیشتر

    } catch (error) {
        console.error('خطا در دانلود:', error);
        // اگر تمام روش‌ها شکست خورد، به عنوان آخرین راهکار در تب جدید باز می‌شود
        window.open(imageUrl, '_blank');
    } finally {
        // فعال کردن مجدد دکمه
        btn.style.opacity = '1';
        btn.style.pointerEvents = 'auto';
    }
});
            // ۵. مدیریت رویداد دکمه بستن لایت‌باکس جدید
            document.querySelector('#modalCloseBtnTop').addEventListener('click', (e) => {
                e.stopPropagation();
                closeImageModal();
			});
		}
		
        imageModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
	}
}

function handleImageClick(e) {
    const target = e.target;
    // اگر روی تصویر چت کلیک شد
    if (target.tagName === 'IMG' && target.classList.contains('chat-image-clickable')) {
        e.preventDefault();
        e.stopPropagation(); // جلوگیری از باز شدن منوی پیام چت
        
        const imageUrl = target.dataset.originalSrc || target.src;
        showImageModal(imageUrl);
	}
}

// تابع کمکی برای بستن لایت‌باکس (اگر از قبل در فایل شما تعریف نشده است)
function closeImageModal() {
    if (imageModal) {
        imageModal.classList.add('hidden');
        document.body.style.overflow = '';
        if (modalImage) modalImage.src = '';
	}
}



// ===================================
// === Conversation List Logic ===
// ===================================

function handleBack() {
	selectedConversationId = null; 
    if (chatPollInterval) {
        clearInterval(chatPollInterval);
	}
    
    
    conversationsContainer.classList.remove('hidden');
    chatContainer.classList.add('hidden');
	mainSec.classList.add('mt-15');
	topBack.classList.add('z-9999');
	topBack.classList.remove('z-50');
}

async function fetchConversations() {
	try {
		const res = await fetch(`${baseUrl}/chat/conversations`, {
			headers: { 'Authorization': `Bearer ${token}` }
		});
		
		const json = await res.json();
		if (!json.success) return;
		
		let items = json.data.conversations || [];
		
		// 🔴 لاگ ۱: نمایش چت‌ها دقیقاً به همان ترتیبی که از API (سرور) می‌آیند
		//console.log("---------- ۱. دیتای خام دریافتی از سرور ----------");
		//console.table(items.map(c => ({
		//	'آیدی (ID)': c.id,
		//	'عنوان آگهی': c.post_title || 'بدون عنوان',
		//	'سیستمی است؟': c.is_system,
		//	'تاریخ آخرین پیام': c.last_message_at
	//})));
	
	// اعمال مرتب‌سازی هوشمند (سیستمی‌ها اول، سپس بقیه بر اساس جدیدترین تاریخ)
	items.sort((a, b) => {
		const aSystem = a.is_system === true ? 1 : 0;
		const bSystem = b.is_system === true ? 1 : 0;
		
		// اولویت اول: گفتگوهای سیستمی
		if (aSystem !== bSystem) {
			return bSystem - aSystem; 
		}
		
		// اولویت دوم: تاریخ جدیدترین پیام
		const timeA = new Date(a.last_message_at || a.updated_at).getTime() || 0;
		const timeB = new Date(b.last_message_at || b.updated_at).getTime() || 0;
		
		return timeB - timeA; 
	});
	
	// 🟢 لاگ ۲: جدول نهایی مرتب‌شده در حافظه جاوااسکریپت (باید سیستمی ردیف اول باشد)
	//console.log("---------- ۲. آرایه نهایی پس از مرتب‌سازی (Sort) ----------");
	//console.table(items.map(c => ({
	//	'آیدی (ID)': c.id,
	//	'عنوان آگهی': c.post_title || 'بدون عنوان',
	//	'سیستمی است؟': c.is_system,
	//	'تاریخ آخرین پیام': c.last_message_at
//})));

updateConversationsList(items);

return items;

} catch (err) {
console.error("خطا در اجرا یا سورت تابع:", err);
}
}

/**
	* FIX: بازطراحی لیست مکالمات شامل تصویر آگهی و استایل جدید
*/
function renderConversations(items) {
	if (!items.length) {
		conversationsListEl.innerHTML = `<div class="p-4 bg-white rounded shadow text-center text-gray-600">هیچ گفتگویی وجود ندارد</div>`;
		chatContainer.classList.add('hidden'); 
		return;
	}
	
	let isCurrentConvStillAvailable = items.some(conv => conv.id === selectedConversationId);
	const isStartingNewChat = currentPostId && !selectedConversationId;
	if ((!selectedConversationId || !isCurrentConvStillAvailable) && !isStartingNewChat) {
		if (!selectedConversationId) {
			renderEmptyChatPlaceholder();
		}
		if (selectedConversationId && !isCurrentConvStillAvailable) {
			selectedConversationId = null;
			chatPollInterval && clearInterval(chatPollInterval);
			renderEmptyChatPlaceholder();
		}
	}
	// if (!selectedConversationId || !isCurrentConvStillAvailable) {
	// if (!selectedConversationId) {
	// renderEmptyChatPlaceholder();
	// }
	// if (selectedConversationId && !isCurrentConvStillAvailable) {
	// selectedConversationId = null;
	// chatPollInterval && clearInterval(chatPollInterval);
	// renderEmptyChatPlaceholder();
	// }
	// }
	
	
	conversationsListEl.innerHTML = items.map(conv => {
		const other = conv.other_user || {};
		const last = conv.last_message;
		const unread = conv.unread_count || 0;
		const isSelected = conv.id === selectedConversationId;
		
		// بررسی اینکه آیا آخرین پیام سیستمی است یا خیر
		const isSystem = last && last.is_system;
		
		// 1. تعیین تصویر (اگر سیستمی بود لوگو، در غیر این صورت عکس آگهی)
		let postImageUrl = 'images/profile-placeholder.jpg';
		if (isSystem) {
			postImageUrl = 'images/logo.png';
			} else {
			const firstPostPic = conv.post_pics && conv.post_pics.length > 0 ? conv.post_pics[0] : null;
			postImageUrl = firstPostPic ? `${baseUrl}/${firstPostPic.split(':')[0]}` : 'images/profile-placeholder.jpg';
		}
		
		// 2. تعیین عنوان گفتگو (اگر سیستمی بود "پستچی نیساک")
		const conversationTitle = isSystem ? 'پستچی نیساک' : (conv.post_title || 'آگهی نامشخص');
		
		// Style variables
		const bgColor = isSelected ? 'bg-blue-50' : 'bg-white';
		const hoverBg = isSelected ? 'hover:bg-blue-100' : 'hover:bg-gray-50';
		
		// زمان و تاریخ (فقط زمان)
		//const formattedDate = last?.created_at? formatConversationDate(last.created_at): '';
		const formattedDate = formatConversationDate(conv.last_message_at);
		
		return `
		<a href="#" 
		data-conv-id="${conv.id}" 
		data-post-id="${conv.post_id}" 
		data-is_system="${conv.is_system}" 
		data-seller-id="${other.id}"
		data-post-title="${conversationTitle}"
		class="conversation-item block ${bgColor} rounded-xl p-3 transition-all border ${isSelected ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}">
		
		<div class="flex items-center gap-3">
		
		<img src="${postImageUrl}" 
		alt="تصویر آگهی"
		class="w-14 h-14 object-cover rounded-lg flex-shrink-0 border border-gray-200"
		onerror="this.onerror=null; this.src='${isSystem ? 'images/logo.png' : 'images/profile-placeholder.jpg'}';" />
		
		<div class="flex-1 min-w-0">
		
		<div class="text-sm font-medium text-gray-800 truncate">
		${conversationTitle}
		</div>
		
		<div class="flex justify-between items-center mt-1">
		
		<div class="text-xs truncate ${unread > 0 ? 'font-medium text-gray-900' : 'text-gray-600'}">
		${
		last
		? (last.message || (last.image ? '📷 عکس' : ''))
		: 'شروع گفتگو'
		}
		</div>
		
		</div>
		</div>
		
		<div class="flex flex-col items-end justify-between h-14 flex-shrink-0">
		
		<div class="text-xs text-gray-400">
		${formattedDate}
		</div>
		
		${
		unread > 0
		? `<div class="mt-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-xs text-white-im">
		${unread}
		</div>`
		: ``
		}
		
		</div>
		
		</div>
		</a>
		`;
	}).join('');
	
	conversationsListEl.querySelectorAll('.conversation-item').forEach(el => {
		el.addEventListener('click', (e) => {
			e.preventDefault();
			const convData = {
				id: parseInt(el.dataset.convId),
				post_id: parseInt(el.dataset.postId),
				other_user: { id: parseInt(el.dataset.sellerId) },
				post_title: el.dataset.postTitle,
				is_system: el.dataset.is_system
				
			};
			
			mainSec.classList.remove('mt-15');
			topBack.classList.remove('z-9999');
			topBack.classList.add('z-50');
			selectConversation(convData);
		});
	});
	
}

function selectConversation(convData) {
    if (selectedConversationId === convData.id) return;
    
	
    selectedConversationId = convData.id;
    currentPostId = convData.post_id;
    currentSellerId = convData.other_user.id;
    is_system = convData.is_system;
    
    currentPage = 1;
    endedPages = false;
    messagesEl.innerHTML = '';
    
    if (chatPollInterval) {
        clearInterval(chatPollInterval);
	}
	
    // FIX: نمایش فوتر
    if (chatFooter) {
		if( is_system){
			chatFooter.classList.add('hidden');
			callIcon.classList.add('hidden');
			adInfo.classList.add('hidden');
			userName.classList.add('hidden');
			}else{
			chatFooter.classList.remove('hidden');
			callIcon.classList.remove('hidden');
			adInfo.classList.remove('hidden');
			userName.classList.remove('hidden');
		}
        
	}
	
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    
    if (isMobile) {
        conversationsContainer.classList.add('hidden');
	}
    
    chatContainer.classList.remove('hidden');
	
    loadMessages(true);
    chatPollInterval = setInterval(() => loadMessages(false, 1), 5000);
    
    fetchConversations();
}


// ===================================
// === Chat Logic ===
// ===================================

async function loadMessages(isInitial = false, page = 1) {
	if (!selectedConversationId) return;
	
	mainSec.classList.remove('mt-15');
	topBack.classList.remove('z-9999');
	topBack.classList.add('z-50');
	try {
		const res = await fetch(`${baseUrl}/chat/${selectedConversationId}/messages?page=${page}`, {
			headers: { 'Authorization': `Bearer ${token}` }
		});
		const json = await res.json();
		if (!json.success) return;
		
		const conv = json.data.conversation;
		const msgs = json.data.messages || [];
		
		// بروزرسانی آیتم گفتگو (پیام آخر، تاریخ، unread)
		updateConversationItem({
			//	id: conv.id,
			//	last_message: conv.last_message,
			//	last_message_at: conv.last_message_at,
			unread_count: conv.unread_count
		});
		
		otherUser = conv.other_user;
		renderConversationHeader(conv);
		
		const existingIds = new Set(
		Array.from(messagesEl.querySelectorAll('[data-message-id]')).map(n => parseInt(n.dataset.messageId))
		);
		
		// فقط پیام‌های جدید
		//const newMessages = msgs.filter(msg => !existingIds.has(msg.id)).reverse();
		const newMessages = msgs.filter(msg => !existingIds.has(msg.id));
		
		if (newMessages.length === 0) {
			if (page > 1) endedPages = true;
			return;
		}
		
		newMessages.forEach(msg => appendMessage(msg, page > 1,0));
		firstLoad=0;
		// اگر initial load یا صفحه آخر هست، scroll پایین
		if (isInitial || page === 1) {
			requestAnimationFrame(() => {
				const atBottom = messagesWrapper.scrollHeight - messagesWrapper.scrollTop <= messagesWrapper.clientHeight + 20;
				if(atBottom){messagesWrapper.scrollTop = messagesWrapper.scrollHeight;}
				
			});
			handleChatSpacerAndScroll(false); 
    await markSeen();
		}
		
		} catch (err) {
		console.error(err);
	}
}
function renderConversationHeader(conv, isEmpty = false) {
    mainSec.classList.remove('mt-15');
	topBack.classList.remove('z-9999');
	topBack.classList.add('z-50');
    const defaultTitle = isEmpty ? '' : 'گفتگوی جدید';
	
    const postTitle = (conv && conv.post_title) ? conv.post_title : defaultTitle;
	
    if ( conv!=null && conv.userName!='') {
		
        const currentUserId = conv.lid; // آی‌دی کاربر لاگین شده از داخل خود conversation
        
        if (conv.seller_id === currentUserId) {
            userName.textContent = conv.buyer_name || defaultTitle;
        } else if (conv.buyer_id === currentUserId) {
            userName.textContent = conv.seller_name || defaultTitle;
        } else if (conv.userName) {
            userName.textContent = conv.userName;
        }
		
	}
	if (otherNameEl) {
        otherNameEl.textContent = postTitle;
		
	}
	
    if (isEmpty) {
        return;
	}
	const callIcon = document.getElementById('callIcon');
	
	if (callIcon && conv?.other_user?.phone) {
		
		const phone = conv.other_user.phone.replace(/\s+/g, '');
		
		callIcon.style.cursor = 'pointer';
		
		callIcon.onclick = () => {
			window.location.href = `tel:${phone}`;
		};
		
		} else if (callIcon) {
		// اگر شماره وجود ندارد، غیرفعال شود
	//	callIcon.onclick = null;
	//	callIcon.style.opacity = '0.5';
	//	callIcon.style.pointerEvents = 'none';
	}
    // تنظیم تصویر
    if (conv && conv.post_pics && conv.post_pics.length > 0 && postImageEl) {
        const firstImage = conv.post_pics[0];
		const imageUrl = baseUrl+'/' + firstImage.split(':')[0];
        postImageEl.src = imageUrl;
        postImageEl.classList.remove('hidden');
		} else if (postImageEl) {
        postImageEl.src = "images/profile-placeholder.jpg";
		//alert(firstPostPic);
        postImageEl.classList.remove('hidden');
	}
	
    // 🔥 افزودن لینک کلیک
    if (conv && conv.post_id) {
		
        const goToPost = () => {
            window.location.href = `https://nisak.ir/post.html?id=${conv.post_id}`;
		};
		
        if (otherNameEl) {
            otherNameEl.style.cursor = 'pointer';
            otherNameEl.onclick = goToPost;
		}
		
        if (postImageEl) {
            postImageEl.style.cursor = 'pointer';
            postImageEl.onclick = goToPost;
		}
	}
}

function appendMessage(msg, older = false, firstLoad) {
    const id = msg.id;
    // اصلاح: بررسی دقیق‌تر سیستمی بودن پیام (اگر فیلد is_system مثبت بود یا فرستنده نداشت)
	// const isSystem = msg.is_system || msg.sender_id === null; 
    const isSystem = msg.is_system; 
    
    // اصلاح منطق تشخیص فرستنده: اگر سیستمی بود نباید جزو فرستنده‌ها یا دریافت‌کننده‌ها محاسبه شود
    let isReceived = false;
    let isMe = false;
    
    if (!isSystem) {
        isReceived = otherUser && msg.sender_id && msg.sender_id.toString() === otherUser.id.toString();
        isMe = !isReceived;
	}
    
    // وضعیت حذف شده
    const isDeleted = msg.deleted_at !== null && msg.deleted_at !== undefined;
    let msgBody = isDeleted ? "🚫 این پیام حذف شده است" : DOMPurify.sanitize(msg.message || '', {
        USE_PROFILES: { html: true }
	});
	
    let html = '';
	
    if (isSystem) {
        // ساخت باکس شکیل‌تر برای پیام‌های سیستم نیساک همراه با تگ شناسایی
        html = `
        <div data-message-id="${id}" class="w-full flex justify-right my-4 message-item">
		<div class="text-sm text-amber-900 py-2 px-4 bg-amber-50 border border-amber-200 rounded-lg max-w-[85%] md:max-w-[70%] shadow-sm text-right">
		<div class="text-[10px] text-amber-600  mb-1">📢 پستچی نیساک</div>
		<div class="leading-relaxed">${msgBody}</div>
		<div class="text-[9px] text-gray-400 mt-2 leading-none text-left">${formatDate(msg.created_at)}</div>
		</div>
        </div>`;
		} else {
        const bubbleBg = isMe ? 'bg-blue-100' : 'bg-white';
        const bubbleCorners = isMe ? 'rounded-tr-xl rounded-bl-xl' : 'rounded-tl-xl rounded-br-xl';
        const align = isMe ? 'justify-end' : 'justify-start';
        const itemsAlign = isMe ? 'items-end' : 'items-start';
        const border = isMe ? '' : 'border border-gray-200';
        const dateAlign = isMe ? 'text-end' : 'text-start';
        const dateColor = 'text-gray-500';
        
        const imageUrl = (msg.image && !isDeleted) ? (isMe ? `https://admin.nisak.ir${msg.image}` : `https://admin.nisak.ir${msg.image}`) : null;
        const chatImageHtml = imageUrl
        ? `<img src="${imageUrl}" alt="تصویر پیام" class="rounded mb-2 chat-image-clickable cursor-zoom-in" data-original-src="${imageUrl}" />`
        : '';
		
        // بخش نمایش ریپلای
        let replyHtml = '';
        if (msg.reply_to && !isDeleted) {
            let replyText = msg.reply_to.message ? escapeHtml(msg.reply_to.message) : (msg.reply_to.image ? '📷 عکس' : '');
            if (msg.reply_to.deleted_at) replyText = "🚫 پیام حذف شده";
            replyHtml = `
    <div class="reply-target-click bg-gray-100/80 border-r-4 border-blue-500 p-2 rounded-md mb-2 text-xs text-gray-600 cursor-pointer hover:bg-gray-200/80 transition-colors" 
         data-target-id="${msg.reply_to.id}">
        <div class="font-semibold text-blue-600 mb-0.5">پاسخ به:</div>
        <div class="truncate">${escapeHtml(msg.reply_to.message)}</div>
    </div>`;
		}
		
        // برچسب ویرایش شده
        let editedHtml = (msg.edited_at && !isDeleted) ? `<span class="text-[10px] opacity-70 ml-2">(ویرایش شده)</span>` : '';
		
        html = `
        <div data-message-id="${id}" data-id="${id}" class="flex ${align} mb-2 w-full select-none no-select message-item overflow-hidden">
		<div class="max-w-[75%] md:max-w-[60%] flex flex-col ${itemsAlign} overflow-hidden">
		<div class="inline-block ${bubbleBg} ${bubbleCorners} p-3 shadow-sm max-w-full ${border} interactive-bubble cursor-pointer overflow-hidden" data-id="${id}" data-mine="${isMe}" data-text="${msg.message || ''}" data-deleted="${isDeleted}">
		${replyHtml}
		${chatImageHtml}
		
		${msgBody ? `
		<div class="text-sm text-gray-900 block w-full table-layout-fixed" style="word-break: break-all; overflow-wrap: break-word; white-space: pre-wrap;">
		${msgBody} ${editedHtml}
		</div>
		` : ''}
		
		<div class="text-xs ${dateColor} mt-1 ${dateAlign} leading-none">${formatDate(msg.created_at)}</div>
		</div>
		</div>
        </div>`;
	}
	
    // کدهای مدیریت اسکرول شما (بدون تغییر در منطق)
    let atBottom = messagesWrapper.scrollHeight - messagesWrapper.scrollTop <= messagesWrapper.clientHeight + 20;
    if(firstLoad == 1){
        if (older) {
            messagesEl.insertAdjacentHTML('beforeend', html);
			} else {
            const isScrolledToBottom = messagesEl.scrollHeight - messagesEl.scrollTop <= messagesEl.clientHeight + 20;
            messagesEl.insertAdjacentHTML('afterbegin', html);
            if (isScrolledToBottom) {
                messagesEl.scrollTop = messagesEl.scrollHeight;
			}
		}
        messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
		} else {
        if (!older) {
            atBottom = messagesWrapper.scrollHeight - messagesWrapper.scrollTop <= messagesWrapper.clientHeight + 20;
            if(atBottom){
                const isScrolledToBottom = messagesEl.scrollHeight - messagesEl.scrollTop <= messagesEl.clientHeight + 20;
                messagesEl.insertAdjacentHTML('beforeend', html);
                if (isScrolledToBottom) {
                    messagesEl.scrollTop = messagesEl.scrollHeight;
                    messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
				}
				} else {
                messagesEl.insertAdjacentHTML('beforeend', html);
			}
		}
	}
    requestAnimationFrame(() => {
        messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
	});
	
    // بعد از رندر شدن هر پیام جدید، دایو خالی شما را دوباره می‌فرستیم زیرِ پیام جدید
    let spacer = document.getElementById('chat-bottom-spacer');
    if (spacer) {
        messagesEl.appendChild(spacer);
    }

    // اگر کاربر در انتهای صفحه بود یا اولین بارگذاری بود، اسکرول نرم انجام بده
    if (atBottom || firstLoad == 1) {
        handleChatSpacerAndScroll(true);
    }
    
    if (!isSystem) {
        attachLongPressEvent(id);
    }
}
function showNewMessageArrow() {
    const arrow = document.getElementById('newMessageArrow');
    arrow.classList.remove('hidden');
    arrow.classList.add('blink');
	
    arrow.onclick = () => {
		messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
		arrow.classList.add('hidden');
		arrow.classList.remove('blink');
	};
}
// 👇 افکت کوچک برای نشان دادن پیام جدید
function showNewMessageNotification() {
	
    let notif = document.querySelector('#newMessageNotification');
    if (!notif) {
        notif = document.createElement('div');
        notif.id = 'newMessageNotification';
        notif.className = 'fixed bottom-4 right-4 bg-blue-500 text-white px-4 py-2 rounded shadow cursor-pointer animate-bounce';
        notif.textContent = 'پیام جدید';
        notif.addEventListener('click', () => {
            messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
            notif.remove();
		});
        document.body.appendChild(notif);
		
        // بعد از 5 ثانیه ناپدید شود
        setTimeout(() => {
            if (notif) notif.remove();
		}, 5000);
	}
}

async function onSend(e, quickMessage = null) {
	if (e && e.preventDefault) {
		e.preventDefault();
	}
	
	const text = quickMessage || messageInput.value.trim();
	const file = imageInput.files[0];
	
	if (!text && !file) {
		return;
	}
	
	if (sendButton) {
		sendButton.classList.add('hidden');
		sendingSpinner.classList.remove('hidden');
	}
	
	try {
		
		// ----- اضافه شده: مدیریت ویرایش پیام -----
		if (editMessageId) {
			const res = await fetch(`${baseUrl}/chat/message/${editMessageId}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({ message: text })
			});
			const json = await res.json();
			if (!json.success) {
				showToast(json.error || 'ویرایش ناموفق', 'error', 2500);
				} else {
				
				const messageElement = document.querySelector(`div[data-message-id="${editMessageId}"]`);
				if (messageElement) {
					// ۱. آپدیت کردن data-text در حباب پیام (برای اینکه اگر دوباره خواست ویرایش کند، متن جدید را بگیرد)
					const bubbleElement = messageElement.querySelector('.interactive-bubble');
					if (bubbleElement) {
						bubbleElement.setAttribute('data-text', text); // text همان متن جدید است
					}
					
					// ۲. پیدا کردن المان متن و جایگزین کردن متن جدید + برچسب (ویرایش شده)
					const textContainer = messageElement.querySelector('.text-sm.text-gray-900');
					if (textContainer) {
						// اگر تابع escapeHtml دارید از آن استفاده کنید تا تگ‌های مخرب اجرا نشوند
						textContainer.innerHTML = `${text} <span class="text-[10px] opacity-70 ml-2">(ویرایش شده)</span>`;
					}
				}
				
				resetChatAction();
				//showToast('پیام ویرایش شد', 'success', 2500);
				// بارگیری مجدد صفحه اول پیام‌ها برای نمایش تغییرات
				//currentPage = 1;
				//messagesEl.innerHTML = '';
				//loadMessages(true);
				//await loadMessages(false, currentPage); 
			}
			if (sendButton) {
				sendingSpinner.classList.add('hidden');
				sendButton.classList.remove('hidden');
			}
			return; // از متد خارج می‌شویم چون ارسال جدید نیست
		}
		// ----------------------------------------
		const fd = new FormData();
		if (selectedConversationId) {
			fd.append('conversation_id', selectedConversationId);
		}
		else {
			if (!currentPostId || !currentSellerId) {
				showToast('مشکل: شناسه آگهی یا فروشنده یافت نشد', 'error', 2500);
				// ارسال را متوقف کنید
				if (sendButton) {
					sendingSpinner.classList.add('hidden');
					sendButton.classList.remove('hidden');
				}
				return; 
			}
			fd.append('post_id', currentPostId);
			fd.append('seller_id', currentSellerId);
		}
		
		if (text) fd.append('message', text);
		if (file) fd.append('image', file);
		if (typeof replyToMessageId !== 'undefined' && replyToMessageId !== null) {
			fd.append('reply_to_id', replyToMessageId);
		}
		const res = await fetch(`${baseUrl}/chat/send`, {
			method: 'POST',
			headers: { 'Authorization': `Bearer ${token}` },
			body: fd
		});
		const json = await res.json();
		
		if (!json.success) {
			showToast(json.error || 'ارسال ناموفق', 'error', 2500);
			return;
		}
		
		const sentMsg = json.data.message;
		if (json.data.conversation && json.data.conversation.id) {
			// messagesEl.innerHTML = ''; appendMessage(sentMsg, false);
			selectedConversationId = json.data.conversation.id; 
			currentPostId = json.data.conversation.post_id; // برای تمیزی
			currentSellerId = json.data.conversation.other_user.id; // برای تمیزی
			fetchConversations(); // برای به‌روزرسانی لیست چت‌ها
		}
		if (replyToMessageId && !sentMsg.reply_to) {
			sentMsg.reply_to = {
				id: replyToMessageId,
				message: document.querySelector('#actionPreviewText').textContent || ''
			};
		}
		appendMessage(sentMsg, false,0);
		
		if (!quickMessage) {
			messageInput.value = '';
			imageInput.value = null;
		}
		resetChatAction();
		replyToMessageId = null;
		document.querySelector('#actionPreviewBox').classList.add("hidden");
		await markSeen();
		messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
		
		} catch (err) {
		console.error(err);
		showToast('خطای شبکه هنگام ارسال', 'error', 2500);
		
		} finally {
		if (sendButton) {
			sendingSpinner.classList.add('hidden');
			sendButton.classList.remove('hidden');
		}
	}
}
initializeChat();
// تابع کمکی برای فشرده‌سازی هوشمند و بدون افت کیفیت تصویر
async function processAndCompressImage(file) {
    // ۱. بررسی و تبدیل فرمت HEIC آیفون به JPEG در صورت نیاز
    const isHeic = file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif');
    let workingBlob = file;
	
    if (isHeic && typeof heic2any === 'function') {
        try {
            workingBlob = await heic2any({
                blob: file,
                toType: "image/jpeg",
                quality: 0.8 // کیفیت تبدیل اولیه
			});
			} catch (e) {
            console.error("خطا در تبدیل HEIC:", e);
		}
	}
	
    // ۲. فشرده‌سازی و بهینه‌سازی ابعاد با استفاده از Canvas
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(workingBlob);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
				
                // حداکثر ابعاد مجاز برای چت (بدون افت کیفیت در نمایشگرها)
                const MAX_WIDTH = 1600;
                const MAX_HEIGHT = 1600;
				
                // محاسبه ابعاد جدید با حفظ نسبت تصویر (Aspect Ratio)
                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
					}
					} else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
					}
				}
				
                canvas.width = width;
                canvas.height = height;
				
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
				
                // خروجی گرفتن با کیفیت فوق‌العاده و حجم بسیار کم (تنظیم روی 0.82)
                canvas.toBlob((blob) => {
                    if (!blob) {
                        reject(new Error("خطا در ایجاد خروجی تصویر"));
                        return;
					}
                    
                    // تغییر پسوند فایل به jpg در صورت تبدیل از heic
                    const newFileName = isHeic ? file.name.replace(/\.(heic|heif)$/i, '.jpg') : file.name;
                    
                    const compressedFile = new File([blob], newFileName, {
                        type: "image/jpeg",
                        lastModified: Date.now()
					});
                    
                    resolve(compressedFile);
				}, "image/jpeg", 0.82); // 0.82 نقطه طلایی فشرده‌سازی بدون افت کیفیت است
			};
            img.onerror = (err) => reject(err);
		};
        reader.onerror = (err) => reject(err);
	});
}

// تابع اصلی انتخاب تصویر در چت
// تابع کمکی برای مدیریت مودال به صورت Async
function openConfirmationModal() {
    return new Promise((resolve) => {
        const modal = document.getElementById('imageConfirmModal');
        const confirmBtn = document.getElementById('modalConfirmBtn');
        const cancelBtn = document.getElementById('modalCancelBtn');
		
        // نمایش مودال
        modal.classList.remove('hidden');
		
        // اگر کاربر روی تایید کلیک کرد
        confirmBtn.onclick = () => {
            modal.classList.add('hidden');
            resolve(true); // مقدار true برگردانده می‌شود
		};
		
        // اگر کاربر روی انصراف کلیک کرد
        cancelBtn.onclick = () => {
            modal.classList.add('hidden');
            resolve(false); // مقدار false برگردانده می‌شود
		};
	});
}

async function onImageSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
	
    const isHeic = file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif');
	
    // تایید فرمت فایل
    if (!file.type.startsWith('image/') && !isHeic) {
        showToast('فقط فایل تصویر مجاز است', 'error', 2000);
        e.target.value = null; 
        return;
	}
	
    try {
        sendButton.classList.add('hidden');
        sendingSpinner.classList.remove('hidden');
		const isConfirmed = await openConfirmationModal();
        // پردازش، کاهش حجم جادویی و حفظ کیفیت تصویر
        
		
        // 🌟 نمایش مودال تایید و انتظار برای پاسخ کاربر
		
		
        // اگر کاربر انصراف داد (کنسل کرد)
        if (!isConfirmed) {
			
            sendButton.classList.remove('hidden');
            sendingSpinner.classList.add('hidden');
            e.target.value = null; // پاک کردن فایل انتخابی
            return; // توقف ادامه اجرای تابع
		}
		const processedFile = await processAndCompressImage(file);
        // جایگذاری فایل بهینه‌سازی شده در Input اصلی (در صورت تایید)
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(processedFile);
        e.target.files = dataTransfer.files;
		
        // ارسال فایل بهینه شده به سمت سرور
        onSend(null); 
		
		} catch (error) {
        sendButton.classList.remove('hidden');
        sendingSpinner.classList.add('hidden');
        console.error("خطا در فشرده‌سازی چت:", error);
        showToast('خطا در آماده‌سازی تصویر', 'error', 2000);
        e.target.value = null;
	}
}

async function markSeen() {
	if (!selectedConversationId) return; 
	try {
		await fetch(`${baseUrl}/chat/seen`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${token}`
			},
			body: JSON.stringify({ conversation_id: selectedConversationId })
		});
		fetchConversations();
		} catch (err) {
		console.error('markSeen error', err);
	}
}

function onQuickSuggestionClick(e) {
	const button = e.target.closest('button');
	
	if (button) {
		const text = button.textContent.trim();
		if (text) {
			onSend(null, text); 
		}
	}
}

/* ---------- utilities ---------- */
function formatDate(iso) {
	if (!iso) return '';
	try {
		const d = new Date(iso);
		const today = new Date();
		
		// بررسی هماهنگی روز، ماه و سال برای تشخیص اینکه آیا تاریخ برای امروز است یا خیر
		const isToday = d.getDate() === today.getDate() &&
		d.getMonth() === today.getMonth() &&
		d.getFullYear() === today.getFullYear();
		
		if (isToday) {
			// اگر برای امروز بود: فقط ساعت و دقیقه (مثال: ۱۲:۳۰)
			return d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
			} else {
			// اگر روز عوض شده بود: تفکیک تاریخ و زمان برای حذف خودکار کاما (،)
			const datePart = d.toLocaleDateString('fa-IR', { day: 'numeric', month: 'short' });
			const timePart = d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
			
			// خروجی نهایی بدون کاما و فقط با یک فاصله (مثال: ۱۲ خرداد ۱۸:۴۹)
			return `${datePart} ${timePart}`;
		}
		} catch {
		return iso;
	}
}




async function deleteMessageApi(id) {
    try {
        const res = await fetch(`${baseUrl}/chat/message/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
		});
        const json = await res.json();
        if (json.success) {
            // پیدا کردن کانتینر اصلی پیام در صفحه
            const messageElement = document.querySelector(`div.message-item[data-message-id="${id}"]`);
            if (messageElement) {
                // ۱. پیدا کردن حباب پیام (Interactive Bubble)
                const bubble = messageElement.querySelector('.interactive-bubble');
                if (bubble) {
                    // تغییر اتریبیوت به حذف شده برای مسدود شدن منوها
                    bubble.setAttribute('data-deleted', 'true');
                    bubble.setAttribute('data-text', '');
                    
                    // ۲. پیدا کردن و پاکسازی بخش محتوایی داخل حباب
                    // حذف تصویر پیام در صورت وجود
                    const img = bubble.querySelector('img');
                    if (img) img.remove();
                    
                    // حذف بخش ریپلای در صورت وجود
                    const replySection = bubble.querySelector('div[class*="bg-black/10"]');
                    if (replySection) replySection.remove();
					
                    // ۳. به‌روزرسانی متن پیام به اعلان حذف
                    const textContainer = bubble.querySelector('.text-sm.text-gray-900');
                    if (textContainer) {
                        textContainer.innerHTML = "🚫 این پیام حذف شده است";
						} else {
                        // در صورتی که ساختار پیام فقط تصویر بوده و ظرف متنی نداشته، آن را می‌سازیم
                        const newTextContainer = document.createElement('div');
                        newTextContainer.className = "text-sm text-gray-900 flex items-end";
                        newTextContainer.innerHTML = "🚫 این پیام حذف شده است";
                        // قراردادن قبل از بخش زمان پیام
                        const timeContainer = bubble.querySelector('.text-xs');
                        if (timeContainer) {
                            bubble.insertBefore(newTextContainer, timeContainer);
							} else {
                            bubble.appendChild(newTextContainer);
						}
					}
				}
			}
            showToast('پیام حذف شد', 'success', 2500);
			} else {
            showToast(json.error || 'خطا در حذف پیام', 'error', 2500);
		}
		} catch (err) {
        console.error(err);
        showToast('خطای شبکه هنگام حذف', 'error', 2500);
	}
}
function escapeHtml(unsafe) {
	if (!unsafe) return '';
	return unsafe
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
function attachLongPressEvent(messageId) {
    const bubble = document.querySelector(`.interactive-bubble[data-id="${messageId}"]`);
    if (!bubble) return;
	
    const isDeleted = bubble.getAttribute('data-deleted') === 'true';
    if (isDeleted) return; // پیام‌های حذف شده منو ندارند
	
    let pressTimer;
    let startX, startY;
    let isLongPressActivated = false; 
    let hasMoved = false; // برای تشخیص اینکه کاربر اسکرول کرده یا فقط کلیک/تاچ ساده انجام داده
	
    const startPress = (e) => {
        if (e.type === 'mousedown' && e.button !== 0) return; 
		
        isLongPressActivated = false; 
        hasMoved = false; // ریست وضعیت جابجایی
        startX = e.touches ? e.touches[0].clientX : e.clientX;
        startY = e.touches ? e.touches[0].clientY : e.clientY;
        
        pressTimer = setTimeout(() => {
            isLongPressActivated = true; 
            const isMine = bubble.getAttribute('data-mine') === 'true';
            const msgText = bubble.getAttribute('data-text');
            showContextMenu(startX, startY, messageId, isMine, msgText);
		}, 600); 
	};
	
    const cancelPress = () => {
        clearTimeout(pressTimer);
	};
	
    const handleMove = (e) => {
        let currentX = e.touches ? e.touches[0].clientX : e.clientX;
        let currentY = e.touches ? e.touches[0].clientY : e.clientY;
        
        // اگر کاربر انگشت یا ماوس خود را بیشتر از ۱۰ پیکسل جابجا کند (اسکرول فرم یا پیام)
        if (Math.abs(currentX - startX) > 10 || Math.abs(currentY - startY) > 10) {
            clearTimeout(pressTimer);
            hasMoved = true; // کاربر در حال حرکت/اسکرول است، نه کلیک
		}
	};
	
    // --- رویدادهای لمسی (موبایل) ---
    bubble.addEventListener('touchstart', startPress, {passive: true});
    bubble.addEventListener('touchend', cancelPress);
    bubble.addEventListener('touchcancel', cancelPress);
    bubble.addEventListener('touchmove', handleMove, {passive: true});
    
    // --- رویدادهای ماوس (کامپیوتر) ---
    bubble.addEventListener('mousedown', startPress);
    bubble.addEventListener('mouseup', cancelPress);
    bubble.addEventListener('mouseleave', cancelPress);
    bubble.addEventListener('mousemove', handleMove);
	
    // --- مدیریت کلیک ساده (ضربه زدن روی پیام) و لانگ‌پرس دسکتاپ ---
	// --- مدیریت کلیک ساده (ضربه زدن روی پیام) و لانگ‌پرس دسکتاپ ---
    bubble.addEventListener('click', (e) => {
        // 🔴 تغییر مهم: اگر مستقیماً روی عکس کلیک شده، کاری با منوی پیام نداشته باش
        if (e.target.tagName === 'IMG' && e.target.classList.contains('chat-image-clickable')) {
            return;
		}
		
        e.preventDefault();
        e.stopPropagation(); // جلوگیری از رفتارهای تداخلی مرورگر
		
        // ۱. اگر لانگ‌پرس از قبل منو را باز کرده، فقط وضعیت آن را ریست کن
        if (isLongPressActivated) {
            isLongPressActivated = false;
            return;
		}
		
        // ۲. اگر کاربر اسکرول نکرده و یک ضربه/کلیک معمولی زده است
        if (!hasMoved) {
            cancelPress(); // تایمر لانگ‌پرس متوقف شود
            const isMine = bubble.getAttribute('data-mine') === 'true';
            const msgText = bubble.getAttribute('data-text');
            
            // گرفتن موقعیت دقیق کلیک برای نمایش منو در همان نقطه ضربه
            const clickX = e.clientX || startX;
            const clickY = e.clientY || startY;
            
            showContextMenu(clickX, clickY, messageId, isMine, msgText);
		}
	});
    
    // --- رویداد کلیک راست کامپیوتر ---
    bubble.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        cancelPress();
        const isMine = bubble.getAttribute('data-mine') === 'true';
        const msgText = bubble.getAttribute('data-text');
        showContextMenu(e.clientX, e.clientY, messageId, isMine, msgText);
	});
}
// اصلاح در تابع sendMessage یا هر تابعی که پیام را اضافه می‌کند
function appendMessageToUI(messageData) {
    const messagesWrapper = document.getElementById("messagesWrapper");
    const msgElement = createMessageElement(messageData); // تابعی که HTML حباب پیام را می‌سازد
    messagesWrapper.appendChild(msgElement); // همیشه در انتها اضافه شود
    scrollToBottom();
}

function showContextMenu(x, y, messageId, isMine, messageText) {
    // 1. حذف منوهای باز قبلی
    const existingMenu = document.getElementById("messageContextMenu");
    if (existingMenu) existingMenu.remove();
	
    // 2. پیدا کردن المنت حبابی پیام برای سنجش موقعیت آن در صفحه
    const bubble = document.querySelector(`.interactive-bubble[data-id="${messageId}"]`);
    if (!bubble) return;
	
    // دریافت موقعیت دقیق فیزیکی پیام در مرورگر
    const rect = bubble.getBoundingClientRect();
    const screenHeight = window.innerHeight;
    const screenWidth = window.innerWidth;
	
    // 3. ساخت منوی جدید
    const menu = document.createElement("div");
    menu.id = "messageContextMenu";
    menu.className = "fixed bg-white shadow-xl rounded-lg border border-gray-200 overflow-hidden flex flex-col min-w-[150px] select-none transition-all duration-100 animate-pop-in";
    menu.style.zIndex = "99999"; 
	
    // 4. محاسبه تدافعی محور افقی (X) برای جلوگیری از بیرون زدن منو از چپ و راست
    if (x + 160 > screenWidth) x = screenWidth - 170;
    if (x < 10) x = 10;
    menu.style.left = `${x}px`;
	
    // 🎯 5. محاسبه هوشمند جهت باز شدن بر اساس موقعیت عمودی پیام
    // اگر وسط پیام از نیمه صفحه پایین‌تر بود، منو رو به بالا باز می‌شود، در غیر این صورت رو به پایین
    const isInsideLowerHalf = (rect.top + rect.height / 2) > (screenHeight / 2);
	
    if (isInsideLowerHalf) {
        // ⬆️ پیام در پایین صفحه است -> منو چسبیده به بالای پیام قرار گرفته و رو به بالا رشد می‌کند
        menu.style.bottom = `${screenHeight - rect.top + 5}px`;
		} else {
        // ⬇️ پیام در بالای صفحه است -> منو چسبیده به پایین پیام قرار گرفته و رو به پایین رشد می‌کند
        menu.style.top = `${rect.bottom + 5}px`;
	}
	
    // 6. دکمه ریپلای
    const replyBtn = document.createElement("button");
    replyBtn.className = "px-4 py-3 text-sm text-right text-gray-800 hover:bg-gray-100 transition-colors w-full";
    replyBtn.innerHTML = "پاسخ ↩";
    replyBtn.onclick = () => {
        replyToMessageId = messageId;
        editMessageId = null;
        document.querySelector('#actionPreviewLabel').textContent = "پاسخ به:";
        document.querySelector('#actionPreviewText').textContent = messageText || "تصویر";
        document.querySelector('#actionPreviewBox').classList.remove("hidden");
        document.querySelector('#messageInput').focus();
        menu.remove();
	};
    menu.appendChild(replyBtn);
	
    // 7. دکمه کپی متن (اگر پیام متنی باشد)
    if (messageText && messageText.trim() !== "") {
        const copyBtn = document.createElement("button");
        copyBtn.className = "px-4 py-3 text-sm text-right text-gray-800 hover:bg-gray-100 transition-colors border-t border-gray-100 w-full";
        copyBtn.innerHTML = "کپی متن 📋";
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(messageText)
			.then(() => {
				if (typeof showToast === "function") showToast("متن پیام کپی شد", "success", 2000);
			})
			.catch(err => console.error("خطا در کپی: ", err));
            menu.remove();
		};
        menu.appendChild(copyBtn);
	}
	
    // 8. گزینه‌های ویرایش و حذف (فقط پیام‌های من)
    if (isMine) {
        const editBtn = document.createElement("button");
        editBtn.className = "px-4 py-3 text-sm text-right text-gray-800 hover:bg-gray-100 transition-colors border-t border-gray-100 w-full";
        editBtn.innerHTML = "ویرایش ✎";
        editBtn.onclick = () => {
            editMessageId = messageId;
            replyToMessageId = null;
            document.querySelector('#actionPreviewLabel').textContent = "ویرایش پیام:";
            document.querySelector('#actionPreviewText').textContent = messageText;
            document.querySelector('#actionPreviewBox').classList.remove("hidden");
            document.querySelector('#messageInput').value = messageText;
            document.querySelector('#messageInput').focus();
            menu.remove();
		};
        menu.appendChild(editBtn);
		
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "px-4 py-3 text-sm text-right text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100 w-full";
        deleteBtn.innerHTML = "حذف 🗑";
        deleteBtn.onclick = () => {
            if (confirm("آیا از حذف این پیام اطمینان دارید؟")) {
                deleteMessageApi(messageId);
			}
            menu.remove();
		};
        menu.appendChild(deleteBtn);
	}
	
    // اضافه کردن منو به body
    document.body.appendChild(menu);
	
    // بستن منو با هر کلیک یا تاچ دیگه در صفحه
    setTimeout(() => {
        const closeMenu = (e) => {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
                document.removeEventListener('touchstart', closeMenu);
			}
		};
        document.addEventListener('click', closeMenu);
        document.addEventListener('touchstart', closeMenu, {passive: true});
	}, 50);
	}
// اضافه کردن مدیریت کلیک روی پیام‌های ریپلای شده برای اسکرول و چشمک زدن
// مدیریت کلیک روی پیام‌های ریپلای شده برای اسکرول و چشمک زدن بدون باز شدن منوی پیام
document.addEventListener('click', function(e) {
    // پیدا کردن نزدیک‌ترین المان کلیک بر روی ریپلای
    const replyTarget = e.target.closest('.reply-target-click');
    if (!replyTarget) return;

    // 🌟 نکته کلیدی: جلوگیری از انتشار رویداد به کانتینر پیام اصلی و باز شدن منوی حذف/ویرایش
    e.preventDefault();
    e.stopPropagation();

    const targetId = replyTarget.dataset.targetId;
    if (!targetId) return;

    // پیدا کردن پیام اصلی با استفاده از attribute موجود در کانتینر پیام‌ها
    const originalMessageEl = document.querySelector(`[data-message-id="${targetId}"]`);

    if (originalMessageEl) {
        // ۱. اسکرول نرم به سمت پیام اصلی
        originalMessageEl.scrollIntoView({
            behavior: 'smooth',
            block: 'center' // قرار دادن پیام در مرکز صفحه پس از اسکرول
        });

        // پیدا کردن حباب اصلی پیام برای اعمال افکت رنگی
        const bubble = originalMessageEl.querySelector('.interactive-bubble') || originalMessageEl;

        // ۲. حذف کلاس در صورت وجود (برای اجرای مجدد در کلیک‌های بعدی)
        bubble.classList.remove('message-highlight-blink');
        
        // اجبار مرورگر به Reflow برای اعمال مجدد انیمیشن
        void bubble.offsetWidth;

        // ۳. اضافه کردن کلاس افکت چشمک‌زن
        bubble.classList.add('message-highlight-blink');

        // پاکسازی کلاس بعد از اتمام انیمیشن
        setTimeout(() => {
            bubble.classList.remove('message-highlight-blink');
        }, 1600);
    } else {
        if (typeof showToast === 'function') {
            showToast('پیام اصلی یافت نشد (احتمالاً در صفحات قدیمی‌تر است)', 'error', 2000);
        } else {
            console.log('پیام اصلی یافت نشد');
        }
    }
}, true); // 🌟 قرار دادن آرگومان سوم به عنوان true (حالت Capture) برای تقدم بالاتر در رویدادها


function handleChatSpacerAndScroll(smooth = false) {
    if (!messagesEl) return;

    // پیدا کردن یا ساختن دایو خالی مورد نظر شما با ارتفاع ۱۰۰ پیکسل
    let spacer = document.getElementById('chat-bottom-spacer');
    if (!spacer) {
        spacer = document.createElement('div');
        spacer.id = 'chat-bottom-spacer';
        spacer.style.height = '70px';
        spacer.style.width = '100%';
        spacer.style.pointerEvents = 'none'; // برای اینکه مانع کلیک روی بخش‌های دیگر نشود
        messagesEl.appendChild(spacer);
    } else {
        // مطمئن می‌شویم دایو خالی شما همیشه آخرین فرزندِ باکس پیام‌هاست
        messagesEl.appendChild(spacer);
    }

    // استفاده از setTimeout با تاخیر ناچیز (مثلاً ۴۰ میلی‌ثانیه) 
    // این کار به مرورگر فرصت می‌دهد دایو خالی شما را کاملاً رندر کند و سپس اسکرول به انتهای انتهای صفحه انجام شود
    setTimeout(() => {
        if (messagesWrapper) {
            messagesWrapper.scrollTo({
                top: messagesWrapper.scrollHeight,
                behavior: smooth ? 'smooth' : 'auto'
            });
        }
    }, 40);
}
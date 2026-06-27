import { baseUrl, getToken, calculateRelativeTime, showToast } from "../utils/utils.js";
let selectedConversationId = null;
let currentPostId = null;
let currentSellerId = null;
// دریافت پارامترها از URL
const urlParams = new URLSearchParams(window.location.search);
const initialConvId = urlParams.get('conversation_id');
const initialPostId = urlParams.get('post_id');
const initialSellerId = urlParams.get('seller_id');

if (initialConvId) {
    selectedConversationId = parseInt(initialConvId);
}
if (initialPostId) {
    currentPostId = parseInt(initialPostId);
}
if (initialSellerId) {
    currentSellerId = parseInt(initialSellerId);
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
const mainSec = document.querySelector('#mainSec');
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
  sendForm.addEventListener('submit', (e) => onSend(e)); 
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
  alert('ghj');
  mainSec.classList.add('mt-15');
    backButton.addEventListener('click', handleBack);
	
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
	 alert('11');
	mainSec.classList.add('mt-15');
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
                <p class="text-sm mt-1">با ارسال اولین پیام، گفتگوی شما با آگهی **${postId}** آغاز خواهد شد.</p>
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
        imageModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }
}

function closeImageModal() {
    if (imageModal) {
        imageModal.classList.add('hidden');
        document.body.style.overflow = '';
    }
}

function handleImageClick(e) {
    const target = e.target;
    if (target.tagName === 'IMG' && target.classList.contains('chat-image-clickable')) {
        e.preventDefault();
        const imageUrl = target.dataset.originalSrc || target.src;
        showImageModal(imageUrl);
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
}

async function fetchConversations() {
  loadingEl.classList.remove('hidden');
  try {
    const res = await fetch(`${baseUrl}/chat/conversations`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const json = await res.json();
    loadingEl.classList.add('hidden');

    if (!json.success) {
      conversationsListEl.innerHTML = `<div class="p-4 bg-white rounded shadow text-center text-red-500">خطا: ${json.error || 'نامشخص'}</div>`;
      return;
    }
const conversationItems = json.data.conversations || [];
    renderConversations(conversationItems);
	return conversationItems;
  } catch (err) {
    console.error(err);
    loadingEl.classList.add('hidden');
    conversationsListEl.innerHTML = `<div class="p-4 bg-white rounded shadow text-center text-gray-600">خطای شبکه</div>`;
  }
}

/**
 * FIX: بازطراحی لیست مکالمات شامل تصویر آگهی و استایل جدید
 */
function renderConversations(items) {
	alert('ghj');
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
    
    // 1. Get Post Image URL
    const firstPostPic = conv.post_pics && conv.post_pics.length > 0 ? conv.post_pics[0] : null;
    const postImageUrl = firstPostPic ? `${baseUrl}/${firstPostPic}` : 'images/profile-placeholder.jpg';
    
    // Style variables
    const bgColor = isSelected ? 'bg-blue-50' : 'bg-white';
    const hoverBg = isSelected ? 'hover:bg-blue-100' : 'hover:bg-gray-50';

    // زمان و تاریخ (فقط زمان)
    const formattedDate = new Date(conv.last_message_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) || '';

    return `
      <a href="#" 
         data-conv-id="${conv.id}" 
         data-post-id="${conv.post_id}" 
         data-seller-id="${other.id}"
         data-post-title="${conv.post_title}"
         class="conversation-item block ${bgColor} rounded-lg shadow-sm p-3 ${hoverBg} transition border border-transparent ${isSelected ? 'border-blue-300' : ''}">
        
        <div class="flex items-center gap-3"> 
            
            <img src="${postImageUrl}" alt="تصویر آگهی" 
                 class="w-14 h-14 object-cover rounded-md flex-shrink-0 border border-gray-200" 
                 onerror="this.onerror=null; this.src='images/profile-placeholder.jpg';" 
            />
            
            <div class="flex-1 min-w-0">
                
                <div class="text-sm   text-gray-800 line-clamp-1">${conv.post_title || 'آگهی نامشخص'}</div> 
                
                <div class="flex items-end justify-between mt-1">
                    
                    <div class="text-xs truncate ${unread > 0 ? '  text-gray-900' : 'text-gray-600'}">
                        ${last ? (last.is_system ? '[پیام سیستمی]' : (last.message || (last.image ? '📷 عکس' : ''))) : 'شروع گفتگو'}
                    </div>

                   
                </div>
            </div>

            
                ${unread > 0 
                    ? `<div class=" ltr ml-3 text-right flex flex-col items-end flex-shrink-0"><div class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-xs  ">${unread}</div><div class="text-xs text-gray-400 flex-shrink-0 ms-2 pt-2">
                        ${formattedDate}
                    </div></div>` 
                    : `<div class="text-xs text-gray-400 flex-shrink-0 ms-2">
                        ${formattedDate}
                    </div>` // Placeholder to maintain spacing
                }
             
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
              post_title: el.dataset.postTitle
			 
          };
		   mainSec.classList.remove('mt-15');
          selectConversation(convData);
      });
  });

}

function selectConversation(convData) {
    if (selectedConversationId === convData.id) return;
    
    selectedConversationId = convData.id;
    currentPostId = convData.post_id;
    currentSellerId = convData.other_user.id;
    
    currentPage = 1;
    endedPages = false;
    messagesEl.innerHTML = '';
    
    if (chatPollInterval) {
        clearInterval(chatPollInterval);
    }
    
    // FIX: نمایش فوتر
    if (chatFooter) {
        chatFooter.classList.remove('hidden');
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
  if (!selectedConversationId) {
   // renderEmptyChatPlaceholder(); 
    return;
  }

  try {
    const res = await fetch(`${baseUrl}/chat/${selectedConversationId}/messages?page=${page}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const json = await res.json();
    
    if (!json.success) {
      console.error(json);
      showToast(json.error || 'خطا در دریافت پیام‌ها', 'error', 2500);
      return;
    }

    const conv = json.data.conversation;
    const msgs = json.data.messages || [];

    if (msgs.length === 0 && page > 1) {
        endedPages = true;
    }
    
    otherUser = conv.other_user; 
    
    renderConversationHeader(conv);

    if (isInitial) {
      messagesEl.innerHTML = '';
      msgs.slice().forEach(m => appendMessage(m, false)); 
      
      requestAnimationFrame(() => {
        messagesWrapper.scrollTop = messagesWrapper.scrollHeight; 
      });
      await markSeen(); 

    } else if (page > 1) {
      const beforeHeight = messagesWrapper.scrollHeight;
      msgs.reverse().forEach(m => appendMessage(m, true)); 
      const afterHeight = messagesWrapper.scrollHeight;
      messagesWrapper.scrollTop = messagesWrapper.scrollTop + (afterHeight - beforeHeight);

    } else {
      const existingIds = new Set(Array.from(messagesEl.querySelectorAll('[data-message-id]')).map(n => parseInt(n.dataset.messageId)));
      const newMessages = msgs.filter(msg => !existingIds.has(msg.id)).reverse(); 
      
      if (newMessages.length > 0) {
        newMessages.forEach(msg => appendMessage(msg, false)); 
        
        requestAnimationFrame(async () => {
            messagesWrapper.scrollTop = messagesWrapper.scrollHeight;
            await markSeen(); 
        });
      }
    }
  } catch (err) {
    console.error(err);
  }
}

function renderConversationHeader(conv, isEmpty = false) {
    
    const defaultTitle = isEmpty ? 'پیام‌ها' : 'گفتگوی جدید';
    const postTitle = (conv && conv.post_title) ? conv.post_title : defaultTitle;
    
    if (otherNameEl) {
        otherNameEl.textContent = postTitle;
    }
    
    if (isEmpty) {
      //  postImageEl.src = "images/profile-placeholder.jpg"; // Placeholder
      //  postImageEl.classList.remove('hidden'); 
        return;
    }
    
    if (conv && conv.post_pics && conv.post_pics.length > 0 && postImageEl) {
        const firstImage = conv.post_pics[0];
        const imageUrl = 'https://admin.nisak.ir/'+firstImage; 
        postImageEl.src = imageUrl;
        postImageEl.classList.remove('hidden'); 
    } else if (postImageEl) {
        postImageEl.src = "images/profile-placeholder.jpg"; // Placeholder
        postImageEl.classList.remove('hidden'); 
    }
}

function appendMessage(msg, older = false) {
  const id = msg.id;
  const isSystem = msg.is_system;
  
  const isReceived = otherUser && msg.sender_id && msg.sender_id.toString() === otherUser.id.toString();
  const isMe = !isReceived; 

  let html = '';
  
  if (isSystem) {
    html = `
      <div data-message-id="${id}" class="w-full flex justify-center my-4">
          <div class="text-xs text-gray-500 py-1 px-3 bg-gray-200 rounded-full max-w-max">
              ${msg.message || 'پیام سیستمی'}
          </div>
      </div>
    `;
  } else {
    // پیام من (ارسالی - راست چین - پس زمینه آبی)
    if (isMe) {
      
      const bubbleBg = 'bg-blue-100'; 
      const dateColor = 'text-gray-500';
      const bubbleCorners = 'rounded-xl rounded-bl-none'; 
      
      const imageUrl = msg.image ? `https://divar.php-dev.ir${msg.image}` : null;
      const chatImageHtml = imageUrl 
        ? `<img src="${imageUrl}" alt="تصویر پیام" style="width:100%;" class="max-w-xs rounded mb-2 chat-image-clickable cursor-zoom-in" data-original-src="${imageUrl}" />` 
        : '';

      html = `
        <div data-message-id="${id}" class="flex justify-start mb-2">
          <div class="max-w-[75%] md:max-w-[60%] flex flex-col items-start">
            <div class="inline-block ${bubbleBg} ${bubbleCorners} p-3 shadow-sm break-words max-w-full">
              ${chatImageHtml}
              ${msg.message ? `<div class="text-sm text-gray-900">${escapeHtml(msg.message)}</div>` : ''}
              <div class="text-xs ${dateColor} mt-1 text-end leading-none">${formatDate(msg.created_at)}</div>
            </div>
          </div>
        </div>
      `;
    } 
    // پیام طرف مقابل (دریافتی - چپ چین - پس زمینه سفید)
    else {
      const bubbleBg = 'bg-white'; 
      const dateColor = 'text-gray-500';
      const bubbleCorners = 'rounded-xl rounded-br-none'; 
      
      const imageUrl = msg.image ? `${msg.image}` : null;
      const chatImageHtmlReceived = imageUrl 
        ? `<img src="${imageUrl}" alt="تصویر پیام" class="max-w-xs rounded mb-2 chat-image-clickable cursor-zoom-in" data-original-src="${imageUrl}" />` 
        : '';
      
      html = `
        <div data-message-id="${id}" class="flex justify-end mb-2">
          <div class="max-w-[75%] md:max-w-[60%] flex flex-col items-end">
            <div class="inline-block ${bubbleBg} ${bubbleCorners} p-3 shadow-sm break-words max-w-full border border-gray-200">
              ${chatImageHtmlReceived}
              ${msg.message ? `<div class="text-sm text-gray-900">${escapeHtml(msg.message)}</div>` : ''}
              <div class="text-xs ${dateColor} mt-1 text-start leading-none">${formatDate(msg.created_at)}</div>
            </div>
          </div>
        </div>
      `;
    }
  }

  if (older) {
    messagesEl.insertAdjacentHTML('afterbegin', html);
  } else {
    messagesEl.insertAdjacentHTML('beforeend', html);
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
	 messagesEl.innerHTML = ''; 
      selectedConversationId = json.data.conversation.id; 
      currentPostId = json.data.conversation.post_id; // برای تمیزی
      currentSellerId = json.data.conversation.other_user.id; // برای تمیزی
      fetchConversations(); // برای به‌روزرسانی لیست چت‌ها
    }
    
    appendMessage(sentMsg, false);
    
    if (!quickMessage) {
        messageInput.value = '';
        imageInput.value = null;
    }
    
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
function onImageSelect(e) {
  const file = e.target.files[0];
  if (file) {
    if (!file.type.startsWith('image/')) {
      showToast('فقط فایل تصویر مجاز است', 'error', 2000);
      e.target.value = null; 
      return;
    }
    onSend(new Event('submit')); 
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
    return d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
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
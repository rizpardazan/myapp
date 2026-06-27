import {
    baseUrl,
    getToken,
    calculateRelativeTime,
    showToast,
    getUrlSearchParam
} from "../utils/utils.js";

/* ---------------------------
	GLOBAL STATE
---------------------------- */
let conversationId = getUrlSearchParam("conversation_id");
let messagesPage = 1;
let loadingOldMessages = false;
let autoRefreshInterval = null;
let editMessageId = null;
let replyToMessageId = null;
const actionPreviewBox = document.getElementById("actionPreviewBox");
const actionPreviewLabel = document.getElementById("actionPreviewLabel");
const actionPreviewText = document.getElementById("actionPreviewText");
const cancelActionBtn = document.getElementById("cancelActionBtn");
/* DOM ELEMENTS */
const conversationsContainer = document.getElementById("conversationsContainer");
const messagesContainer = document.getElementById("messagesWrapper");
const chatHeader = document.getElementById("chatHeader");
const sendBtn = document.getElementById("sendBtn");
const messageInput = document.getElementById("messageInput");
const loadingOldMessagesEl = document.getElementById("loadingOldMessages");
const backToAllPosts = document.querySelector('#backToAllPosts');
backToAllPosts.addEventListener('click', () => {
	history.back()
});


cancelActionBtn.addEventListener("click", () => {
    resetChatAction();
});

function resetChatAction() {
    editMessageId = null;
    replyToMessageId = null;
    actionPreviewBox.classList.add("hidden");
    messageInput.value = "";
    messageInput.focus();
}
/* ---------------------------
	INIT
---------------------------- */
document.addEventListener("DOMContentLoaded", () => {
    if (!getToken()) {
        showToast("ابتدا وارد حساب شوید", "error", 2000);
        return;
	}
	
    loadConversations();     // لیست مکالمه‌ها
    if (conversationId) {
        loadConversationData();
        loadMessages();
	}
	
    setupScrollToLoadOlder();
    autoRefreshInterval = setInterval(loadNewMessages, 20000);
});

/* ---------------------------
	LOAD CONVERSATIONS (LEFT SIDEBAR)
---------------------------- */
async function loadConversations() {
    try {
        const response = await fetch(`${baseUrl}/chat/conversations`, {
            headers: { Authorization: `Bearer ${getToken()}` }
		});
		
        const data = await response.json();
        conversationsContainer.innerHTML = "";
		
        data.data.forEach(conv => {
            const el = document.createElement("div");
            el.className =
			"p-4 cursor-pointer hover:bg-gray-100 flex justify-between items-center";
			
            el.innerHTML = `
			<div>
			<div class="font-medium text-sm">${conv.ad.title}</div>
			<div class="text-xs text-gray-500 mt-1">
			${conv.last_message ? conv.last_message.body : "—"}
			</div>
			</div>
			
			<div class="text-xs text-gray-400">
			${conv.last_message ? calculateRelativeTime(conv.last_message.created_at) : ""}
			</div>
            `;
			
            el.onclick = () => {
                window.location.href = `/chat.html?conversation_id=${conv.id}`;
			};
			
            conversationsContainer.appendChild(el);
		});
		
		} catch (e) {
        console.error("Failed to load conversations", e);
	}
}

/* ---------------------------
	LOAD CONVERSATION HEADER
---------------------------- */
async function loadConversationData() {
    try {
        const response = await fetch(`${baseUrl}/chat/conversations/${conversationId}`, {
            headers: { Authorization: `Bearer ${getToken()}` }
		});
		
        const data = await response.json();
        chatHeader.textContent = data.data.ad.title;
		
		} catch (e) {
        console.error("Failed to load conversation", e);
        chatHeader.textContent = "خطا در بارگذاری مکالمه";
	}
}

/* ---------------------------
	LOAD MESSAGES (PAGINATED)
---------------------------- */
async function loadMessages() {
    try {
        const response = await fetch(
		`${baseUrl}/chat/messages/${conversationId}?page=${messagesPage}`,
		{
			headers: { Authorization: `Bearer ${getToken()}` }
		}
        );
		
        const data = await response.json();
		
        if (messagesPage === 1) {
            messagesContainer.innerHTML = "";
		}
		
        renderMessages(data.data.data, false);
		
        if (messagesPage === 1) {
            scrollToBottom();
		}
		
		} catch (e) {
        console.error("Failed to load messages", e);
	}
}

/* ---------------------------
	RENDER MESSAGES
---------------------------- */
function renderMessages(messages, prepend = false) {
    messages.forEach(msg => {
        // اگر سیستم پیام deleted_at برگرداند، متن را تغییر می‌دهیم
        const isDeleted = msg.deleted_at !== null && msg.deleted_at !== undefined;
        let msgBody = isDeleted ? "🚫 این پیام حذف شده است" : (msg.body || msg.message);
        
        // تشخیص اینکه پیام برای خودمان است یا طرف مقابل
        // نکته: اگر از is_sender استفاده میکنید همین متغیر مناسب است
        const isMine = msg.is_sender || msg.sender_id == currentUser.id; 

        const bubble = document.createElement("div");
        bubble.className = `max-w-[75%] rounded px-3 py-2 text-sm shadow relative no-select flex flex-col mb-2
            ${isMine ? "bg-red-500 text-white self-end ml-auto" : "bg-gray-200 text-gray-800"}`;
        
        // اگر پیام ریپلای به پیام دیگری است
        if (msg.reply_to && !isDeleted) {
            const replyBox = document.createElement("div");
            replyBox.className = "bg-black/10 rounded p-1 mb-1 text-xs truncate border-l-2 border-white/50";
            replyBox.textContent = msg.reply_to.message || msg.reply_to.body;
            bubble.appendChild(replyBox);
        }

        const textSpan = document.createElement("span");
        textSpan.textContent = msgBody;
        bubble.appendChild(textSpan);

        // اگر ویرایش شده است
        if (msg.edited_at && !isDeleted) {
            const editedBadge = document.createElement("span");
            editedBadge.className = "text-[10px] opacity-70 ml-2 self-end mt-1";
            editedBadge.textContent = "(ویرایش شده)";
            bubble.appendChild(editedBadge);
        }

        if (prepend) {
            messagesContainer.prepend(bubble);
        } else {
            messagesContainer.appendChild(bubble);
        }

        // --- منطق لمس طولانی (Long Press) ---
        if (!isDeleted) {
            let pressTimer;
            const startPress = (e) => {
                pressTimer = setTimeout(() => {
                    showContextMenu(e, msg.id, isMine, msgBody);
                }, 600); // 600 میلی‌ثانیه برای تشخیص لمس طولانی
            };
            const cancelPress = () => clearTimeout(pressTimer);

            bubble.addEventListener('touchstart', startPress);
            bubble.addEventListener('touchend', cancelPress);
            bubble.addEventListener('touchmove', cancelPress);
            bubble.addEventListener('mousedown', startPress);
            bubble.addEventListener('mouseup', cancelPress);
            bubble.addEventListener('mouseleave', cancelPress);
            bubble.addEventListener('contextmenu', (e) => e.preventDefault()); // جلوگیری از منوی مرورگر
        }
    });
}
function showContextMenu(event, messageId, isMine, messageText) {
    // بستن منوهای باز قبلی
    const existingMenu = document.getElementById("messageContextMenu");
    if (existingMenu) existingMenu.remove();

    const menu = document.createElement("div");
    menu.id = "messageContextMenu";
    menu.className = "absolute bg-white shadow-lg rounded-lg border border-gray-200 overflow-hidden z-50 w-32 flex flex-col";
    
    // موقعیت یابی منو
    const touch = event.touches ? event.touches[0] : event;
    menu.style.left = `${touch.clientX}px`;
    menu.style.top = `${touch.clientY}px`;

    // گزینه پاسخ (برای همه پیام‌ها)
    const replyBtn = document.createElement("button");
    replyBtn.className = "px-4 py-2 text-sm text-right text-gray-700 hover:bg-gray-100 transition-colors";
    replyBtn.textContent = "پاسخ ↩";
    replyBtn.onclick = () => {
        replyToMessageId = messageId;
        editMessageId = null;
        actionPreviewLabel.textContent = "پاسخ به:";
        actionPreviewText.textContent = messageText;
        actionPreviewBox.classList.remove("hidden");
        messageInput.focus();
        menu.remove();
    };
    menu.appendChild(replyBtn);

    // گزینه‌های ویرایش و حذف فقط برای پیام‌های کاربر
    if (isMine) {
        const editBtn = document.createElement("button");
        editBtn.className = "px-4 py-2 text-sm text-right text-gray-700 hover:bg-gray-100 transition-colors border-t border-gray-100";
        editBtn.textContent = "ویرایش ✎";
        editBtn.onclick = () => {
            editMessageId = messageId;
            replyToMessageId = null;
            actionPreviewLabel.textContent = "ویرایش پیام:";
            actionPreviewText.textContent = messageText;
            actionPreviewBox.classList.remove("hidden");
            messageInput.value = messageText;
            messageInput.focus();
            menu.remove();
        };
        menu.appendChild(editBtn);

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "px-4 py-2 text-sm text-right text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100";
        deleteBtn.textContent = "حذف 🗑";
        deleteBtn.onclick = () => {
            if (confirm("آیا از حذف این پیام اطمینان دارید؟")) {
                deleteMessageApi(messageId);
            }
            menu.remove();
        };
        menu.appendChild(deleteBtn);
    }

    document.body.appendChild(menu);

    // با کلیک در هر جای دیگر صفحه، منو بسته شود
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 10);
}
/* ---------------------------
	AUTO REFRESH (NEW MESSAGES)
---------------------------- */
async function loadNewMessages() {
    try {
        const response = await fetch(
		`${baseUrl}/chat/messages/${conversationId}?page=1`,
		{
			headers: { Authorization: `Bearer ${getToken()}` }
		}
        );
		
        const data = await response.json();
        messagesContainer.innerHTML = "";
        renderMessages(data.data.data);
        scrollToBottom();
		
		} catch (e) {
        console.error("Auto-refresh failed", e);
	}
}

/* ---------------------------
	LOAD OLDER MESSAGES ON SCROLL TOP
---------------------------- */
function setupScrollToLoadOlder() {
    messagesContainer.addEventListener("scroll", async () => {
        if (messagesContainer.scrollTop < 40 && !loadingOldMessages) {
            loadingOldMessages = true;
            messagesPage++;
			
            loadingOldMessagesEl.classList.remove("hidden");
			
            await loadMessages();
			
            loadingOldMessagesEl.classList.add("hidden");
            loadingOldMessages = false;
		}
	});
}

/* ---------------------------
	SEND MESSAGE
---------------------------- */
sendBtn.addEventListener("click", sendMessage);
messageInput.addEventListener("keydown", e => {
    if (e.key === "Enter") sendMessage();
});

async function sendMessage(e) {
    if (e) e.preventDefault(); // اگر از فرم سابمیت می‌شود
    
    const text = messageInput.value.trim();
    if (!text) return;

    // اگر در حالت ویرایش هستیم
    if (editMessageId) {
        try {
            await fetch(`${baseUrl}/chat/messages/${editMessageId}`, {
                method: "PUT", // متد آپدیت در کنترلر
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${getToken()}`,
                },
                body: JSON.stringify({ message: text }),
            });
            resetChatAction();
            loadNewMessages(); // رفرش پیام‌ها
        } catch (e) {
            showToast("خطا در ویرایش پیام", "error", 2000);
        }
        return;
    }

    // بدنه ریکوئست برای ارسال پیام جدید یا پاسخ
    const requestBody = { message: text };
    if (replyToMessageId) {
        requestBody.reply_to_id = replyToMessageId; // مقداری که در فرم ریکوئست بک‌اند تعریف شده
    }

    try {
        await fetch(`${baseUrl}/chat/messages`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${getToken()}`,
            },
            body: JSON.stringify({
                conversation_id: conversationId, // ارسال آیدی مکالمه
                ...requestBody
            }),
        });

        resetChatAction();
        loadNewMessages();
        loadConversations();
    } catch (e) {
        console.error("Failed to send message", e);
        showToast("ارسال پیام انجام نشد", "error", 2000);
    }
}

// تابع حذف پیام (تماس با API)
async function deleteMessageApi(id) {
    try {
        const response = await fetch(`${baseUrl}/chat/messages/${id}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${getToken()}` }
        });
        
        if (response.ok) {
            loadNewMessages(); // بازسازی لیست پیام‌ها پس از حذف
        }
    } catch (e) {
        showToast("خطا در حذف پیام", "error", 2000);
    }
}
/* ---------------------------
	HELPERS
---------------------------- */
function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

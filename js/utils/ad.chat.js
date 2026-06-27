// ad.chat.js

import { getToken, showToast } from "../utils/utils.js"; // baseUrl حذف شد

const chatBtn = document.querySelector('#chatBtn');

chatBtn?.addEventListener('click', async (e) => {
  const postId = e.currentTarget.dataset.postId;
  const sellerId = e.currentTarget.dataset.sellerId;
  const token = getToken();

  if (!token) {
    showToast('برای ارسال پیام ابتدا وارد شوید', 'warning', 3000);
    // redirect to login page if you have one
    return;
  }

  // === منطق ایجاد مکالمه حذف می‌شود ===
  /* try {
    const res = await fetch(`${baseUrl}/chat/create`, { ... });
    const json = await res.json();
    if (!json.success) { ... }
    const conversation = json.data.conversation;
    // ...
  } catch (err) { ... }
  */
  // ===================================

  // === فقط هدایت به صفحه چت با پارامترهای لازم ===
  const url = new URL(window.location.origin + '/chat.html'); // آدرس به فایل صحیح تغییر یافت
  url.searchParams.set('post_id', postId);
  url.searchParams.set('seller_id', sellerId);
  // conversation_id را ارسال نمی‌کنیم چون هنوز ساخته نشده
  
  window.location.href = url.toString();
});
import { baseUrl, getToken, showToast } from "../../utils/utils.js";

const nameInput = document.querySelector('#name');
const bioInput = document.querySelector('#bio');
const realstateInput = document.querySelector('#realstate');
const profileForm = document.querySelector('#profile-edit-form');
const submitBtn = document.querySelector('#submit-btn');
const loader = document.querySelector('#loader');

// ۱. دریافت اطلاعات فعلی کاربر
const fetchUserProfile = async () => {
    loader.classList.remove('hidden');
    try {
        const res = await fetch(`${baseUrl}/v1/auth/me`, {
            headers: {
                Authorization: `Bearer ${getToken()}`
            }
        });

        if (res.ok) {
            const result = await res.json();
            const user = result.data.user;
            
            nameInput.value = user.name || '';
            bioInput.value = user.bio || '';
			
           realstateInput.checked = user.realstate == 1 ? user.realstate : false;
        } else {
            showToast('خطا در بارگذاری اطلاعات کاربری', 'error');
        }
    } catch (error) {
        showToast('خطا در اتصال به سرور', 'error');
    } finally {
        loader.classList.add('hidden');
    }
};

// ۲. بروزرسانی پروفایل
const handleUpdateProfile = async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const bio = bioInput.value.trim();
    const realstate = realstateInput.checked;

    if (name.length < 3) {
        showToast('نام باید حداقل ۳ کاراکتر باشد', 'warning');
        return;
    }

    // حالت Loading دکمه
    submitBtn.innerHTML = '<div class="size-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>';
    submitBtn.disabled = true;

    try {
        // آدرس API را با توجه به بک‌اندر خود چک کنید (معمولاً /v1/users/profile یا /v1/auth/update)
        const res = await fetch(`${baseUrl}/v1/users`, { 
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${getToken()}`
            },
            body: JSON.stringify({ name, bio, realstate })
        });

        if (res.ok) {
            showToast('تغییرات با موفقیت ذخیره شد', 'success');
        } else {
            const errData = await res.json();
            showToast(errData.message || 'خطا در ثبت تغییرات', 'error');
        }
    } catch (error) {
        showToast('خطای شبکه. دوباره تلاش کنید', 'error');
    } finally {
        submitBtn.innerHTML = 'ذخیره تغییرات';
        submitBtn.disabled = false;
    }
};

// اجرای اولیه
window.addEventListener('load', () => {
    // بررسی لاگین بودن
    if (!getToken()) {
        window.location.href = 'login.html';
        return;
    }
    
    fetchUserProfile();
    profileForm.addEventListener('submit', handleUpdateProfile);
});
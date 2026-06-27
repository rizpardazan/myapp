import {sendCode, verifyOtp} from "./auth.js";
import {
    hideModal,
    saveToLocalStorage,
    showToast, showModal
} from "./utils.js";
import {showDivarMenu} from "../pages/shared.js";
import {startChatNotificationPolling} from "../pages/main.js";

window.addEventListener('load', () => {
	
	
    // add login modal to html
    (() => {
        const isLoginModalExists = document.querySelector('#login-modal');
        const loginModalTemplate = `
		<!--login modal-->
		<section id="login-modal" class="fixed bottom-0 left-0 right-0 sm:inset-0 flex justify-center items-center z-100 hidden">
		<div class="w-full sm:w-125 max-h-150 bg-bgGray rounded-md shadow-box">
		<header class="flex flex-col gap-y-5 py-6 px-6 shadow-one">
		<div class="flex items-center justify-between">
		<h3 class="text-primary  cursor-pointer">ورود به حساب کاربری</h3>
		<div id="loginModalXBtn"
		class=" p-1.5 rounded-full text-xs hover:bg-white/5 hover:text-white">
		<svg class="size-5">
		<use href="#x-mark"></use>
		</svg>
		</div>
		</div>
		</header>
		<main class="py-11 px-6">
		<div id="login-content-step1">
		<h4 class="text-secondary  ">شمارهٔ موبایل خود را وارد کنید</h4>
		<p class="text-secondary text-sm pt-8 pb-6">
		برای استفاده از امکانات نیساک، لطفاً شمارهٔ موبایل خود را وارد کنید. کد تأیید به این شماره پیامک خواهد
		شد.
		</p>
		<div class="relative">
		<input id="mobile-number" type="text" inputmode="numeric" maxlength="11" autocomplete="off" placeholder="شماره موبایل"
    class="w-full py-2 pr-2 pl-2 text-sm text-primary border border-secondary rounded-md direction-ltr placeholder:text-secondary placeholder:direction-rtl placeholder:text-right hover:border-primary">
		<span style='display:none;' class="absolute top-2 left-2 inline-flex items-center justify-center px-2 py-1 rounded-full text-primary bg-secondary/10 text-xs"></span>
		<span id="mobile-number-error" class="pt-1 text-red text-xs"></span>
		</div>
		<span  style='display:none;'  class="block text-xs  text-secondary pt-6">
		<a href="#" class="text-red">شرایط استفاده خدمات</a>
		و
		<a href="#" class="text-red">حریم خصوصی</a>
		نیساک را میپذیرم.
		</span>
		</div>
		<div id="login-content-step2" class="hidden">
		<h4 class="text-secondary  ">کد تایید را وارد کنید</h4>
		<p class="text-secondary text-sm pt-8 pb-6">
		کد تایید به شماره <span id="users-phone-number"></span> را وارد کنید.
		</p>
		<div class="relative">
		<input id="otp-code" type="text" inputmode="numeric" maxlength="4"  autocomplete="off" placeholder="کد تایید 4 رقمی"
    class="w-full py-2 px-2 text-sm text-primary border border-secondary rounded-md direction-ltr placeholder:text-secondary placeholder:direction-rtl placeholder:text-right hover:border-primary">
		</div>
		<div class="flex justify-between items-center mt-4">
		<span id="otp-code-error" class="pt-1 text-red text-xs"></span>
		<button id="back-to-step1" class="bg-[#ededed] text-secondary py-1 px-2 rounded-full text-xs cursor-pointer hover:bg-[#333]/70">تغییر شماره موبایل</button>
		</div>
		</div>
		</main>
		<footer class="flex justify-end shadow-one bg-bgGray border-t border-secondary/20 p-4">
		<div id="login-footer-step1" class="">
		<button id="submit-number-btn" class="h-10 w-25 flex justify-center items-center  white bg-red py-1.5 px-6 hover:bg-[#c35767] transition-colors rounded-sm border-0 cursor-pointer">
		تایید
		</button>
		</div>
		<div id="login-footer-step2" class="flex items-center hidden">
		<div id="request-timer" class="flex gap-x-6 items-center pl-10 text-secondary/50 text-sm ">
		<span>درخواست مجدد</span>
		<span id="timer"></span>
		</div>
		<button id="resend-code-btn" class="h-10 w-35 flex justify-center items-center  black py-1 px-6 ml-4 text-red hover:bg-red/5 transition-colors rounded-sm border border-red cursor-pointer hidden">
		درخواست کد
		</button>
		<button id="verify-otp" class="h-10 w-25 flex justify-center items-center  white bg-red py-1.5 px-8 hover:bg-[#c35767] transition-colors rounded-sm border-0 cursor-pointer">
		ورود
		</button>
		</div>
		</footer>
		</div>
		</section>
        `
		
        if (!isLoginModalExists) {
            document.body.insertAdjacentHTML("beforeend", loginModalTemplate);
		}
		
	})();
	const mobileInput = document.getElementById('mobile-number');
const errorSpan = document.getElementById('mobile-number-error');
const verifyBtn = document.getElementById('submit-number-btn');
const sanitizeNumericInput = (input, maxLength) => {
    let value = input.value;

    // ۱. تبدیل اعداد فارسی و عربی به انگلیسی
    const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
    const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
    
    value = value.replace(/[۰-۹]/g, d => persianDigits.indexOf(d))
                 .replace(/[٠-٩]/g, d => arabicDigits.indexOf(d));

    // ۲. حذف هر چیزی که عدد نیست (حروف، فاصله، نشانه)
    value = value.replace(/\D/g, '');

    // ۳. محدود کردن طول رشته (احتیاطی)
    if (maxLength && value.length > maxLength) {
        value = value.substring(0, maxLength);
    }

    // ۴. اعمال مقدار نهایی به اینپوت
    input.value = value;
};

// اعمال روی فیلدها
const mobileField = document.getElementById('mobile-number');
const otpField = document.getElementById('otp-code');

[mobileField, otpField].forEach(field => {
    if (field) {
        field.addEventListener('input', function() {
            const limit = this.id === 'mobile-number' ? 11 : 4;
            sanitizeNumericInput(this, limit);
        });
    }
});
	const loginModal = document.querySelector('#login-modal');
	const modalContent = loginModal.querySelector(':scope > div');
	const loginModalContainer = document.querySelector('#login-modal');
    // در HTML شما، محتوای مودال اولین فرزند div داخل #login-modal است:
    const loginModalContent = loginModalContainer.querySelector('.bg-bgGray'); 
    
    // **اصلاح Listener برای بستن مودال با کلیک خارج از محتوا**
    loginModalContainer.addEventListener('click', (event) => {
		
        // اگر عنصر کلیک شده، شامل محتوای مودال نباشد
        if (!loginModalContent.contains(event.target)) { 
            // اگر خود کانتینر محتوا کلیک شده باشد (مخصوصاً در حالت موبایل با عرض کامل)
            if (event.target !== loginModalContent) {
                hideModal('login-modal');
			}
		}
	});
	
	const citiesModal = document.querySelector('#login-modal');
	const citiesModalContent = citiesModal.querySelector('.bg-bgGray');
	
	citiesModal.addEventListener('click', (event) => {
		
		if (!citiesModalContent.contains(event.target)) {
			hideModal('login-modal');
		}
	});
    const loginModalBtn = document.querySelector('#login-btn');
    const loginModalXBtn = document.querySelector('#loginModalXBtn');
    const mobileNumber = document.querySelector('#mobile-number');
    const mobileNumberError = document.querySelector('#mobile-number-error');
    const usersPhoneNumber = document.querySelector('#users-phone-number');
    const submitNumberBtn = document.querySelector('#submit-number-btn');
    const backToStep1 = document.querySelector('#back-to-step1');
    const requestTimer = document.querySelector('#request-timer');
    const timerElm = document.querySelector('#timer');
    const resendCodeBtn = document.querySelector('#resend-code-btn');
    const otpCode = document.querySelector('#otp-code');
    const verifyOtpBtn = document.querySelector('#verify-otp');
    const otpCodeError = document.querySelector('#otp-code-error');
    const logoutBtn = document.querySelector('#logoutBtn');
    const loginBtnMobile = document.querySelector('#loginBtnMobile');
    const logoutBtnMobile = document.querySelector('#logoutBtnMobile');
	const toEnglishDigits = (str) => {
		return str.replace(/[۰-۹٠-٩]/g, (d) => "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(d) % 10);
	};
    let loginTimer;
verifyBtn.disabled = true;
verifyBtn.style.opacity = '0.5';
verifyBtn.style.cursor = 'not-allowed';




mobileInput.addEventListener('input', function (e) {
    // ۱. تبدیل اعداد به انگلیسی و حذف کاراکترهای غیر عددی
    let value = toEnglishDigits(e.target.value);
    value = value.replace(/\D/g, ''); // فقط عدد باقی بماند
    e.target.value = value; // برگرداندن مقدار تمیز شده به اینپوت

    let errorMessage = "";
    let isValid = false;

    // ۲. بررسی منطق شروع با صفر و تعداد ارقام
    if (value.length > 0) {
        if (value[0] !== '0') {
            errorMessage = "شماره موبایل باید با صفر شروع شود";
        } else if (value.length > 1 && value[1] !== '9') {
            errorMessage = "شماره موبایل معتبر نیست (باید با ۰۹ شروع شود)";
        } else if (value.length < 11) {
            errorMessage = "شماره موبایل باید ۱۱ رقم باشد";
        } else if (value.length === 11) {
            // بررسی دقیق‌تر با Regex
            if (/^09\d{9}$/.test(value)) {
                isValid = true;
                errorMessage = "";
            } else {
                errorMessage = "فرمت شماره اشتباه است";
            }
        }
    }

    // ۳. نمایش خطا و مدیریت دکمه
    errorSpan.textContent = errorMessage;
    
    if (isValid) {
        verifyBtn.disabled = false;
        verifyBtn.style.opacity = '1';
        verifyBtn.style.cursor = 'pointer';
        mobileInput.classList.remove('border-red-500'); // اگر کلاس رنگ خطا دارید
        mobileInput.classList.add('border-green-500');
    } else {
        verifyBtn.disabled = true;
        verifyBtn.style.opacity = '0.5';
        verifyBtn.style.cursor = 'not-allowed';
        mobileInput.classList.remove('border-green-500');
        if (errorMessage !== "") mobileInput.classList.add('border-red-500');
    }
});	
    loginModalBtn?.addEventListener('click', (e) => {
        openLoginModal();
        otpCode.value = '';
	});
	
    loginBtnMobile?.addEventListener('click', (e) => {
        openLoginModal();
        otpCode.value = '';
	});
	
    loginModalXBtn?.addEventListener('click', (e) => {
        hideModal('login-modal');
	});
	
    submitNumberBtn?.addEventListener('click', async () => {
      //  const enteredNumber = mobileNumber.value;
		
		const rawValue = mobileNumber.value.trim(); // دریافت مقدار خام
		const enteredNumber = toEnglishDigits(rawValue); // تبدیل به انگلیسی
		
		const isNumberValid = /^09\d{9}$/.test(enteredNumber);
		
		
        submitNumberBtn.innerHTML = '<div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div>';
        submitNumberBtn.setAttribute('disabled', 'true');
		
        if (isNumberValid) {
            mobileNumberError.textContent = '';
            mobileNumber.classList.replace('border-red', 'border-secondary');
			
            const isCodeSend = await sendCode(enteredNumber);
            if (isCodeSend) {
                goToLoginStep(2);
                usersPhoneNumber.textContent = enteredNumber;
				
                setLoginCodeTimer(120);
				} else {
                mobileNumberError.textContent = 'شماره تماس معتبر نیست.';
                mobileNumber.classList.replace('border-secondary', 'border-red');
			}
			} else {
            mobileNumberError.textContent = 'شماره تماس معتبر نیست.';
            mobileNumber.classList.replace('border-secondary', 'border-red');
		}
		
        submitNumberBtn.innerHTML = 'تایید';
        submitNumberBtn.removeAttribute('disabled');
		
	});
	
    backToStep1?.addEventListener('click', () => {
        goToLoginStep(1);
        mobileNumber.focus();
        clearInterval(loginTimer);
	});
	
    resendCodeBtn?.addEventListener('click', async () => {
        resendCodeBtn.innerHTML = '<div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div>';
        resendCodeBtn.setAttribute('disabled', 'true');
		
		
        const isCodeSend = await sendCode(toEnglishDigits(mobileNumber.value));
        if (isCodeSend) {
            resendCodeBtn.classList.add('hidden');
            requestTimer.classList.remove('hidden');
			
            setLoginCodeTimer(120);
            showToast('کد تایید ارسال شد.', 'success', 2000)
		}
		
        resendCodeBtn.innerHTML = 'درخواست کد';
        resendCodeBtn.removeAttribute('disabled');
		
	});
	
    verifyOtpBtn?.addEventListener('click', async () => {
        const enteredOtp = otpCode.value;
        const isOtpValid = /^\d{4}$/.test(enteredOtp);
		
        verifyOtpBtn.innerHTML = '<div class="size-4 border-4 border-t-red border-gray-300 rounded-full animate-spin"></div>';
        verifyOtpBtn.setAttribute('disabled', 'true');
		
        if (isOtpValid) {
            otpCodeError.textContent = '';
            otpCode.classList.replace('border-red', 'border-secondary');
			
			
            const token = await verifyOtp(toEnglishDigits(mobileNumber.value), enteredOtp);
			
            if (token) {
                saveToLocalStorage('token', token);
                verifyOtpBtn.innerHTML = 'ورود';
                hideModal('login-modal');
                otpCode.value = '';
				
                await showDivarMenu();
				startChatNotificationPolling();
                showToast('با موفقیت وارد شدید.', 'success', 3000)
				} else {
                otpCodeError.textContent = 'کد تایید معتبر نیست.';
                otpCode.classList.replace('border-secondary', 'border-red');
			}
			
			} else {
            otpCodeError.textContent = 'کد تایید معتبر نیست.';
            otpCode.classList.replace('border-secondary', 'border-red');
		}
		
        verifyOtpBtn.innerHTML = 'ورود';
        verifyOtpBtn.removeAttribute('disabled');
		
	});
	
    logoutBtn?.addEventListener('click', async () => {
        logout('./main.html');
	});
	
    logoutBtnMobile?.addEventListener('click', async () => {
        logout('./main.html');
	});
	
    const setLoginCodeTimer = (timerCount) => {
		
        resendCodeBtn.classList.add('hidden');
        requestTimer.classList.remove('hidden');
		
        timerElm.textContent = timerCount;
        loginTimer = setInterval(() => {
            if (timerCount === 0) {
                clearInterval(loginTimer);
                requestTimer.classList.add('hidden');
                resendCodeBtn.classList.remove('hidden');
			}
			
            timerCount--;
            timerElm.textContent = timerCount;
		}, 1000);
	}
	
});

const goToLoginStep = (step) => {
	
    const loginContentStep1 = document.querySelector('#login-content-step1');
    const loginContentStep2 = document.querySelector('#login-content-step2');
    const loginFooterStep1 = document.querySelector('#login-footer-step1');
    const loginFooterStep2 = document.querySelector('#login-footer-step2');
	
    if (step === 1){
        loginContentStep1.classList.remove('hidden');
        loginFooterStep1.classList.remove('hidden');
        loginContentStep2.classList.add('hidden');
        loginFooterStep2.classList.add('hidden');
		}else if (step === 2){
        loginContentStep1.classList.add('hidden');
        loginFooterStep1.classList.add('hidden');
        loginContentStep2.classList.remove('hidden');
        loginFooterStep2.classList.remove('hidden');
	}
}

const openLoginModal = () => {
    goToLoginStep(1);
    document.querySelector('#mobile-number').value = '';
    document.querySelector('#mobile-number').focus();
    document.querySelector('#otp-code').value = '';
    showModal('login-modal');
}

const logout = (destination) => {
    Swal.fire({
        title: 'از حساب خود خارج میشوید؟',
        icon: 'question',
        showCancelButton: true,
        cancelButtonText: 'خیر',
        showConfirmButton: true,
        confirmButtonText: 'بله',
        reverseButtons: true,
        customClass: {
            popup: '!bg-bgGray',
            title: '!text-xl !text-white',
            confirmButton: '!bg-red !text-white !px-8 !py-2.5',
            cancelButton: '!bg-transparent !border !border-secondary !text-secondary !px-8 !py-2'
		}
		}).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('token');
            location.href = destination;
		}
	});
}

export {
    openLoginModal,
    logout
}


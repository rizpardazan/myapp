import {getMe, verifyUser} from "../../utils/auth.js";

window.addEventListener('load', async () => {
    const loader = document.querySelector('#loader');
    const verified = document.querySelector('#verified');
    const notVerified = document.querySelector('#notVerified');
    const verifyPhone = document.querySelector('#verifyPhone');
    const verifyNationalCode = document.querySelector('#verifyNationalCode');
    const errorText = document.querySelector('#errorText');
    const verifyBtn = document.querySelector('#verifyBtn');
    const verificationDate = document.querySelector('#verificationDate');

    const user = await getMe();

    if (user.verified) {
        notVerified.classList.add('hidden');
        verified.classList.remove('hidden');
        verificationDate.innerHTML = user.verificationTime.slice(0, 10).split('-').reverse().join("-");
    }else {
        notVerified.classList.remove('hidden');
        verified.classList.add('hidden');
        verifyPhone.innerHTML = user.phone;
    }

    loader.classList.add('hidden');

    verifyBtn.addEventListener('click', async () => {
        const enteredNationalCode = verifyNationalCode.value;
        const isNationalCodeValid = /^[0-9]{10}$/.test(enteredNationalCode);

        if (isNationalCodeValid) {
            const isVerified = await verifyUser(enteredNationalCode);
            if (isVerified) {
                notVerified.classList.add('hidden');
                verified.classList.remove('hidden');
            }else {
                errorText.innerHTML = 'کد ملی معتبر نیست.';
            }
        }else {
            errorText.innerHTML = 'کد ملی معتبر نیست.';
        }

    })


})
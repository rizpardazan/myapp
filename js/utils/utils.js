//const baseUrl = "https://divarapi.liara.run";
const baseUrl = "https://admin.nisak.ir/api";

const saveToLocalStorage = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
}

const getFromLocalStorage = (key) => {
    return JSON.parse(localStorage.getItem(key));
}

const calculateRelativeTime = (date) => {
    const now = new Date();
    const createdDate = new Date(date);

    const timeDifference = now - createdDate;
    const min = Math.floor(timeDifference / 1000 / 60);
    const hour = Math.floor(min / 60);
    const day = Math.floor(hour / 24);
    const month = Math.floor(day / 30);
    const year = Math.floor(month / 12);

    if (min < 1){
        return "لحظاتی قبل";
    } else if (min < 15) {
        return `دقایقی قبل`;
    }else if (min < 30) {
        return `یک ربع قبل`;
    } else if (min < 45) {
        return `نیم ساعت قبل`;
    }else if (hour < 1) {
        return `45 دقیقه قبل`;
    } else if (day < 1){
        return `${hour} ساعت قبل`;
    } else if (month < 1){
        return `${day} روز قبل`;
    } else if (year < 1){
        return `${month} ماه قبل`;
    } else {
        return `${year} سال قبل`;
    }
}

const setUrlSearchParam = (param, value, reload = true) => {
    const url = new URL(location.href);
    const searchParam = url.searchParams;

    searchParam.set(param, value);

    if (reload) {
        location.href = url.href;
    }else {
        window.history.replaceState({}, "", url);
    }
}

const getUrlSearchParam = (param) => {
    const url = new URL(location.href);

    return url.searchParams.get(param);
}

const deleteUrlSearchParam = (param, reload = true) => {
    const url = new URL(location.href);
    const searchParam = url.searchParams;

    searchParam.delete(param);

    if (reload) {
        location.href = url.href;
    }else{
        window.history.replaceState({}, "", url);
    }
}

const showModal = (id) => {
    document.querySelector(`#${id}`)?.classList.remove('hidden');
    document.querySelector('#modal-overlay').classList.remove('hidden');
}

const hideModal = (id) => {
    document.querySelector(`#${id}`)?.classList.add('hidden');
    document.querySelector('#modal-overlay')?.classList.add('hidden');
}

const showToast = (title, icon, timer) => {
	if(timer==0 || timer==null || timer==''){timer=2000;}
    Swal.fire({
        toast: true,
        position: 'top-start',
        icon: icon,
        title: title,
        showConfirmButton: false,
        timer: timer,
        theme: 'dark',
        // background: `${icon === 'success' ? '#22c55e' : '#ef4444'}`,
        customClass: {
            popup: 'mt-15',
        }
    });

}

const getToken = () => {
    return getFromLocalStorage('token') || null;
}

const showQuestionModal = (title, callback) => {
    Swal.fire({
        title: title,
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
            callback();
        }
    });
}
function numberToPersianWords(input) {
    if (!input) return '';

    const map = {
        '۰':'0','۱':'1','۲':'2','۳':'3','۴':'4',
        '۵':'5','۶':'6','۷':'7','۸':'8','۹':'9',
        '٠':'0','١':'1','٢':'2','٣':'3','٤':'4',
        '٥':'5','٦':'6','٧':'7','٨':'8','٩':'9'
    };

    let num = input.toString()
        .replace(/[۰-۹٠-٩]/g, d => map[d])
        .replace(/[^0-9]/g, '');

    if (num === '' || num === '0') return 'صفر';

    const units = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون', 'کوادریلیون', 'کوینتیلیون'];

    const ones = ['', 'یک','دو','سه','چهار','پنج','شش','هفت','هشت','نه'];
    const tens = ['', '', 'بیست','سی','چهل','پنجاه','شصت','هفتاد','هشتاد','نود'];
    const teens = ['ده','یازده','دوازده','سیزده','چهارده','پانزده','شانزده','هفده','هجده','نوزده'];
    const hundreds = ['', 'صد','دویست','سیصد','چهارصد','پانصد','ششصد','هفتصد','هشتصد','نهصد'];

    const threeDigit = n => {
        let r = '';
        const h = Math.floor(n / 100);
        const t = n % 100;
        const o = n % 10;

        if (h) r += hundreds[h];
        if (t >= 10 && t <= 19) {
            if (r) r += ' و ';
            r += teens[t - 10];
        } else {
            const ten = Math.floor(t / 10);
            if (ten) {
                if (r) r += ' و ';
                r += tens[ten];
            }
            if (o) {
                if (r) r += ' و ';
                r += ones[o];
            }
        }
        return r;
    };

    const chunks = [];
    while (num.length) {
        chunks.unshift(parseInt(num.slice(-3)));
        num = num.slice(0, -3);
    }

    return chunks
        .map((c, i) =>
            c ? `${threeDigit(c)} ${units[chunks.length - i - 1] || ''}`.trim() : null
        )
        .filter(Boolean)
        .join(' و ') + ' تومان';
}

export {
    baseUrl,
    saveToLocalStorage,
    getFromLocalStorage,
    calculateRelativeTime,
    setUrlSearchParam,
    getUrlSearchParam,
    deleteUrlSearchParam,
    hideModal,
    showModal,
    showToast,
    getToken,
    numberToPersianWords,
    showQuestionModal
}
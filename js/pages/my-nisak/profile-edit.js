import { baseUrl, getToken, showToast } from "../../utils/utils.js";

const nameInput = document.querySelector('#name');
const bioInput = document.querySelector('#bio');
const address = document.querySelector('#address');
const realstateInput = document.querySelector('#realstate');
const profileForm = document.querySelector('#profile-edit-form');
const submitBtn = document.querySelector('#submit-btn');
const loader = document.querySelector('#loader');
let mapView = {x: 38.07407586603276, y: 46.298284134336015}
const realstateCheckbox = document.getElementById('realstate');
const locationSection = document.getElementById('businessLocationSection');
const pdes = document.getElementById('pdes');
const pAddress = document.getElementById('pAddress');

realstateCheckbox.addEventListener('change', function () {

    if (this.checked) {
        locationSection.classList.remove('hidden');
        pdes.classList.remove('hidden');
        pAddress.classList.remove('hidden');

        // اگر نقشه داری و باید resize شود
        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
        }, 200);

    } else {
        locationSection.classList.add('hidden');
        pdes.classList.add('hidden');
        pAddress.classList.add('hidden');
    }

});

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
            address.value = user.address || '';
			
			realstateInput.checked = user.realstate == 1 ? user.realstate : false;
			if(user.realstate == 1){locationSection.classList.remove('hidden'); pdes.classList.remove('hidden'); pAddress.classList.remove('hidden');}
		    mapView = user.map || {x: 38.07407586603276, y: 46.298284134336015};
			var app = new Mapp({
				element: "#app",
				presets: {
					latlng: {
						lat: mapView.x,
						lng: mapView.y
					},
					zoom: 13
				},
				apiKey: "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiIsImp0aSI6Ijk2MmYzZTljNjZmMWVlNTA2NzlmY2U0YWNiYzhjMjU4NWUyM2RlNmI4MjRmNzczZGEzYmI0MWFjMWMwM2ZlYWE5YTEyZGE2YzBjMjk5MDk1In0.eyJhdWQiOiIzNjQ3NSIsImp0aSI6Ijk2MmYzZTljNjZmMWVlNTA2NzlmY2U0YWNiYzhjMjU4NWUyM2RlNmI4MjRmNzczZGEzYmI0MWFjMWMwM2ZlYWE5YTEyZGE2YzBjMjk5MDk1IiwiaWF0IjoxNzY4ODMzNjc3LCJuYmYiOjE3Njg4MzM2NzcsImV4cCI6MTc3MTMzOTI3Nywic3ViIjoiIiwic2NvcGVzIjpbImJhc2ljIl19.oN4-pPk07shH0GeNkTJR8tXS01-IKATUI79b1k6jM4ya9FvADHyvZMFphXDkwo-Emp1jqZSrJ4j7XJiwfYyMQGk9jBmv9MWK4Jbvj7bxuWG4lBzfVd0zEN9r3BKtBX7MUuEk7xFUsMejF1QlhbrjT413-Kq9GzkIzaogOmBmJFJJ8-_piWvVWiSMZn9szoVIhCblGf58E1H-9cu9du-iLyXaeNLUXGvyV46UYDYnLN2dKCHEvQyz_BJ59mmHbA3Fylf2GQpLxOBRhWgxpWQ_VfnH3gEwoVAhOIc7mJKxX0gvaUFJ7HVcBoaJbiDY07xfsXihg0Mtj2V4IQztiSZ3lA"
			});
			app.addLayers();
			
			// Add in a crosshair for the map
			var crosshairIcon = L.icon({
				iconUrl: '/images/marker-icon-2x-red.png',
				iconSize:     [20, 25], // size of the icon
				iconAnchor:   [17, 35], // point of the icon which will correspond to marker's location
			});
			
			var crosshairMarker = new L.marker(app.map.getCenter(), {icon: crosshairIcon, clickable:false});
			crosshairMarker.addTo(app.map);
			
			// Move the crosshair to the center of the map when the user pans
			app.map.on('move', function(e) {
				const targetLatLng = app.map.getCenter();
				crosshairMarker.setLatLng(app.map.getCenter());
				mapView = {
					x: targetLatLng.lat,
					y: targetLatLng.lng,
				};
			});
			
			crosshairMarker.on('click', function(event){
				console.log(event.latlng)
			});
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
    const addressVal = address.value.trim();
    const realstate = realstateInput.checked;

    if (name.length < 3) {
        showToast('نام باید حداقل ۳ کاراکتر باشد', 'warning');
        return;
    }

    submitBtn.innerHTML =
        '<div class="size-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>';
    submitBtn.disabled = true;

    try {
        const res = await fetch(`${baseUrl}/v1/users`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${getToken()}`
            },
            body: JSON.stringify({
                name,
                bio,
                addressVal,
                realstate,
                location: mapView   // ✅ این خط مهم است
            })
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
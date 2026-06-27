import {getMe, isLogin} from "../../utils/auth.js";
import {logout} from "../../utils/login.js";
const myDivarBackBtn = document.getElementById('myDivarBackBtn');
window.addEventListener('load', async () => {

    const phoneNumberMyDivarSidebar = document.querySelector('#phoneNumberMyDivarSidebar');
    const myDivarLogout = document.querySelector('#myDivarLogout');
   // const myDivarBackBtn = document.querySelector('#myDivarBackBtn');
    
    const newPostBtn = document.querySelector('.newPostBtn');

    if (!await isLogin()) {
        location.href = '../main.html';
    }

    const user = await getMe();
    phoneNumberMyDivarSidebar.innerHTML = `تلفن ${user.phone}`;

    // logout
    myDivarLogout.addEventListener('click', () => {
        logout('../main.html');
    });

    // back
	if(myDivarBackBtn){
    myDivarBackBtn.addEventListener('click', () => {

        //location.href = '../main.html';
		 history.back();
    });
	}
    // new post
    newPostBtn.addEventListener('click', () => {
	
        location.href = '../new-post.html';
    })
})
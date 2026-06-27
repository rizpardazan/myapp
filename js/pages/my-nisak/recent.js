import {baseUrl, calculateRelativeTime, getFromLocalStorage} from "../../utils/utils.js";
import {getPostById, showPosts} from "../../utils/posts.js";

window.addEventListener('load', async () => {
    const loader = document.querySelector('#loader');
    const noRecent = document.querySelector('#noRecent');
    const myRecentContainer = document.querySelector('#myRecentContainer');

    const recentSeens = getFromLocalStorage('recent');
    let recentPosts = [];

    if (recentSeens?.length) {
        for (const i in recentSeens) {
            const response = await getPostById(recentSeens[i]);
            recentPosts.push(response.data.post);
        }
    }

    loader.classList.add('hidden');

    if (recentPosts.length) {
        noRecent.classList.add('hidden');
        myRecentContainer.classList.remove('hidden');

        myRecentContainer.innerHTML = '';
        recentPosts.forEach((post) => {
            myRecentContainer.insertAdjacentHTML("beforeend",
                `
                <div class="ad-card">
                    <article>
                        <a href="../post.html?id=${post._id}" class="content">
                            <div class="info">
                                <h3 class="title">${post.title}</h3>
                                <div class="card-footer">
                                    <div class="details">
                                        <p>${post.dynamicFields[0].data}</p>
                                        <p>${post.price === 0 ? 'توافقی' : post.price.toLocaleString() + ' تومان '}</p>
                                    </div>
                                    <div class="time-location">
                                        <span class="red-text">${calculateRelativeTime(post.createdAt)}</span>
                                        <span> در ${post.city.name}, ${post.neighborhood?.name}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="image">
                                ${
                    post.pics.length ?
                        `
                                            <img class="!size-full" src="${baseUrl}/${post.pics[0].path}" alt="">
                                        `
                        :
                        `
                                            <div class="!size-full flex items-center justify-center bg-stone-900/40">
                                               <img src="../images/no-camera.png" alt="">
                                            </div> 
                                        `
                }
                               
                            </div>
                        </a>
                    </article>
                </div>
            `
            );
        })
    }else {
        noRecent.classList.remove('hidden');
        myRecentContainer.classList.add('hidden');
    }

});
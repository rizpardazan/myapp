import {deleteNote, getUserNotes} from "../../utils/posts.js";
import {baseUrl, showQuestionModal} from "../../utils/utils.js";
import Pagination from "../../utils/pagination.js";

window.addEventListener('load', async () => {

    const loader = document.querySelector('#loader');
    const myNotesContainer = document.querySelector('#myNotesContainer');

    let {posts, paginationData} = await getUserNotes(1);

    loader.classList.add('hidden');

    showPostsWithNotes(posts, myNotesContainer);

    const pagination = new Pagination({
        container: '#paginationContainer',
        page: +paginationData.page,
        totalPages: paginationData.totalPages,
        onPageChange: async (newPage) => {
            ({posts, paginationData} = await getUserNotes(newPage));
            showPostsWithNotes(posts, myNotesContainer);
            document.documentElement.scrollTo({
                top: 0,
                behavior: "smooth"
            });
            console.log(posts)
        }
    });

    myNotesContainer.addEventListener('click', (event) => {
        const deleteBtn = event.target.closest('.postNoteDelete');
        if (!deleteBtn) return;

        showQuestionModal(
            'یادداشت حذف شود؟',
            async () => {
                await deleteNote(deleteBtn.dataset.id);
                posts = posts.filter(post => post.note._id !== deleteBtn.dataset.id);

                if (posts.length === 0 && +paginationData.page > 1) {
                    ({posts, paginationData} = await getUserNotes(+paginationData.page - 1));

                } else {
                    ({posts, paginationData} = await getUserNotes(+paginationData.page));
                }

                pagination.reset(+paginationData.page, paginationData.totalPages);
                showPostsWithNotes(posts, myNotesContainer);
            }
        )
    });

})

const showPostsWithNotes = (posts, parent) => {
    const noNote = document.querySelector('#noNote');
    const paginationContainer = document.querySelector('#paginationContainer');

    if (posts.length) {
        noNote.classList.add('hidden');
        parent.classList.remove('hidden');
        paginationContainer.classList.remove('hidden')

        parent.innerHTML = '';

        posts.forEach((post) => {

            parent.insertAdjacentHTML("beforeend",
                `
                    <article>
                        <div class="relative">
                        <a href="#" class="flex gap-x-4 border border-secondary/20 p-4">
                            <div class="image">
                                ${
                    post.pics.length ?
                        `
                                            <img src="${baseUrl}/${post.pics[0].path}" class="size-34" alt="">
                                        `
                        :
                        `
                                            <div class="size-34 flex items-center justify-center bg-stone-900/40">
                                                <img src="../images/no-camera.png" alt="">
                                            </div>
                                        `
                }
                            </div>
                            <div>
                                <h2 class="text-secondary text-xl py-3">${post.title}</h2>
                                <span class="line-clamp-3 leading-[20px] overflow-hidden text-secondary/80 text-xs">
                                    ${post.note.content}
                                </span>
                            </div>
                        </a>
                        <div data-id="${post.note._id}" class="postNoteDelete absolute bottom-4 left-4 cursor-pointer text-secondary hover:text-primary">
                            <svg class="size-5">
                                <use href="#trash"></use>
                            </svg>
                        </div>
                    </div>
                    </article>
                `
            );

        });

    } else {
        noNote.classList.remove('hidden');
        parent.classList.add('hidden');
        paginationContainer.classList.add('hidden')

    }

}
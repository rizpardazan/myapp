import {isLogin} from "../utils/auth.js";
import {getCategories, showCategoriesForNewPost, getAllSubCategories} from "../utils/categories.js";

window.addEventListener('load', async () => {

    const loader = document.querySelector('#loader');
    const newPostCategories = document.querySelector('#newPostCategories');
    const showDescriptionBtn = document.querySelector('#showDescriptionBtn');
    const pageBack = document.querySelector('#pageBack');
    const categorySearchInput = document.querySelector('#categorySearchInput');
    const categorySearchNotFound = document.querySelector('#CategorySearchNotFound');
    const categorySearchResultContainer = document.querySelector('#categorySearchResultContainer');
    const categorySearchXMark = document.querySelector('#categorySearchXMark');
    const categorySearchResult = document.querySelector('#categorySearchResult');


    if (!await isLogin()) {
        location.href = 'main.html';
        return;
    }

    const res = await Promise.allSettled([getCategories(), getAllSubCategories()]);

    const categories = res[0].value;
    const subCategories = res[1].value;

    loader.classList.add('hidden');

    showCategoriesForNewPost(categories, newPostCategories);

    showDescriptionBtn.addEventListener('change', () => {
        const categoryDescriptions = document.querySelectorAll('.categoryDescription');
        if (showDescriptionBtn.checked) {
            categoryDescriptions.forEach((categoryDescription) => {
                categoryDescription.classList.remove('hidden');
            });
        } else {
            categoryDescriptions.forEach((categoryDescription) => {
                categoryDescription.classList.add('hidden');
            });
        }
    });

    // show sub category
    document.addEventListener('click', (event) => {
    const categoryBtn = event.target.closest('.category');
    if (!categoryBtn) return;
    const categoryId = categoryBtn.dataset.id;

    const category = categories.find(category => category._id === categoryId);

    if (category) {
        const subCats = category.subCategories ?? []; // اگر undefined بود، آرایه خالی قرار بده
        if (subCats.length > 0) {
            showCategoriesForNewPost(subCats, newPostCategories, 'همه دسته ها', 'all');
        } else {
            location.href = `register-post.html?category=${categoryId}`;
        }
    } else {
        const allSubCategories = categories.flatMap(category => category.subCategories ?? []);
        const subCategory = allSubCategories.find(subCategory => subCategory._id === categoryId);

        if (subCategory) {
            const subCats = subCategory.subCategories ?? [];
            if (subCats.length > 0) {
                showCategoriesForNewPost(subCats, newPostCategories, subCategory.title, subCategory.parent);
            } else {
                location.href = `register-post.html?category=${categoryId}`;
            }
        } else {
            location.href = `register-post.html?category=${categoryId}`;
        }
    }
});


    // back to category
    document.addEventListener('click', (event) => {
        const backBtn = event.target.closest('.backBtn');
        if (!backBtn) return;

        const id = backBtn.dataset.id;

        if (id === 'all') {
            showCategoriesForNewPost(categories, newPostCategories);
        } else {
            const category = categories.find(category => category._id === id);

            showCategoriesForNewPost(category.subCategories, newPostCategories, 'همه دسته ها', 'all');
        }

    });

    // back to main page
    pageBack.addEventListener('click', () => {
        history.back();
    });

    // category search
    categorySearchInput.addEventListener('keyup', (event) => {
        const searchValue = event.target.value;

        if (searchValue.trim() !== ""){
            categorySearchXMark.classList.remove('hidden');

            const searchedCategories = subCategories.filter(subCategory => subCategory.title.startsWith(searchValue) || subCategory.description.includes(searchValue));

            if (searchedCategories.length) {
                categorySearchResultContainer.classList.remove('hidden');
                categorySearchNotFound.classList.add('hidden');

                showCategoriesForNewPost(searchedCategories, categorySearchResult)
            }else {
                categorySearchNotFound.classList.remove('hidden');
                categorySearchResultContainer.classList.add('hidden');
            }
        }else {
            categorySearchXMark.classList.add('hidden');
            categorySearchNotFound.classList.add('hidden');
            categorySearchResultContainer.classList.add('hidden');
        }

    });

    categorySearchXMark.addEventListener('click', () => {
        categorySearchInput.value = '';
        categorySearchNotFound.classList.add('hidden');
        categorySearchResultContainer.classList.add('hidden');
        categorySearchXMark.classList.add('hidden');
        categorySearchResult.innerHTML = '';
    });
});


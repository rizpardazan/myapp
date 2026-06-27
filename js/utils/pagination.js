export default class Pagination {
    constructor({container, page, totalPages, onPageChange}) {
        this.container = document.querySelector(container);
        this.page = page;
        this.totalPages = totalPages;
        this.onPageChange = onPageChange;
        this.render();
    }

    render() {
        this.container.innerHTML = `
            <nav aria-label="Page navigation example">
              <ul class="flex items-center -space-x-px h-10 text-base">
                <li>
                  <button id="prevBtn" class="flex items-center justify-center gap-x-2 px-4 h-10 ms-0 leading-tight rounded-s-lg border border-e-0 border-gray-700
                    ${this.page === 1 ? 'text-gray-700  cursor-not-allowed' : 'text-gray-500 hover:text-gray-300 cursor-pointer'}">
                    <svg class="w-3 h-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 6 10">
                      <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 1 1 5l4 4"/>
                    </svg>
                    <span>قبلی</span>
                  </button>
                </li>
                <li>
                  <span class="page flex items-center justify-center px-4 h-10 leading-tight text-gray-500  border border-gray-700">${this.page}</span>
                </li>
                <li>
                  <button id="nextBtn" class="flex items-center justify-center gap-x-2 px-4 h-10 leading-tight rounded-e-lg border border-gray-700
                    ${this.page === this.totalPages ? 'text-gray-700  cursor-not-allowed' : 'text-gray-500  hover:text-gray-300 cursor-pointer'}">
                    <span>بعدی</span>
                    <svg class="w-3 h-3 rtl:rotate-180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 6 10">
                      <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m1 9 4-4-4-4"/>
                    </svg>
                  </button>
                </li>
              </ul>
            </nav>
        `;
        this.events();
    }

    events() {
        const prevBtn = this.container.querySelector("#prevBtn");
        const nextBtn = this.container.querySelector("#nextBtn");

        if (this.page > 1) {
            prevBtn.onclick = () => this.pageChange(this.page - 1);
        }

        if (this.page < this.totalPages) {
            nextBtn.onclick = () => this.pageChange(this.page + 1);
        }
    }

    pageChange(newPage) {
        if (newPage < 1) newPage = 1;
        if (newPage > this.totalPages) newPage = this.totalPages;

        if (newPage === this.page) return; // اگر تغییری نکرده، کاری انجام نده

        this.page = newPage;
        this.onPageChange(newPage);
        this.render();
    }

    reset(page, totalPages) {
        this.page = page;
        this.totalPages = totalPages;
        this.render();
    }
}
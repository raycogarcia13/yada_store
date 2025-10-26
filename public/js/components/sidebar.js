class Sidebar {
    constructor() {
        this.sidebarElement = document.getElementById('sidebar-container');
        this.currentPage = this.getCurrentPage();
        this.initialize();
    }

    async initialize() {
        await this.loadSidebar();
        this.highlightCurrentPage();
        this.bindEvents();
        this.loadUserData();
    }

    async loadSidebar() {
        try {
            const response = await fetch('/templates/sidebar.html');
            if (!response.ok) {
                throw new Error('No se pudo cargar el menú lateral');
            }
            const html = await response.text();
            this.sidebarElement.innerHTML = html;
        } catch (error) {
            console.error('Error loading sidebar:', error);
            this.sidebarElement.innerHTML = '<div class="alert alert-danger">Error al cargar el menú lateral</div>';
        }
    }

    getCurrentPage() {
        const path = window.location.pathname;
        if (path.endsWith('dashboard.html')) return 'dashboard';
        if (path.endsWith('products.html')) return 'products';
        if (path.endsWith('categories.html')) return 'categories';
        return '';
    }

    highlightCurrentPage() {
        // Remove active class from all links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            link.classList.add('text-white');
        });

        // Add active class to current page link
        const currentLink = document.getElementById(`${this.currentPage}-link`);
        if (currentLink) {
            currentLink.classList.add('active');
            currentLink.classList.remove('text-white');
            
            // Expand parent menu if in a submenu
            const parentMenu = currentLink.closest('.collapse');
            if (parentMenu) {
                parentMenu.classList.add('show');
                const parentLink = document.querySelector(`[data-bs-target="#${parentMenu.id}"]`);
                if (parentLink) {
                    parentLink.classList.add('active');
                    parentLink.classList.remove('text-white');
                }
            }
        }
    }

    loadUserData() {
        try {
            const userData = JSON.parse(localStorage.getItem('user') || '{}');
            const userNameElement = document.getElementById('user-name');
            if (userNameElement && userData.name) {
                userNameElement.textContent = userData.name;
            }
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    bindEvents() {
        // Logout functionality
        document.addEventListener('click', (e) => {
            if (e.target.closest('#logout-link')) {
                e.preventDefault();
                this.logout();
            }
        });
    }

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/views/login.html';
    }
}

// Auto-initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('sidebar-container')) {
        new Sidebar();
    }
});

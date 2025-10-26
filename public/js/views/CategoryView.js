class CategoryView {
    constructor(electronAPI) {
        this.categoriesTable = null;
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.currentCategoryId = null;
        this.electronAPI = electronAPI;
        this.initializeComponents();
        this.bindEvents();
        this.loadCategories();
    }

    initializeComponents() {
        // Initialize DataTable
        this.categoriesTable = $('#categories-table').DataTable({
            responsive: true,
            language: {
                url: '/vendor/datatables/1.11.5/i18n/es-ES.json'
            },
            columnDefs: [
                { targets: 0, width: '5%' },
                { targets: 1, width: '20%' },
                { targets: 2, width: '40%' },
                { targets: 3, width: '20%' },
                { targets: 4, width: '15%', orderable: false, className: 'text-center' }
            ],
            order: [[1, 'asc']],
            dom: "<'row'<'col-md-6'l><'col-md-6'f>>" +
                 "<'row'<'col-12'tr>>" +
                 "<'row'<'col-md-5'i><'col-md-7'p>>"
        });

        // Initialize form validation
        const form = document.getElementById('category-form');
        form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        form.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.handleFormSubmit(e);
            }
        });
    }

    bindEvents() {
        // New category button
        $('#new-category-btn').on('click', () => this.showCategoryForm());

        // Logout button
        $('#logout-btn').on('click', (e) => {
            e.preventDefault();
            this.logout();
        });

        // Modal hidden event
        $('#categoryModal').on('hidden.bs.modal', () => {
            this.resetForm();
        });
    }

    async loadCategories() {
        try {
            const data = await this.electronAPI.categoriesGetAll({page:this.currentPage,limit:this.itemsPerPage});
            this.renderCategories(data.data);
        } catch (error) {
            console.error('Error loading categories:', error);
            this.showError('Error al cargar las categorías');
        }
    }

    renderCategories(categories) {
        this.categoriesTable.clear().draw();
        
        categories.forEach(category => {
            this.categoriesTable.row.add([
                category.id,
                category.name,
                category.description || '-',
                new Date(category.created_at).toLocaleDateString(),
                `
                <div class="btn-group" role="group">
                    <button class="btn btn-sm btn-outline-primary edit-category" data-id="${category.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger delete-category" data-id="${category.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                `
            ]).draw(false);
        });

        // Bind edit and delete buttons
        $('.edit-category').on('click', (e) => this.editCategory($(e.currentTarget).data('id')));
        $('.delete-category').on('click', (e) => this.confirmDelete($(e.currentTarget).data('id')));
    }

    showCategoryForm(category = null) {
        const modal = new bootstrap.Modal(document.getElementById('categoryModal'));
        const form = document.getElementById('category-form');
        
        if (category) {
            document.getElementById('modal-title').textContent = 'Editar Categoría';
            document.getElementById('category-id').value = category.id;
            document.getElementById('category-name').value = category.name;
            document.getElementById('category-description').value = category.description || '';
        } else {
            document.getElementById('modal-title').textContent = 'Nueva Categoría';
            this.resetForm();
        }
        
        modal.show();
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        if (!form.checkValidity()) {
            e.stopPropagation();
            form.classList.add('was-validated');
            return;
        }

        let formData = {
            name: document.getElementById('category-name').value,
            description: document.getElementById('category-description').value
        };

        const categoryId = document.getElementById('category-id').value;
        const isEdit = !!categoryId;

        try {

            let data;
            if(isEdit){
                formData.id = document.getElementById('category-id').value
                console.log(formData)
                data = await this.electronAPI.categoriesEdit(formData)
            }else{
                data = await this.electronAPI.categoriesAdd(formData)
            }
            
            console.log(data)

            if (!data.ok) {
                const error = data;
                throw new Error(error.message || 'Error al guardar la categoría');
            }

            const result = data;
            this.showSuccess(isEdit ? 'Categoría actualizada exitosamente' : 'Categoría creada exitosamente');
            
            // Close modal and refresh the table
            const modal = bootstrap.Modal.getInstance(document.getElementById('categoryModal'));
            modal.hide();
            
            this.loadCategories();
        } catch (error) {
            console.error('Error saving category:', error);
            this.showError(error.message || 'Error al guardar la categoría');
        }
    }

    async editCategory(id) {
        try {
            const category = await this.electronAPI.categoriesGetOne({id});
            this.showCategoryForm(category.data);
        } catch (error) {
            console.error('Error loading category:', error);
            this.showError('Error al cargar la categoría');
        }
    }

    async confirmDelete(id) {
        try {
            const result = await Swal.fire({
                title: '¿Estás seguro?',
                text: 'Esta acción no se puede deshacer',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Sí, eliminar',
                cancelButtonText: 'Cancelar'
            });

            if (result.isConfirmed) {
                await this.deleteCategory(id);
            }
        } catch (error) {
            console.error('Error confirming delete:', error);
        }
    }

    async deleteCategory(id) {
        try {

            const response = await this.electronAPI.categoriesDelete({id})

            if (!response.ok) {
                const error = await response;
                throw new Error(error.message || 'Error al eliminar la categoría');
            }
            this.showSuccess('Categoría eliminada exitosamente');
            this.loadCategories();
        } catch (error) {
            console.error('Error deleting category:', error);
            this.showError(error.message || 'Error al eliminar la categoría');
        }
    }

    resetForm() {
        const form = document.getElementById('category-form');
        form.reset();
        form.classList.remove('was-validated');
        document.getElementById('category-id').value = '';
    }

    showSuccess(message) {
        Swal.fire({
            icon: 'success',
            title: '¡Éxito!',
            text: message,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000
        });
    }

    showError(message) {
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: message,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 5000
        });
    }

    logout() {
        localStorage.removeItem('token');
        window.location.href = '/views/login.html';
    }
}

// Initialize the view when the document is ready
document.addEventListener('DOMContentLoaded', () => {
    new CategoryView(window.electronAPI);
});

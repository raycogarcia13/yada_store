class ProductView {
    constructor() {
        this.productsTable = null;
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.filters = {};
        this.categories = [];
        this.currentProductId = null;
        this.initializeComponents();
        this.bindEvents();
        this.loadCategories();
    }

    // Load categories from the API
    async loadCategories() {
        try {
            const response = await fetch('/api/categories?limit=1000');
            const data = await response.json();
            this.categories = data.data || [];
            this.populateCategoryDropdowns();
        } catch (error) {
            console.error('Error loading categories:', error);
            showToast('Error al cargar las categorías', 'error');
        }
    }

    // Populate category dropdowns in the UI
    populateCategoryDropdowns() {
        const $categoryFilter = $('#category-filter');
        const $categorySelect = $('#category_id');
        
        // Clear existing options except the first one
        $categoryFilter.find('option:not(:first)').remove();
        $categorySelect.find('option:not(:first)').remove();
        
        // Add categories to both dropdowns
        this.categories.forEach(category => {
            $categoryFilter.append(new Option(category.name, category.id));
            $categorySelect.append(new Option(category.name, category.id));
        });
    }

    // Initialize all UI components
    initializeComponents() {
        this.initializeProductsTable();
        this.initializeImagePreview();
        this.initializeFormValidation();
    }

    // Initialize the products DataTable
    initializeProductsTable() {
        this.productsTable = $('#products-table').DataTable({
            processing: true,
            serverSide: true,
            responsive: true,
            ajax: {
                url: '/api/products',
                type: 'GET',
                data: (d) => this.getTableRequestData(d),
                dataSrc: (json) => this.formatTableResponse(json),
                error: (xhr, error, thrown) => this.handleTableError(xhr, error, thrown)
            },
            columns: [
                {
                    data: 'image_path',
                    render: function(data, type, row) {
                        if (!data) return '<div class="product-image-placeholder"><i class="fas fa-box"></i></div>';
                        return `<img src="${row.thumbnail_url || row.image_url}" class="product-thumbnail" alt="${row.name}">`;
                    },
                    orderable: false,
                    width: '80px'
                },
                { 
                    data: 'name',
                    render: function(data, type, row) {
                        return `
                            <div class="d-flex flex-column">
                                <strong>${data}</strong>
                                <small class="text-muted">${row.sku || 'Sin SKU'} | ${row.barcode || 'Sin código de barras'}</small>
                            </div>
                        `;
                    }
                },
                { 
                    data: 'category_name',
                    defaultContent: 'Sin categoría'
                },
                { 
                    data: 'stock',
                    className: 'text-end',
                    render: function(data, type, row) {
                        const lowStock = row.stock <= row.min_stock;
                        return `
                            <div class="d-flex align-items-center justify-content-end">
                                <span class="me-2">${data} ${row.unit_of_measure || 'unid'}</span>
                                ${lowStock ? '<span class="badge bg-danger">Bajo Stock</span>' : ''}
                            </div>
                        `;
                    }
                },
                { 
                    data: 'price',
                    className: 'text-end',
                    render: function(data) {
                        return `<span class="fw-bold">$${parseFloat(data).toFixed(2)}</span>`;
                    }
                },
                {
                    data: null,
                    className: 'text-center',
                    orderable: false,
                    render: function(data, type, row) {
                        return `
                            <div class="btn-group btn-group-sm">
                                <button class="btn btn-outline-primary btn-view" data-id="${row.id}" title="Ver">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button class="btn btn-outline-secondary btn-edit" data-id="${row.id}" title="Editar">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-outline-danger btn-delete" data-id="${row.id}" title="Eliminar">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        `;
                    }
                }
            ],
            order: [[1, 'asc']],
            responsive: true,
            language: {
                url: '//cdn.datatables.net/plug-ins/1.11.5/i18n/es-ES.json'
            },
            dom: `
                <"d-flex justify-content-between align-items-center mb-3"
                    <"d-flex"
                        <"me-2"l>
                        <"me-2"f>
                    >
                    <div>
                        <"btn-group"B>
                    </div>
                >
                <"table-responsive"t>
                <"d-flex justify-content-between align-items-center mt-3"
                    <""i>
                    <""p>
                >
            `,
            buttons: [
                {
                    text: '<i class="fas fa-plus me-1"></i> Nuevo Producto',
                    className: 'btn btn-primary',
                    action: () => this.showProductForm()
                },
                {
                    extend: 'excel',
                    text: '<i class="fas fa-file-excel me-1"></i> Exportar',
                    className: 'btn btn-outline-secondary',
                    exportOptions: {
                        columns: [1, 2, 3, 4, 5]
                    }
                },
                {
                    extend: 'print',
                    text: '<i class="fas fa-print me-1"></i> Imprimir',
                    className: 'btn btn-outline-secondary',
                    exportOptions: {
                        columns: [1, 2, 3, 4, 5]
                    }
                }
            ]
        });
    }

    bindEvents() {
        // New product button
        $(document).on('click', '#new-product-btn', () => this.showProductForm());
        
        // View product
        $(document).on('click', '.btn-view', (e) => {
            const productId = $(e.currentTarget).data('id');
            this.viewProduct(productId);
        });
        
        // Edit product
        $(document).on('click', '.btn-edit', (e) => {
            const productId = $(e.currentTarget).data('id');
            this.editProduct(productId);
        });
        
        // Delete product
        $(document).on('click', '.btn-delete', (e) => {
            const productId = $(e.currentTarget).data('id');
            this.confirmDelete(productId);
        });
        
        // Save product form
        $(document).on('submit', '#product-form', (e) => {
            e.preventDefault();
            this.saveProduct();
        });
        
        // Image upload preview
        $(document).on('change', '#product-image', (e) => {
            this.previewImage(e);
        });
        
        // Search functionality
        $(document).on('keyup', '#search-products', (e) => {
            this.filters.search = $(e.target).val();
            this.loadProducts();
        });
        
        // Category filter
        $(document).on('change', '#category-filter', (e) => {
            this.filters.categoryId = $(e.target).val() || null;
            this.loadProducts();
        });
        
        // Stock status filter
        $(document).on('change', '#stock-filter', (e) => {
            this.filters.lowStock = $(e.target).is(':checked');
            this.loadProducts();
        });
    }
    
    loadProducts() {
        // Just trigger a redraw of the DataTable with current parameters
        if (this.productsTable) {
            this.productsTable.ajax.reload();
        }
    }
    
    updatePagination(pagination) {
        // Update pagination controls
        const $pagination = $('#products-pagination');
        $pagination.empty();
        
        // Previous button
        const prevDisabled = pagination.page === 1 ? 'disabled' : '';
        $pagination.append(`
            <li class="page-item ${prevDisabled}">
                <a class="page-link" href="#" data-page="${pagination.page - 1}" aria-label="Anterior">
                    <span aria-hidden="true">&laquo;</span>
                </a>
            </li>
        `);
        
        // Page numbers
        const startPage = Math.max(1, pagination.page - 2);
        const endPage = Math.min(pagination.totalPages, startPage + 4);
        
        for (let i = startPage; i <= endPage; i++) {
            const active = i === pagination.page ? 'active' : '';
            $pagination.append(`
                <li class="page-item ${active}">
                    <a class="page-link" href="#" data-page="${i}">${i}</a>
                </li>
            `);
        }
        
        // Next button
        const nextDisabled = pagination.page === pagination.totalPages ? 'disabled' : '';
        $pagination.append(`
            <li class="page-item ${nextDisabled}">
                <a class="page-link" href="#" data-page="${pagination.page + 1}" aria-label="Siguiente">
                    <span aria-hidden="true">&raquo;</span>
                </a>
            </li>
        `);
        
        // Update page info
        $('#products-info').text(`
            Mostrando ${(pagination.page - 1) * pagination.limit + 1} a 
            ${Math.min(pagination.page * pagination.limit, pagination.total)} de 
            ${pagination.total} registros
        `);
    }
    
    showProductForm(product = null) {
        const isEdit = !!product;
        const modal = new bootstrap.Modal(document.getElementById('productModal'));
        const $form = $('#product-form');
        
        // Reset form
        $form[0].reset();
        $form.find('.invalid-feedback').remove();
        $form.find('.is-invalid').removeClass('is-invalid');
        
        // Set form title
        $('#productModalLabel').text(isEdit ? 'Editar Producto' : 'Nuevo Producto');
        
        // Set form data if editing
        if (isEdit) {
            $form.find('input[name="id"]').val(product.id);
            $form.find('input[name="name"]').val(product.name);
            $form.find('textarea[name="description"]').val(product.description || '');
            $form.find('input[name="barcode"]').val(product.barcode || '');
            $form.find('input[name="sku"]').val(product.sku || '');
            $form.find('select[name="category_id"]').val(product.category_id || '');
            $form.find('input[name="price"]').val(parseFloat(product.price || 0).toFixed(2));
            $form.find('input[name="cost"]').val(parseFloat(product.cost || 0).toFixed(2));
            $form.find('input[name="stock"]').val(product.stock || 0);
            $form.find('input[name="min_stock"]').val(product.min_stock || 5);
            $form.find('input[name="brand"]').val(product.brand || '');
            $form.find('input[name="unit_of_measure"]').val(product.unit_of_measure || 'unidad');
            $form.find('input[name="tax_rate"]').val(parseFloat(product.tax_rate || 0.16) * 100);
            $form.find('textarea[name="notes"]').val(product.notes || '');
            
            // Show current image if exists
            const $imagePreview = $('#image-preview');
            if (product.image_url) {
                $imagePreview.html(`
                    <div class="position-relative d-inline-block">
                        <img src="${product.image_url}" class="img-thumbnail" style="max-height: 200px;">
                        <button type="button" class="btn btn-sm btn-danger position-absolute top-0 end-0 m-1" id="remove-image">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `);
            } else {
                $imagePreview.html(
                    '<div class="text-center p-4 border rounded">' +
                    '<i class="fas fa-image fa-3x text-muted mb-2"></i>' +
                    '<p class="mb-0 text-muted">Sin imagen</p>' +
                    '</div>'
                );
            }
        } else {
            // Set default values for new product
            $form.find('input[name="min_stock"]').val(5);
            $form.find('input[name="tax_rate"]').val(16);
            $form.find('input[name="unit_of_measure"]').val('unidad');
            $form.find('input[name="stock"]').val(0);
            
            // Clear image preview
            $('#image-preview').html(
                '<div class="text-center p-4 border rounded">' +
                '<i class="fas fa-image fa-3x text-muted mb-2"></i>' +
                '<p class="mb-0 text-muted">Sin imagen</p>' +
                '</div>'
            );
        }
        
        // Load categories
        this.loadCategories($form);
        
        // Show modal
        modal.show();
    }
    
    async loadCategories($form) {
        try {
            const response = await fetch('/api/categories');
            const categories = await response.json();
            
            const $select = $form.find('select[name="category_id"]');
            $select.empty();
            $select.append('<option value="">Seleccione una categoría</option>');
            
            categories.forEach(category => {
                $select.append(`<option value="${category.id}">${category.name}</option>`);
            });
            
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    }
    
    previewImage(event) {
        const input = event.target;
        const $preview = $('#image-preview');
        
        if (input.files && input.files[0]) {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                $preview.html(`
                    <div class="position-relative d-inline-block">
                        <img src="${e.target.result}" class="img-thumbnail" style="max-height: 200px;">
                        <button type="button" class="btn btn-sm btn-danger position-absolute top-0 end-0 m-1" id="remove-image">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `);
            };
            
            reader.readAsDataURL(input.files[0]);
        }
    }
    
    async saveProduct() {
        const $form = $('#product-form');
        const formData = new FormData($form[0]);
        const isEdit = !!formData.get('id');
        
        try {
            // Show loading state
            $form.find('button[type="submit"]').prop('disabled', true).html(
                '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Guardando...'
            );
            
            // Format tax rate as decimal
            const taxRate = parseFloat(formData.get('tax_rate') || 0) / 100;
            formData.set('tax_rate', taxRate);
            
            // Make API request
            const url = isEdit 
                ? `/api/products/${formData.get('id')}` 
                : '/api/products';
                
            const method = isEdit ? 'PUT' : 'POST';
            
            const response = await fetch(url, {
                method,
                body: formData
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Error al guardar el producto');
            }
            
            // Show success message
            showToast(
                `Producto ${isEdit ? 'actualizado' : 'creado'} correctamente`,
                'success'
            );
            
            // Close modal and refresh table
            const modal = bootstrap.Modal.getInstance(document.getElementById('productModal'));
            modal.hide();
            
            this.loadProducts();
            
        } catch (error) {
            console.error('Error saving product:', error);
            showToast(error.message || 'Error al guardar el producto', 'error');
        } finally {
            $form.find('button[type="submit"]').prop('disabled', false).html('Guardar');
        }
    }
    
    async viewProduct(id) {
        try {
            const response = await fetch(`/api/products/${id}`);
            const product = await response.json();
            
            const modal = new bootstrap.Modal(document.getElementById('viewProductModal'));
            const $modal = $('#viewProductModal');
            
            // Set modal content
            $modal.find('.modal-title').text(product.name);
            
            // Set product image
            const $imageContainer = $modal.find('#product-image-container');
            if (product.image_url) {
                $imageContainer.html(`
                    <img src="${product.image_url}" class="img-fluid rounded" alt="${product.name}">
                `);
            } else {
                $imageContainer.html(`
                    <div class="text-center p-5 bg-light rounded">
                        <i class="fas fa-box-open fa-4x text-muted mb-3"></i>
                        <p class="mb-0">Sin imagen</p>
                    </div>
                `);
            }
            
            // Set product details
            $modal.find('#product-sku').text(product.sku || 'No especificado');
            $modal.find('#product-barcode').text(product.barcode || 'No especificado');
            $modal.find('#product-category').text(product.category_name || 'Sin categoría');
            $modal.find('#product-brand').text(product.brand || 'No especificado');
            $modal.find('#product-description').text(product.description || 'Sin descripción');
            $modal.find('#product-stock').html(`
                <span class="badge ${product.stock <= product.min_stock ? 'bg-danger' : 'bg-success'}">
                    ${product.stock} ${product.unit_of_measure || 'unidades'}
                </span>
                ${product.stock <= product.min_stock ? 
                    '<span class="text-danger ms-2"><i class="fas fa-exclamation-triangle"></i> Stock bajo</span>' : 
                    ''
                }
            `);
            $modal.find('#product-min-stock').text(`${product.min_stock} ${product.unit_of_measure || 'unidades'}`);
            $modal.find('#product-price').text(`$${parseFloat(product.price || 0).toFixed(2)}`);
            $modal.find('#product-cost').text(`$${parseFloat(product.cost || 0).toFixed(2)}`);
            $modal.find('#product-tax').text(`${parseFloat(product.tax_rate || 0) * 100}%`);
            $modal.find('#product-created').text(new Date(product.created_at).toLocaleDateString());
            $modal.find('#product-updated').text(new Date(product.updated_at).toLocaleDateString());
            
            // Set up edit button
            $modal.find('.btn-edit-product').off('click').on('click', () => {
                modal.hide();
                this.editProduct(id);
            });
            
            // Show modal
            modal.show();
            
        } catch (error) {
            console.error('Error viewing product:', error);
            showToast('Error al cargar el producto', 'error');
        }
    }
    
    async editProduct(id) {
        try {
            const response = await fetch(`/api/products/${id}`);
            const product = await response.json();
            this.showProductForm(product);
        } catch (error) {
            console.error('Error loading product for edit:', error);
            showToast('Error al cargar el producto para editar', 'error');
        }
    }
    
    confirmDelete(id) {
        // Show confirmation dialog
        Swal.fire({
            title: '¿Estás seguro?',
            text: 'Esta acción no se puede deshacer. El producto se eliminará permanentemente.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const response = await fetch(`/api/products/${id}`, {
                        method: 'DELETE'
                    });
                    
                    if (!response.ok) {
                        throw new Error('Error al eliminar el producto');
                    }
                    
                    showToast('Producto eliminado correctamente', 'success');
                    this.loadProducts();
                    
                } catch (error) {
                    console.error('Error deleting product:', error);
                    showToast(error.message || 'Error al eliminar el producto', 'error');
                }
            }
        });
    }
}

// Helper function to show toast notifications using SweetAlert2
function showToast(message, type = 'info') {
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        }
    });

    Toast.fire({
        icon: type === 'error' ? 'error' : type === 'success' ? 'success' : 'info',
        title: message
    });
}

export default ProductView;

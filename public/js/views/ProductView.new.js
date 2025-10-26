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
            this.showToast('Error al cargar las categorías', 'error');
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
        const self = this;
        this.productsTable = $('#products-table').DataTable({
            processing: true,
            serverSide: true,
            responsive: true,
            ajax: {
                url: '/api/products',
                type: 'GET',
                data: function(d) {
                    return self.getTableRequestData(d);
                },
                dataSrc: function(json) {
                    return self.formatTableResponse(json);
                },
                error: function(xhr, error, thrown) {
                    return self.handleTableError(xhr, error, thrown);
                }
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
                        return `<div class="d-flex align-items-center">
                            <div class="ms-2">
                                <div class="fw-semibold">${data}</div>
                                <small class="text-muted">${row.code || 'Sin código'}</small>
                            </div>
                        </div>`;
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
                        const stockClass = data <= 0 ? 'text-danger' : (data <= row.min_stock ? 'text-warning' : '');
                        return `<span class="fw-semibold ${stockClass}">${data} ${row.unit || ''}</span>`;
                    }
                },
                { 
                    data: 'price',
                    className: 'text-end',
                    render: function(data) {
                        return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(data);
                    }
                },
                {
                    data: 'is_active',
                    className: 'text-center',
                    render: function(data) {
                        return data 
                            ? '<span class="badge bg-success">Activo</span>'
                            : '<span class="badge bg-secondary">Inactivo</span>';
                    }
                },
                {
                    data: 'id',
                    className: 'text-center',
                    orderable: false,
                    render: function(data, type, row) {
                        return `
                            <div class="btn-group btn-group-sm" role="group">
                                <button type="button" class="btn btn-outline-primary view-product" data-id="${data}" title="Ver">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button type="button" class="btn btn-outline-secondary edit-product" data-id="${data}" title="Editar">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button type="button" class="btn btn-outline-danger delete-product" data-id="${data}" title="Eliminar">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        `;
                    }
                }
            ],
            language: {
                url: '/vendor/datatables/1.11.5/i18n/es-ES.json',
                processing: '<div class="spinner-border text-primary" role="status"><span class="visually-hidden">Cargando...</span></div>'
            },
            dom: '<"d-flex justify-content-between align-items-center mb-3"f<"ms-3"l>>rt<"d-flex justify-content-between align-items-center"ip>',
            initComplete: function() {
                $('.dataTables_filter input').addClass('form-control').attr('placeholder', 'Buscar...');
                $('.dataTables_length select').addClass('form-select form-select-sm');
            }
        });
    }

    // Initialize image preview for the product form
    initializeImagePreview() {
        const $imageInput = $('#image');
        const $imagePreview = $('#image-preview');
        
        $imageInput.on('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    $imagePreview.attr('src', e.target.result);
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Initialize form validation
    initializeFormValidation() {
        const form = document.getElementById('product-form');
        if (!form) return;
        
        form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Enable Bootstrap validation
        form.addEventListener('submit', (event) => {
            if (!form.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            form.classList.add('was-validated');
        }, false);
    }

    // Bind all event listeners
    bindEvents() {
        // New product button
        $(document).on('click', '#new-product-btn', () => this.showProductForm());
        
        // Edit product button
        $(document).on('click', '.edit-product', (e) => {
            const productId = $(e.currentTarget).data('id');
            this.editProduct(productId);
        });
        
        // View product button
        $(document).on('click', '.view-product', (e) => {
            const productId = $(e.currentTarget).data('id');
            this.viewProduct(productId);
        });
        
        // Delete product button
        $(document).on('click', '.delete-product', (e) => {
            const productId = $(e.currentTarget).data('id');
            this.confirmDeleteProduct(productId);
        });
        
        // Filter form
        $('#filters-form').on('submit', (e) => {
            e.preventDefault();
            this.applyFilters();
        });
        
        // Reset filters
        $('#reset-filters').on('click', () => this.resetFilters());
    }

    // Handle form submission
    async handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        
        try {
            const url = this.currentProductId 
                ? `/api/products/${this.currentProductId}` 
                : '/api/products';
                
            const method = this.currentProductId ? 'PUT' : 'POST';
            
            const response = await fetch(url, {
                method: method,
                body: formData
            });
            
            if (!response.ok) {
                throw new Error('Error al guardar el producto');
            }
            
            const data = await response.json();
            this.showToast('Producto guardado correctamente', 'success');
            $('#productModal').modal('hide');
            this.productsTable.ajax.reload();
            
        } catch (error) {
            console.error('Error saving product:', error);
            this.showToast('Error al guardar el producto', 'error');
        }
    }

    // Show product form in modal
    showProductForm(product = null) {
        this.currentProductId = product ? product.id : null;
        const $modal = $('#productModal');
        
        // Set form title
        $('#form-title').text(product ? 'Editar Producto' : 'Nuevo Producto');
        
        // Reset form
        const form = document.getElementById('product-form');
        form.reset();
        form.classList.remove('was-validated');
        
        // Set default image
        $('#image-preview').attr('src', '/images/default-product.png');
        
        // If editing, populate form with product data
        if (product) {
            Object.keys(product).forEach(key => {
                const $field = $(`[name="${key}"]`);
                if ($field.length) {
                    if ($field.attr('type') === 'checkbox') {
                        $field.prop('checked', Boolean(product[key]));
                    } else {
                        $field.val(product[key]);
                    }
                }
            });
            
            // Set image preview if exists
            if (product.image_url) {
                $('#image-preview').attr('src', product.image_url);
            }
        }
        
        // Show modal
        $modal.modal('show');
    }

    // Edit product
    async editProduct(productId) {
        try {
            const response = await fetch(`/api/products/${productId}`);
            if (!response.ok) throw new Error('Error al cargar el producto');
            
            const product = await response.json();
            this.showProductForm(product);
            
        } catch (error) {
            console.error('Error loading product:', error);
            this.showToast('Error al cargar el producto', 'error');
        }
    }

    // View product details
    async viewProduct(productId) {
        try {
            const response = await fetch(`/api/products/${productId}`);
            if (!response.ok) throw new Error('Error al cargar el producto');
            
            const product = await response.json();
            this.showProductDetails(product);
            
        } catch (error) {
            console.error('Error loading product:', error);
            this.showToast('Error al cargar el producto', 'error');
        }
    }

    // Show product details in modal
    showProductDetails(product) {
        const $modal = $('#viewProductModal');
        
        // Set product details
        $('#view-product-name').text(product.name);
        $('#view-product-code').text(product.code || 'Sin código');
        
        // Set product image or default
        const $productImage = $('#view-product-image');
        if (product.image_url) {
            $productImage.attr('src', product.image_url);
        } else {
            $productImage.attr('src', '/images/default-product.png');
        }
        
        // Set product status
        const statusHtml = product.is_active 
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-secondary">Inactivo</span>';
        $('#view-product-status').html(statusHtml);
        
        // Set other details
        $('#view-category').text(product.category_name || 'Sin categoría');
        $('#view-brand').text(product.brand || 'No especificada');
        $('#view-unit').text(this.getUnitDisplayName(product.unit));
        $('#view-barcode').text(product.barcode || 'No especificado');
        $('#view-sku').text(product.sku || 'No especificado');
        $('#view-description').text(product.description || 'Sin descripción');
        $('#view-stock').text(`${product.stock} ${product.unit || ''}`);
        $('#view-min-stock').text(product.min_stock || '0');
        $('#view-max-stock').text(product.max_stock || 'No definido');
        
        // Format prices
        const price = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(product.price);
        const cost = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(product.cost || 0);
        const profitMargin = product.cost ? ((product.price - product.cost) / product.cost * 100).toFixed(2) + '%' : 'N/A';
        
        $('#view-price').text(price);
        $('#view-cost').text(cost);
        $('#view-profit-margin').text(profitMargin);
        
        // Set tax and discount info
        $('#view-tax').text(product.has_tax ? 'Incluido' : 'No incluido');
        $('#view-discount-allowed').text(product.has_discount ? 'Sí' : 'No');
        
        // Calculate price with tax (assuming 16% IVA)
        if (product.has_tax) {
            const priceWithTax = product.price * 1.16;
            $('#view-price-with-tax').text(
                new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(priceWithTax)
            );
        } else {
            $('#view-price-with-tax').text(price + ' (sin impuestos)');
        }
        
        // Set edit button to load the edit form
        $('#edit-product-btn').off('click').on('click', () => {
            $modal.modal('hide');
            this.showProductForm(product);
        });
        
        // Show the modal
        $modal.modal('show');
    }

    // Confirm product deletion
    confirmDeleteProduct(productId) {
        const self = this;
        Swal.fire({
            title: '¿Estás seguro?',
            text: 'Esta acción no se puede deshacer. El producto se marcará como inactivo.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                self.deleteProduct(productId);
            }
        });
    }

    // Delete product (soft delete)
    async deleteProduct(productId) {
        try {
            const response = await fetch(`/api/products/${productId}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) throw new Error('Error al eliminar el producto');
            
            this.showToast('Producto eliminado correctamente', 'success');
            this.productsTable.ajax.reload();
            
        } catch (error) {
            console.error('Error deleting product:', error);
            this.showToast('Error al eliminar el producto', 'error');
        }
    }

    // Apply filters to the products table
    applyFilters() {
        this.filters = {
            search: $('#search-products').val(),
            category_id: $('#category-filter').val(),
            status: $('#status-filter').val()
        };
        
        // Update the DataTable with the new filters
        this.productsTable.ajax.reload();
    }

    // Reset all filters
    resetFilters() {
        $('#filters-form')[0].reset();
        this.filters = {};
        this.productsTable.ajax.reload();
    }

    // Helper method to get display name for unit
    getUnitDisplayName(unit) {
        const units = {
            'unidad': 'Unidad',
            'kg': 'Kilogramo',
            'gr': 'Gramo',
            'lt': 'Litro',
            'ml': 'Mililitro',
            'm': 'Metro',
            'cm': 'Centímetro'
        };
        return units[unit] || unit || 'Unidad';
    }

    // Helper method to format DataTables request data
    getTableRequestData(d) {
        return {
            page: Math.ceil(d.start / d.length) + 1,
            limit: d.length,
            search: d.search?.value || '',
            sortField: d.columns?.[d.order?.[0]?.column]?.data,
            sortOrder: d.order?.[0]?.dir || 'asc',
            ...this.filters
        };
    }

    // Helper method to format DataTables response
    formatTableResponse(json) {
        return {
            draw: json.draw,
            recordsTotal: json.total || 0,
            recordsFiltered: json.total || 0,
            data: json.data || []
        };
    }

    // Helper method to handle DataTables errors
    handleTableError(xhr, error, thrown) {
        console.error('Error loading products:', error, xhr);
        this.showToast('Error al cargar los productos', 'error');
        return {
            draw: 0,
            recordsTotal: 0,
            recordsFiltered: 0,
            data: []
        };
    }

    // Show toast notification
    showToast(message, type = 'info') {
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
            icon: type,
            title: message
        });
    }
}

// Initialize the product view when the document is ready
$(document).ready(() => {
    window.productView = new ProductView();
});

export default ProductView;

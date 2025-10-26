document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    const token = sessionStorage.getItem('token');
    const user = JSON.parse(sessionStorage.getItem('user') || '{}');
    
    if (!token || !user.id) {
        window.location.href = '/views/login.html';
        return;
    }

    // Initialize DataTable
    const productsTable = $('#products-table').DataTable({
        ajax: {
            url: '/api/products',
            dataSrc: 'data',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            error: function(xhr, error, thrown) {
                console.error('Error loading products:', error);
                showError('Error al cargar los productos. Intente de nuevo.');
            }
        },
        columns: [
            {
                data: 'image',
                render: function(data, type) {
                    if (type === 'display') {
                        return data ? 
                            `<img src="${data}" alt="Product Image" class="img-thumbnail" style="width: 50px; height: 50px; object-fit: cover;">` : 
                            '<div class="text-center"><i class="fas fa-box text-muted" style="font-size: 2rem;"></i></div>';
                    }
                    return data || '';
                },
                orderable: false
            },
            { 
                data: 'name',
                render: function(data, type, row) {
                    if (type === 'display') {
                        return `<div>
                            <h6 class="mb-0">${data}</h6>
                            <small class="text-muted">${row.code || 'Sin código'}</small>
                        </div>`;
                    }
                    return data;
                }
            },
            { data: 'category_name' },
            { 
                data: 'stock',
                className: 'text-end',
                render: function(data, type, row) {
                    if (type === 'display') {
                        const lowStock = data <= (row.min_stock || 0);
                        return `<span class="badge ${lowStock ? 'bg-danger' : 'bg-success'}">${data} ${row.unit_of_measure || 'unid.'}</span>`;
                    }
                    return data;
                }
            },
            { 
                data: 'price',
                className: 'text-end',
                render: function(data) {
                    return `$${parseFloat(data || 0).toFixed(2)}`;
                }
            },
            {
                data: 'id',
                className: 'text-center',
                orderable: false,
                render: function(data, type, row) {
                    if (type === 'display') {
                        return `
                            <div class="btn-group btn-group-sm" role="group">
                                <button class="btn btn-outline-primary view-product" data-id="${data}" title="Ver">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button class="btn btn-outline-secondary edit-product" data-id="${data}" title="Editar">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-outline-danger delete-product" data-id="${data}" title="Eliminar">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        `;
                    }
                    return data;
                }
            }
        ],
        order: [[1, 'asc']],
        language: {
            url: '/vendor/datatables/1.11.5/i18n/es-ES.json'
            // url: '//cdn.datatables.net/plug-ins/1.10.25/i18n/Spanish.json'
        },
        responsive: true,
        dom: '<"d-flex justify-content-between align-items-center mb-3"f<"d-flex align-items-center">>rt<"d-flex justify-content-between align-items-center"ip>',
        initComplete: function() {
            // Add custom filter buttons
            $('.dataTables_filter').addClass('mb-3');
            $('.dataTables_filter input').addClass('form-control form-control-sm');
            $('.dataTables_filter input').attr('placeholder', 'Buscar...');
            
            // Add new product button
            $('.dataTables_filter').append(`
                <button class="btn btn-primary btn-sm ms-2" id="new-product-btn">
                    <i class="fas fa-plus me-1"></i> Nuevo
                </button>
            `);
        }
    });

    // Load categories for filter
    loadCategories();

    // Handle new product button
    $(document).on('click', '#new-product-btn', function() {
        resetProductForm();
        $('#productModal').modal('show');
    });

    // Handle form submission
    $('#product-form').on('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const productId = formData.get('id');
        const url = productId ? `/api/products/${productId}` : '/api/products';
        const method = productId ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (!response.ok) {
                throw new Error('Error al guardar el producto');
            }

            const result = await response.json();
            showSuccess(productId ? 'Producto actualizado correctamente' : 'Producto creado correctamente');
            $('#productModal').modal('hide');
            productsTable.ajax.reload();
        } catch (error) {
            console.error('Error saving product:', error);
            showError('Error al guardar el producto. Intente de nuevo.');
        }
    });

    // Handle edit product
    $(document).on('click', '.edit-product', function() {
        const productId = $(this).data('id');
        loadProduct(productId);
    });

    // Handle view product
    $(document).on('click', '.view-product', function() {
        const productId = $(this).data('id');
        viewProduct(productId);
    });

    // Handle delete product
    $(document).on('click', '.delete-product', function() {
        const productId = $(this).data('id');
        if (confirm('¿Está seguro de eliminar este producto?')) {
            deleteProduct(productId);
        }
    });

    // Load categories for the form
    async function loadCategories() {
        try {
            const response = await fetch('/api/categories', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) throw new Error('Error loading categories');
            
            const { data } = await response.json();
            const categorySelect = $('#category-filter');
            const formCategorySelect = $('#category_id');
            
            // Clear existing options
            categorySelect.empty().append('<option value="">Todas las categorías</option>');
            formCategorySelect.empty().append('<option value="">Seleccione una categoría</option>');
            
            // Add categories to both selects
            data.forEach(category => {
                categorySelect.append(`<option value="${category.id}">${category.name}</option>`);
                formCategorySelect.append(`<option value="${category.id}">${category.name}</option>`);
            });
        } catch (error) {
            console.error('Error loading categories:', error);
            showError('Error al cargar las categorías');
        }
    }

    // Load product data for editing
    async function loadProduct(id) {
        try {
            const response = await fetch(`/api/products/${id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) throw new Error('Error loading product');
            
            const product = await response.json();
            
            // Fill the form
            const form = $('#product-form')[0];
            Object.keys(product).forEach(key => {
                if (form.elements[key]) {
                    form.elements[key].value = product[key] || '';
                }
            });
            
            // Show image preview if exists
            if (product.image) {
                $('#image-preview').html(`
                    <img src="${product.image}" alt="Product Image" class="img-fluid rounded" style="max-height: 200px;">
                `);
            } else {
                $('#image-preview').html(`
                    <div class="text-center py-4 bg-light rounded">
                        <i class="fas fa-image fa-3x text-muted mb-2"></i>
                        <p class="mb-0 text-muted">Sin imagen</p>
                    </div>
                `);
            }
            
            // Show the modal
            $('#productModal').modal('show');
        } catch (error) {
            console.error('Error loading product:', error);
            showError('Error al cargar el producto');
        }
    }

    // View product details
    async function viewProduct(id) {
        try {
            const response = await fetch(`/api/products/${id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) throw new Error('Error loading product');
            
            const product = await response.json();
            const modal = $('#viewProductModal');
            
            // Update modal content
            modal.find('.modal-title').text(product.name);
            modal.find('#product-code').text(product.code || 'N/A');
            modal.find('#product-category').text(product.category_name || 'Sin categoría');
            modal.find('#product-stock').text(`${product.stock || 0} ${product.unit_of_measure || 'unidades'}`);
            modal.find('#product-price').text(`$${parseFloat(product.price || 0).toFixed(2)}`);
            modal.find('#product-description').text(product.description || 'Sin descripción');
            
            // Update image
            const imageContainer = modal.find('#product-image-container');
            if (product.image) {
                imageContainer.html(`
                    <img src="${product.image}" alt="${product.name}" class="img-fluid rounded">
                `);
            } else {
                imageContainer.html(`
                    <div class="text-center py-5 bg-light rounded">
                        <i class="fas fa-box-open fa-4x text-muted mb-3"></i>
                        <p class="mb-0 text-muted">Sin imagen</p>
                    </div>
                `);
            }
            
            // Show the modal
            modal.modal('show');
        } catch (error) {
            console.error('Error viewing product:', error);
            showError('Error al cargar los detalles del producto');
        }
    }

    // Delete product
    async function deleteProduct(id) {
        try {
            const response = await fetch(`/api/products/${id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) throw new Error('Error deleting product');
            
            showSuccess('Producto eliminado correctamente');
            productsTable.ajax.reload();
        } catch (error) {
            console.error('Error deleting product:', error);
            showError('Error al eliminar el producto');
        }
    }

    // Reset product form
    function resetProductForm() {
        const form = $('#product-form')[0];
        form.reset();
        form.elements['id'].value = '';
        $('#image-preview').html(`
            <div class="text-center py-4 bg-light rounded">
                <i class="fas fa-image fa-3x text-muted mb-3"></i>
                <p class="mb-0 text-muted">Sin imagen</p>
            </div>
        `);
    }

    // Show success message
    function showSuccess(message) {
        // You can use a toast or alert here
        alert(message);
    }

    // Show error message
    function showError(message) {
        // You can use a toast or alert here
        alert('Error: ' + message);
    }

    // Handle image preview
    $('#product-image').on('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                $('#image-preview').html(`
                    <img src="${e.target.result}" alt="Preview" class="img-fluid rounded" style="max-height: 200px;">
                `);
            };
            reader.readAsDataURL(file);
        }
    });
});

import { ipcRenderer } from 'electron';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// App state
const state = {
    currentUser: null,
    isAuthenticated: false
};

// DOM Elements
const elements = {
    appContent: document.getElementById('app-content'),
    loginModal: new bootstrap.Modal(document.getElementById('loginModal')),
    loginForm: document.getElementById('login-form'),
    pinInput: document.getElementById('pin'),
    currentUserDisplay: document.getElementById('current-user'),
    logoutBtn: document.getElementById('logout-btn')
};

// Routes configuration
const routes = {
    'dashboard': showDashboard,
    'sales': showSales,
    'inventory': showInventory,
    'reports/sales': showSalesReport,
    'reports/inventory': showInventoryReport,
    'reports/performance': showPerformanceReport
};

// Initialize the application
function init() {
    // Check authentication status
    checkAuth();
    
    // Event listeners
    setupEventListeners();
    
    // Setup router
    setupRouter();
}

// Check if user is authenticated
function checkAuth() {
    // In a real app, you would check for a valid session/token
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    
    if (!isLoggedIn) {
        showLogin();
    } else {
        // Load user data
        state.currentUser = {
            id: 1,
            name: 'Administrador',
            role: 'admin'
        };
        updateUI();
    }
}

// Setup event listeners
function setupEventListeners() {
    // Login form submission
    elements.loginForm.addEventListener('submit', handleLogin);
    
    // Logout button
    elements.logoutBtn.addEventListener('click', handleLogout);
    
    // Navigation links
    document.querySelectorAll('[data-route]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const route = e.currentTarget.getAttribute('data-route');
            navigateTo(route);
        });
    });
}

// Setup router
function setupRouter() {
    // Handle browser back/forward
    window.addEventListener('popstate', () => {
        const route = window.location.hash.slice(1) || 'dashboard';
        loadRoute(route);
    });
    
    // Initial route
    const initialRoute = window.location.hash.slice(1) || 'dashboard';
    navigateTo(initialRoute);
}

// Navigate to a specific route
function navigateTo(route) {
    window.location.hash = route;
    loadRoute(route);
}

// Load a route
function loadRoute(route) {
    const handler = routes[route] || showNotFound;
    handler();
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-route') === route) {
            link.classList.add('active');
        }
    });
}

// Show login modal
function showLogin() {
    elements.loginModal.show();
    elements.pinInput.focus();
}

// Handle login form submission
async function handleLogin(e) {
    e.preventDefault();
    
    const pin = elements.pinInput.value;
    
    try {
        // In a real app, you would validate the PIN with the server
        // For now, we'll use a simple check
        if (pin === '1234') { // Default admin PIN
            state.isAuthenticated = true;
            state.currentUser = {
                id: 1,
                name: 'Administrador',
                role: 'admin'
            };
            
            // Save login state
            localStorage.setItem('isLoggedIn', 'true');
            
            // Update UI
            updateUI();
            
            // Hide login modal
            elements.loginModal.hide();
            
            // Reset form
            elements.loginForm.reset();
            
            // Navigate to dashboard
            navigateTo('dashboard');
        } else {
            showError('PIN incorrecto. Intente de nuevo.');
        }
    } catch (error) {
        console.error('Login error:', error);
        showError('Error al iniciar sesión. Intente de nuevo.');
    }
}

// Handle logout
function handleLogout() {
    // Clear auth state
    state.isAuthenticated = false;
    state.currentUser = null;
    
    // Clear storage
    localStorage.removeItem('isLoggedIn');
    
    // Show login
    showLogin();
    
    // Navigate to home
    navigateTo('dashboard');
}

// Update UI based on auth state
function updateUI() {
    if (state.isAuthenticated && state.currentUser) {
        elements.currentUserDisplay.textContent = state.currentUser.name;
        document.body.classList.remove('logged-out');
    } else {
        document.body.classList.add('logged-out');
    }
}

// Show error message
function showError(message) {
    // You can implement a proper notification system here
    alert(message);
}

// Route Handlers
function showDashboard() {
    elements.appContent.innerHTML = `
        <div class="row">
            <div class="col-12">
                <h2 class="mb-4">Panel de Control</h2>
            </div>
        </div>
        <div class="row">
            <div class="col-md-3 mb-4">
                <div class="card bg-primary text-white">
                    <div class="card-body">
                        <h5 class="card-title">Ventas Hoy</h5>
                        <h2 class="mb-0" id="today-sales">$0.00</h2>
                        <p class="small mb-0">+0% que ayer</p>
                    </div>
                </div>
            </div>
            <div class="col-md-3 mb-4">
                <div class="card bg-success text-white">
                    <div class="card-body">
                        <h5 class="card-title">Productos</h5>
                        <h2 class="mb-0" id="total-products">0</h2>
                        <p class="small mb-0">en inventario</p>
                    </div>
                </div>
            </div>
            <div class="col-md-3 mb-4">
                <div class="card bg-warning text-dark">
                    <div class="card-body">
                        <h5 class="card-title">Bajo Stock</h5>
                        <h2 class="mb-0" id="low-stock">0</h2>
                        <p class="small mb-0">productos por reponer</p>
                    </div>
                </div>
            </div>
            <div class="col-md-3 mb-4">
                <div class="card bg-info text-white">
                    <div class="card-body">
                        <h5 class="card-title">Clientes</h5>
                        <h2 class="mb-0" id="total-customers">0</h2>
                        <p class="small mb-0">registrados</p>
                    </div>
                </div>
            </div>
        </div>
        <div class="row">
            <div class="col-md-8 mb-4">
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">Ventas de los últimos 7 días</h5>
                    </div>
                    <div class="card-body">
                        <canvas id="sales-chart" height="300"></canvas>
                    </div>
                </div>
            </div>
            <div class="col-md-4 mb-4">
                <div class="card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">Productos más vendidos</h5>
                    </div>
                    <div class="card-body">
                        <div id="top-products" class="list-group list-group-flush">
                            <div class="list-group-item d-flex justify-content-between align-items-center">
                                <span class="text-muted">Cargando...</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // In a real app, you would load data from the backend
    loadDashboardData();
}

function showSales() {
    elements.appContent.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>Ventas</h2>
            <button class="btn btn-primary" id="new-sale-btn">
                <i class="fas fa-plus me-2"></i>Nueva Venta
            </button>
        </div>
        <div class="card">
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th># Factura</th>
                                <th>Fecha</th>
                                <th>Cliente</th>
                                <th>Total</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="sales-table-body">
                            <tr>
                                <td colspan="6" class="text-center">Cargando ventas...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <nav aria-label="Sales pagination" class="mt-3">
                    <ul class="pagination justify-content-center" id="sales-pagination">
                        <!-- Pagination will be added here -->
                    </ul>
                </nav>
            </div>
        </div>
    `;
    
    // In a real app, you would load sales data from the backend
    loadSalesData();
}

function showInventory() {
    elements.appContent.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>Inventario</h2>
            <div>
                <button class="btn btn-outline-secondary me-2" id="export-inventory-btn">
                    <i class="fas fa-file-export me-1"></i>Exportar
                </button>
                <button class="btn btn-primary" id="add-product-btn">
                    <i class="fas fa-plus me-1"></i>Agregar Producto
                </button>
            </div>
        </div>
        <div class="card">
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Producto</th>
                                <th>Categoría</th>
                                <th>Precio</th>
                                <th>Stock</th>
                                <th>Estado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="inventory-table-body">
                            <tr>
                                <td colspan="7" class="text-center">Cargando inventario...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
    
    // In a real app, you would load inventory data from the backend
    loadInventoryData();
}

function showSalesReport() {
    elements.appContent.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2>Reporte de Ventas</h2>
            <div>
                <button class="btn btn-outline-secondary me-2" id="print-report-btn">
                    <i class="fas fa-print me-1"></i>Imprimir
                </button>
                <button class="btn btn-outline-primary" id="export-report-btn">
                    <i class="fas fa-file-export me-1"></i>Exportar
                </button>
            </div>
        </div>
        <div class="card mb-4">
            <div class="card-body">
                <form id="report-filters">
                    <div class="row g-3">
                        <div class="col-md-3">
                            <label for="start-date" class="form-label">Fecha Inicio</label>
                            <input type="date" class="form-control" id="start-date">
                        </div>
                        <div class="col-md-3">
                            <label for="end-date" class="form-label">Fecha Fin</label>
                            <input type="date" class="form-control" id="end-date">
                        </div>
                        <div class="col-md-4">
                            <label for="report-type" class="form-label">Tipo de Reporte</label>
                            <select class="form-select" id="report-type">
                                <option value="daily">Diario</option>
                                <option value="weekly">Semanal</option>
                                <option value="monthly">Mensual</option>
                                <option value="yearly">Anual</option>
                            </select>
                        </div>
                        <div class="col-md-2 d-flex align-items-end">
                            <button type="submit" class="btn btn-primary w-100">
                                <i class="fas fa-filter me-1"></i>Filtrar
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
        <div class="card">
            <div class="card-body">
                <div class="chart-container" style="height: 400px;">
                    <canvas id="sales-report-chart"></canvas>
                </div>
            </div>
        </div>
    `;
    
    // In a real app, you would load report data from the backend
    loadSalesReportData();
}

function showInventoryReport() {
    elements.appContent.innerHTML = `
        <h2 class="mb-4">Reporte de Inventario</h2>
        <div class="alert alert-info">
            <i class="fas fa-info-circle me-2"></i>
            Esta sección muestra el reporte de inventario.
        </div>
    `;
}

function showPerformanceReport() {
    elements.appContent.innerHTML = `
        <h2 class="mb-4">Reporte de Rendimiento</h2>
        <div class="alert alert-info">
            <i class="fas fa-info-circle me-2"></i>
            Esta sección muestra el reporte de rendimiento.
        </div>
    `;
}

function showNotFound() {
    elements.appContent.innerHTML = `
        <div class="text-center py-5">
            <div class="error-template">
                <h1>404</h1>
                <h2>Página no encontrada</h2>
                <div class="error-details">
                    Lo sentimos, la página que estás buscando no existe.
                </div>
                <div class="error-actions mt-4">
                    <a href="#dashboard" class="btn btn-primary btn-lg me-2">
                        <i class="fas fa-home me-2"></i>Ir al Inicio
                    </a>
                </div>
            </div>
        </div>
    `;
}

// Data loading functions (mock implementations)
async function loadDashboardData() {
    // Simulate API call
    setTimeout(() => {
        // Update dashboard numbers
        document.getElementById('today-sales').textContent = '$1,245.50';
        document.getElementById('total-products').textContent = '1,248';
        document.getElementById('low-stock').textContent = '24';
        document.getElementById('total-customers').textContent = '548';
        
        // Render sales chart
        renderSalesChart();
        
        // Load top products
        const topProducts = [
            { name: 'Laptop HP 15-dw1000', sales: 45 },
            { name: 'Mouse Inalámbrico Logitech', sales: 32 },
            { name: 'Teclado Mecánico Redragon', sales: 28 },
            { name: 'Monitor 24\" Samsung', sales: 22 },
            { name: 'Disco Duro Externo 1TB', sales: 18 }
        ];
        
        const topProductsList = document.getElementById('top-products');
        topProductsList.innerHTML = topProducts.map(product => `
            <div class="list-group-item d-flex justify-content-between align-items-center">
                <div>${product.name}</div>
                <span class="badge bg-primary rounded-pill">${product.sales}</span>
            </div>
        `).join('');
    }, 500);
}

function renderSalesChart() {
    const ctx = document.getElementById('sales-chart').getContext('2d');
    
    // Sample data
    const labels = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        labels.push(format(date, 'EEE', { locale: es }));
    }
    
    const data = {
        labels: labels,
        datasets: [{
            label: 'Ventas',
            data: [1200, 1900, 1500, 2200, 1800, 2500, 3000],
            backgroundColor: 'rgba(13, 110, 253, 0.2)',
            borderColor: 'rgba(13, 110, 253, 1)',
            borderWidth: 2,
            tension: 0.3,
            fill: true
        }]
    };
    
    new Chart(ctx, {
        type: 'line',
        data: data,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Ventas: $${context.raw.toLocaleString()}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

async function loadSalesData() {
    // Simulate API call
    setTimeout(() => {
        const salesTableBody = document.getElementById('sales-table-body');
        
        // Sample data
        const sales = [
            { id: 'FAC-001', date: '2025-10-24', customer: 'Cliente Ocasional', total: 125.50, status: 'Completada' },
            { id: 'FAC-002', date: '2025-10-23', customer: 'Juan Pérez', total: 89.99, status: 'Completada' },
            { id: 'FAC-003', date: '2025-10-22', customer: 'Empresa XYZ', total: 450.75, status: 'Facturada' },
            { id: 'FAC-004', date: '2025-10-21', customer: 'Cliente Ocasional', total: 59.99, status: 'Completada' },
            { id: 'FAC-005', date: '2025-10-20', customer: 'María González', total: 320.00, status: 'Cancelada' }
        ];
        
        salesTableBody.innerHTML = sales.map(sale => `
            <tr>
                <td>${sale.id}</td>
                <td>${sale.date}</td>
                <td>${sale.customer}</td>
                <td>$${sale.total.toFixed(2)}</td>
                <td><span class="badge ${getStatusBadgeClass(sale.status)}">${sale.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" title="Ver Detalle">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-secondary" title="Reimprimir">
                        <i class="fas fa-print"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }, 500);
}

async function loadInventoryData() {
    // Simulate API call
    setTimeout(() => {
        const inventoryTableBody = document.getElementById('inventory-table-body');
        
        // Sample data
        const products = [
            { code: 'P001', name: 'Laptop HP 15-dw1000', category: 'Computadoras', price: 899.99, stock: 15, minStock: 5 },
            { code: 'P042', name: 'Mouse Inalámbrico Logitech', category: 'Accesorios', price: 24.99, stock: 42, minStock: 10 },
            { code: 'P087', name: 'Teclado Mecánico Redragon', category: 'Accesorios', price: 89.99, stock: 8, minStock: 5 },
            { code: 'P123', name: 'Monitor 24\" Samsung', category: 'Monitores', price: 199.99, stock: 12, minStock: 3 },
            { code: 'P156', name: 'Disco Duro Externo 1TB', category: 'Almacenamiento', price: 59.99, stock: 2, minStock: 5 }
        ];
        
        inventoryTableBody.innerHTML = products.map(product => {
            const isLowStock = product.stock <= product.minStock;
            return `
                <tr class="${isLowStock ? 'table-warning' : ''}">
                    <td>${product.code}</td>
                    <td>${product.name}</td>
                    <td>${product.category}</td>
                    <td>$${product.price.toFixed(2)}</td>
                    <td>
                        <span class="fw-bold">${product.stock}</span>
                        ${isLowStock ? `<span class="badge bg-danger ms-2">Bajo Stock</span>` : ''}
                    </td>
                    <td>${getStockStatus(product.stock, product.minStock)}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary me-1" title="Editar">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-secondary" title="Ajustar Inventario">
                            <i class="fas fa-exchange-alt"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }, 500);
}

function getStatusBadgeClass(status) {
    const statusClasses = {
        'Completada': 'bg-success',
        'Facturada': 'bg-primary',
        'Pendiente': 'bg-warning',
        'Cancelada': 'bg-danger'
    };
    
    return statusClasses[status] || 'bg-secondary';
}

function getStockStatus(stock, minStock) {
    if (stock === 0) {
        return '<span class="badge bg-danger">Agotado</span>';
    } else if (stock <= minStock) {
        return '<span class="badge bg-warning">Bajo Stock</span>';
    } else {
        return '<span class="badge bg-success">Disponible</span>';
    }
}

// Initialize the app when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', init);

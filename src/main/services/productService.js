const { query, run } = require('./database');
const fileManager = require('./fileManager');
const path = require('path');

class ProductService {
    // Get all products with pagination
    static async getAllProducts(page = 1, limit = 20, filters = {}) {
        const offset = (page - 1) * limit;
        let whereClause = 'WHERE 1=1';
        const params = [];
        
        // Apply filters
        if (filters.search) {
            whereClause += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.barcode = ? OR p.sku = ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm, filters.search, filters.search);
        }
        
        if (filters.categoryId) {
            whereClause += ' AND p.category_id = ?';
            params.push(filters.categoryId);
        }
        
        if (filters.lowStock) {
            whereClause += ' AND p.stock <= p.min_stock';
        }
        
        // Get total count for pagination
        const countQuery = `
            SELECT COUNT(*) as total 
            FROM products p
            ${whereClause}
        `;
        
        const countResult = await query(countQuery, params);
        const total = countResult[0].total;
        
        // Get paginated results
        const productsQuery = `
            SELECT 
                p.*, 
                c.name as category_name,
                (SELECT COUNT(*) FROM inventory_movements WHERE product_id = p.id) as movement_count
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ${whereClause}
            ORDER BY p.updated_at DESC
            LIMIT ? OFFSET ?
        `;
        
        const products = await query(productsQuery, [...params, limit, offset]);
        
        // Add image URLs
        const productsWithUrls = products.map(product => ({
            ...product,
            image_url: product.image_path ? fileManager.getFileUrl(product.image_path) : null,
            thumbnail_url: product.image_path ? fileManager.getFileUrl(fileManager.getThumbnailPath(product.image_path)) : null
        }));
        
        return {
            data: productsWithUrls,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }
    
    // Get a single product by ID
    static async getProductById(id) {
        const queryStr = `
            SELECT p.*, c.name as category_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            WHERE p.id = ?
        `;
        const products = await query(queryStr, [id]);
        
        if (products.length === 0) {
            return null;
        }
        
        const product = products[0];
        
        // Add related data
        const [categories, movements] = await Promise.all([
            this.getProductCategories(),
            this.getProductMovements(id)
        ]);
        
        return {
            ...product,
            image_url: product.image_path ? fileManager.getFileUrl(product.image_path) : null,
            thumbnail_url: product.image_path ? fileManager.getFileUrl(fileManager.getThumbnailPath(product.image_path)) : null,
            categories,
            movements
        };
    }
    
    // Create a new product
    static async createProduct(productData, imageFile) {
        const { name, description, barcode, sku, category_id, price, cost, stock, min_stock, brand, unit_of_measure, tax_rate, notes } = productData;
        
        // Handle image upload if present
        let imagePath = null;
        if (imageFile) {
            const fileInfo = fileManager.saveUploadedFile(imageFile);
            imagePath = fileInfo.path;
            
            // Generate thumbnail
            fileManager.generateThumbnail(imagePath);
        }
        
        const queryStr = `
            INSERT INTO products (
                name, description, barcode, sku, category_id, price, cost, 
                stock, min_stock, image_path, brand, unit_of_measure, tax_rate, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const params = [
            name, 
            description || null, 
            barcode || null, 
            sku || null, 
            category_id || null,
            parseFloat(price) || 0,
            parseFloat(cost) || 0,
            parseInt(stock) || 0,
            parseInt(min_stock) || 5,
            imagePath,
            brand || null,
            unit_of_measure || 'unidad',
            parseFloat(tax_rate) || 0.16,
            notes || null
        ];
        
        const result = await run(queryStr, params);
        
        // Record initial stock movement
        if (parseInt(stock) > 0) {
            await this.recordStockMovement({
                productId: result.id,
                movementType: 'initial',
                quantity: parseInt(stock),
                referenceId: null,
                notes: 'Stock inicial',
                createdBy: 1 // TODO: Get from session
            });
        }
        
        return this.getProductById(result.id);
    }
    
    // Update an existing product
    static async updateProduct(id, productData, imageFile) {
        const product = await this.getProductById(id);
        if (!product) {
            throw new Error('Product not found');
        }
        
        // Handle image upload if present
        let imagePath = product.image_path;
        if (imageFile) {
            // Delete old image if exists
            if (imagePath) {
                fileManager.deleteFile(imagePath);
                const thumbnailPath = fileManager.getThumbnailPath(imagePath);
                fileManager.deleteFile(thumbnailPath);
            }
            
            // Save new image
            const fileInfo = fileManager.saveUploadedFile(imageFile);
            imagePath = fileInfo.path;
            
            // Generate thumbnail
            fileManager.generateThumbnail(imagePath);
        }
        
        const { 
            name, description, barcode, sku, category_id, 
            price, cost, min_stock, brand, unit_of_measure, 
            tax_rate, is_active, notes 
        } = productData;
        
        const queryStr = `
            UPDATE products SET
                name = ?,
                description = ?,
                barcode = ?,
                sku = ?,
                category_id = ?,
                price = ?,
                cost = ?,
                min_stock = ?,
                image_path = ?,
                brand = ?,
                unit_of_measure = ?,
                tax_rate = ?,
                is_active = ?,
                notes = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        
        const params = [
            name,
            description || null,
            barcode || null,
            sku || null,
            category_id || null,
            parseFloat(price) || 0,
            parseFloat(cost) || 0,
            parseInt(min_stock) || 5,
            imagePath,
            brand || null,
            unit_of_measure || 'unidad',
            parseFloat(tax_rate) || 0.16,
            is_active !== undefined ? (is_active ? 1 : 0) : 1,
            notes || null,
            id
        ];
        
        await run(queryStr, params);
        
        // Handle stock adjustment if needed
        if (productData.stock !== undefined && parseInt(productData.stock) !== product.stock) {
            const quantity = parseInt(productData.stock) - product.stock;
            if (quantity !== 0) {
                await this.recordStockMovement({
                    productId: id,
                    movementType: quantity > 0 ? 'adjustment_in' : 'adjustment_out',
                    quantity: Math.abs(quantity),
                    referenceId: null,
                    notes: 'Ajuste de inventario',
                    createdBy: 1 // TODO: Get from session
                });
            }
        }
        
        return this.getProductById(id);
    }
    
    // Delete a product
    static async deleteProduct(id) {
        const product = await this.getProductById(id);
        if (!product) {
            throw new Error('Product not found');
        }
        
        // Delete image if exists
        if (product.image_path) {
            fileManager.deleteFile(product.image_path);
            const thumbnailPath = fileManager.getThumbnailPath(product.image_path);
            fileManager.deleteFile(thumbnailPath);
        }
        
        // Delete product
        await run('DELETE FROM products WHERE id = ?', [id]);
        
        // Delete related records
        await run('DELETE FROM inventory_movements WHERE product_id = ?', [id]);
        
        return true;
    }
    
    // Get all categories
    static async getProductCategories() {
        return query('SELECT * FROM categories ORDER BY name');
    }
    
    // Record stock movement
    static async recordStockMovement({ productId, movementType, quantity, referenceId, notes, createdBy }) {
        const queryStr = `
            INSERT INTO inventory_movements (
                product_id, movement_type, quantity, reference_id, notes, created_by
            ) VALUES (?, ?, ?, ?, ?, ?)
        `;
        
        await run(queryStr, [
            productId,
            movementType,
            quantity,
            referenceId || null,
            notes || null,
            createdBy
        ]);
        
        // Update product stock based on movement type
        let updateQuery = '';
        switch (movementType) {
            case 'purchase':
            case 'return':
            case 'adjustment_in':
            case 'initial':
                updateQuery = 'UPDATE products SET stock = stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
                break;
            case 'sale':
            case 'adjustment_out':
                updateQuery = 'UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
                break;
            default:
                throw new Error('Invalid movement type');
        }
        
        await run(updateQuery, [quantity, productId]);
        
        return true;
    }
    
    // Get product movement history
    static async getProductMovements(productId, limit = 50) {
        const queryStr = `
            SELECT 
                im.*, 
                e.name as employee_name,
                CASE 
                    WHEN im.movement_type = 'purchase' THEN 'Compra'
                    WHEN im.movement_type = 'sale' THEN 'Venta'
                    WHEN im.movement_type = 'return' THEN 'Devolución'
                    WHEN im.movement_type = 'adjustment_in' THEN 'Ajuste de entrada'
                    WHEN im.movement_type = 'adjustment_out' THEN 'Ajuste de salida'
                    WHEN im.movement_type = 'initial' THEN 'Stock inicial'
                    ELSE im.movement_type
                END as movement_type_name,
                CASE 
                    WHEN im.movement_type IN ('purchase', 'return', 'adjustment_in', 'initial') 
                    THEN im.quantity
                    ELSE -im.quantity
                END as signed_quantity
            FROM inventory_movements im
            LEFT JOIN employees e ON im.created_by = e.id
            WHERE im.product_id = ?
            ORDER BY im.created_at DESC
            LIMIT ?
        `;
        
        return query(queryStr, [productId, limit]);
    }
    
    // Get low stock products
    static async getLowStockProducts(limit = 20) {
        const queryStr = `
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.stock <= p.min_stock
            AND p.is_active = 1
            ORDER BY (p.stock / NULLIF(p.min_stock, 0)) ASC
            LIMIT ?
        `;
        
        const products = await query(queryStr, [limit]);
        
        // Add image URLs
        return products.map(product => ({
            ...product,
            image_url: product.image_path ? fileManager.getFileUrl(product.image_path) : null,
            thumbnail_url: product.image_path ? fileManager.getFileUrl(fileManager.getThumbnailPath(product.image_path)) : null
        }));
    }
    
    // Get product statistics
    static async getProductStats() {
        const statsQuery = `
            SELECT 
                COUNT(*) as total_products,
                SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END) as low_stock_count,
                SUM(stock) as total_items,
                SUM(stock * cost) as total_inventory_value,
                SUM(stock * (price - cost)) as potential_profit
            FROM products
            WHERE is_active = 1
        `;
        
        const [stats] = await query(statsQuery);
        
        // Get top selling products
        const topSellingQuery = `
            SELECT 
                p.id,
                p.name,
                p.image_path,
                p.price,
                p.stock,
                SUM(si.quantity) as total_sold,
                SUM(si.quantity * (si.unit_price - p.cost)) as total_profit
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            GROUP BY p.id
            ORDER BY total_sold DESC
            LIMIT 5
        `;
        
        const topSelling = await query(topSellingQuery);
        
        // Add image URLs to top selling products
        const topSellingWithUrls = topSelling.map(product => ({
            ...product,
            image_url: product.image_path ? fileManager.getFileUrl(product.image_path) : null,
            thumbnail_url: product.image_path ? fileManager.getFileUrl(fileManager.getThumbnailPath(product.image_path)) : null
        }));
        
        return {
            ...stats,
            top_selling: topSellingWithUrls
        };
    }
}

module.exports = ProductService;

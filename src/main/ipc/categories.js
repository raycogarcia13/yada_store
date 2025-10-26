const db = require('../database');
// const db = require('../../services/database');

// Get all categories with pagination
function setup(ipcMain) {
    ipcMain.handle('categories-get-all', async (event) => {
        try {
            const query = `
                SELECT id, name, description, created_at 
                FROM categories 
                ORDER BY name
            `;
            const categories = await db.query(query);

            return { 
                success: true, 
                data:categories,
            };
        } catch (error) {
            console.error('Error fetching categories:', error);
            return { 
                success: false, 
                error 
            };
        }
    });

    //create category
    ipcMain.handle('categories-add', async (event, {name, description}) => {
        try {
            if (!name) {
                return { ok:false, message: 'El nombre de la categoría es requerido' };
            }
            const query = 'INSERT INTO categories (name, description) VALUES (?, ?)';
            const result = await db.query(query, [name, description || null]);
            
            console.log(result)
            const newCategory = await db.getOne('SELECT * FROM categories WHERE id = ?', [result.insertId]);
            
            return {
                ok:true,
                message: 'Categoría creada exitosamente',
                data: newCategory
            };
        } catch (error) {
            console.error('Error creating category:', error);
            if (error.code === 'SQLITE_CONSTRAINT') {
                return { 
                    success: false, 
                    message: 'Ya existe una categoría con este nombre' ,
                    error
                };
            }
            return { 
                success: false, 
                message: 'Error al crear la categoría' ,
                error
            };
        }
    });

    // // Get one category
    ipcMain.handle('categories-get-one', async (event, {id}) => {
        try {
            if (!id) {
                return {ok:false,  message: 'El id de la categoría es requerido' };
            }
            const cat = await db.getOne('SELECT * FROM categories WHERE id = ?', [id]);
            
            if (!cat) {
                return { ok:false, message: 'Categoría no encontrada' };
            }
            
            return {
                message: 'Categoría encontrada',
                data: cat
            }
        } catch (error) {
            console.error('Error gettin category:', error);
            return { ok: false, message: 'Error al obtener la categoría' }
        }
    });
    // // update a category
    ipcMain.handle('categories-edit', async (event, {id, name, description}) => {
        try {
            if (!id) {
                return {ok:false, message: 'El id de la categoría es requerido' };
            }
            
            const query = 'UPDATE categories SET name = ?, description = ? WHERE id = ?';
            await db.query(query, [name, description || null, id]);
            
            const updatedCategory = await db.getOne('SELECT * FROM categories WHERE id = ?', [id]);
            
            if (!updatedCategory) {
                return { ok:false, message: 'Categoría no encontrada' };
            }
            
            return {
                ok:true,
                message: 'Categoría actualizada exitosamente',
                data: updatedCategory
            }
        } catch (error) {
            console.error('Error updating category:', error);
            if (error.code === 'SQLITE_CONSTRAINT') {
                return { ok:false, message: 'Ya existe una categoría con este nombre' };
            }
            return { ok: false, message: 'Error al actualizar la categoría' }
        }
    });
    // delete category
    ipcMain.handle('categories-delete', async (event, {id}) => {
        try {
            // Check if category exists and is not deleted
            const category = await db.getOne('SELECT * FROM categories WHERE id = ?', [id]);
            if (!category) {
                return { ok:false, message: 'Categoría no encontrada o ya eliminada' }
            }
            // Check if there are products using this category
            // const products = await db.getOne('SELECT COUNT(*) as count FROM products WHERE category_id = ? ', [id]);
            // if (products.count > 0) {
            //     return { 
            //         ok:false,
            //         message: 'No se puede eliminar la categoría porque tiene productos asociados' 
            //     };
            // }
            
            // Soft delete
            await db.query('DELETE From categories WHERE id = ?', [id]);
            
            return {ok:true, message: 'Categoría eliminada exitosamente' }
        } catch (error) {
            console.error('Error deleting category:', error);
            return {ok:false,  message: 'Error al eliminar la categoría' }
        }
    });
}

module.exports = { setup };
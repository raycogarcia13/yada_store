#!/bin/bash

# Function to update a single HTML file
update_html_file() {
    local file=$1
    echo "Updating $file..."
    
    # Make a backup of the original file
    cp "$file" "${file}.bak"
    
    # Replace CDN links with local paths
    sed -i '
        # Replace Bootstrap CSS
        s|https://cdn\.jsdelivr\.net/npm/bootstrap@5\.3\.0/dist/css/bootstrap\.min\.css|/vendor/bootstrap/5.3.0/bootstrap.min.css|g
        
        # Replace Font Awesome CSS
        s|https://cdnjs\.cloudflare\.com/ajax/libs/font-awesome/6\.0\.0/css/all\.min\.css|/vendor/fontawesome/6.0.0/css/all.min.css|g
        
        # Replace Google Fonts
        s|https://fonts\.googleapis\.com/css2\?family=Montserrat.*">|/vendor/google-fonts/montserrat/montserrat.css">|g
        
        # Replace jQuery
        s|https://code\.jquery\.com/jquery-3\.6\.0\.min\.js|/vendor/jquery/3.6.0/jquery.min.js|g
        
        # Replace Bootstrap JS Bundle
        s|https://cdn\.jsdelivr\.net/npm/bootstrap@5\.3\.0/dist/js/bootstrap\.bundle\.min\.js|/vendor/bootstrap/5.3.0/bootstrap.bundle.min.js|g
        
        # Replace SweetAlert2
        s|https://cdn\.jsdelivr\.net/npm/sweetalert2@11|/vendor/sweetalert2/11.0.0/sweetalert2.all.min.js|g
        
        # Replace DataTables CSS
        s|https://cdn\.datatables\.net/1\.11\.5/css/dataTables\.bootstrap5\.min\.css|/vendor/datatables/1.11.5/css/dataTables.bootstrap5.min.css|g
        
        # Replace DataTables Buttons CSS
        s|https://cdn\.datatables\.net/buttons/2\.2\.2/css/buttons\.bootstrap5\.min\.css|/vendor/datatables-buttons/2.2.2/css/buttons.bootstrap5.min.css|g
        
        # Replace DataTables JS
        s|https://cdn\.datatables\.net/1\.11\.5/js/jquery\.dataTables\.min\.js|/vendor/datatables/1.11.5/js/jquery.dataTables.min.js|g
        s|https://cdn\.datatables\.net/1\.11\.5/js/dataTables\.bootstrap5\.min\.js|/vendor/datatables/1.11.5/js/dataTables.bootstrap5.min.js|g
        
        # Replace DataTables Buttons JS
        s|https://cdn\.datatables\.net/buttons/2\.2\.2/js/dataTables\.buttons\.min\.js|/vendor/datatables-buttons/2.2.2/js/dataTables.buttons.min.js|g
        s|https://cdn\.datatables\.net/buttons/2\.2\.2/js/buttons\.bootstrap5\.min\.js|/vendor/datatables-buttons/2.2.2/js/buttons.bootstrap5.min.js|g
        s|https://cdn\.datatables\.net/buttons/2\.2\.2/js/buttons\.html5\.min\.js|/vendor/datatables-buttons/2.2.2/js/buttons.html5.min.js|g
        s|https://cdn\.datatables\.net/buttons/2\.2\.2/js/buttons\.print\.min\.js|/vendor/datatables-buttons/2.2.2/js/buttons.print.min.js|g
        
        # Replace JSZip
        s|https://cdnjs\.cloudflare\.com/ajax/libs/jszip/3\.7\.1/jszip\.min\.js|/vendor/jszip/3.7.1/jszip.min.js|g
        
        # Replace pdfmake
        s|https://cdnjs\.cloudflare\.com/ajax/libs/pdfmake/0\.1\.53/pdfmake\.min\.js|/vendor/pdfmake/0.1.53/build/pdfmake.min.js|g
        s|https://cdnjs\.cloudflare\.com/ajax/libs/pdfmake/0\.1\.53/vfs_fonts\.js|/vendor/pdfmake/0.1.53/build/vfs_fonts.js|g
        
        # Replace UI Avatars
        s|https://ui-avatars\.com/api/.*"|/images/default-avatar.png"|g
    ' "$file"
    
    echo "$file updated successfully!"
}

# Update all HTML files in the public directory
find public -name "*.html" | while read -r file; do
    update_html_file "$file"
done

echo "All HTML files have been updated to use local dependencies!"

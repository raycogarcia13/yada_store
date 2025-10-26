#!/bin/bash

# Exit on error and print commands
set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check for required commands
for cmd in wget curl sed; do
    if ! command_exists "$cmd"; then
        echo -e "${RED}Error: $cmd is required but not installed.${NC}"
        exit 1
    fi
done

echo -e "${GREEN}Starting dependency download...${NC}"

# Create base directories
echo -e "${YELLOW}Creating directory structure...${NC}"

create_directories() {
    local dirs=(
        "public/vendor/bootstrap/5.3.0"
        "public/vendor/fontawesome/6.0.0/css"
        "public/vendor/fontawesome/6.0.0/webfonts"
        "public/vendor/datatables/1.11.5/css"
        "public/vendor/datatables/1.11.5/js"
        "public/vendor/datatables-buttons/2.2.2/css"
        "public/vendor/datatables-buttons/2.2.2/js"
        "public/vendor/jszip/3.7.1"
        "public/vendor/pdfmake/0.1.53/build"
        "public/vendor/pdfmake/0.1.53/src"
        "public/vendor/sweetalert2/11.0.0"
        "public/vendor/jquery/3.6.0"
        "public/vendor/google-fonts/montserrat"
        "public/images"
    )

    for dir in "${dirs[@]}"; do
        if [ ! -d "$dir" ]; then
            mkdir -p "$dir"
            echo -e "  Created directory: ${dir}"
        fi
    done
}

# Function to download a file with retries
download_file() {
    local url="$1"
    local output="$2"
    local max_retries=3
    local retry_count=0
    local status=1

    while [ $retry_count -lt $max_retries ] && [ $status -ne 0 ]; do
        echo -e "${YELLOW}Downloading ${url}...${NC}"
        wget --no-check-certificate --tries=3 --timeout=30 -q -O "$output" "$url"
        status=$?
        
        if [ $status -ne 0 ]; then
            retry_count=$((retry_count + 1))
            echo -e "${YELLOW}Download failed, retrying... (${retry_count}/${max_retries})${NC}"
            sleep 2
        fi
    done

    if [ $status -ne 0 ]; then
        echo -e "${RED}Failed to download ${url} after ${max_retries} attempts${NC}"
        return 1
    fi

    # Verify the file was downloaded and is not empty
    if [ ! -s "$output" ]; then
        echo -e "${RED}Error: Downloaded file is empty: ${output}${NC}"
        return 1
    fi

    echo -e "${GREEN}✓ Downloaded ${url}${NC}"
    return 0
}

# Create all necessary directories
create_directories

# Download Bootstrap 5.3.0
download_file "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" "public/vendor/bootstrap/5.3.0/bootstrap.min.css"
download_file "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js" "public/vendor/bootstrap/5.3.0/bootstrap.bundle.min.js"

# Download Font Awesome 6.0.0
download_file "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" "public/vendor/fontawesome/6.0.0/css/all.min.css"
download_file "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/webfonts/fa-solid-900.woff2" "public/vendor/fontawesome/6.0.0/webfonts/fa-solid-900.woff2"
download_file "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/webfonts/fa-regular-400.woff2" "public/vendor/fontawesome/6.0.0/webfonts/fa-regular-400.woff2"
download_file "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/webfonts/fa-brands-400.woff2" "public/vendor/fontawesome/6.0.0/webfonts/fa-brands-400.woff2"

# Download DataTables 1.11.5
download_file "https://cdn.datatables.net/1.11.5/css/dataTables.bootstrap5.min.css" "public/vendor/datatables/1.11.5/css/dataTables.bootstrap5.min.css"
download_file "https://cdn.datatables.net/1.11.5/js/jquery.dataTables.min.js" "public/vendor/datatables/1.11.5/js/jquery.dataTables.min.js"
download_file "https://cdn.datatables.net/1.11.5/js/dataTables.bootstrap5.min.js" "public/vendor/datatables/1.11.5/js/dataTables.bootstrap5.min.js"

# Download DataTables Buttons 2.2.2
download_file "https://cdn.datatables.net/buttons/2.2.2/css/buttons.bootstrap5.min.css" "public/vendor/datatables-buttons/2.2.2/css/buttons.bootstrap5.min.css"
download_file "https://cdn.datatables.net/buttons/2.2.2/js/dataTables.buttons.min.js" "public/vendor/datatables-buttons/2.2.2/js/dataTables.buttons.min.js"
download_file "https://cdn.datatables.net/buttons/2.2.2/js/buttons.bootstrap5.min.js" "public/vendor/datatables-buttons/2.2.2/js/buttons.bootstrap5.min.js"
download_file "https://cdn.datatables.net/buttons/2.2.2/js/buttons.html5.min.js" "public/vendor/datatables-buttons/2.2.2/js/buttons.html5.min.js"
download_file "https://cdn.datatables.net/buttons/2.2.2/js/buttons.print.min.js" "public/vendor/datatables-buttons/2.2.2/js/buttons.print.min.js"

# Download JSZip 3.7.1
download_file "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.7.1/jszip.min.js" "public/vendor/jszip/3.7.1/jszip.min.js"

# Download pdfmake 0.1.53
download_file "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.53/pdfmake.min.js" "public/vendor/pdfmake/0.1.53/build/pdfmake.min.js"
download_file "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.53/vfs_fonts.js" "public/vendor/pdfmake/0.1.53/build/vfs_fonts.js"

# Download SweetAlert2 11.0.0
download_file "https://cdn.jsdelivr.net/npm/sweetalert2@11.0.0/dist/sweetalert2.all.min.js" "public/vendor/sweetalert2/11.0.0/sweetalert2.min.js"
download_file "https://cdn.jsdelivr.net/npm/sweetalert2@11.0.0/dist/sweetalert2.min.css" "public/vendor/sweetalert2/11.0.0/sweetalert2.min.css"

# Download jQuery (required for DataTables)
download_file "https://code.jquery.com/jquery-3.6.0.min.js" "public/vendor/jquery/3.6.0/jquery.min.js"

echo -e "${GREEN}All dependencies downloaded successfully!${NC}"
echo -e "${YELLOW}Fixing Font Awesome paths...${NC}"

# Fix Font Awesome paths in CSS
if [ -f "public/vendor/fontawesome/6.0.0/css/all.min.css" ]; then
    sed -i 's|url("../webfonts/|url("/vendor/fontawesome/6.0.0/webfonts/|g' "public/vendor/fontawesome/6.0.0/css/all.min.css"
    echo -e "${GREEN}✓ Fixed Font Awesome paths${NC}"
else
    echo -e "${RED}Error: Font Awesome CSS file not found!${NC}"
    exit 1
fi

echo -e "${GREEN}✓ All dependencies have been downloaded and configured successfully!${NC}"

# Make the script executable
chmod +x download-dependencies.sh

echo "Dependencies downloaded successfully!"
echo "Please run the script with: ./download-dependencies.sh"

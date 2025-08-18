document.getElementById('uploadForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const fileInput = document.getElementById('file');

    if (!fileInput.files.length) {
        Swal.fire({
            icon: 'warning',
            title: 'No File Selected',
            text: 'Please choose a file to upload!',
            confirmButtonColor: '#3085d6',
        });
        return;
    }

    const file = fileInput.files[0];
    const allowedExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!allowedExtensions.includes(fileExt)) {
        Swal.fire({
            icon: 'error',
            title: 'Invalid File Type',
            text: 'Only Excel files (.xlsx, .xls) are allowed.',
            confirmButtonColor: '#3085d6',
        });
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    // Show loading alert
    Swal.fire({
        title: 'Uploading File',
        html: 'Please wait while we process your file...',
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    try {
        const response = await fetch('/upload_excel', {
            method: 'POST',
            body: formData,
            headers: {
                'Accept': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();

        if (data.success) {
            Swal.fire({
                icon: 'success',
                title: 'Upload Successful!',
                text: data.message,
                confirmButtonColor: '#3085d6',
            });
            fileInput.value = '';
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Upload Failed',
                text: data.error || 'There was an error processing your file',
                confirmButtonColor: '#3085d6',
            });
        }
    } catch (error) {
        console.error('Upload error:', error);
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: error.message || 'An unexpected error occurred',
            confirmButtonColor: '#3085d6',
        });
    }
});


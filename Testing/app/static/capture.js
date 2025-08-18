let stage = "QC";
const stages = {
    QC: {
        name: "QC",
        next: "Weighing",
        badgeClass: "badge-before"
    },
    Weighing: {
        name: "Weighing",
        badgeClass: "badge-after"
    }
};
let unique_number = null;
let stream = null;

let currentJobNo = null;
let currentItemCode = null;
let currentHuidNo = null;

let capturedStages = {  QC: false, Weighing: false };
let capturedImages = {  QC: null, Weighing: null };

const video = document.getElementById('camera');
const canvas = document.getElementById('snapshot');
const stageLabel = document.getElementById('stage-label');
const cameraSelect = document.getElementById('cameraSelect');
const currentPreview = document.getElementById('current-preview');
const currentBadge = document.getElementById('current-stage-badge');
const noPreview = document.getElementById('no-preview');

const startCameraBtn = document.getElementById('startCameraBtn');
const closeCameraBtn = document.getElementById('closeCameraBtn');
const captureFrameBtn = document.getElementById('captureFrameBtn');
// const resetAllBtn = document.getElementById('resetAllBtn');
const refreshBtn = document.getElementById('refreshBtn')
const retakeBtn = document.getElementById('retakeBtn');
const nextStageBtn = document.getElementById('nextStageBtn');
const preStageBtn = document.getElementById('preStageBtn');

// Initialize when page loads
document.addEventListener('DOMContentLoaded', async function() {
    // Safely get elements and check if they exist
    const elements = {
        uploadInput: document.getElementById('upload-image'),
        saveBtn: document.getElementById('saveBtn'),
        startCameraBtn: document.getElementById('startCameraBtn'),
        closeCameraBtn: document.getElementById('closeCameraBtn'),
        jobNoSelect: document.getElementById('job_no'),
        itemCodeSelect: document.getElementById('itemcode'),
        nextStageBtn: document.getElementById('nextStageBtn'),
        preStageBtn: document.getElementById('preStageBtn')
    };
    
 const requiredElements = ['uploadInput', 'saveBtn', 'jobNoSelect', 'itemCodeSelect', 'nextStageBtn', 'preStageBtn'];
    const missingElements = requiredElements.filter(el => !elements[el]);
    
    if (missingElements.length > 0) {
        console.error('Missing required elements:', missingElements);
        showErrorToast('Failed to initialize application - missing elements');
        return;
    }

    // Add event listeners
    elements.uploadInput.addEventListener('change', handleImageUpload);
    elements.saveBtn.addEventListener('click', saveCurrentStage);
    // elements.saveAllBtn.addEventListener('click', saveAllData);
    
    if (elements.startCameraBtn) {
        elements.startCameraBtn.addEventListener('click', opencamera);
    }
    if (elements.closeCameraBtn) {
        elements.closeCameraBtn.addEventListener('click', closecamera);
    }
    initApp();
    // Initialize other components
    initializeToastSystem();
    await loadJobNumbers();
    updateButtons();
    updateStageStatusCounts(); // Initial count update
    
    // Set up periodic refresh (every 30 seconds)
    setInterval(updateStageStatusCounts, 30000);
});

document.getElementById('saveBtn').addEventListener('click', saveCurrentStage);
// document.getElementById('saveAllBtn').addEventListener('click', saveAllData);

// Auto-refresh every 30 seconds
setInterval(updateStageStatusCounts, 30000);

function updateButtons() {
    const saveBtn = document.getElementById('saveBtn');
    // const saveAllBtn = document.getElementById('saveAllBtn');
    const retakeBtn = document.getElementById('retakeBtn');
    const refreshBtn = document.getElementById('refreshBtn');
    const captureFrameBtn = document.getElementById('captureFrameBtn');
    const weightInputSection = document.getElementById('weight-input-section');
    const nextStageBtn = document.getElementById('nextStageBtn')
    const preStageBtn = document.getElementById('preStageBtn')


    // Common elements that should always be visible when job/item selected
    if (currentJobNo && currentItemCode) {
        refreshBtn.style.display = 'inline-block';
        
        // Show retake button if we have an image
        retakeBtn.style.display = capturedImages[stage] ? 'inline-block' : 'none';
        
        // Show capture button if we don't have an image yet
        captureFrameBtn.style.display = !capturedImages[stage] ? 'inline-block' : 'none';
        
        // Always show save button when job and item are selected
        saveBtn.style.display = 'inline-block';

    }

    // Stage-specific adjustments
    if (stage === "Weighing") {
        if (weightInputSection) {
            weightInputSection.style.display = "block";
            nextStageBtn.style.display = "none";
            preStageBtn.style.display = "inline-block"
        }
    } else if (stage === "QC") {
        if (weightInputSection) {
            weightInputSection.style.display = "none";
            nextStageBtn.style.display = "inline-block";
            preStageBtn.style.display = "none"
        }
    }
}

// Toast Notification System
function initializeToastSystem() {
    // Create toast container if it doesn't exist
    if (!document.getElementById('toast-container')) {
        const toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.style.position = 'fixed';
        toastContainer.style.top = '20px';
        toastContainer.style.right = '20px';
        toastContainer.style.zIndex = '9999';
        document.body.appendChild(toastContainer);
    }
}

function showLoadingToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast loading';
    toast.innerHTML = `
        <div class="spinner-border spinner-border-sm" role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
        <span>${message}</span>
    `;
    document.getElementById('toast-container').appendChild(toast);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        toast.remove();
    }, 5000);
    
    return toast;
}

function showSuccessToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast success';
    toast.innerHTML = `
        <i class="bi bi-check-circle"></i>
        <span>${message}</span>
    `;
    document.getElementById('toast-container').appendChild(toast);
    
    setTimeout(() => toast.remove(), 3000);
}

function showErrorToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast error';
    toast.innerHTML = `
        <i class="bi bi-exclamation-circle"></i>
        <span>${message}</span>
    `;
    document.getElementById('toast-container').appendChild(toast);
    
    setTimeout(() => toast.remove(), 5000);
}

async function loadJobNumbers() {
    const jobSelect = document.getElementById('job_no');
    const itemSelect = document.getElementById('itemcode');
    
    try {
        // Reset state
        currentJobNo = null;
        currentItemCode = null;
        currentHuidNo = null;
        updateHuidDisplay();
        
        // Show loading state
        jobSelect.innerHTML = '<option value="">Loading...</option>';
        itemSelect.innerHTML = '<option value="">Select Job No first</option>';
        itemSelect.disabled = true;
        
        const response = await fetch(`/get_job_items?stage=${stage}`);
        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.error || 'Failed to load job numbers');
        }
        
        // Clear existing options
        jobSelect.innerHTML = '<option value="">-- Select Job No --</option>';
        
        // Populate job numbers
        const jobNumbers = Object.keys(data.data);
        if (jobNumbers.length === 0) {
            jobSelect.innerHTML = '<option value="">No pending items</option>';
            return;
        }
        
        jobNumbers.forEach(jobNo => {
            const option = document.createElement('option');
            option.value = jobNo;
            option.textContent = jobNo;
            jobSelect.appendChild(option);
        });
        
        // Initialize Select2 for job number
        $(jobSelect).select2({
            placeholder: "Select Job No",
            width: '100%'
        }).on('change', function() {
            currentJobNo = $(this).val();
            if (currentJobNo && data.data[currentJobNo]) {
                loadItemsForJob(currentJobNo, data.data[currentJobNo]);
            } else {
                $(itemSelect).val(null).trigger('change').prop('disabled', true);
                currentItemCode = null;
                currentHuidNo = null;
                updateHuidDisplay();
                updateButtons();
            }
        });
        
    } catch (error) {
        console.error('Failed to load job numbers:', error);
        jobSelect.innerHTML = `<option value="">Error: ${error.message}</option>`;
        showErrorToast(`Failed to load job numbers: ${error.message}`);
    }
}

async function loadItemsForJob(jobNo, items) {
    try {
        const itemSelect = document.getElementById('itemcode');
        
        // Clear existing options and reset state
        itemSelect.innerHTML = '<option value="">-- Select Item Code --</option>';
        currentItemCode = null;
        currentHuidNo = null;
        updateHuidDisplay();
        
        if (!items || items.length === 0) {
            itemSelect.innerHTML = '<option value="">No items for this job</option>';
            return;
        }
        
        // Populate items for selected job
        items.forEach(item => {
            const option = document.createElement('option');
            option.value = item.itemcode;
            option.textContent = item.itemcode;
            // Ensure we're setting the data attribute correctly
            if (item.huid_no) {
                option.setAttribute('data-huid', item.huid_no);
            }
            itemSelect.appendChild(option);
        });
        
        // Initialize Select2 and set up change handler
        $(itemSelect).select2({
            placeholder: "Select Item Code",
            width: '100%'
        }).prop('disabled', false).on('change', function() {
            const selectedOption = $(this).find('option:selected');
            currentItemCode = this.value;
            currentHuidNo = selectedOption.data('huid') || null;
            updateHuidDisplay();
            updateButtons();
        });
        
    } catch (error) {
        console.error('Failed to load items:', error);
        const itemSelect = document.getElementById('itemcode');
        itemSelect.innerHTML = '<option value="">Error loading items</option>';
        $(itemSelect).select2().prop('disabled', true);
    }
}

function updateHuidDisplay() {
    const actualHuidSpan = document.getElementById('actual_huid');
    if (!actualHuidSpan) {
        console.error('HUID display element not found');
        return;
    }
    currentHuidNo
    if (currentHuidNo) {
        actualHuidSpan.textContent = currentHuidNo;
        actualHuidSpan.className = 'text-primary'
    } else {
        actualHuidSpan.textContent = '-';
        actualHuidSpan.className = 'badge bg-secondary bg-opacity-10 text-secondary';
    }
    
    // Special handling for QC stage
    if (stage === "QC") {
        const uniqueNumberSpan = document.getElementById('unique_number');
        if (uniqueNumberSpan) {
            if (!unique_number) {
                uniqueNumberSpan.textContent = "-";
                uniqueNumberSpan.className = 'text-primary';
            }
        }
    }
}

// Camera initialization and permission handling
async function initializeCameraSystem() {
    try {
        // First try to enumerate devices without permission (some browsers allow this)
        await getCameras();
        
        // If no cameras found, request permission
        if (cameraSelect.options.length <= 1) { // 1 for default "Select Camera" option
            await requestCameraPermission();
        }

    } catch (error) {
        console.error("Camera initialization error:", error);
        showErrorToast("Failed to initialize camera system");
    }
}

async function requestCameraPermission() {
    try {
        // Request camera access
        const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
        
        // Stop all tracks immediately since we just needed permission
        tempStream.getTracks().forEach(track => track.stop());
        
        // Update permission in localStorage
        localStorage.setItem("cameraPermission", "granted");
        
        // Now get the actual camera list
        await getCameras();
    } catch (error) {
        console.error("Camera permission error:", error);
        showErrorToast("Camera access was denied");
        localStorage.setItem("cameraPermission", "denied");
    }
}

async function getCameras() {
    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(d => d.kind === 'videoinput');
        
        // Clear existing options
        cameraSelect.innerHTML = "<option value=''>Select Camera</option>";
        
        if (videoDevices.length === 0) {
            cameraSelect.innerHTML = "<option value=''>No cameras found</option>";
            return;
        }
        
        // Add camera options
        videoDevices.forEach((cam, index) => {
            const label = cam.label || `Camera ${index + 1}`;
            const option = new Option(label, cam.deviceId);
            cameraSelect.appendChild(option);
        });
        
        // Select first camera by default if only one is available
        if (videoDevices.length === 1) {
            cameraSelect.selectedIndex = 1;
        }
    } catch (error) {
        console.error("Error enumerating cameras:", error);
        cameraSelect.innerHTML = "<option value=''>Error loading cameras</option>";
        showErrorToast("Failed to detect cameras");
    }
};

(async () => {
    let permission = localStorage.getItem("cameraPermission");
    if (permission === "granted") {
        await getCameras();
    } else {
        try {
            await navigator.mediaDevices.getUserMedia({ video: true });
            localStorage.setItem("cameraPermission", "granted");
            await getCameras();
        } catch (e) {
            showErrorToast("Camera permission denied");
        }
    }
})();

async function opencamera() {
    const cameraId = cameraSelect.value;
    if (!cameraId) {
        showWarningToast("Please select a camera first");
        return;
    }

    try {
        // Close existing stream if any
        if (stream) {
            closecamera();
        }

        // Start new stream
        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                deviceId: { exact: cameraId },
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });

        video.srcObject = stream;
        video.style.display = "block";
        document.getElementById('camera-placeholder').style.display = "none";
        
        // Update button states
        startCameraBtn.style.display = "none";
        closeCameraBtn.style.display = "inline-block";
        captureFrameBtn.style.display = "inline-block";

        updateButtons();
    } catch (error) {
        console.error("Error opening camera:", error);
        showErrorToast("Failed to start camera");
        
        // Reset camera state on error
        if (stream) {
            closecamera();
        }
    }
}

function closecamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    
    video.srcObject = null;
    video.style.display = "none";
    document.getElementById('camera-placeholder').style.display = "block";
    
    // Update button states
    startCameraBtn.style.display = "inline-block";
    closeCameraBtn.style.display = "none";
    captureFrameBtn.style.display = "none";

    updateButtons();
}


captureFrameBtn.addEventListener("click", () => {
    if (!video.srcObject) return showWarningToast("Camera not open");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => processCapturedBlob(blob), "image/jpeg"); // Fixed the typo here
});

function processCapturedBlob(blob) {
    const file = new File([blob], `${stage}_image.jpg`, { type: "image/jpeg" });
    capturedImages[stage] = file;
    capturedStages[stage] = true;

    currentPreview.src = URL.createObjectURL(blob);
    currentPreview.style.display = "block";
    noPreview.style.display = "none";

    // Update stage badge
    if (stage === "QC") {
        currentBadge.innerText = "Stage-1 (QC)";
        currentBadge.className = "badge badge-after";
    } else if (stage === "Weighing") {
        currentBadge.innerText = "Stage-2 (Weighing)";
        currentBadge.className = "badge badge-weighing";
    }

    // Special handling for QC stage
    if (stage === "QC") {
        const loadingElement = document.getElementById('ocr-loading');
        const uniqueNumberSpan = document.getElementById('unique_number');
        const actualHuidSpan = document.getElementById('actual_huid');
        
        // Show loading state
        if (loadingElement) loadingElement.classList.remove('d-none');
        if (uniqueNumberSpan) {
            uniqueNumberSpan.textContent = "Processing...";
            uniqueNumberSpan.className = 'text-muted';
        }

        let fd = new FormData();
        fd.append("image", blob);
        if (currentJobNo) fd.append("job_no", currentJobNo);
        if (currentItemCode) fd.append("itemcode", currentItemCode);

        fetch("/ocr_QC", { 
            method: "POST", 
            body: fd 
        })
        .then(res => res.json())
        .then(data => {
            if (data.success && data.unique_number) {
                unique_number = data.unique_number;
                uniqueNumberSpan.textContent = unique_number;
                
                // Update actual HUID display if available
                if (actualHuidSpan && data.expected_huid) {
                    actualHuidSpan.textContent = data.expected_huid;
                }

                // Show match result if validation data exists
                if (typeof data.is_valid !== 'undefined') {
                    if (data.is_valid) {
                        uniqueNumberSpan.className = 'badge bg-success text-white';
                        showMatchResult(true, unique_number, data.expected_huid);
                    } else {
                        uniqueNumberSpan.className = 'badge bg-danger text-white';
                        showMatchResult(false, unique_number, data.expected_huid);
                    }
                } else {
                    uniqueNumberSpan.className = 'badge bg-primary text-white';
                    showSuccessToast("HUID detected via OCR!");
                }
                saveOCRResult(data.unique_number);
            } else {
                unique_number = null;
                uniqueNumberSpan.textContent = "❗ Not detected";
                uniqueNumberSpan.className = 'badge bg-danger text-white';
                showErrorToast(data.error || "OCR failed: Unique number not extracted.");
            }
        })
        .catch(e => {
            console.error("OCR Error:", e);
            if (uniqueNumberSpan) {
                uniqueNumberSpan.textContent = "Error";
                uniqueNumberSpan.className = 'badge bg-danger text-white';
            }
            showErrorToast("Error running OCR");
        })
        .finally(() => {
            if (loadingElement) loadingElement.classList.add('d-none');
            updateButtons(); // Update buttons after OCR processing completes
        });
    } else {
        showSuccessToast(`Captured ${stage} image`);
        updateButtons(); // Update buttons for non-QC stages
    }
}

async function updateStageStatusCounts() {
    const pendingEl = document.getElementById('pending_count');
    const completedEl = document.getElementById('completed_count');
    const totalEl = document.getElementById('total_count'); // Optional: if you want to show total
    
    try {
        // Show loading state
        pendingEl.textContent = '...';
        completedEl.textContent = '...';
        if (totalEl) totalEl.textContent = '...';
        
        const response = await fetch(`/get_stage_status_summary?stage=${stage}`);
        const data = await response.json();
        
        if (data.success) {
            pendingEl.textContent = data.pending;
            completedEl.textContent = data.completed;
            if (totalEl) totalEl.textContent = data.total;
            
            // Update the stage label
            const stageLabel = document.getElementById('stage-label');
            if (stageLabel) {
                stageLabel.textContent = stage === 'QC' ? 'Stage-1 (QC)' : 'Stage-2 (Weighing)';
            }
        } else {
            pendingEl.textContent = '?';
            completedEl.textContent = '?';
            if (totalEl) totalEl.textContent = '?';
            console.error('Failed to get status counts:', data.error);
        }
    } catch (error) {
        pendingEl.textContent = '!';
        completedEl.textContent = '!';
        if (totalEl) totalEl.textContent = '!';
        console.error('Error fetching status counts:', error);
    }
}

function updateBadge() {
    const currentStage = stages[stage];
    currentBadge.innerText = currentStage.name;
    currentBadge.className = `badge ${currentStage.badgeClass}`;
    stageLabel.innerText = currentStage.name;
    stageLabel.className = stage === "QC" ? "badge bg-primary" : "badge bg-warning text-dark";
}


function retake() {
    capturedImages[stage] = null;
    capturedStages[stage] = false;

    currentPreview.src = "";
    currentPreview.style.display = "none";
    noPreview.style.display = "block";
    captureFrameBtn.style.display = "inline-block";

    if (stage === "QC") {
        unique_number = null;
        const uniqueNumberSpan = document.getElementById('unique_number');
        uniqueNumberSpan.innerText = "-";
        uniqueNumberSpan.classList.remove('text-danger');
        uniqueNumberSpan.classList.add('text-primary');
    }

    showInfoToast("Retake current stage");
    updateButtons();
}

function resetAll() {
    capturedImages = {QC: null, Weighing: null };
    capturedStages = {QC: false, Weighing: false };
    stage = "OC";
    unique_number = null;

    currentPreview.src = "";
    currentPreview.style.display = "none";
    noPreview.style.display = "block";

    document.getElementById('unique_number').innerText = "-";
    updateBadge();
    updateButtons();
    showInfoToast("Reset done");
}

// Save current stage data
async function saveCurrentStage() {
    if (!currentJobNo || !currentItemCode) {
        showWarningToast("Please select Job No and Item Code");
        return;
    }

    const formData = new FormData();
    formData.append('stage', stage);
    formData.append('job_no', currentJobNo);
    formData.append('itemcode', currentItemCode);

    // Add image if captured/uploaded
    if (capturedImages[stage]) {
        formData.append('image', capturedImages[stage]);
    }

    // Stage-specific data
    if (stage === "QC") {
        const ocrHuid = document.getElementById('unique_number').textContent;
        if (ocrHuid === '-' || ocrHuid === '') {
            showWarningToast("Please capture OCR HUID first");
            return;
        }
        formData.append('ocr_huid', ocrHuid);
    } 
    else if (stage === "Weighing") {
        const weightInput = document.getElementById('weight-input');
        if (weightInput) {
            const weightValue = weightInput.value.trim();
            if (!weightValue) {
                showWarningToast("Please enter weight");
                return;
            }
            if (isNaN(weightValue)) {
                showWarningToast("Please enter a valid number for weight");
                return;
            }
            formData.append('weight', weightValue);
        }
    }

    try {
        const response = await fetch('/save_stage_data', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        if (data.success) {
            let successMessage = data.message;
            if (data.verification) {
                if (data.verification === 'matched') {
                    successMessage += " - HUID Matched!";
                } else if (data.verification === 'mismatched') {
                    successMessage += " - HUID Mismatch!";
                }
            }
            
            showSuccessToast(successMessage);
            if (stage === "QC") {
                // Move to Weighing stage after saving QC
                selectStage("Weighing");
            } else if (stage === "Weighing") {
                // Reset after saving Weighing
                resetAll();
            }
            updateStageStatusCounts();
        } else {
            showErrorToast(data.error || "Failed to save");
        }
    } catch (error) {
        showErrorToast("Error saving: " + error.message);
    }
}

// Auto-check for completed records and save to HuidCapture
async function autoSaveCompletedRecords() {
    try {
        const response = await fetch('/check_completed_records');
        const data = await response.json();
        
        if (data.success && data.completed.length > 0) {
            // Save each completed record
            for (const record of data.completed) {
                const saveResponse = await fetch('/save_all_completed', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(record)
                });
                
                const saveData = await saveResponse.json();
                if (saveData.success) {
                    console.log(`Auto-saved: ${record.job_no} - ${record.itemcode}`);
                }
            }
        }
    } catch (error) {
        console.error("Auto-save error:", error);
    }
}

// Set up auto-save every 50 seconds
setInterval(autoSaveCompletedRecords, 50000);
function showSuccessToast(msg) { Swal.fire({ position: 'top-end', toast: true, icon: 'success', title: msg, showConfirmButton: false, timer: 1500, background: '#2ecc71', color: '#fff' }); }
function showErrorToast(msg) { Swal.fire({ position: 'top-end', toast: true, icon: 'error', title: msg, showConfirmButton: false, timer: 2000, background: '#e74c3c', color: '#fff' }); }
function showWarningToast(msg) { Swal.fire({ position: 'top-end', toast: true, icon: 'warning', title: msg, showConfirmButton: false, timer: 2000, background: '#f39c12', color: '#fff' }); }
function showInfoToast(msg) { Swal.fire({ position: 'top-end', toast: true, icon: 'info', title: msg, showConfirmButton: false, timer: 2000, background: '#3498db', color: '#fff' }); }

startCameraBtn.addEventListener("click", opencamera);
closeCameraBtn.addEventListener("click", closecamera);
retakeBtn.addEventListener("click", retake);
nextStageBtn.addEventListener("click", nextStage);
preStageBtn.addEventListener("click", previousStage);
refreshBtn.addEventListener("click", resetAll);
// saveAllBtn.addEventListener("click", saveAll);

updateButtons();


function selectStage(selectedStage) {
    stage = selectedStage;
    updateBadge();
    loadJobNumbers();
    updateButtons();
    showInfoToast("Moved to " + stage + " stage");

    // Clear previous data
    currentPreview.src = "";
    currentPreview.style.display = "none";
    noPreview.style.display = "block";
    
    // Show existing image if already captured
    if (capturedImages[stage]) {
        currentPreview.src = URL.createObjectURL(capturedImages[stage]);
        currentPreview.style.display = "block";
        noPreview.style.display = "none";
    }
    
    // Reset OCR display for QC stage
    if (stage === "QC") {
        document.getElementById('unique_number').textContent = "-";
        unique_number = null;
    }
    updateButtons();
    updateStageStatusCounts();
}

//upload button functionality for each stage

async function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Reset file input to allow re-uploading same file
    event.target.value = '';

    
    // Store image for current stage
    capturedImages[stage] = file;
    capturedStages[stage] = true;
    const reader = new FileReader();
    reader.onload = async function (e) {
        // Set preview image
        currentPreview.src = e.target.result;
        currentPreview.style.display = "block";
        noPreview.style.display = "none";

        // Update UI
        updateBadge();
        retakeBtn.style.display = "inline-block";
        captureFrameBtn.style.display = "none";
        updateButtons();

        // Process image based on stage
        if (stage === "QC") {
            await processQCImage(file);
        } else {
            showSuccessToast(`Uploaded image for ${stage}`);
        }
    };
    reader.readAsDataURL(file);
}

async function processQCImage(file) {
    // Show loading indicator
    const loadingElement = document.getElementById('ocr-loading');
    const uniqueNumberSpan = document.getElementById('unique_number');
    const actualHuidSpan = document.getElementById('actual_huid');
    
    if (loadingElement) loadingElement.classList.remove('d-none');
    if (uniqueNumberSpan) {
        uniqueNumberSpan.textContent = "Processing...";
        uniqueNumberSpan.className = 'text-muted';
    }
    
    try {
        const fd = new FormData();
        fd.append("image", file);
        fd.append("job_no", currentJobNo);
        fd.append("itemcode", currentItemCode);

        const response = await fetch("/ocr_QC", {
            method: "POST",
            body: fd
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!uniqueNumberSpan) {
            throw new Error("Unique number span element not found");
        }
        
        if (data.success && data.unique_number) {
            unique_number = data.unique_number;
            uniqueNumberSpan.textContent = unique_number;
            
            // Update actual HUID display
            if (actualHuidSpan) {
                actualHuidSpan.textContent = data.expected_huid || "N/A";
            }
            
            // Show match result modal
            if (data.is_valid !== undefined) {
                if (data.is_valid) {
                    uniqueNumberSpan.className = 'badge bg-success text-white';
                    showMatchResult(true, unique_number, data.expected_huid);
                } else {
                    uniqueNumberSpan.className = 'badge bg-danger text-white';
                    showMatchResult(false, unique_number, data.expected_huid);
                }
            } else {
                uniqueNumberSpan.className = 'badge bg-primary text-white';
                showSuccessToast("HUID detected via OCR!");
            }
            
            await saveOCRResult(data.unique_number, data.is_valid);
        } else {
            unique_number = null;
            uniqueNumberSpan.textContent = "❗ Not detected";
            uniqueNumberSpan.className = 'badge bg-danger text-white';
            
            if (showErrorToast) {
                showErrorToast(data.error || "OCR failed");
            }
        }
    } catch (error) {
        console.error("OCR Error:", error);
        if (uniqueNumberSpan) {
            uniqueNumberSpan.textContent = "Error";
            uniqueNumberSpan.className = 'badge bg-danger text-white';
        }
        if (showErrorToast) {
            showErrorToast("OCR processing failed");
        }
    } finally {
        // Hide loading indicator
        if (loadingElement) loadingElement.classList.add('d-none');
    }
}

// New function to show match result modal
function showMatchResult(isMatch, detectedHUID, expectedHUID) {
    if (isMatch) {
        Swal.fire({
            title: 'Match Confirmed!',
            html: `
                <div style="text-align: left; margin-top: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                        <strong>Detected HUID:</strong>
                        <span style="font-family: monospace;">${detectedHUID}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <strong>Expected HUID:</strong>
                        <span style="font-family: monospace;">${expectedHUID}</span>
                    </div>
                    <div style="margin-top: 20px; color: #198754; font-weight: bold;">
                        Verification Status: <span class="badge bg-success">Matched</span>
                    </div>
                </div>
            `,
            icon: 'success',
            confirmButtonText: 'Continue',
            confirmButtonColor: '#198754',
            backdrop: `
                rgba(25,135,84,0.2)
                url("/static/images/checkmark.gif")
                center top
                no-repeat
            `,
            customClass: {
                popup: 'swal-wide'
            }
        });
    } else {
        Swal.fire({
            title: 'Mismatch Detected!',
            html: `
                <div style="text-align: left; margin-top: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                        <strong>Detected HUID:</strong>
                        <span style="font-family: monospace; color: #dc3545;">${detectedHUID}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <strong>Expected HUID:</strong>
                        <span style="font-family: monospace; color: #198754;">${expectedHUID}</span>
                    </div>
                    <div style="margin-top: 20px; color: #dc3545; font-weight: bold;">
                        Verification Status: <span class="badge bg-danger">Mismatched</span>
                    </div>
                    <div style="margin-top: 10px; color: #dc3545;">
                        Please verify the item and try again.
                    </div>
                </div>
            `,
            icon: 'error',
            confirmButtonText: 'Retry',
            confirmButtonColor: '#dc3545',
            showCancelButton: true,
            cancelButtonText: 'Cancel',
            backdrop: `
                rgba(220,53,69,0.2)
                url("/static/images/warning.gif")
                center top
                no-repeat
            `,
            customClass: {
                popup: 'swal-wide'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                // Trigger retake action
                document.getElementById('retakeBtn').click();
            }
        });
    }
}

async function saveOCRResult(ocrHuid) {
    try {
        const formData = new FormData();
        formData.append('stage', stage);
        formData.append('job_no', currentJobNo);
        formData.append('itemcode', currentItemCode);
        formData.append('ocr_huid', ocrHuid);
        // Add image if captured/uploaded
        if (capturedImages[stage]) {
            formData.append('image', capturedImages[stage]);
        }

        const response = await fetch('/save_stage_data', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        if (!data.success) {
            console.error("Failed to save OCR result:", data.error);
        }
    } catch (error) {
        console.error("Error saving OCR result:", error);
    }
}

// Initialize everything when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

function initApp() {
    initializeToastSystem();
    
    // Set default stage if not set
    if (!stage) stage = "QC";
    
    // Set body class based on current stage
    document.body.classList.add(stage.toLowerCase());
    
    // Initialize event listeners
    setupEventListeners();
    
    // Load initial data
    loadJobNumbers();
    updateButtons();
    updateStageStatusCounts();
}
function setupEventListeners() {
    const elements = {
        'upload-image': handleImageUpload,
        'saveBtn': saveCurrentStage,
        // 'saveAllBtn': saveAllData,
        'retakeBtn': retake,
        'nextStageBtn': nextStage,
        'preStageBtn': previousStage,
        'refreshBtn': resetAll
    };
    
    Object.entries(elements).forEach(([id, handler]) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('click', handler);
        } else {
            console.warn(`Element #${id} not found for event listener`);
        }
    });
}

function nextStage(){
    if(stage === "QC"){
        stage = "Weighing";
        selectStage(stage);
        updateBadge();
    }
}
function previousStage(){
        if(stage === "Weighing"){
            stage = "QC";
            selectStage(stage)
            updateBadge();
        }
}
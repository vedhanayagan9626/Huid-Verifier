# Invoice Parser Application

## Overview

This application automates invoice data extraction using OCR and text-based PDF parsing. It supports vendor-specific templates and dynamically loads parsers to extract structured data.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
- [Running the Application](#running-the-application)
- [Extending Invoice Parsing](#extending-invoice-parsing)
    - [Step 1: Create Parser File](#step-1-create-parser-file)
    - [Step 2: Create Vendor Template (.yml)](#step-2-create-vendor-template-yml)
    - [Step 3: Update `load_vendor_parser` Function](#step-3-update-load_vendor_parser-function)
    - [Step 4: Update Routing/Parsing Logic](#step-4-update-routingparsing-logic)
- [Database Operations](#database-operations)
- [Deployment](#deployment)
- [Converting to Executable (.exe)](#converting-to-executable-exe)
    - [Using PyInstaller and a Spec File](#using-pyinstaller-and-a-spec-file)
- [File Structure](#file-structure)
- [License](#license)

## Features

*   **Automated Invoice Data Extraction:** Extracts key information from invoices.
*   **OCR and Text-based PDF Support:** Handles both scanned and text-based invoices.
*   **Vendor-Specific Templates:** Uses templates to accurately parse different invoice formats.
*   **Dynamic Parser Loading:** Loads vendor parsers dynamically based on identified vendor.
*   **REST API:** Provides API endpoints for invoice uploading and data retrieval.

## Architecture

The Invoice Parser application follows a modular architecture with the following key components:

*   **API Layer (`api/v1/routes.py`):** Handles API endpoints for uploading invoices and accessing extracted data.
*   **Template Detection:** Identifies the vendor based on keywords in the invoice.
*   **Vendor Parsers (`vendor_parsers/`):** Contains vendor-specific parsing logic. Separate directories exist for OCR (`vendor_parsers/ocr_parser/`) and text-based PDF parsing (`vendor_parsers/plumber_parser/`).
*   **Data Model (`models/response_schemas.py`):** Defines the structure of the extracted invoice data (`InvoiceResponse`, `ItemResponse`).
*   **Database Integration:** Saves extracted data to a database (details not provided in given files, but assumed).

## Getting Started

### Prerequisites

*   Python 3.7+
*   pip
*   [PyInstaller(https://www.pyinstaller.org/) (if converting to an executable)

### Installation

1.  Clone the repository:

    ```bash
    git clone <repository_url>
    cd <project_directory>
    ```

2.  Create a virtual environment:

    ```bash
    python -m venv venv
    source venv/bin/activate # On Linux/macOS
    venv\Scripts\activate  # On Windows
    ```

3.  Install dependencies:

    ```bash
    pip install -r requirements.txt
    ```

4. Install PyInstaller (if you plan to convert to an executable):

    ```bash
    pip install pyinstaller
    ```

## Running the Application

The provided `render.yml` file suggests a `start.sh` script is used to start the application. To start the application locally, you'll likely need to adapt or recreate this functionality. A simple startup would be:

```bash
python main.py
```

However, review the contents of `start.sh` in your project for specific instructions.

## Extending Invoice Parsing

Here's how to extend the application to support new invoice formats:

### Step 1: Create Parser File

*   Create a new parser Python file within the appropriate subdirectory of `vendor_parsers/`:
    *   `vendor_parsers/ocr_parser/` for OCR-based parsing
    *   `vendor_parsers/plumber_parser/` for text-based PDF parsing
*   Name the file descriptively (e.g., `vendorname_ocr.py` or `vendorname_pdf.py`).
*   Implement the parsing logic within the file.
    *   **OCR Example (`vendor_parsers/ocr_parser/saturntech_ocr.py`):** The `extract_invoice_fields_from_ocr(ocr_results)` function extracts invoice fields from OCR results. Adapt this structure.
    *   **PDF Example (`vendor_parsers/plumber_parser/Nucleus_pdf.py`, `vendor_parsers/plumber_parser/satruntech_pdf.py`):** The `process_invoice(text, path)` function extracts invoice information from text extracted by PDFplumber.
*   Use regular expressions, positional mappings, or table extraction libraries (like pdfplumber or camelot) to parse the invoice data.
*   Ensure the output of your parser aligns with the `InvoiceResponse` schema defined in `models/response_schemas.py`.

### Step 2: Create Vendor Template (.yml)

*   Create a YAML file (`.yml`) containing the vendor name and keywords to identify the invoice.

    ```yaml
    vendor: Vendor Name
    keywords: ["Keyword 1", "Keyword 2"]
    ```
*   The keywords should be unique and appear consistently on the vendor's invoices.

### Step 3: Update `load_vendor_parser` Function

*   Locate the `load_vendor_parser(vendor_name, mode)` function (likely in `api/v1/routes.py` or a similar handler file). This function is not present in the given files, but is referenced in `INVOICE-PARSER-APP/README.md`, so you will have to create it. It will look something like this:

```python
def load_vendor_parser(vendor_name, mode):
    if mode == 'plumber':
        vendor_map = {
            "Surekha Gold Private Limited": "surekha_goldpdf",
            "Satrun Technologies": "satruntech_pdf",
            "Nucleus Analytics Private Limited": "Nucleus_pdf"
            # Add more mappings here
        }
    elif mode == 'ocr':
        vendor_map = {
            "Surekha Gold Private Limited": "surekha_goldocr",
            "Satrun Technologies": "satruntech_ocr",
            "Silver & C.Z International": "silver_czocr"
            # Add more mappings here
        }
    parser_filename = vendor_map.get(vendor_name)
    if not parser_filename:
        raise ValueError(f"No parser found for vendor: {vendor_name} and mode: {mode}")

    if mode == "plumber":
        module_path = f"vendor_parsers.plumber_parser.{parser_filename}"
    elif mode == "ocr":
        module_path = f"vendor_parsers.ocr_parser.{parser_filename}"
    else:
        raise ValueError("Invalid mode.  Must be 'plumber' or 'ocr'")

    try:
        module = __import__(module_path, fromlist=[parser_filename])
        return module
    except ImportError as e:
        raise ImportError(f"Failed to import parser module {module_path}: {e}")
```

*   Add a new entry to the `vendor_map` dictionary, mapping the vendor name to the corresponding parser file name (without the `.py` extension). Make sure to add it to the correct dictionary, depending on whether it's a plumber or ocr parser.

### Step 4: Update Routing/Parsing Logic

*   Modify the invoice processing route (likely in `api/v1/routes.py`) to:
    1.  Detect the vendor using the template files.
    2.  Call the `load_vendor_parser` function to dynamically load the correct parser module.
    3.  Call the appropriate function within the parser module (e.g., `process_invoice` or `extract_invoice_fields_from_ocr`) to parse the invoice.
    4.  Handle the parsed data according to the application's requirements (e.g., save it to a database).

## Database Operations

*   The `invoice_crud.insert_invoice_orm()` and `insert_items_orm()` functions (mentioned in `DEVELOPER_GUIDE.md`) are used to save invoice data and line items to the database. (Details of the database schema and interaction are not available in the provided files).

## Deployment

The `render.yml` file configures the application for deployment on Render. Key settings include:

*   `buildCommand`:  `pip install -r requirements.txt` - Installs the application's dependencies.
*   `startCommand`: `./start.sh` - Executes the `start.sh` script to start the application.
*   `autoDeploy`: `true` - Automatically deploys changes pushed to the `main` branch.

## Converting to Executable (.exe)

### Using PyInstaller and a Spec File

These instructions are specific to converting a Python application to a `.exe` file on Windows using PyInstaller. Adapt as necessary for other operating systems.

1.  **Create a Spec File (if needed):**  A spec file tells PyInstaller how to bundle your application.  You can generate a basic one with:

    ```bash
    pyi-makespec main.py --onefile --noconsole
    ```

    *   `main.py`: Replace this with the actual entry point of your application.
    *   `--onefile`: Creates a single executable file.
    *   `--noconsole`: (Optional) Prevents a console window from appearing when the application runs.  Remove this if your application needs a console.

2.  **Modify the Spec File (Important):**  Spec files often need adjustments, especially for applications with dependencies on external files (like the template files, static assets, or vendor parsers). Open the generated `.spec` file (e.g., `main.spec`) and carefully review the `datas` section. You'll need to explicitly tell PyInstaller to include these files. For example:

    ```python
    # main.spec
    a = Analysis(
        ['main.py'],  # Your main script
        pathex=[],
        binaries=[],
        datas=[
            ('templates', 'templates'), # Include the entire templates directory
            ('static', 'static'),       # Include the entire static directory
            ('vendor_parsers', 'vendor_parsers'), #Include the vendor parsers directory
            ('core/config.py', 'core') # Include config.py file
            # Add other data files and directories here
        ],
        hiddenimports=[],
        hookspath=[],
        hooksconfig={},
        runtime_hooks=[],
        excludes=[],
        win_no_prefer_redirects=False,
        win_private_assemblies=False,
        cipher=None,
        noarchive=False,
    )
    ```

    *   The `datas` section is a list of tuples. Each tuple contains the *source* file or directory and the *destination* directory (where it will be placed inside the executable).
    *   Make sure to adapt the paths to match your project structure.
    *   For directories, the destination directory will be created in the same directory as the `.exe` unless you specify a full path.

3.  **Run PyInstaller:**

    ```bash
    pyinstaller main.spec
    ```

4.  **Find the Executable:**  The executable file (`main.exe` or whatever you named it) will be located in the `dist` subdirectory.

**Important Considerations:**

*   **Hidden Imports:**  Sometimes, PyInstaller fails to automatically detect all the modules your code uses. If you get errors about missing modules when running the `.exe`, you'll need to add them to the `hiddenimports` list in the `.spec` file. This is often necessary for dynamically imported modules.
*   **Paths:** Double-check all file paths in your code and spec file.  Absolute paths can cause problems on different machines. Relative paths are usually best.
*   **Testing:** Thoroughly test the generated `.exe` file on different machines to ensure it works correctly. Pay close attention to error messages.
*   **Anti-Virus:** Some anti-virus programs may flag executables created by PyInstaller as suspicious. This is a common false positive. You may need to add an exception in your anti-virus software.

## File Structure

```
├── api
│   └── v1
│       └── routes.py        # API routes, parsing logic
├── core
│   └── config.py        # Configuration settings (not shown)
├── models
│   └── response_schemas.py  # Data models for API responses
├── vendor_parsers
│   ├── ocr_parser
│   │   └── saturntech_ocr.py   # OCR parser example
│   └── plumber_parser
│       ├── Nucleus_pdf.py     # PDF parser example
│       └── satruntech_pdf.py    # PDF parser example
├── render.yml             # Render deployment configuration
├── requirements.txt       # Python dependencies
├── start.sh               # Startup script (check contents)
├── main.spec              # PyInstaller spec file
└── README.md              # This file
```

## License

[Specify the license under which the project is released.]
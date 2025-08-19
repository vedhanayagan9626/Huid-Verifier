# HUID-tracker Application

## Overview

This application is designed to track and manage HUIDs (Hypothetical Unique Identifiers). It automates data extraction and management, potentially integrating with other applications via API and Excel.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [End-to-End Flow](#end-to-end-flow)
- [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
- [Running the Application](#running-the-application)
- [API Integration (with Excel Option)](#api-integration-with-excel-option)
- [Database Operations](#database-operations)
- [File Structure](#file-structure)
- [Converting to Executable (.exe)](#converting-to-executable-exe)
    - [Using PyInstaller and a Spec File](#using-pyinstaller-and-a-spec-file)
- [License](#license)

## Features

*   Automated HUID Tracking and Management
*   API Integration for Data Exchange(if you need you can add )
*   Excel Integration Option
*   Data Validation
*   Reporting and Analytics (Basic)

## End-to-End Flow

1.  **Data Input:** HUID data input via CSV file upload.
2.  **Data Processing:** Data validation, HUID generation (if needed), and standardization.
3.  **Data Storage:** Stored in SQLite database.
4.  **API Integration (Optional):** Data sent/received via REST API (JSON format).
5.  **Excel Export (Optional):** Data exported to Excel (XLSX format).
6.  **Reporting/Analysis:** Huid Matching and stage status reporting.

## Getting Started

### Prerequisites

*   Python 3.8+
*   pip
*   SQLite
*   Python packages: `flask`, `pandas`, `openpyxl`, `requests`, `easyocr`  other  pacjages in requirements.txt

### Installation

1.  Clone the repository:

    ```bash
    git clone https://github.com/CreativeTech730/HUID-Tracker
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

4.  Configure the database:

    *   Create a SQLite database named `demohuid`. (you can change db name Because this db will be auto create when program execute)
    *   Update the database connection settings in `config.py`.

## Running the Application

```bash
python run.py
```

## API Integration (with Excel Option)

This application supports API integration for seamless data exchange with other systems. An Excel option is also available to enable users to connect directly to other applications.
*   **API Details:** (optional if your going to create or else you can conncet it to excel upload route)
    *   Set  Base URL: `/api/v1`
    *   Endpoints:
        *   `POST /huids`:  Create new HUIDs (JSON payload).
        *   `GET /huids`:  Retrieve all HUIDs (JSON response).
        *   `GET /huids/{huid_id}`:  Retrieve a specific HUID.
        *   `PUT /huids/{huid_id}`: Update an existing HUID.
        *   `DELETE /huids/{huid_id}`: Delete an existing HUID.
    *   Data Format: JSON
    *   Authentication: API Key (configured in `config.py`)

*   **Excel Integration:** The application can import data from XLSX files and export data to XLSX files. Data mapping is based on column names, and the first row of the Excel file is treated as headers.
    * Endpoints:
        * `POST /upload_excel` : #store a data from excel to databases => huiddetails, stage1(QCStage),stage2(WeighingStage) etc if stages extend.

## Database Operations

Uses SQLite. Connection details configured in `config.py`.

*   Database Name: `demohuid`(you can change name)
*   Tables:
    *   `User`
    *   `HuidDetails`
    *   `HuidCapture`
    *   `QCStage`
    *   `WeighingStage`
*   See a `models.py` file for understands its columns , datatype, contraints.


Basic operations:

*   Adding:  Insert new records into the `HuidDetails`, `QCStage`, `WeighingStage`table.
*   Updating: Update existing records in the `HuidCapture` table and also update status to the stages tables.
*   Deleting(not available right noe you can add it) : Delete records from the `HuidCapture` table.

## File Structure

```
├── run.py             # Main application file
├── app
│   └── static
│       └── elements
│       └── uploads
│       └── js
│   └── templates
│   └── __init__.py
│   └── models.py
│   └── ocrtext.py
│   └── routes.py
├── config.py          # Configuration settings
├── huidinstall.spec    # PyInstaller spec file
├── requirements.txt       # Python dependencies
├── README.md              # This file
├── DEVELOPER_GUIDE.md     # Developer documentation
```

## Converting to Executable (.exe)

### Using PyInstaller and a Spec File

1.  **Install PyInstaller:**
    ```shell
    pip install pyinstaller
    ```

2.  **Create or Modify `huidinstall.spec`:** Ensure your `huidinstall.spec` file is configured correctly for your project. It should include all necessary files, modules, and dependencies. Here's a basic example:

    ```python
    # huidinstall.spec
    # -*- mode: python ; coding: utf-8 -*-

    # -*- mode: python ; coding: utf-8 -*-

    import sys
    import os
    from pathlib import Path
    from PyInstaller.utils.hooks import collect_all
    import logging

    # === Collect packages ===
    packages = [
        "passlib", "pdf2image", "pymssql", "fastapi", "webview",
        "ocrmypdf", "pdfplumber", "SQLAlchemy", "jinja2", "uvicorn"
    ]

    binaries, datas, hiddenimports = [], [], []
    for pkg in packages:
        try:
            collected = collect_all(pkg)
            binaries += collected[0]
            datas += collected[1]
            hiddenimports += collected[2]
        except Exception:
            pass  # avoid crash if package doesn't support collect_all

    # === Application structure ===
    base_dir = Path(os.getcwd()).resolve()

    # Add app/templates
    datas += [(str(base_dir / "app" / "templates"), "app/templates")]

    # Add app/static (all subfolders & files)
    datas += [(str(base_dir / "app" / "static"), "app/static")]

    # Add .py application files from app/
    for pyfile in (base_dir / "app").glob("*.py"):
        datas.append((str(pyfile), "app"))

    # Add app.ico
    datas += [(str(base_dir / "app.ico"), ".")]

    # === Logging Setup ===
    log_dir = Path(os.getenv("APPDATA")) / "HUID Tracker" / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / "application.log"

    logging.basicConfig(
        filename=str(log_file),
        filemode="a",
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        level=logging.INFO
    )

    logger = logging.getLogger("pyinstaller-spec")
    logger.info("PyInstaller spec execution started.")

    block_cipher = None

    a = Analysis(
        ["run.py"],
        pathex=[os.getcwd()],
        binaries=binaries,
        datas=datas,
        hiddenimports=hiddenimports,
        hookspath=[],
        hooksconfig={},
        runtime_hooks=[],
        excludes=[],
        noarchive=False,
        cipher=block_cipher,
    )

    pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

    exe = EXE(
        pyz,
        a.scripts,
        a.binaries,
        a.zipfiles,
        a.datas,
        [],
        name="HUID-Tracker",
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=True,
        upx_exclude=[],
        runtime_tmpdir=None,
        console=False,
        disable_windowed_traceback=False,
        argv_emulation=False,
        target_arch=None,
        codesign_identity=None,
        entitlements_file=None,
        icon=str(base_dir / "app.ico"),
    )

    ```

3.  **Run PyInstaller:**

    ```shell
    `pyinstaller --clean huidinstall.spec`
    ```

4.  **Locate the Executable:** The executable will be located in the `dist` directory.

## License

[Specify the license under which the project is released.]

# HUID-tracker - Developer Guide

## Introduction

This guide provides developers with the necessary information to understand, modify, and extend the HUID-tracker application.

## Architecture

*   **Presentation Layer:** Flask application (`run.py`), is a root file.
*   **API Layer:** Defines API endpoints and interacts with the service layer (`app/routes.py`).
*   **Data Access Layer:** Handles database interactions using `SQLite` (`app/routes.puy.py`).
*   **Data Model:** Defines the structure of HUID data (`app/models.py`).
*   **Configuration:** Stores application settings (`app/config.py`).

## Setting up the Development Environment

1.  **Install Prerequisites:**
    *   Python 3.8+
    *   pip
    *   SQLite
    *   Python packages: `flask`, `SQLAlchemy`, `pandas`, `openpyxl`, `requests`, `easyocr`
2.  **Clone the Repository:**

    ```bash
        git clone https://github.com/CreativeTech730/HUID-Tracker
    cd HUID-Tracker
    ```

3.  **Configuration:**
    *   Create a SQLite database named `huid_tracker.db`.
    *   Update the database connection settings in `config.py` (database URL, username, password).

## Key Components

*   **Data Input Module:** `app/routes.py` (handles file uploads).
*   **API Module:** `app/routes.py` (defines API endpoints).
*   **Excel Export Module:** Implemented within `app/routes.py` and utilizes the `pandas` and `openpyxl` libraries.

## API Integration

*   Data Format: JSON

Endpoints:
*   `POST /upload_excel`: Excel will be uploaded to this route and data from excel will save to tables.

    *   Request Body:
        ```json
        {
            "file": "path_to_excel_file.xlsx"
        }
        ```
    *   Response: 201 Created, returns the created HUID.
*   `GET /get_job_items`: Get job items for a specific stage.
    *   Response: 200 OK, returns a list of HUID objects.
*   `GET /get_stage_status_summary`: Get the pending and completed status on each stage.
    *   Response: 200 OK, returns the status summary.
*   `POST /save_stage_data`: Save Stage wise data.
    *   Request Body: Same as POST.
    *   Response: 200 OK, returns the verification_status. 404 error if not found.
*   `GET /check_completed_records`: Check for completed records to display in stages dropdown.
    *   Response: 200 OK, returns a list of completed jobno and itemcode.
*   `GET /list`: List All Records and redirect to list page.
    *   Render the list of records in list page
*   `POST /ocr_QC`: Extract text from an image and return expected huid and validation status.
    *  Response: Json(isvalid, expected_huid(extracted huid)).

## Database Schema

*  **User Table:** Stores user information.
*  **HuidDetails Table:** Stores HUID details.
*  **QCStage Table:** Stores quality control stage information.
*  **WeighingStage Table:** Stores weighing stage information.
*  **HuidCapture Table:** Stores HUID capture information(Completed items data ;ike, status and verification and weights).

## Extending the Application

*   **Adding New Data Sources:** Implement new data ingestion methods in `app/routes.py` and add `app/services.py` to handle the new data format.
*   **Implementing New Processing Algorithms:** Add `app/services.py` to incorporate new data processing logic.
*   **Creating New API Endpoints:** Define new API endpoints in `app/routes.py` and implement the corresponding logic in `app/services.py`.

## Converting to Executable

PyInstaller is used to package the HUID-tracker application into a standalone executable. A `.spec` file (`huidinstall.spec`) controls the PyInstaller process.

1.  **Spec File (`huidinstall.spec`)**:
    *   This file tells PyInstaller how to bundle the application.
    *   It specifies the main script, dependencies, data files, and other settings.

    ```python
    # huidinstall.spec
    # -*- mode: python ; coding: utf-8 -*-

    import sys
    import os
    from pathlib import Path
    from PyInstaller.utils.hooks import collect_all
    import logging

    # === Collect packages ===
    packages = [
        "passlib", "pdf2image", "pymssql", "fastapi", "webview",
        "ocrmypdf", "pdfplumber", "SQLAlchemy", "jinja2", "uvicorn"
    ]

    binaries, datas, hiddenimports = [], [], []
    for pkg in packages:
        try:
            collected = collect_all(pkg)
            binaries += collected[0]
            datas += collected[1]
            hiddenimports += collected[2]
        except Exception:
            pass  # avoid crash if package doesn't support collect_all

    # === Application structure ===
    base_dir = Path(os.getcwd()).resolve()

    # Add app/templates
    datas += [(str(base_dir / "app" / "templates"), "app/templates")]

    # Add app/static (all subfolders & files)
    datas += [(str(base_dir / "app" / "static"), "app/static")]

    # Add .py application files from app/
    for pyfile in (base_dir / "app").glob("*.py"):
        datas.append((str(pyfile), "app"))

    # Add app.ico
    datas += [(str(base_dir / "app.ico"), ".")]

    # === Logging Setup ===
    log_dir = Path(os.getenv("APPDATA")) / "HUID Tracker" / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / "application.log"

    logging.basicConfig(
        filename=str(log_file),
        filemode="a",
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        level=logging.INFO
    )

    logger = logging.getLogger("pyinstaller-spec")
    logger.info("PyInstaller spec execution started.")

    block_cipher = None

    a = Analysis(
        ["run.py"],
        pathex=[os.getcwd()],
        binaries=binaries,
        datas=datas,
        hiddenimports=hiddenimports,
        hookspath=[],
        hooksconfig={},
        runtime_hooks=[],
        excludes=[],
        noarchive=False,
        cipher=block_cipher,
    )

    pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

    exe = EXE(
        pyz,
        a.scripts,
        a.binaries,
        a.zipfiles,
        a.datas,
        [],
        name="HUID-Tracker",
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=True,
        upx_exclude=[],
        runtime_tmpdir=None,
        console=False,
        disable_windowed_traceback=False,
        argv_emulation=False,
        target_arch=None,
        codesign_identity=None,
        entitlements_file=None,
        icon=str(base_dir / "app.ico"),
    )

    ```

2.  **Running PyInstaller:**

    ```shell
    pyinstaller --clean huidinstall.spec
    ```

3.  **Output:** The executable will be created in the `dist` directory. The `build` directory will contain temporary files created during the process.

4.  **Troubleshooting:**

    *   **Missing Modules/Dependencies:** If the executable crashes with "ModuleNotFoundError" or similar errors, it means PyInstaller didn't bundle all the necessary dependencies.
    *   **Missing Data Files:** If the application can't find data files (e.g., configuration files), ensure they are correctly specified in the `datas` list in the `.spec` file. Verify that the destination directory in the `datas` tuple is correct.
    *   **Console Window (GUI Apps):** If you're building a GUI application, make sure `console=False` in the `.spec` file to prevent the console window from appearing.
## Contributing

1.  Fork the repository.
2.  Create a new branch for your feature or bug fix.
3.  Write tests for your code.
4.  Follow the existing code style.
5.  Submit a pull request.

## Deployment

1.  Configure the database connection settings in `config.py`.
2.  Set the API key in `config.py`.
3.  Deploy the application to a web server (e.g., using Gunicorn or uWSGI).
4.  Ensure the necessary Python packages are installed.

Convert into exe file using PyInstaller:

```shell
pyinstaller --clean huidinstall.spec
```

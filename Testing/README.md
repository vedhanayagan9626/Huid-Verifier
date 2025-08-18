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
*   API Integration for Data Exchange
*   Excel Integration Option
*   Data Validation
*   Reporting and Analytics (Basic)

## End-to-End Flow

1.  **Data Input:** HUID data input via CSV file upload.
2.  **Data Processing:** Data validation, HUID generation (if needed), and standardization.
3.  **Data Storage:** Stored in PostgreSQL database.
4.  **API Integration (Optional):** Data sent/received via REST API (JSON format).
5.  **Excel Export (Optional):** Data exported to Excel (XLSX format).
6.  **Reporting/Analysis:** Basic HUID count and status reporting.

## Getting Started

### Prerequisites

*   Python 3.8+
*   pip
*   PostgreSQL
*   Python packages: `flask`, `psycopg2`, `pandas`, `openpyxl`, `requests`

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

4.  Configure the database:

    *   Create a PostgreSQL database named `huid_tracker`.
    *   Update the database connection settings in `config.py`.

## Running the Application

```bash
python app.py
```

## API Integration (with Excel Option)

This application supports API integration for seamless data exchange with other systems. An Excel option is also available to enable users to connect directly to other applications.
*   **API Details:**
    *   Base URL: `/api/v1`
    *   Endpoints:
        *   `POST /huids`:  Create new HUIDs (JSON payload).
        *   `GET /huids`:  Retrieve all HUIDs (JSON response).
        *   `GET /huids/{huid_id}`:  Retrieve a specific HUID.
        *   `PUT /huids/{huid_id}`: Update an existing HUID.
        *   `DELETE /huids/{huid_id}`: Delete an existing HUID.
    *   Data Format: JSON
    *   Authentication: API Key (configured in `config.py`)
*   **Excel Integration:** The application can import data from XLSX files and export data to XLSX files. Data mapping is based on column names, and the first row of the Excel file is treated as headers.
## Database Operations

Uses PostgreSQL. Connection details configured in `config.py`.

*   Database Name: `huid_tracker`
*   Tables:
    *   `huids`:
        *   `id` (SERIAL PRIMARY KEY)
        *   `huid` (VARCHAR(255) UNIQUE)
        *   `data` (JSONB)
        *   `status` (VARCHAR(50))

Basic operations:

*   Adding:  Insert new records into the `huids` table.
*   Updating: Update existing records in the `huids` table.
*   Deleting: Delete records from the `huids` table.

## File Structure

```
├── app.py             # Main application file
├── api
│   └── v1
│       └── routes.py        # API routes
├── config.py          # Configuration settings
├── models
│   └── huid.py       # HUID data model
├── services
│   └── data_service.py   # Data processing and validation
├── utils
│   └── db_utils.py     # Database utility functions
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

    block_cipher = None


    a = Analysis(['app.py'],
                 pathex=['.'],
                 binaries=[],
                 datas=[],
                 hiddenimports=[],
                 hookspath=[],
                 hooksconfig={},
                 runtime_hooks=[],
                 excludes=[],
                 win_no_prefer_redirects=False,
                 win_private_assemblies=False,
                 cipher=block_cipher,
                 noarchive=False)
    pyz = PYZ(a.pure, a.zipped_data,
                 cipher=block_cipher)

    exe = EXE(pyz,
              a.scripts,
              a.binaries,
              a.zipfiles,
              a.datas,
              [],
              name='HUID-tracker',
              debug=False,
              bootloader_ignore_signals=False,
              strip=False,
              upx=True,
              upx_exclude=[],
              runtime_tmpdir=None,
              console=True,
              disable_windowed_traceback=False,
              target_arch=None,
              codesign_identity=None,
              entitlements_file=None )
    ```

3.  **Run PyInstaller:**

    ```shell
    pyinstaller huidinstall.spec
    ```

4.  **Locate the Executable:** The executable will be located in the `dist` directory.

## License

[Specify the license under which the project is released.

# HUID-tracker - Developer Guide

## Introduction

This guide provides developers with the necessary information to understand, modify, and extend the HUID-tracker application.

## Architecture

*   **Presentation Layer:** Flask application (`app.py`), handles API requests and responses.
*   **API Layer:** Defines API endpoints and interacts with the service layer (`api/v1/routes.py`).
*   **Service Layer:** Performs data processing, validation, and interacts with the database (`services/data_service.py`).
*   **Data Access Layer:** Handles database interactions using `psycopg2` (`utils/db_utils.py`).
*   **Data Model:** Defines the structure of HUID data (`models/huid.py`).
*   **Configuration:** Stores application settings (`config.py`).

## Setting up the Development Environment

1.  **Install Prerequisites:**
    *   Python 3.8+
    *   pip
    *   PostgreSQL
    *   Python packages: `flask`, `psycopg2`, `pandas`, `openpyxl`, `requests`
2.  **Clone the Repository:**

    ```bash
    git clone <repository_url>
    cd <project_directory>
    ```

3.  **Configuration:**
    *   Create a PostgreSQL database named `huid_tracker`.
    *   Update the database connection settings in `config.py` (database URL, username, password).

## Key Components

*   **Data Input Module:** `api/v1/routes.py` (handles file uploads).
*   **Processing Module:** `services/data_service.py` (performs data validation and HUID generation).
*   **Database Access Layer:** `utils/db_utils.py` (provides functions for database interaction).
*   **API Module:** `api/v1/routes.py` (defines API endpoints).
*   **Excel Export Module:** Implemented within `api/v1/routes.py` and utilizes the `pandas` and `openpyxl` libraries.

## API Integration

*   Base URL: `/api/v1`
*   Authentication: API Key in header `X-API-KEY`.
*   Data Format: JSON

Endpoints:
*   `POST /huids`: Create new HUIDs.
    *   Request Body:
        ```json
        {
          "huid": "string",
          "data": {
            "key1": "value1",
            "key2": "value2"
          },
          "status": "active"
        }
        ```
    *   Response: 201 Created, returns the created HUID.
*   `GET /huids`: Retrieve all HUIDs.
    *   Response: 200 OK, returns a list of HUID objects.
*   `GET /huids/{huid_id}`: Retrieve a specific HUID.
    *   Response: 200 OK, returns the HUID object. 404 Not Found if HUID doesn't exist.
*   `PUT /huids/{huid_id}`: Update an existing HUID.
    *   Request Body: Same as POST.
    *   Response: 200 OK, returns the updated HUID. 404 Not Found if HUID doesn't exist.
*   `DELETE /huids/{huid_id}`: Delete an existing HUID.
    *   Response: 204 No Content. 404 Not Found if HUID doesn't exist.
*   `POST /api/v1/import_excel`: Import HUIDs from Excel file.
    *   Request Body: File passed as form data using the 'file' key.
*   `GET /api/v1/export_excel`: Export HUIDs to Excel file.
    *   Request Params: data to be exported as query parameters.

## Database Schema

*   `huids` table:
    *   `id` (SERIAL PRIMARY KEY)
    *   `huid` (VARCHAR(255) UNIQUE)
    *   `data` (JSONB) - Stores arbitrary data associated with the HUID as a JSON object.
    *   `status` (VARCHAR(50)) - Represents the status of the HUID (e.g., active, inactive, pending).

## Extending the Application

*   **Adding New Data Sources:** Implement new data ingestion methods in `api/v1/routes.py` and update `services/data_service.py` to handle the new data format.
*   **Implementing New Processing Algorithms:** Modify `services/data_service.py` to incorporate new data processing logic.
*   **Creating New API Endpoints:** Define new API endpoints in `api/v1/routes.py` and implement the corresponding logic in `services/data_service.py`.

## Converting to Executable

PyInstaller is used to package the HUID-tracker application into a standalone executable. A `.spec` file (`huidinstall.spec`) controls the PyInstaller process.

1.  **Spec File (`huidinstall.spec`)**:
    *   This file tells PyInstaller how to bundle the application.
    *   It specifies the main script, dependencies, data files, and other settings.

    ```python
    # huidinstall.spec
    # -*- mode: python ; coding: utf-8 -*-

    block_cipher = None


    a = Analysis(['app.py'],
                 pathex=['.'],
                 binaries=[],
                 datas=[],
                 hiddenimports=[],
                 hookspath=[],
                 hooksconfig={},
                 runtime_hooks=[],
                 excludes=[],
                 win_no_prefer_redirects=False,
                 win_private_assemblies=False,
                 cipher=block_cipher,
                 noarchive=False)
    pyz = PYZ(a.pure, a.zipped_data,
                 cipher=block_cipher)

    exe = EXE(pyz,
              a.scripts,
              a.binaries,
              a.zipfiles,
              a.datas,
              [],
              name='HUID-tracker',
              debug=False,
              bootloader_ignore_signals=False,
              strip=False,
              upx=True,
              upx_exclude=[],
              runtime_tmpdir=None,
              console=True,
              disable_windowed_traceback=False,
              target_arch=None,
              codesign_identity=None,
              entitlements_file=None )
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


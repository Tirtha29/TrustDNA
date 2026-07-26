# TrustDNA API: Status & Refresh Endpoints

Comprehensive documentation for automatic backend refresh and status monitoring endpoints.

## Overview

The TrustDNA backend automatically monitors CSV files for changes and provides APIs to:
- Check backend health and status
- Get detailed dataset information
- Manually trigger refresh operations
- Monitor file change detection and polling

### Key Features

- **Automatic File Watching**: Detects CSV changes in real-time using `fs.watch()`
- **Polling Fallback**: Periodic mtime checks ensure no changes are missed (e.g., from atomic renames)
- **No Server Restart Needed**: Changed CSVs are automatically reloaded into memory
- **Status Tracking**: Records last refresh times, dataset counts, and missing files
- **Missing File Warnings**: Tracks discovered but unloaded datasets

---

## Endpoints

### 1. GET `/api/health`

**Basic health check endpoint.**

**Response:**
```json
{
  "success": true,
  "status": "ok",
  "environment": "development",
  "timestamp": "2024-07-25T10:30:00.000Z",
  "refresh": {
    "lastRefreshTime": "2024-07-25T10:25:00.000Z",
    "lastRefreshCount": 5
  },
  "datasets": {
    "discovered": 25,
    "cached": 18,
    "discoveredByFolder": {
      "raw": 8,
      "processed": 12,
      "predictions": 5
    },
    "cachedDatasets": [
      {
        "key": "processed/master_product",
        "rowCount": 1250,
        "updatedAt": "2024-07-25T10:25:00.000Z"
      }
    ]
  },
  "warnings": {
    "missingFilesCount": 7,
    "missingFiles": [
      {
        "key": "raw/customer_segmentation",
        "folder": "raw",
        "name": "customer_segmentation",
        "status": "not_loaded"
      }
    ]
  }
}
```

**Fields:**
- `status`: Always "ok" if endpoint responds
- `environment`: Current NODE_ENV (development/production)
- `refresh.lastRefreshTime`: ISO timestamp of last refresh operation
- `refresh.lastRefreshCount`: Number of datasets refreshed last time
- `datasets.discovered`: Total CSV files found across all folders
- `datasets.cached`: CSV files currently loaded into memory
- `datasets.discoveredByFolder`: Breakdown by raw/processed/predictions
- `warnings.missingFilesCount`: Number of CSVs found but not yet loaded
- `warnings.missingFiles`: List of unloaded datasets (limited to 10 for brevity)

---

### 2. GET `/api/status`

**Comprehensive status report with all monitoring details.**

**Response:**
```json
{
  "success": true,
  "timestamp": "2024-07-25T10:30:00.000Z",
  "startTime": "2024-07-25T09:00:00.000Z",
  "lastRefreshTime": "2024-07-25T10:25:00.000Z",
  "refreshInterval": {
    "pollingActive": true,
    "description": "Automatic polling checks for CSV changes on disk"
  },
  "datasets": {
    "discovered": 25,
    "loaded": 18,
    "discoveredByFolder": {
      "raw": 8,
      "processed": 12,
      "predictions": 5
    },
    "loadedDatasets": [
      {
        "key": "processed/master_product",
        "rowCount": 1250,
        "updatedAt": "2024-07-25T10:25:00.000Z"
      },
      {
        "key": "processed/product_reviews",
        "rowCount": 8750,
        "updatedAt": "2024-07-25T10:24:00.000Z"
      }
    ]
  },
  "warnings": {
    "notLoaded": 7,
    "files": [
      {
        "key": "raw/customer_segmentation",
        "folder": "raw",
        "name": "customer_segmentation",
        "status": "not_loaded"
      },
      {
        "key": "predictions/churn_probability",
        "folder": "predictions",
        "name": "churn_probability",
        "status": "not_loaded"
      }
    ]
  },
  "fileWatching": {
    "active": true,
    "directories": [
      "/data/raw",
      "/data/processed",
      "/data/predictions"
    ]
  },
  "lastRefreshResults": {
    "count": 5,
    "details": [
      {
        "key": "processed/master_product",
        "name": "master_product",
        "folder": "processed",
        "filePath": "/data/processed/master_product.csv",
        "rowCount": 1250
      }
    ]
  }
}
```

**Fields:**
- `startTime`: Server startup time
- `lastRefreshTime`: ISO timestamp of last refresh
- `refreshInterval.pollingActive`: Whether automatic polling is running
- `datasets.discovered`: Total CSVs found
- `datasets.loaded`: CSVs currently cached
- `datasets.loadedDatasets`: Detailed list of loaded datasets
- `warnings.notLoaded`: Count of discovered but unloaded CSVs
- `fileWatching.directories`: List of watched directories
- `lastRefreshResults`: Details of the last refresh operation

---

### 3. GET `/api/status/summary`

**Lightweight status summary (minimal data for frequent polling).**

**Response:**
```json
{
  "success": true,
  "timestamp": "2024-07-25T10:30:00.000Z",
  "datasets": {
    "discovered": 25,
    "loaded": 18
  },
  "lastRefresh": "2024-07-25T10:25:00.000Z",
  "uptime": {
    "startTime": "2024-07-25T09:00:00.000Z",
    "isMonitoring": true
  }
}
```

**Use Case:** Best for dashboards that check status frequently (every few seconds) without needing detailed data.

---

### 4. GET `/api/status/datasets`

**Detailed dataset inventory with discovered vs loaded breakdown.**

**Response:**
```json
{
  "success": true,
  "timestamp": "2024-07-25T10:30:00.000Z",
  "discovered": {
    "count": 25,
    "byFolder": {
      "raw": 8,
      "processed": 12,
      "predictions": 5
    }
  },
  "loaded": {
    "count": 18,
    "datasets": [
      {
        "key": "processed/master_product",
        "rowCount": 1250,
        "updatedAt": "2024-07-25T10:25:00.000Z"
      },
      {
        "key": "processed/product_reviews",
        "rowCount": 8750,
        "updatedAt": "2024-07-25T10:24:00.000Z"
      }
    ]
  },
  "notLoaded": {
    "count": 7,
    "datasets": [
      {
        "key": "raw/customer_segmentation",
        "folder": "raw",
        "name": "customer_segmentation",
        "status": "not_loaded"
      }
    ]
  }
}
```

**Fields:**
- `discovered`: All CSV files found on disk
- `loaded`: CSV files currently cached in memory
- `notLoaded`: Discovered CSVs not yet loaded (awaiting first request)

---

### 5. GET `/api/status/warnings`

**Only warnings and missing files (minimal response).**

**Response:**
```json
{
  "success": true,
  "timestamp": "2024-07-25T10:30:00.000Z",
  "warningsCount": 7,
  "warnings": [
    {
      "key": "raw/customer_segmentation",
      "folder": "raw",
      "name": "customer_segmentation",
      "status": "not_loaded"
    },
    {
      "key": "predictions/churn_probability",
      "folder": "predictions",
      "name": "churn_probability",
      "status": "not_loaded"
    }
  ]
}
```

**Use Case:** Monitoring dashboards that only need to track missing files.

---

### 6. POST `/api/refresh`

**Manually trigger a refresh of cached datasets.**

**Request Body (optional):**
```json
{
  "dataset": "master_product",
  "folder": "processed"
}
```

**Parameters:**
- `dataset` (optional): Specific dataset name to refresh. If omitted, refreshes all cached datasets.
- `folder` (optional): Restrict to a specific folder (raw/processed/predictions). Only used with `dataset`.

**Response (refresh all):**
```json
{
  "success": true,
  "message": "Refreshed 5 cached dataset(s)",
  "data": [
    {
      "key": "processed/master_product",
      "name": "master_product",
      "folder": "processed",
      "filePath": "/data/processed/master_product.csv",
      "rowCount": 1250
    },
    {
      "key": "processed/product_reviews",
      "name": "product_reviews",
      "folder": "processed",
      "filePath": "/data/processed/product_reviews.csv",
      "rowCount": 8750
    }
  ],
  "refreshedAt": "2024-07-25T10:35:00.000Z"
}
```

**Response (refresh single dataset):**
```json
{
  "success": true,
  "message": "Dataset \"master_product\" refreshed",
  "data": {
    "key": "processed/master_product",
    "name": "master_product",
    "folder": "processed",
    "filePath": "/data/processed/master_product.csv",
    "rowCount": 1250
  },
  "refreshedAt": "2024-07-25T10:35:00.000Z"
}
```

**Error Response (dataset not found):**
```json
{
  "success": false,
  "message": "Dataset \"nonexistent_dataset\" not found"
}
```

**When to Use:**
- After manually updating a CSV file
- To force immediate cache update (instead of waiting for automatic polling)
- To verify that changes on disk are being detected

---

## Automatic Refresh Mechanisms

### 1. File System Watcher (`fs.watch`)

- **Trigger:** Real-time filesystem events (add/update/delete)
- **Delay:** ~300ms debounce to allow ML pipeline to finish writing
- **Coverage:** raw/, processed/, predictions/ directories

### 2. Polling Fallback

- **Trigger:** Periodic interval (default: 60 seconds, configurable via `CSV_REFRESH_INTERVAL_MS`)
- **Method:** Check mtime (modification time) of every cached file
- **Delay:** Only re-parses files if mtime changed
- **Purpose:** Safety-net for atomic rename operations that some platforms don't report via fs.watch

### 3. On-Demand Refresh

- **Trigger:** Manual API call to POST /api/refresh
- **Purpose:** Immediate refresh without waiting for automatic mechanisms

---

## How Refresh Works

### Default Behavior

```
CSV file changes on disk
    ↓
fs.watch detects change (300ms debounce)
    ↓
mtime checked against cache
    ↓
If changed: re-parse CSV, update memory cache
    ↓
Polling also checks periodically (60s default)
    ↓
Next API request gets fresh data
```

### Manual Refresh

```
POST /api/refresh
    ↓
csvReaderService.refreshAll()
    ↓
For each cached dataset:
  - Read current mtime
  - If changed: re-parse from disk
  - Update cache
    ↓
refreshStatusService records metadata
  - lastRefreshTime = now
  - lastRefreshResults = [...]
    ↓
Response includes refreshedAt timestamp
```

---

## Example Usage

### Check Health (Most Frequent)
```bash
curl http://localhost:5000/api/health
```

### Get Summary Status (Every Few Seconds)
```bash
curl http://localhost:5000/api/status/summary
```

### Check Missing Files
```bash
curl http://localhost:5000/api/status/warnings
```

### Full Status Report (On Demand)
```bash
curl http://localhost:5000/api/status
```

### Refresh All Datasets
```bash
curl -X POST http://localhost:5000/api/refresh
```

### Refresh Specific Dataset
```bash
curl -X POST http://localhost:5000/api/refresh \
  -H "Content-Type: application/json" \
  -d '{"dataset": "master_product", "folder": "processed"}'
```

---

## Configuration

Set via environment variables in `.env`:

```env
# CSV refresh polling interval (milliseconds)
CSV_REFRESH_INTERVAL_MS=60000

# Data directory root
DATA_DIR=./src/data

# Or absolute path
DATA_DIR=/data
```

---

## Error Handling

All endpoints return JSON with `success` field:

```json
{
  "success": false,
  "message": "Dataset not found"
}
```

Errors are logged server-side in `logs/` (if logging configured) and returned with appropriate HTTP status codes:
- `200`: Successful refresh/status
- `404`: Dataset not found
- `500`: Server error

---

## Performance Notes

- **Health Check**: < 1ms (only checks in-memory state)
- **Status Report**: 1-5ms (scans cache and dataset registry)
- **Refresh All**: Depends on file sizes; typically 100-500ms for small CSVs
- **File Watching**: Zero overhead when no changes; automatic background process
- **Polling**: Skips re-parsing if mtime unchanged (cheap operation)

---

## Backward Compatibility

All existing API endpoints (products, categories, search, etc.) continue working unchanged. The refresh/status system is additive and doesn't break any existing functionality.

---

## See Also

- `backend/src/services/refreshStatus.service.js` - Status tracking implementation
- `backend/src/services/csvReader.service.js` - CSV loading and caching
- `backend/src/services/datasetRegistry.service.js` - Dataset discovery

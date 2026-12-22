# CallDesk CRM

CallDesk CRM is an incoming-call identification and customer management system. It gives a service team a single workspace to look up callers, manage customer relationships and pipelines, review call history, and see operational dashboard statistics.

## Problem and objective

Service teams need to identify a caller quickly and see the customer context relevant to the conversation. Looking up a phone number across separate records takes time and makes it harder to provide consistent service.

The objective of CallDesk CRM is to identify a caller by phone number, connect customers with one or more business pipelines, record identification calls, and present that information through a simple CRM interface.

## Features

- Register, search, view, and edit customers.
- Normalize and validate Indian local and international phone numbers into E.164 format.
- Associate customers with multiple pipelines through an explicit many-to-many relationship.
- Create, edit, activate, deactivate, and safely delete pipelines. Pipelines with customer associations must be deactivated instead of deleted.
- Identify callers through manual phone-number entry.
- Use a clearly labelled development simulator to generate a test incoming-call event.
- Show identification results in a global popup, including customer details and pipeline names when available.
- Review call history, filter by status, phone number, and date range, and open call details.
- View dashboard counts, recent calls, and seven-day call activity calculated from PostgreSQL data.

> The incoming-call simulator is a development-only feature. It does not detect telephone calls and is not connected to a telephony provider. There is no provider webhook, WebSocket, or real-time phone integration in this project.

## Technology stack

- **Backend:** Python, Django, Django REST Framework
- **Database:** PostgreSQL
- **Frontend:** React, Vite, JavaScript, CSS
- **Phone validation:** `phonenumbers`
- **PostgreSQL driver:** Psycopg

## Project structure

```text
calldesk-crm/
├── backend/
│   ├── calls/           # Phone normalization, identification, call history
│   ├── config/          # Django project settings and root URL configuration
│   ├── customers/       # Customer model, registration and customer APIs
│   ├── dashboard/       # Read-only dashboard statistics API
│   ├── pipelines/       # Pipeline and customer-pipeline relationship APIs
│   ├── manage.py
│   ├── requirements.txt
│   └── README.md        # Backend environment notes
└── frontend/
    ├── public/          # Static public assets
    ├── src/
    │   ├── components/  # Reusable tables, cards, forms, and modals
    │   ├── contexts/    # Shared incoming-call notification state
    │   ├── pages/       # Customer, pipeline, call, and incoming-call pages
    │   └── services/    # Frontend modules for Django API requests
    ├── package.json
    └── vite.config.js   # Development proxy for /api requests
```

## Architecture overview

The Django backend is divided into `customers`, `pipelines`, `calls`, and `dashboard` apps. Models represent customers, pipelines, their many-to-many associations, and incoming call records. Serializers validate request data and shape API responses; views expose the REST endpoints. PostgreSQL is configured as the Django database.

The React frontend uses React Router for page navigation. Shared layout components wrap the pages, and API requests are kept in `src/services/`. The Vite development server proxies relative `/api` requests to Django. Incoming-call identification is shared by manual entry and the development simulator; the global popup displays the result.

## Backend setup

Use a local PostgreSQL instance and create a database and user for the project. From the project root, create and activate a virtual environment, then install the backend dependencies:

```powershell
cd backend
py -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

The backend reads configuration from process environment variables. It does **not** load a `.env` file automatically. For local PowerShell development, set a fresh Django secret for the current terminal session and enable local development settings:

```powershell
$env:DJANGO_SECRET_KEY = (& python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())")
$env:DEBUG = "True"
$env:ALLOWED_HOSTS = "localhost,127.0.0.1"
```

Set the PostgreSQL variables to match your local database. Values below are placeholders; use your existing local database credentials:

```powershell
$env:DB_NAME = "<your-local-database-name>"
$env:DB_USER = "<your-local-postgresql-user>"
$env:DB_PASSWORD = "<your-local-postgresql-password>"
$env:DB_HOST = "localhost"
$env:DB_PORT = "5432"
```

`DJANGO_SECRET_KEY` is required. `DEBUG` defaults to `False` and should only be set to `True` for local development. `ALLOWED_HOSTS` accepts a comma-separated list and defaults to `localhost,127.0.0.1`. PostgreSQL settings retain their existing defaults for the database name, user, host, and port; set these variables when your local database differs. Set `DB_PASSWORD` when required by your PostgreSQL server. Do not commit secrets or local environment files.

Apply migrations and check the backend:

```powershell
python manage.py migrate
python manage.py check
```

## Frontend setup

Open a second terminal from the project root:

```powershell
cd frontend
npm install
```

The Vite development proxy sends `/api` requests to `http://127.0.0.1:8000` by default. To use a different local backend origin, set the optional variable before starting Vite:

```powershell
$env:VITE_BACKEND_URL = "<your-local-backend-origin>"
```

## Run the application

Start Django from the `backend` directory after setting the environment variables:

```powershell
python manage.py runserver 127.0.0.1:8000
```

Start Vite from the `frontend` directory in the second terminal:

```powershell
npm run dev
```

Open the local address printed by Vite in the terminal. The frontend uses the Vite proxy to reach Django at `/api` during development.

## Tests and frontend checks

With PostgreSQL configured and its credentials available in the environment, run all backend tests from `backend`:

```powershell
python manage.py test
```

Run frontend checks from `frontend`:

```powershell
npm run lint
npm run build
```

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET`, `POST` | `/api/customers/` | List/search customers or register one |
| `GET`, `PUT`, `PATCH` | `/api/customers/<id>/` | Retrieve or update a customer |
| `GET`, `POST` | `/api/pipelines/` | List or create pipelines |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/pipelines/<id>/` | Retrieve, update, or safely delete a pipeline |
| `POST` | `/api/calls/identify/` | Normalize a phone number, identify a customer, and record the call |
| `GET` | `/api/calls/` | List call history; supports `status`, `search`, `start_date`, and `end_date` filters |
| `GET` | `/api/calls/<id>/` | Retrieve call details |
| `GET` | `/api/dashboard/stats/` | Return dashboard summary, seven-day activity, and the latest five calls |

## Current limitations

- The simulator only generates a development test event. Real phone detection, provider webhooks, and WebSocket updates are not implemented.
- API authentication and access control have not been implemented. Do not expose this application or real customer data publicly until an access-control policy is added.
- The call-history, customer, and pipeline list APIs do not currently paginate results.
- The dashboard shows current customer pipeline associations with recent calls; the database does not store a historical snapshot of pipeline membership at call time.
- The Vite proxy is for local development. A deployed frontend and backend need an appropriately configured same-origin reverse proxy or equivalent API routing.


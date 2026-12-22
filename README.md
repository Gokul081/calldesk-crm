# CallDesk CRM

CallDesk CRM is an incoming-call identification and customer management system. It gives a service team a single workspace to look up callers, manage customer relationships and pipelines, review call history, and see operational dashboard statistics.

## Problem and objective

Service teams need to identify a caller quickly and see the customer context relevant to the conversation. Looking up a phone number across separate records takes time and makes it harder to provide consistent service.

The objective of CallDesk CRM is to identify a caller by phone number, connect customers with one or more business pipelines, record identification calls, and present that information through a simple CRM interface.

## Prerequisites

- **Git** to clone the repository.
- **Python** to install and run the Django backend.
- **Node.js and npm** to install and run the React frontend.
- **PostgreSQL** for application data, with `psql` available from CMD.
- **Visual Studio Code** (optional) for editing and debugging the project.

Check that the command-line tools are available in CMD:

```cmd
git --version
python --version
node --version
npm --version
psql --version
```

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

## Clone the repository

Open **Command Prompt (CMD)** and clone the repository:

```cmd
git clone https://github.com/Gokul081/calldesk-crm.git
cd calldesk-crm
```

## PostgreSQL setup

Start the PostgreSQL service, then connect to the default `postgres` database using your own PostgreSQL username. `psql` prompts for your password; enter your own local credential there. No database password is stored in this README.

```cmd
psql -U your_postgres_username -h localhost -p 5432 -d postgres
```

At the `psql` prompt, create `calldesk_db` only if it does not already exist:

```sql
SELECT 'CREATE DATABASE calldesk_db'
WHERE NOT EXISTS (
    SELECT FROM pg_database WHERE datname = 'calldesk_db'
)
\gexec
```

You can list databases with `\l` and exit `psql` with `\q`. If your PostgreSQL account cannot create databases, connect with a local account that has permission, or ask your database administrator to create the database. Use an account with access to `calldesk_db` for the Django `DB_USER` setting.

## Backend setup (Windows CMD)

From the cloned repository root, create and activate a virtual environment, then install the backend requirements:

```cmd
cd backend
python -m venv venv
venv\Scripts\activate
python -m pip install -r requirements.txt
```

The backend reads variables from the current process environment and does **not** load a `.env` file automatically. Generate a fresh local Django key and set the development configuration in this same CMD terminal:

```cmd
for /f "delims=" %i in ('python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"') do set "DJANGO_SECRET_KEY=%i"
set "DEBUG=True"
set "ALLOWED_HOSTS=localhost,127.0.0.1"
```

Set the PostgreSQL connection variables in that same terminal. Replace the username and password placeholders with your **own local PostgreSQL credentials**; do not paste real credentials into the README or commit them:

```cmd
set "DB_NAME=calldesk_db"
set "DB_USER=your_postgres_username"
set "DB_PASSWORD=your_local_postgresql_password"
set "DB_HOST=localhost"
set "DB_PORT=5432"
```

These environment variables must remain configured in the same CMD terminal used to run Django, including migrations, checks, and the development server. `DJANGO_SECRET_KEY` is required. The locally generated key is held in the terminal environment and is not written into source code. `DEBUG=True` is for local development only. `ALLOWED_HOSTS` is a comma-separated list.

Apply database migrations and run Django's system check:

```cmd
python manage.py migrate
python manage.py check
```

Start the backend in this terminal:

```cmd
python manage.py runserver
```

By default, Django serves the development backend on `127.0.0.1:8000`.

## Frontend setup (separate CMD terminal)

Open a **second CMD window** in the directory that contains the cloned `calldesk-crm` folder, then enter `frontend`. If CMD is already at the repository root, use `cd frontend` instead.

```cmd
cd calldesk-crm\frontend
npm install
npm run dev
```

Open the local frontend address printed by Vite. During development, Vite proxies relative `/api` requests to Django, which defaults to `http://127.0.0.1:8000`. If Django uses another local port, set `VITE_BACKEND_URL` in this frontend CMD terminal before running `npm run dev`, for example `set "VITE_BACKEND_URL=http://127.0.0.1:8001"`.

## Tests and frontend checks

Run backend tests from `backend` in the CMD terminal where the Django and PostgreSQL variables are set:

```cmd
python manage.py test
```

Run frontend lint and production build from `frontend`:

```cmd
npm run lint
npm run build
```

## Troubleshooting

- **PostgreSQL connection failure:** Confirm the PostgreSQL service is running. Test the same username, host, port, and database with `psql -U your_postgres_username -h localhost -p 5432 -d calldesk_db`. Check that the database exists and that your user can connect to it. Re-enter the `DB_*` variables in the CMD terminal running Django.
- **Missing `DJANGO_SECRET_KEY`:** Generate and set it again with the `for /f` command in the Backend setup section. Run Django from that same CMD terminal; a different terminal does not inherit these variables.
- **`npm` is not recognized:** Install Node.js with npm, close and reopen CMD so its `PATH` refreshes, then check `node --version` and `npm --version`.
- **Port already in use:** For a Django port conflict, start Django with `python manage.py runserver 8001` and set `VITE_BACKEND_URL` to `http://127.0.0.1:8001` in the frontend terminal before starting Vite. If Vite's default port is busy, Vite normally prints another available local address; use the address it prints.
- **Frontend cannot reach the backend:** Confirm Django is running and that its port matches the Vite proxy target. Restart Vite after changing `VITE_BACKEND_URL`. Keep the `/api` path in frontend requests; the development proxy forwards it to Django.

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
- Public deployment is not currently recommended. Access control and production deployment configuration must be addressed before exposing the application to public traffic.
- The call-history, customer, and pipeline list APIs do not currently paginate results.
- The dashboard shows current customer pipeline associations with recent calls; the database does not store a historical snapshot of pipeline membership at call time.
- The Vite proxy is for local development. A deployed frontend and backend need an appropriately configured same-origin reverse proxy or equivalent API routing.


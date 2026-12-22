# CallDesk CRM backend

## Local environment

The project reads configuration from process environment variables. It does
not load a `.env` file automatically.

Set a fresh local Django secret in PowerShell for the current terminal session
without placing the secret in the source tree:

```powershell
$env:DJANGO_SECRET_KEY = (& .\venv\Scripts\python.exe -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())")
$env:DEBUG = "True"
$env:ALLOWED_HOSTS = "localhost,127.0.0.1"
```

The PostgreSQL settings continue to use these variables:

| Variable | Local value or guidance |
| --- | --- |
| `DB_NAME` | `calldesk_crm` unless your local database has another name |
| `DB_USER` | `postgres` unless your local PostgreSQL user differs |
| `DB_PASSWORD` | Set your existing local PostgreSQL password; it is not supplied here |
| `DB_HOST` | `localhost` |
| `DB_PORT` | `5432` |

The current settings retain the existing PostgreSQL defaults for all variables
except the password, which defaults to an empty string. Set `DB_PASSWORD` when
your PostgreSQL server requires it. `DEBUG` defaults to `False`; set it to
`True` only for local development. `ALLOWED_HOSTS` accepts a comma-separated
list and defaults to local host names. Set the production host names through
the environment when deploying.

Run the backend from this directory:

```powershell
.\venv\Scripts\python.exe manage.py check
```

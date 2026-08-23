# VoltWay

EV Charging Station Marketplace Platform.

## Setup

### Backend

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r backend\requirements.txt

# Create .env from example
copy .env.example .env

# Update DATABASE_URL in .env to point to your PostgreSQL instance

# Run migrations
cd backend
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run server
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Documentation

Once the server is running, visit `/api/docs/` for the interactive Swagger UI.

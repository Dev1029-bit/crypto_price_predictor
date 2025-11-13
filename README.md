# Crypto Prediction Platform (Development)

A robust, open-source web application for cryptocurrency price prediction, tracking, and analytics. Built with Django, Celery, React, and custom ML models, this project is designed for experimentation, learning, and future extensibility.

---

## 🚀 Highlights
- **Async Prediction Workflow:** Leverages Celery and Redis for scalable, non-blocking prediction tasks.
- **Manual Actuals Update:** Users can fetch actual market data and update prediction accuracy on demand, giving full control over the evaluation process.
- **Comprehensive History:** Every prediction is saved and tracked, with clear separation between pending and completed records.
- **Modern UI:** React frontend with a clean, user-friendly interface for making predictions and reviewing history.
- **Open Source & Extensible:** Designed for local development, easy to fork, extend, and contribute.

---

## 🛠️ Requirements

- **Python 3.11+** (recommended: 3.12)
- **Node.js 18+** and **npm** (for React frontend)
- **Redis** (for Celery task queue)
- **WSL (Windows Subsystem for Linux)**
  - **Django backend, Redis server, and Celery worker must be run inside the WSL Linux environment.**
  - Only the React frontend (client) should be run in the Windows environment.
  - See `WSL_EXECUTION_GUIDE.md` for setup details.
- **TensorFlow 2.19.0** is required for loading the ML models. Using a different version may result in errors when running predictions or loading model files.
- **Other dependencies:**
  - All Python requirements are listed in `requirements.txt` (ensure TensorFlow 2.19.0 is installed).
  - Frontend dependencies are managed via `npm install` in `react-frontend/`.

---

## ⚡ Quickstart

### 1. Clone the repository (in WSL):
```sh
# In your WSL terminal
cd ~
git clone <your-repo-url>
cd Crypto
```

### 2. Set up Python virtual environment (in WSL):
```sh
python3.11 -m venv venv
source venv/bin/activate
# Optional: If using provided venv_wsl, activate with
# source venv_wsl/bin/activate
pip install -r requirements.txt
```

### 3. Set up Redis (in WSL):
```sh
sudo service redis-server start
# or
redis-server &
```

### 4. Run Django migrations (in WSL):
```sh
python manage.py migrate
```

### 5. Start Django backend server (in WSL):
```sh
python manage.py runserver 0.0.0.0:8000
# or for local only
# python manage.py runserver
```

### 6. Start Celery worker (in WSL):
```sh
celery -A futurecoin_ai worker --loglevel=info
# Optional: To run Celery in the background
# nohup celery -A futurecoin_ai worker --loglevel=info &
```

### 7. Start React frontend (in Windows):
```sh
cd react-frontend
npm install
npm start
```

---

## 🗂️ Project Structure

```
Crypto/
├── core/                  # Django app: models, API, Celery tasks
│   ├── admin.py
│   ├── api_urls.py
│   ├── api_views.py
│   ├── apps.py
│   ├── chart_generator.py
│   ├── management/
│   │   └── commands/
│   │       └── populate_crypto.py
│   ├── migrations/
│   │   ├── 0001_initial.py
│   │   ├── 0002_predictionhistory.py
│   ├── models.py
│   ├── tasks.py
│   ├── urls.py
│   └── ...
├── futurecoin_ai/         # Django project settings & Celery config
│   ├── asgi.py
│   ├── celery.py
│   ├── settings.py
│   ├── urls.py
│   ├── wsgi.py
│   └── ...
├── ml_models/             # ML inference engine & model files
│   ├── inference_engine.py
│   ├── update_actuals.py
│   ├── lstm_models/
│   │   ├── BTC_daily.h5, ...
│   ├── scalers/
│   │   ├── BTC_daily_scaler.pkl, ...
│   └── ...
├── react-frontend/        # React app (frontend)
│   ├── package.json
│   ├── src/
│   │   ├── api/axiosConfig.js
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   │   ├── PredictionPage.js
│   │   │   ├── HistoryPage.js
│   │   │   └── ...
│   │   └── ...
│   └── ...
├── requirements.txt       # Python dependencies
├── WSL_EXECUTION_GUIDE.md # WSL setup instructions
├── manage.py              # Django entry point
├── db.sqlite3             # SQLite database (dev)
└── ...
```

---

## 🔍 How Actual Data Fetching Works
- Users can manually trigger the "Fetch Actual Market Data" button in the frontend.
- The backend checks each prediction in history:
  - If the waiting period (target time) has passed, it fetches the actual price and updates accuracy for that record.
  - If not, the record remains unchanged until its time comes.
- This approach gives users flexibility and transparency in tracking their predictions.

---

## 🌟 Opportunities & Future Improvements
- **Accuracy Calculation:** Currently, accuracy is not calculated for all prediction instances; this is an area for future enhancement.
- **Model Retraining:** Plans to retrain/finetune ML models for improved prediction quality.
- **Backend Security:** Ongoing review of backend logic, especially around actuals update, to ensure reliability and security.
- **Frontend Enhancements:** UI/UX improvements and new features are welcome.
- **Data Fetching:** Actual market data fetching may occasionally fail or be incomplete due to third-party API limits or timing; this is under active review.

---

## ⚠️ Notes & Considerations
- This project is for development and educational use only; not intended for production deployment.
- Some features (like actual price fetching and accuracy) are experimental and may not always be reliable.
- Contributions, suggestions, and issue reports are highly encouraged!

---

## 🤝 Contributing
Feel free to fork, open issues, or submit pull requests. See comments in the codebase for guidance, and check back for future updates!

---

## 📄 License
Open source, MIT License (or specify your preferred license).

---

For WSL-specific setup, see `WSL_EXECUTION_GUIDE.md`.

---

**Thank you for checking out this project!**

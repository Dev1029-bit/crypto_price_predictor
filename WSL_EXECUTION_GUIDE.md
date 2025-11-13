# WSL Execution Guide

This guide will help you set up and run the Crypto Prediction Platform using Windows Subsystem for Linux (WSL).

---

## Why WSL?
- WSL provides a Linux environment on Windows, making it easier to run Python, Redis, and Celery without compatibility issues.
- Recommended for all backend and data processing tasks in this project.

---

## 1. Install WSL & Ubuntu
- Open PowerShell as Administrator and run:
  ```sh
  wsl --install
  # or, for a specific distro (e.g., Ubuntu 22.04):
  wsl --install -d Ubuntu-22.04
  ```
- Restart your computer if prompted.

---

## 2. Set Up Python, pip, and venv in WSL
- Update and install Python 3.11+:
  ```sh
  sudo apt update && sudo apt upgrade
  sudo apt install python3.11 python3.11-venv python3-pip
  ```
- Check versions:
  ```sh
  python3.11 --version
  pip3 --version
  ```

---

## 3. Set Up Redis in WSL
- Install Redis:
  ```sh
  sudo apt install redis-server
  ```
- Start Redis:
  ```sh
  sudo service redis-server start
  # or
  redis-server &
  ```
- Test Redis:
  ```sh
  redis-cli ping
  # Should return: PONG
  ```

---

## 4. Clone and Set Up the Project
- In your WSL terminal:
  ```sh
  git clone <your-repo-url>
  cd Crypto
  python3.11 -m venv venv
  source venv/bin/activate
  pip install -r requirements.txt
  ```

---

## 5. Run Django, Celery, and Redis (all in WSL)
- Django server:
  ```sh
  python manage.py runserver 0.0.0.0:8000
  ```
- Celery worker:
  ```sh
  celery -A futurecoin_ai worker --loglevel=info
  ```
- Redis server (if not already running):
  ```sh
  sudo service redis-server start
  ```

---

## 6. Run React Frontend (in Windows)
- Open a new terminal in Windows (not WSL):
  ```sh
  cd path\to\Crypto\react-frontend
  npm install
  npm start
  ```

---

## 7. Tips
- Use separate WSL terminals for Django, Celery, and Redis.
- If you encounter port issues, make sure no other process is using 8000 (Django) or 6379 (Redis).
- For database access, SQLite is used by default and works well in WSL.

---

## 8. Troubleshooting
- If you see errors about missing modules, double-check your virtual environment is activated.
- For Redis connection errors, ensure the Redis server is running in WSL.
- For frontend/backend connection, use `localhost:8000` in your React app's API config.

---

**Enjoy developing with WSL!**

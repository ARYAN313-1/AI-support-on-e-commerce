# AI Customer Support (VISTA)

This project is a simple fashion storefront frontend with an AI Support Service backend (Flask).  
You can run it in two modes:
- **Real AI replies** (with `OPENAI_API_KEY`)
- **Canned replies** (if the key is missing)

## 1) Prerequisites
- **Python 3.10+** (check with `python --version`)
- **pip** (check with `python -m pip --version`)

## 2) Install Dependencies
From the project root:
```powershell
python -m pip install flask openai python-dotenv
```

## 3) Configure API Key (Real AI)
You have two safe options. Both keep keys out of GitHub.

Option A — Environment variable (recommended):
```powershell
setx OPENAI_API_KEY "your_key_here"
setx OPENAI_MODEL "gpt-5-mini"
```
Open a new terminal after running `setx`.

Option B — Local `.env` file (do not commit):
```
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-5-mini
```

## 4) Start Backend
From the project root:
```powershell
python Backend\app.py
```
Expected:
```
Running on http://127.0.0.1:5000
```

## 5) Start Frontend
From the project root:
```powershell
cd frontend
python -m http.server 5500
```
Open:
```
http://127.0.0.1:5500
```

## 6) How It Works (and what to edit)
All backend logic is in `Backend/app.py`.

### AI toggle (key present or not)
- **Line 108**: checks `OPENAI_API_KEY`.  
  If missing, it **falls back to canned replies**.

### Model selection
- **Line 112**: `OPENAI_MODEL` default is `gpt-5-mini`.

### System behavior (AI prompt)
- **Lines 113–118**: change the AI support instructions.

### Catalog (recommendations)
- **Lines 16–65**: edit products (name, category, price, tags, sizes).

### Orders (tracking)
- **Lines 67–71**: edit order IDs and statuses.

### Return policy
- **Lines 73–76**: change return policy text.

### Size guide
- **Lines 78–82**: edit size tables.

### Canned replies (no AI)
- **Lines 195–227**: rules for orders / returns / size / recommendations.

## 7) Quick Test Prompts
Type these in the AI Support panel:
- `track my order ORD-1024`
- `return policy`
- `size guide for women`
- `recommend a dress`

## 8) Version Checks
Run:
```powershell
python --version
python -m pip --version
```
Optional (to see installed package versions):
```powershell
python -m pip show flask openai python-dotenv
```

## 9) Notes
- Never put API keys in frontend files.
- `.env` is ignored by `.gitignore`.

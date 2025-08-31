import json
import random
from datetime import datetime, timedelta
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

# --- APP INITIALIZATION ---
app = FastAPI(
    title="NarcoSentry API",
    description="API for the real-time drug sale detection dashboard.",
    version="1.0.0"
)

# --- CORS MIDDLEWARE ---
# This allows your frontend (running on a different port) to communicate with the backend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins, you can restrict this in production
    allow_credentials=True,
    allow_methods=["*"],  # Allows all HTTP methods
    allow_headers=["*"],  # Allows all headers
)

# --- DATA LOADING ---
# Load the sample alert data from the JSON file.
try:
    with open("app/data/alerts.json", "r") as f:
        alerts_data = json.load(f)
except FileNotFoundError:
    print("Error: 'app/data/alerts.json' not found. The API will return empty alert data.")
    alerts_data = []
except json.JSONDecodeError:
    print("Error: Could not decode JSON from 'app/data/alerts.json'.")
    alerts_data = []


# --- API MODELS (for request/response validation) ---
class Alert(BaseModel):
    id: str
    platform: str
    timestamp: str
    username: str
    details: List[str]
    risk: str

class Stats(BaseModel):
    messagesAnalyzed: int
    sellersDetected: int
    accountsBlocked: int
    realtimeAccuracy: float

class ModelHealth(BaseModel):
    precision: float
    recall: float
    f1Score: float
    lastRetrain: str
    version: str
    status: str

class ChartDataset(BaseModel):
    label: str = None
    data: List[int]
    backgroundColor: List[str] | str = None
    borderColor: List[str] | str = None
    pointBackgroundColor: str = None
    pointBorderColor: str = None
    pointHoverBackgroundColor: str = None
    pointHoverBorderColor: str = None
    pointRadius: int = None
    pointHoverRadius: int = None
    tension: float = None
    fill: bool = None
    borderWidth: int = None


class ChartData(BaseModel):
    labels: List[str]
    datasets: List[ChartDataset]

class AllCharts(BaseModel):
    patterns: ChartData
    timeline: ChartData
    geo: ChartData
    terms: ChartData


# --- API ENDPOINTS ---

@app.get("/api/alerts", response_model=List[Alert])
async def get_alerts():
    """
    Returns a list of all alerts from the dataset.
    In a real-world scenario, you might add pagination here.
    """
    return alerts_data

@app.get("/api/stats", response_model=Stats)
async def get_stats():
    """
    Generates and returns simulated dashboard statistics.
    """
    return Stats(
        messagesAnalyzed=random.randint(12000, 15000),
        sellersDetected=random.randint(300, 400),
        accountsBlocked=random.randint(200, 250),
        realtimeAccuracy=round(random.uniform(96.0, 98.5), 1)
    )

@app.get("/api/model-health", response_model=ModelHealth)
async def get_model_health():
    """
    Returns simulated health metrics for the machine learning model.
    """
    return ModelHealth(
        precision=round(random.uniform(0.88, 0.94), 2),
        recall=round(random.uniform(0.81, 0.87), 2),
        f1Score=round(random.uniform(0.85, 0.89), 2),
        lastRetrain=(datetime.now() - timedelta(days=random.randint(5, 15))).strftime("%Y-%m-%d"),
        version="2.4.1",
        status="Online"
    )

@app.get("/api/charts", response_model=AllCharts)
async def get_chart_data():
    """
    Generates and returns simulated data for all four dashboard charts.
    """
    # 1. Detection Patterns (Radar Chart)
    patterns = {
        "labels": ['Code Words', 'Monetary Terms', 'Location Markers', 'Time Sensitivity', 'Repetition'],
        "datasets": [{
            "label": 'Current Analysis',
            "data": [random.randint(85, 95), random.randint(65, 75), random.randint(70, 80), random.randint(80, 90), random.randint(75, 85)],
            "backgroundColor": 'rgba(0, 255, 140, 0.2)',
            "borderColor": 'rgba(0, 255, 140, 1)',
            "pointBackgroundColor": 'rgba(0, 255, 140, 1)',
            "pointBorderColor": '#fff',
            "pointHoverBackgroundColor": '#fff',
            "pointHoverBorderColor": 'rgba(0, 255, 140, 1)',
            "pointRadius": 4,
            "pointHoverRadius": 6
        }]
    }

    # 2. Activity Timeline (Line Chart)
    timeline = {
        "labels": ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        "datasets": [{
            "label": 'Detected Cases',
            "data": [12, 19, 15, 24, 22, 31, 35, 42, 39, 46, 52, 58],
            "borderColor": 'rgba(0, 255, 140, 1)',
            "backgroundColor": 'rgba(0, 255, 140, 0.1)',
            "tension": 0.4,
            "fill": True
        }]
    }

    # 3. Geographic Distribution (Bar Chart)
    geo = {
        "labels": ['North', 'South', 'East', 'West', 'Central'],
        "datasets": [{
            "label": 'Activities by Region',
            "data": [32, 25, 18, 22, 28],
            "backgroundColor": [
                'rgba(0, 255, 140, 0.8)', 'rgba(0, 149, 255, 0.8)', 'rgba(149, 0, 255, 0.8)',
                'rgba(255, 190, 0, 0.8)', 'rgba(255, 105, 180, 0.8)'
            ]
        }]
    }

    # 4. Term Frequency (Doughnut Chart)
    terms = {
        "labels": ['Code Words', 'Slang Terms', 'Monetary', 'Location', 'Other'],
        "datasets": [{
            "data": [35, 25, 20, 15, 5],
            "backgroundColor": [
                'rgba(0, 255, 140, 0.8)', 'rgba(0, 149, 255, 0.8)', 'rgba(149, 0, 255, 0.8)',
                'rgba(255, 190, 0, 0.8)', 'rgba(255, 255, 255, 0.2)'
            ],
            "borderColor": [
                'rgba(0, 255, 140, 1)', 'rgba(0, 149, 255, 1)', 'rgba(149, 0, 255, 1)',
                'rgba(255, 190, 0, 1)', 'rgba(255, 255, 255, 0.5)'
            ],
            "borderWidth": 1
        }]
    }

    return AllCharts(patterns=patterns, timeline=timeline, geo=geo, terms=terms)


# --- ROOT ENDPOINT ---
@app.get("/")
async def root():
    """
    Root endpoint to confirm the API is running.
    """
    return {"message": "Welcome to the NarcoSentry API. Visit /docs for documentation."}


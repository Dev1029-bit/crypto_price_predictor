import os
import django
import sys
from datetime import datetime, timedelta
import requests
from django.utils import timezone
import pandas as pd

# Setup Django environment
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'futurecoin_ai.settings')
django.setup()

from core.models import PredictionHistory

USD_TO_INR_RATE = 88.732

# Fetch historical price from Binance API
# Replace this with actual API call to get historical price at a specific datetime
def fetch_actual_ohlcv(crypto_symbol, target_datetime, timeframe):
    """
    Fetch the most recent completed candlestick OHLCV data from Binance for the given symbol and interval.
    Returns a dict with open, high, low, close, volume, and timestamp in INR.
    """
    symbol_map = {
        'BTC': 'BTCUSDT',
        'ETH': 'ETHUSDT',
        'BNB': 'BNBUSDT',
        'SOL': 'SOLUSDT',
        'AVAX': 'AVAXUSDT',
    }
    binance_symbol = symbol_map.get(crypto_symbol.upper())
    if not binance_symbol:
        print(f"No Binance symbol for {crypto_symbol}")
        return None
    interval = '1h' if timeframe == '1h' else '1d'
    url = "https://api.binance.com/api/v3/klines"
    # Calculate the candlestick close time
    if interval == '1h':
        # Round down to the previous hour
        close_time = target_datetime.replace(minute=0, second=0, microsecond=0)
    else:
        # Round down to previous day
        close_time = target_datetime.replace(hour=0, minute=0, second=0, microsecond=0)
    end_time = int(close_time.timestamp()) * 1000
    params = {
        'symbol': binance_symbol,
        'interval': interval,
        'limit': 1,
        'endTime': end_time
    }
    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        klines = response.json()
        if not klines:
            print(f"No kline data for {binance_symbol} at {close_time}")
            return None
        kline = klines[-1]
        open_time = pd.to_datetime(kline[0], unit='ms', utc=True)
        open_price = float(kline[1]) * USD_TO_INR_RATE
        high_price = float(kline[2]) * USD_TO_INR_RATE
        low_price = float(kline[3]) * USD_TO_INR_RATE
        close_price = float(kline[4]) * USD_TO_INR_RATE
        volume = float(kline[5])
        return {
            'timestamp': open_time,
            'open': open_price,
            'high': high_price,
            'low': low_price,
            'close': close_price,
            'volume': volume
        }
    except Exception as e:
        print(f"Error fetching OHLCV from Binance: {e}")
        return None

def get_next_candlestick_close(target_time, timeframe):
    """
    Given a target_time (datetime), return the next candlestick close time for the given timeframe.
    For '1h': round up to the next hour.
    For '1d': round up to the next day (midnight UTC).
    """
    if timeframe == '1h':
        # Round up to next hour
        if target_time.minute == 0 and target_time.second == 0:
            return target_time.replace(minute=0, second=0, microsecond=0)
        else:
            return (target_time + timedelta(hours=1)).replace(minute=0, second=0, microsecond=0)
    else:
        # Round up to next day (midnight)
        if target_time.hour == 0 and target_time.minute == 0 and target_time.second == 0:
            return target_time.replace(hour=0, minute=0, second=0, microsecond=0)
        else:
            return (target_time + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)

def update_predictions_with_actuals():
    now = timezone.now()
    pending_predictions = PredictionHistory.objects.filter(actual_close__isnull=True)
    updated_count = 0
    for prediction in pending_predictions:
        prediction_time = prediction.prediction_date
        forecasting_period = prediction.forecasting_period
        timeframe = prediction.time_frame  # '1h' or '1d'
        # Calculate target time
        if timeframe == '1h':
            target_time = prediction_time + timedelta(hours=forecasting_period)
        else:
            target_time = prediction_time + timedelta(days=forecasting_period)
        # Find the candlestick close time that contains the target time
        candlestick_close_time = get_next_candlestick_close(target_time, timeframe)
        # Waiting period ends ONLY when current time is at or after candlestick close
        if now >= candlestick_close_time:
            crypto_symbol = prediction.cryptocurrency.symbol
            actual_price = fetch_actual_ohlcv(crypto_symbol, candlestick_close_time, timeframe)
            if actual_price is not None:
                actual_price_inr = actual_price * 88.73
                prediction.actual_close = actual_price_inr
                predicted = prediction.predicted_close
                if predicted:
                    prediction.overall_accuracy = max(0, 100 - abs((actual_price_inr - predicted) / predicted * 100))
                prediction.save()
                updated_count += 1
                print(f"Updated prediction {prediction.id} with actual price {actual_price_inr} INR (interval close: {candlestick_close_time})")
            else:
                print(f"Actual price not available for {crypto_symbol} at {candlestick_close_time}")
        else:
            print(f"Prediction {prediction.id} is still in waiting period (target interval close: {candlestick_close_time})")
    return updated_count > 0

if __name__ == "__main__":
    update_predictions_with_actuals()

import os
import numpy as np
import pickle
import tensorflow as tf
from datetime import datetime, timedelta
from django.conf import settings
import logging
import requests
from core.models import HistoricalOHLCV, Cryptocurrency
from django.utils import timezone

logger = logging.getLogger(__name__)

class CryptoPredictionEngine:
    """
    Advanced LSTM-based cryptocurrency price prediction engine.
    Handles model loading, data preprocessing, and prediction generation.
    Based on trained models with Indian Rupee (INR) values.
    """
    
    def __init__(self):
        self.models_dir = os.path.join(settings.BASE_DIR, 'ml_models', 'lstm_models')
        self.scalers_dir = os.path.join(settings.BASE_DIR, 'ml_models', 'scalers')
        self.loaded_models = {}
        self.loaded_scalers = {}
        
        # Features used in model training (OHLCV in INR)
        self.features = ['open', 'high', 'low', 'close', 'volume']
        
        # Cryptocurrency symbol mapping
        self.crypto_mapping = {
            'bitcoin': 'BTC',
            'ethereum': 'ETH', 
            'binance': 'BNB',
            'solana': 'SOL',
            'avalanche': 'AVAX'
        }
        
        # Timeframe mapping
        self.timeframe_mapping = {
            '1h': 'hourly',
            '1d': 'daily'
        }
        
        # Model architecture parameters (matching training configuration)
        self.model_configs = {
            'BTC': {
                'daily': {'lstm_units': 64, 'learning_rate': 0.001},
                'hourly': {'lstm_units': 50, 'learning_rate': 0.001}
            },
            'ETH': {
                'daily': {'lstm_units': 50, 'learning_rate': 0.001},
                'hourly': {'lstm_units': 50, 'learning_rate': 0.001}
            },
            'BNB': {
                'daily': {'lstm_units': 50, 'learning_rate': 0.001},
                'hourly': {'lstm_units': 50, 'learning_rate': 0.001}
            },
            'SOL': {
                'daily': {'lstm_units': 64, 'learning_rate': 0.001},
                'hourly': {'lstm_units': 64, 'learning_rate': 0.001}
            },
            'AVAX': {
                'daily': {'lstm_units': 64, 'learning_rate': 0.001},
                'hourly': {'lstm_units': 64, 'learning_rate': 0.001}
            }
        }
        
        # Forecasting limits
        self.forecasting_limits = {
            'hourly': {'min': 1, 'max': 24},  # Maximum 24 hours
            'daily': {'min': 1, 'max': 30}    # Maximum 30 days
        }
    
    def get_model_key(self, crypto_symbol, timeframe):
        """Generate unique key for model identification"""
        return f"{crypto_symbol}_{timeframe}"
    
    def load_model(self, crypto_symbol, timeframe, force_reload=False):
        """Load LSTM model for specific cryptocurrency and timeframe, with cache refresh option"""
        model_key = self.get_model_key(crypto_symbol, timeframe)
        if not force_reload and model_key in self.loaded_models:
            return self.loaded_models[model_key]
        model_path = os.path.join(self.models_dir, f"{crypto_symbol}_{timeframe}.h5")
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model not found: {model_path}")
        try:
            custom_objects = {
                'mse': tf.keras.metrics.MeanSquaredError(),
                'keras.metrics.mse': tf.keras.metrics.MeanSquaredError(),
                'mean_squared_error': tf.keras.metrics.MeanSquaredError()
            }
            model = tf.keras.models.load_model(model_path, custom_objects=custom_objects)
            self.loaded_models[model_key] = model
            logger.info(f"Successfully loaded model: {model_key}")
            return model
        except Exception as e:
            logger.error(f"Error loading model {model_key}: {str(e)}")
            logger.warning(f"Creating fallback model for {model_key}")
            return self.create_fallback_model(crypto_symbol, timeframe)
    
    def load_scaler(self, crypto_symbol, timeframe, force_reload=False):
        """Load scaler for specific cryptocurrency and timeframe, with cache refresh option"""
        scaler_key = self.get_model_key(crypto_symbol, timeframe)
        if not force_reload and scaler_key in self.loaded_scalers:
            return self.loaded_scalers[scaler_key]
        scaler_path = os.path.join(self.scalers_dir, f"{crypto_symbol}_{timeframe}_scaler.pkl")
        if not os.path.exists(scaler_path):
            logger.warning(f"Scaler not found: {scaler_path}, creating fallback scaler")
            return self.create_fallback_scaler(crypto_symbol, timeframe)
        try:
            with open(scaler_path, 'rb') as f:
                scaler = pickle.load(f)
            self.loaded_scalers[scaler_key] = scaler
            logger.info(f"Successfully loaded scaler: {scaler_key}")
            return scaler
        except Exception as e:
            logger.error(f"Error loading scaler {scaler_key}: {str(e)}")
            logger.warning(f"Creating fallback scaler for {scaler_key}")
            return self.create_fallback_scaler(crypto_symbol, timeframe)
    
    def clear_model_cache(self):
        """Clear all cached models."""
        self.loaded_models = {}
        logger.info("Model cache cleared.")

    def clear_scaler_cache(self):
        """Clear all cached scalers."""
        self.loaded_scalers = {}
        logger.info("Scaler cache cleared.")
    
    def validate_inputs(self, crypto_name, timeframe, forecasting_number):
        """Validate prediction inputs"""
        # Check cryptocurrency
        if crypto_name not in self.crypto_mapping:
            raise ValueError(f"Unsupported cryptocurrency: {crypto_name}")
        
        # Check timeframe
        if timeframe not in self.timeframe_mapping:
            raise ValueError(f"Unsupported timeframe: {timeframe}")
        
        # Check forecasting number limits
        tf_name = self.timeframe_mapping[timeframe]
        limits = self.forecasting_limits[tf_name]
        
        if not (limits['min'] <= forecasting_number <= limits['max']):
            raise ValueError(
                f"Forecasting number must be between {limits['min']} and {limits['max']} "
                f"for {tf_name} timeframe"
            )
    
    def fetch_binance_ohlcv(self, crypto_symbol, timeframe, sequence_length=60):
        """
        Fetch historical OHLCV data from Binance API for the given symbol and timeframe.
        Returns numpy array of shape (sequence_length, 5) for OHLCV.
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
            logger.error(f"No Binance symbol for {crypto_symbol}")
            return None
        interval = '1h' if timeframe == 'hourly' else '1d'
        url = f"https://api.binance.com/api/v3/klines"
        params = {
            'symbol': binance_symbol,
            'interval': interval,
            'limit': sequence_length
        }
        try:
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            data = response.json()
            if not data or len(data) < sequence_length:
                logger.error(f"Not enough OHLCV data for {binance_symbol} {interval}")
                return None
            ohlcv = []
            for kline in data[-sequence_length:]:
                # kline: [open_time, open, high, low, close, volume, ...]
                ohlcv.append([
                    float(kline[1]),  # open
                    float(kline[2]),  # high
                    float(kline[3]),  # low
                    float(kline[4]),  # close
                    float(kline[5])   # volume
                ])
            return np.array(ohlcv)
        except Exception as e:
            logger.error(f"Error fetching OHLCV from Binance: {e}")
            return None

    def validate_historical_data(self, data, sequence_length=120):
        """Validate that data is a complete numpy array of correct shape and type."""
        import numpy as np
        if not isinstance(data, np.ndarray):
            return False, "Historical data is not a numpy array."
        if data.shape != (sequence_length, 5):
            return False, f"Historical data shape is {data.shape}, expected ({sequence_length}, 5)."
        if np.isnan(data).any() or np.isinf(data).any():
            return False, "Historical data contains NaN or infinite values."
        return True, None

    def generate_historical_data(self, crypto_symbol, timeframe, sequence_length=120):
        """
        Fetch the latest 120 OHLCV records from Binance for the requested crypto and timeframe.
        Store these records in separate DB tables for hourly and daily data.
        Use these records as input for prediction.
        Improved error handling: returns error details if data fetching fails.
        """
        from core.models import HistoricalOHLCV, Cryptocurrency
        from django.utils import timezone
        try:
            crypto_obj = Cryptocurrency.objects.get(symbol=crypto_symbol)
        except Cryptocurrency.DoesNotExist:
            error_msg = f"Cryptocurrency {crypto_symbol} not found in DB."
            logger.error(error_msg)
            return {'success': False, 'error': error_msg}
        try:
            ohlcv_data = self.fetch_binance_ohlcv(crypto_symbol, timeframe, sequence_length)
        except Exception as e:
            error_msg = f"Error fetching OHLCV from Binance: {e}"
            logger.error(error_msg)
            return {'success': False, 'error': error_msg}
        if ohlcv_data is not None:
            for i, row in enumerate(ohlcv_data):
                interval = timedelta(hours=1) if timeframe == 'hourly' else timedelta(days=1)
                timestamp = timezone.now() - interval * (sequence_length - i - 1)
                HistoricalOHLCV.objects.update_or_create(
                    cryptocurrency=crypto_obj,
                    timeframe=timeframe,
                    timestamp=timestamp,
                    defaults={
                        'open': row[0],
                        'high': row[1],
                        'low': row[2],
                        'close': row[3],
                        'volume': row[4]
                    }
                )
            # Validate data completeness and type
            if isinstance(ohlcv_data, np.ndarray):
                valid, error = self.validate_historical_data(ohlcv_data, sequence_length)
                if not valid:
                    logger.error(f"Historical data validation failed: {error}")
                    return {'success': False, 'error': error}
            elif isinstance(ohlcv_data, dict) and 'data' in ohlcv_data:
                valid, error = self.validate_historical_data(ohlcv_data['data'], sequence_length)
                if not valid:
                    logger.error(f"Historical data validation failed: {error}")
                    return {'success': False, 'error': error}
            return ohlcv_data
        else:
            error_msg = f"Binance OHLCV data unavailable for {crypto_symbol} {timeframe}. Falling back to synthetic data."
            logger.warning(error_msg)
            base_prices_inr = {
                'BTC': 3612750.0,
                'ETH': 223680.0,
                'BNB': 26369.3,
                'SOL': 2070.8,
                'AVAX': 2376.75
            }
            base_price = base_prices_inr.get(crypto_symbol, 100000.0)
            np.random.seed(42)
            data = []
            current_price = base_price
            for i in range(sequence_length):
                change = np.random.normal(0, 0.02)
                current_price = current_price * (1 + change)
                open_price = current_price
                high_price = open_price * np.random.uniform(1.0, 1.03)
                low_price = open_price * np.random.uniform(0.97, 1.0)
                close_price = np.random.uniform(low_price, high_price)
                volume = np.random.uniform(1000000, 10000000)
                data.append([open_price, high_price, low_price, close_price, volume])
                current_price = close_price
            return {'success': False, 'error': error_msg, 'data': np.array(data)}

    def predict(self, crypto_name, timeframe, forecasting_number):
        """
        Generate cryptocurrency price predictions with improved error handling.
        
        Args:
            crypto_name (str): Cryptocurrency name (e.g., 'bitcoin')
            timeframe (str): Timeframe ('1h' or '1d')
            forecasting_number (int): Number of periods to forecast
            
        Returns:
            dict: Prediction results with OHLCV data and metadata
        """
        try:
            # Validate inputs
            self.validate_inputs(crypto_name, timeframe, forecasting_number)
            
            # Get symbol and timeframe
            crypto_symbol = self.crypto_mapping[crypto_name]
            tf_name = self.timeframe_mapping[timeframe]
            
            # Log model selection
            logger.info(f"🎯 Model Selection: {crypto_name} -> {crypto_symbol}_{tf_name}")
            logger.info(f"📊 Forecasting {forecasting_number} {timeframe} periods")
            
            # Load model and scaler
            model = self.load_model(crypto_symbol, tf_name)
            scaler = self.load_scaler(crypto_symbol, tf_name)
            
            logger.info(f"✅ Successfully loaded model and scaler for {crypto_symbol}_{tf_name}")
            
            # Generate historical data for model input
            historical_data_result = self.generate_historical_data(crypto_symbol, tf_name)
            if isinstance(historical_data_result, dict) and not historical_data_result.get('success', True):
                # Error in historical data fetching
                return {
                    'success': False,
                    'error': historical_data_result.get('error', 'Unknown error fetching historical data'),
                    'ohlcv_data': historical_data_result.get('data', None)
                }
            historical_data = historical_data_result
            # Validate again before using
            valid, error = self.validate_historical_data(historical_data, 120)
            if not valid:
                logger.error(f"Historical data validation failed before prediction: {error}")
                return {
                    'success': False,
                    'error': error
                }
            # Normalize data
            normalized_data = scaler.transform(historical_data)
            
            # Prepare input for prediction
            X = normalized_data.reshape(1, normalized_data.shape[0], normalized_data.shape[1])
            
            # Generate predictions
            predictions = []
            current_input = X
            
            for _ in range(forecasting_number):
                # Predict next timestep
                pred = model.predict(current_input, verbose=0)
                
                # Denormalize prediction
                pred_denorm = scaler.inverse_transform(pred)
                predictions.append(pred_denorm[0])
                
                # Update input for next prediction (sliding window)
                new_input = np.concatenate([current_input[0][1:], pred.reshape(1, -1)], axis=0)
                current_input = new_input.reshape(1, new_input.shape[0], new_input.shape[1])
            
            # Format predictions
            formatted_predictions = self.format_predictions(
                predictions, crypto_symbol, timeframe, forecasting_number
            )
            
            return formatted_predictions
            
        except Exception as e:
            logger.error(f"Prediction error for {crypto_name} {timeframe}: {str(e)}")
            return {
                'success': False,
                'error': f'Prediction error for {crypto_name} {timeframe}: {str(e)}'
            }
    
    def format_predictions(self, predictions, crypto_symbol, timeframe, forecasting_number):
        """Format predictions into structured output with improved confidence calculation"""
        # Generate timestamps
        start_date = datetime.now()
        timestamps = []
        for i in range(1, forecasting_number + 1):
            if timeframe == '1h':
                timestamp = start_date + timedelta(hours=i)
            else:
                timestamp = start_date + timedelta(days=i)
            timestamps.append(timestamp)
        # Format OHLCV data
        ohlcv_data = []
        for i, pred in enumerate(predictions):
            ohlcv_data.append({
                'timestamp': timestamps[i].strftime('%Y-%m-%d %H:%M:%S'),
                'date': timestamps[i].strftime('%Y-%m-%d'),
                'time': timestamps[i].strftime('%H:%M'),
                'open': round(float(pred[0]), 2),
                'high': round(float(pred[1]), 2),
                'low': round(float(pred[2]), 2),
                'close': round(float(pred[3]), 2),
                'volume': round(float(pred[4]), 0)
            })
        # Calculate final prediction (last forecasted value)
        final_prediction = predictions[-1]
        current_price = predictions[0][3]
        change_percent = ((final_prediction[3] - current_price) / current_price) * 100
        # Calculate confidence based on prediction variance
        pred_array = np.array(predictions)
        variance = np.var(pred_array[:, 3])  # Use close price variance
        # Map variance to confidence: lower variance = higher confidence
        # Example: confidence = 100 - (variance * scaling_factor)
        scaling_factor = 10  # Adjust as needed for your model's output scale
        confidence = max(60, min(99, 100 - variance * scaling_factor))
        return {
            'success': True,
            'crypto_symbol': crypto_symbol,
            'timeframe': timeframe,
            'forecasting_number': forecasting_number,
            'current_price': round(float(current_price), 2),
            'predicted_price': round(float(final_prediction[3]), 2),
            'change_percent': round(change_percent, 2),
            'confidence': round(confidence, 2),
            'ohlcv_data': ohlcv_data,
            'predictions': ohlcv_data,
            'timestamp': datetime.now().isoformat(),
            'chart_data': self.prepare_chart_data(ohlcv_data, crypto_symbol)
        }
    
    def prepare_chart_data(self, ohlcv_data, crypto_symbol=None):
        """Prepare data for chart visualization with enhanced formatting. Pass crypto_symbol explicitly."""
        try:
            chart_data = {
                'labels': [item['date'] for item in ohlcv_data],
                'open': [item['open'] for item in ohlcv_data],
                'high': [item['high'] for item in ohlcv_data],
                'low': [item['low'] for item in ohlcv_data],
                'close': [item['close'] for item in ohlcv_data],
                'volume': [item['volume'] for item in ohlcv_data]
            }
            try:
                from core.chart_generator import chart_generator
                # Use explicitly passed crypto_symbol
                if not crypto_symbol:
                    crypto_symbol = 'BTC'  # fallback
                line_chart_b64 = chart_generator.generate_line_chart_base64(
                    ohlcv_data, crypto_symbol, 'close'
                )
                candlestick_chart_b64 = chart_generator.generate_candlestick_chart_base64(
                    ohlcv_data, crypto_symbol
                )
                chart_data.update({
                    'base64_charts': {
                        'line_chart': line_chart_b64,
                        'candlestick_chart': candlestick_chart_b64
                    }
                })
            except Exception as chart_error:
                logger.warning(f"Enhanced chart generation failed: {str(chart_error)}")
            return chart_data
        except Exception as e:
            logger.error(f"Chart data preparation failed: {str(e)}")
            return {
                'labels': [item.get('date', '') for item in ohlcv_data] if ohlcv_data else [],
                'open': [item.get('open', 0) for item in ohlcv_data] if ohlcv_data else [],
                'high': [item.get('high', 0) for item in ohlcv_data] if ohlcv_data else [],
                'low': [item.get('low', 0) for item in ohlcv_data] if ohlcv_data else [],
                'close': [item.get('close', 0) for item in ohlcv_data] if ohlcv_data else [],
                'volume': [item.get('volume', 0) for item in ohlcv_data] if ohlcv_data else []
            }
    
    def create_fallback_model(self, crypto_symbol, timeframe):
        """Create a simple fallback LSTM model when loading fails"""
        try:
            # timeframe here is already the mapped version (hourly/daily)
            tf_name = timeframe if timeframe in ['hourly', 'daily'] else self.timeframe_mapping.get(timeframe, 'daily')
            config = self.model_configs[crypto_symbol][tf_name]
            lstm_units = config['lstm_units']
            learning_rate = config['learning_rate']
            
            # Create simple LSTM model
            model = tf.keras.Sequential([
                tf.keras.layers.LSTM(lstm_units, return_sequences=True, input_shape=(60, 5)),
                tf.keras.layers.Dropout(0.2),
                tf.keras.layers.LSTM(lstm_units, return_sequences=False),
                tf.keras.layers.Dropout(0.2),
                tf.keras.layers.Dense(25),
                tf.keras.layers.Dense(5)  # OHLCV output
            ])
            
            model.compile(
                optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
                loss='mean_squared_error',
                metrics=['mean_squared_error']
            )
            
            model_key = self.get_model_key(crypto_symbol, tf_name)
            self.loaded_models[model_key] = model
            logger.info(f"Created fallback model for {model_key}")
            return model
        except Exception as e:
            logger.error(f"Failed to create fallback model: {str(e)}")
            raise ValueError(f"Cannot create model for {crypto_symbol}_{timeframe}")
    
    def create_fallback_scaler(self, crypto_symbol, timeframe):
        """Create a fallback scaler when loading fails"""
        try:
            from sklearn.preprocessing import MinMaxScaler
            
            scaler = MinMaxScaler(feature_range=(0, 1))
            
            # Generate some sample data to fit the scaler
            sample_data = self.generate_historical_data(crypto_symbol, timeframe, 100)
            scaler.fit(sample_data)
            
            scaler_key = self.get_model_key(crypto_symbol, timeframe)
            self.loaded_scalers[scaler_key] = scaler
            logger.info(f"Created fallback scaler for {scaler_key}")
            return scaler
        except Exception as e:
            logger.error(f"Failed to create fallback scaler: {str(e)}")
            raise ValueError(f"Cannot create scaler for {crypto_symbol}_{timeframe}")

# Global instance
prediction_engine = CryptoPredictionEngine()

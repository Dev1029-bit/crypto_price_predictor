from celery import shared_task
from django.contrib.auth.models import User
from core.models import Cryptocurrency, PredictionHistory
from django.utils import timezone
from ml_models.inference_engine import prediction_engine
from ml_models.update_actuals import update_predictions_with_actuals
import logging

@shared_task
def preload_models_task():
    """
    Preload all models and scalers for daily and hourly timeframes for all supported cryptocurrencies.
    Should be triggered when user switches to prediction page.
    """
    from ml_models.inference_engine import prediction_engine
    crypto_symbols = ['BTC', 'ETH', 'BNB', 'SOL', 'AVAX']
    timeframes = ['daily', 'hourly']
    preload_status = {}
    for symbol in crypto_symbols:
        for tf in timeframes:
            try:
                prediction_engine.load_model(symbol, tf, force_reload=True)
                prediction_engine.load_scaler(symbol, tf, force_reload=True)
                preload_status[f'{symbol}_{tf}'] = 'success'
            except Exception as e:
                preload_status[f'{symbol}_{tf}'] = f'error: {e}'
    return {'success': True, 'preload_status': preload_status}

@shared_task
def prediction_task(cryptocurrency, time_frame, forecasting_number, user_id=None):
    """
    Run the actual ML inference engine for cryptocurrency prediction and save to history.
    Uses preloaded models/scalers for responsiveness.
    """
    try:
        prediction_result = prediction_engine.predict(
            crypto_name=cryptocurrency,
            timeframe=time_frame,
            forecasting_number=forecasting_number
        )
        if prediction_result.get('success') and user_id:
            try:
                user = User.objects.get(id=user_id)
                crypto_obj = Cryptocurrency.objects.get(symbol=prediction_result.get('crypto_symbol'))
                if crypto_obj and 'predictions' in prediction_result and len(prediction_result['predictions']) > 0:
                    pred = prediction_result['predictions'][-1]
                    prediction_date = timezone.now()
                    time_frame = prediction_result.get('time_frame', 'daily')
                    forecasting_period = int(prediction_result.get('forecasting_period', 0))
                    if time_frame == 'hourly':
                        target_date = prediction_date + timezone.timedelta(hours=forecasting_period)
                    else:
                        target_date = prediction_date + timezone.timedelta(days=forecasting_period)
                    PredictionHistory.objects.create(
                        user=user,
                        cryptocurrency=crypto_obj,
                        predicted_open=pred['open'],
                        predicted_high=pred['high'],
                        predicted_low=pred['low'],
                        predicted_close=pred['close'],
                        predicted_volume=pred['volume'],
                        confidence_score=prediction_result.get('confidence', 0),
                        forecasting_period=forecasting_period,
                        status='pending',
                        prediction_date=prediction_date,
                        target_date=target_date,
                        time_frame=time_frame
                    )
            except Exception as e:
                logging.error(f"Error saving prediction history: {e}")
        return prediction_result
    except ImportError as e:
        logging.error(f'Inference engine import error: {str(e)}')
        return {
            'success': False,
            'error': f'Inference engine import error: {str(e)}'
        }
    except Exception as e:
        logging.error(f'Prediction error: {str(e)}')
        return {
            'success': False,
            'error': f'Prediction error: {str(e)}'
        }

@shared_task
def update_actuals_task():
    """Celery task to update predictions with actual market data."""
    logger = logging.getLogger(__name__)
    logger.info('update_actuals_task started.')
    try:
        updated = update_predictions_with_actuals()
        logger.info(f'update_actuals_task completed. Updated: {updated}')
        return {'success': True, 'updated': updated, 'message': 'Actuals update triggered.'}
    except Exception as e:
        logger.error(f'Error in update_actuals_task: {e}')
        return {'success': False, 'error': str(e)}
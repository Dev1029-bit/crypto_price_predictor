# API URL Configuration for React Frontend
from django.urls import path
from . import api_views
from .api_views import PredictAPIView, PredictionStatusAPIView

urlpatterns = [
    # Authentication endpoints
    path('auth/login/', api_views.LoginAPIView.as_view(), name='api_login'),
    path('auth/register/', api_views.RegisterAPIView.as_view(), name='api_register'),
    path('auth/logout/', api_views.LogoutAPIView.as_view(), name='api_logout'),
    path('auth/status/', api_views.AuthStatusAPIView.as_view(), name='api_auth_status'),
    
    # Profile endpoints
    path('profile/', api_views.ProfileAPIView.as_view(), name='api_profile'),
    path('profile/update/', api_views.ProfileUpdateAPIView.as_view(), name='api_profile_update'),
    
    # Prediction endpoints
    path('predict/', PredictAPIView.as_view(), name='predict'),
    path('predict/status/<uuid:task_id>/', PredictionStatusAPIView.as_view(), name='predict-status'),
    
    # Prediction History endpoint
    path('prediction-history/', api_views.PredictionHistoryAPIView.as_view(), name='api_prediction_history'),

    # Actuals update endpoint
    path('prediction/update-actuals/', api_views.UpdateActualsAPIView.as_view(), name='api_update_actuals'),

    # Model/scaler preload endpoints
    path('preload-models/', api_views.PreloadModelsAPIView.as_view(), name='preload_models'),
]

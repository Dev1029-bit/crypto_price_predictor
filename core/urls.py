from django.urls import path
from . import api_views

app_name = 'core'

urlpatterns = [
    # Authentication endpoints
    path('auth/login/', api_views.LoginAPIView.as_view(), name='api_login'),
    path('auth/register/', api_views.RegisterAPIView.as_view(), name='api_register'),
    path('auth/logout/', api_views.LogoutAPIView.as_view(), name='api_logout'),
    path('auth/status/', api_views.AuthStatusAPIView.as_view(), name='api_auth_status'),

    # Profile endpoints
    path('profile/', api_views.ProfileAPIView.as_view(), name='api_profile'),
    path('profile/update/', api_views.ProfileUpdateAPIView.as_view(), name='api_profile_update'),

    # Prediction endpoint
    path('predict/', api_views.PredictAPIView.as_view(), name='api_predict'),

    # Prediction History endpoint
    path('prediction-history/', api_views.PredictionHistoryAPIView.as_view(), name='api_prediction_history'),

    
]

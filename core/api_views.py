# API Views for React Frontend Communication
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
import json
from django.utils import timezone
from datetime import datetime, timedelta
from .models import PredictionHistory, Cryptocurrency
from celery.result import AsyncResult
import logging
from rest_framework.pagination import PageNumberPagination
from core.tasks import update_actuals_task, preload_models_task


logger = logging.getLogger(__name__)

@method_decorator(csrf_exempt, name='dispatch')
class LoginAPIView(APIView):
    """Handle user login from React frontend"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        try:
            data = json.loads(request.body)
            username = data.get('username')
            password = data.get('password')
            
            # Try to authenticate user
            user = authenticate(request, username=username, password=password)
            
            if user:
                # User exists and password is correct
                login(request, user)
                
                # Create or get authentication token
                token, created = Token.objects.get_or_create(user=user)
                
                return Response({
                    'success': True,
                    'user': {
                        'id': user.id,
                        'username': user.username,
                        'email': user.email,
                        'first_name': user.first_name,
                        'last_name': user.last_name,
                    },
                    'token': token.key
                })
            else:
                # Invalid credentials
                return Response({
                    'success': False,
                    'error': 'Invalid username or password'
                }, status=status.HTTP_401_UNAUTHORIZED)
                
        except Exception as e:
            return Response({
                'success': False,
                'error': f'Login error: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@method_decorator(csrf_exempt, name='dispatch')
class RegisterAPIView(APIView):
    """Handle user registration from React frontend"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        try:
            data = json.loads(request.body)
            
            # Check if username already exists
            if User.objects.filter(username=data.get('username')).exists():
                return Response({
                    'success': False,
                    'error': 'Username already exists'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if email already exists
            if User.objects.filter(email=data.get('email')).exists():
                return Response({
                    'success': False,
                    'error': 'Email already exists'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create new user
            user = User.objects.create_user(
                username=data.get('username'),
                email=data.get('email'),
                password=data.get('password'),
                first_name=data.get('first_name', ''),
                last_name=data.get('last_name', '')
            )
            
            # Automatically log in the new user
            login(request, user)
            
            # Create authentication token
            token, created = Token.objects.get_or_create(user=user)
            
            return Response({
                'success': True,
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                },
                'token': token.key
            })
            
        except Exception as e:
            return Response({
                'success': False,
                'error': f'Registration error: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@method_decorator(csrf_exempt, name='dispatch')
class LogoutAPIView(APIView):
    """Handle user logout from React frontend"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        try:
            if request.user.is_authenticated:
                # Delete the user's token
                Token.objects.filter(user=request.user).delete()
                # Log out the user
                logout(request)
            
            return Response({'success': True})
            
        except Exception as e:
            return Response({
                'success': False,
                'error': f'Logout error: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AuthStatusAPIView(APIView):
    """Check if user is currently logged in"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        if request.user.is_authenticated:
            # User is logged in, return their info
            token, created = Token.objects.get_or_create(user=request.user)
            return Response({
                'success': True,
                'user': {
                    'id': request.user.id,
                    'username': request.user.username,
                    'email': request.user.email,
                    'first_name': request.user.first_name,
                    'last_name': request.user.last_name,
                },
                'token': token.key
            })
        else:
            # User is not logged in
            return Response({'success': False})

class ProfileAPIView(APIView):
    """Get user profile information"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        # DRF automatically handles authentication with IsAuthenticated permission
        user = request.user
        
        return Response({
            'success': True,
            'profile': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'totalPredictions': 0,  # You can calculate this later
                'accuracyRate': '85%',
                'joinDate': user.date_joined,
                'isVerified': True,
            }
        })

@method_decorator(csrf_exempt, name='dispatch')
class ProfileUpdateAPIView(APIView):
    """Update user profile information"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        # DRF automatically handles authentication with IsAuthenticated permission
        try:
            data = json.loads(request.body)
            user = request.user
            
            # Update user fields
            user.first_name = data.get('firstName', user.first_name)
            user.last_name = data.get('lastName', user.last_name)
            user.email = data.get('email', user.email)
            user.save()
            
            return Response({
                'success': True,
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                }
            })
            
        except Exception as e:
            return Response({
                'success': False,
                'error': f'Profile update error: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@method_decorator(csrf_exempt, name='dispatch')
class PredictAPIView(APIView):
    """Generate cryptocurrency predictions using ML inference engine asynchronously via Celery"""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = json.loads(request.body)
        cryptocurrency = data.get('cryptocurrency', '').lower()
        time_frame = data.get('time_frame', '1d')
        forecasting_number = int(data.get('forecasting_number', 7))
        user_id = request.user.id if request.user.is_authenticated else None

        # Input validation
        if not cryptocurrency:
            return Response({
                'success': False,
                'error': 'Cryptocurrency is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        if time_frame == '1h' and not (1 <= forecasting_number <= 24):
            return Response({
                'success': False,
                'error': 'Forecasting number must be between 1 and 24 for hourly predictions'
            }, status=status.HTTP_400_BAD_REQUEST)
        elif time_frame == '1d' and not (1 <= forecasting_number <= 30):
            return Response({
                'success': False,
                'error': 'Forecasting number must be between 1 and 30 for daily predictions'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Supported cryptocurrencies
        crypto_mapping = {
            'bitcoin': 'bitcoin',
            'ethereum': 'ethereum',
            'binance': 'binance',
            'solana': 'solana',
            'avalanche': 'avalanche'
        }
        if cryptocurrency not in crypto_mapping:
            return Response({
                'success': False,
                'error': f'Unsupported cryptocurrency: {cryptocurrency}. Supported: {list(crypto_mapping.keys())}'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Start Celery async prediction task
        from core.tasks import prediction_task
        task = prediction_task.delay(cryptocurrency, time_frame, forecasting_number, user_id)
        return Response({'success': True, 'task_id': task.id}, status=202)

class PredictionStatusAPIView(APIView):
    """Poll Celery task status and result by task_id"""
    permission_classes = [IsAuthenticated]
    def get(self, request, task_id):
        result = AsyncResult(task_id)
        task_result = result.result if result.successful() else None

        # Ensure result is always a dict with 'success'
        if not isinstance(task_result, dict) or 'success' not in task_result:
            task_result = {'success': False, 'error': 'Invalid or missing result from Celery task.'}

        response_data = {
            'success': True,
            'status': result.status,
            'result': task_result
        }
        logger.info(f"Task {task_id} status: {result.status}, result: {task_result}")
        return Response(response_data)

class PredictionHistoryAPIView(APIView):
    """Return paginated prediction history for the authenticated user"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        queryset = PredictionHistory.objects.filter(user=user).order_by('-id')
        paginator = PageNumberPagination()
        paginator.page_size = int(request.GET.get('page_size', 10))
        result_page = paginator.paginate_queryset(queryset, request)
        data = []
        for obj in result_page:
            data.append({
                'id': obj.id,
                'cryptocurrency': obj.cryptocurrency.symbol,  # Use symbol for frontend display
                'predicted_open': float(obj.predicted_open) if obj.predicted_open is not None else None,
                'predicted_high': float(obj.predicted_high) if obj.predicted_high is not None else None,
                'predicted_low': float(obj.predicted_low) if obj.predicted_low is not None else None,
                'predicted_close': float(obj.predicted_close) if obj.predicted_close is not None else None,
                'predicted_volume': float(obj.predicted_volume) if obj.predicted_volume is not None else None,
                'actual_open': float(obj.actual_open) if obj.actual_open is not None else None,
                'actual_high': float(obj.actual_high) if obj.actual_high is not None else None,
                'actual_low': float(obj.actual_low) if obj.actual_low is not None else None,
                'actual_close': float(obj.actual_close) if obj.actual_close is not None else None,
                'actual_volume': float(obj.actual_volume) if obj.actual_volume is not None else None,
                'price_accuracy': float(obj.price_accuracy) if obj.price_accuracy is not None else None,
                'volume_accuracy': float(obj.volume_accuracy) if obj.volume_accuracy is not None else None,
                'overall_accuracy': float(obj.overall_accuracy) if obj.overall_accuracy is not None else None,
                'accuracy_level': obj.accuracy_level,
                'confidence': float(obj.confidence_score) if obj.confidence_score is not None else None,
                'risk_level': obj.risk_level,
                'status': obj.status,
                'prediction_date': obj.prediction_date.isoformat() if obj.prediction_date else None,
                'verification_date': obj.verification_date.isoformat() if obj.verification_date else None,
            })
        return paginator.get_paginated_response(data)

class UpdateActualsAPIView(APIView):
    """Trigger Celery task to fetch actual prices and update predictions."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        import logging
        logger = logging.getLogger(__name__)
        logger.info('UpdateActualsAPIView POST called. Triggering update_actuals_task...')
        # Use delay for async execution
        async_result = update_actuals_task.delay()
        logger.info(f'update_actuals_task triggered with task_id: {async_result.id}')
        return Response({'success': True, 'task_id': async_result.id, 'message': 'Actuals update task triggered.'}, status=202)

class PreloadModelsAPIView(APIView):
    """Trigger model/scaler preloading and check status for prediction page."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Start Celery async preload task
        task = preload_models_task.delay()
        return Response({'success': True, 'task_id': task.id}, status=202)

    def get(self, request):
        # Optionally, check status of a preload task by task_id (pass as query param)
        task_id = request.GET.get('task_id')
        if not task_id:
            return Response({'success': False, 'error': 'task_id required'}, status=400)
        result = AsyncResult(task_id)
        preload_status = result.result if result.successful() else None
        response_data = {
            'success': True,
            'status': result.status,
            'preload_status': preload_status
        }
        return Response(response_data)
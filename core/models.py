from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
import json

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    total_predictions = models.IntegerField(default=0)
    successful_predictions = models.IntegerField(default=0)
    current_streak = models.IntegerField(default=0)
    join_date = models.DateTimeField(auto_now_add=True)
    is_verified = models.BooleanField(default=True)
    
    def __str__(self):
        return f"{self.user.username}'s Profile"
    
    @property
    def accuracy_rate(self):
        if self.total_predictions == 0:
            return 0
        return round((self.successful_predictions / self.total_predictions) * 100, 1)
    
    @property
    def full_name(self):
        return f"{self.user.first_name} {self.user.last_name}".strip() or self.user.username

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.create(user=instance)

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    try:
        instance.userprofile.save()
    except UserProfile.DoesNotExist:
        UserProfile.objects.create(user=instance)

class Cryptocurrency(models.Model):
    name = models.CharField(max_length=100)
    symbol = models.CharField(max_length=10)
    icon_class = models.CharField(max_length=50)
    current_price = models.DecimalField(max_digits=15, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} ({self.symbol})"

class Prediction(models.Model):
    TIMEFRAME_CHOICES = [
        ('hourly', 'Hourly'),
        ('daily', 'Daily'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    cryptocurrency = models.ForeignKey(Cryptocurrency, on_delete=models.CASCADE)
    predicted_price = models.DecimalField(max_digits=15, decimal_places=2)
    confidence_score = models.DecimalField(max_digits=5, decimal_places=2)
    time_frame = models.CharField(max_length=10, choices=TIMEFRAME_CHOICES)
    prediction_number = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.cryptocurrency.symbol} - {self.predicted_price}"

class PredictionHistory(models.Model):
    """Comprehensive model to store prediction history with detailed analytics"""
    
    STATUS_CHOICES = [
        ('pending', 'Pending Verification'),
        ('verified', 'Verified'),
        ('expired', 'Expired'),
    ]
    
    ACCURACY_LEVELS = [
        ('excellent', 'Excellent (>95%)'),
        ('good', 'Good (85-95%)'),
        ('fair', 'Fair (70-84%)'),
        ('poor', 'Poor (<70%)'),
    ]
    
    # Basic Information
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    cryptocurrency = models.ForeignKey(Cryptocurrency, on_delete=models.CASCADE)
    
    # Prediction Details
    predicted_open = models.DecimalField(max_digits=15, decimal_places=2)
    predicted_high = models.DecimalField(max_digits=15, decimal_places=2)
    predicted_low = models.DecimalField(max_digits=15, decimal_places=2)
    predicted_close = models.DecimalField(max_digits=15, decimal_places=2)
    predicted_volume = models.DecimalField(max_digits=20, decimal_places=2)
    
    # Actual Market Data (filled later)
    actual_open = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    actual_high = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    actual_low = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    actual_close = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    actual_volume = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    
    # Accuracy Metrics
    price_accuracy = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    volume_accuracy = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    overall_accuracy = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    accuracy_level = models.CharField(max_length=10, choices=ACCURACY_LEVELS, null=True, blank=True)
    
    # Confidence and Risk
    confidence_score = models.DecimalField(max_digits=5, decimal_places=2)
    risk_level = models.CharField(max_length=10, default='medium')
    
    # Time and Status
    time_frame = models.CharField(max_length=10)
    forecasting_period = models.IntegerField()  # Number of hours/days predicted
    prediction_date = models.DateTimeField(auto_now_add=True)
    target_date = models.DateTimeField()  # When prediction should be verified
    verification_date = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    
    # Additional Analytics
    market_trend = models.CharField(max_length=20, null=True, blank=True)  # bullish, bearish, neutral
    prediction_details = models.JSONField(default=dict, blank=True)  # Store full prediction array
    
    # Performance Metrics
    price_variance = models.DecimalField(max_digits=10, decimal_places=4, null=True, blank=True)
    percentage_error = models.DecimalField(max_digits=8, decimal_places=4, null=True, blank=True)
    
    class Meta:
        ordering = ['-prediction_date']
        verbose_name = 'Prediction History'
        verbose_name_plural = 'Prediction Histories'
    
    def __str__(self):
        return f"{self.user.username} - {self.cryptocurrency.symbol} - {self.prediction_date.strftime('%Y-%m-%d %H:%M')}"
    
    def calculate_accuracy(self):
        """Calculate accuracy when actual data is available"""
        if not self.actual_close or not self.predicted_close:
            return None
            
        # Calculate price accuracy (inverse of percentage error)
        price_error = abs(float(self.actual_close) - float(self.predicted_close)) / float(self.actual_close)
        self.price_accuracy = max(0, 100 - (price_error * 100))
        
        # Calculate volume accuracy if available
        if self.actual_volume and self.predicted_volume:
            volume_error = abs(float(self.actual_volume) - float(self.predicted_volume)) / float(self.actual_volume)
            self.volume_accuracy = max(0, 100 - (volume_error * 100))
        
        # Calculate overall accuracy (weighted average)
        if self.volume_accuracy:
            self.overall_accuracy = (self.price_accuracy * 0.7 + self.volume_accuracy * 0.3)
        else:
            self.overall_accuracy = self.price_accuracy
        
        # Set accuracy level
        if self.overall_accuracy >= 95:
            self.accuracy_level = 'excellent'
        elif self.overall_accuracy >= 85:
            self.accuracy_level = 'good'
        elif self.overall_accuracy >= 70:
            self.accuracy_level = 'fair'
        else:
            self.accuracy_level = 'poor'
        
        # Calculate additional metrics
        self.percentage_error = price_error * 100
        self.price_variance = abs(float(self.actual_close) - float(self.predicted_close))
        
        self.save()
        return self.overall_accuracy
    
    @property
    def is_verified(self):
        return self.status == 'verified'
    
    @property
    def is_pending(self):
        return self.status == 'pending'
    
    @property
    def days_since_prediction(self):
        return (timezone.now() - self.prediction_date).days
    
    @property
    def profit_loss_percentage(self):
        """Calculate potential profit/loss if following prediction"""
        if self.actual_close and self.predicted_open:
            return ((float(self.actual_close) - float(self.predicted_open)) / float(self.predicted_open)) * 100
        return None

class UserPreference(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    preferred_cryptocurrency = models.ForeignKey(Cryptocurrency, on_delete=models.SET_NULL, null=True)
    default_timeframe = models.CharField(max_length=10, default='daily')
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.user.username}'s preferences"

class HistoricalOHLCV(models.Model):
    cryptocurrency = models.ForeignKey(Cryptocurrency, on_delete=models.CASCADE)
    timeframe = models.CharField(max_length=10, choices=[('hourly', 'Hourly'), ('daily', 'Daily')])
    timestamp = models.DateTimeField()
    open = models.DecimalField(max_digits=15, decimal_places=2)
    high = models.DecimalField(max_digits=15, decimal_places=2)
    low = models.DecimalField(max_digits=15, decimal_places=2)
    close = models.DecimalField(max_digits=15, decimal_places=2)
    volume = models.DecimalField(max_digits=20, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('cryptocurrency', 'timeframe', 'timestamp')
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.cryptocurrency.symbol} {self.timeframe} {self.timestamp.strftime('%Y-%m-%d %H:%M')}"

from django.contrib import admin
from .models import UserProfile, Cryptocurrency, Prediction, UserPreference, PredictionHistory

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'total_predictions', 'accuracy_rate', 'current_streak', 'is_verified', 'join_date')
    list_filter = ('is_verified', 'join_date')
    search_fields = ('user__username', 'user__email', 'user__first_name', 'user__last_name')
    readonly_fields = ('join_date',)

@admin.register(Cryptocurrency)
class CryptocurrencyAdmin(admin.ModelAdmin):
    list_display = ['name', 'symbol', 'current_price', 'updated_at']
    list_filter = ['created_at', 'updated_at']
    search_fields = ['name', 'symbol']

@admin.register(Prediction)
class PredictionAdmin(admin.ModelAdmin):
    list_display = ['user', 'cryptocurrency', 'predicted_price', 'confidence_score', 'time_frame', 'created_at']
    list_filter = ['time_frame', 'created_at', 'cryptocurrency']
    search_fields = ['user__username', 'cryptocurrency__name', 'cryptocurrency__symbol']

@admin.register(PredictionHistory)
class PredictionHistoryAdmin(admin.ModelAdmin):
    list_display = [
        'user', 'cryptocurrency', 'predicted_close', 'actual_close', 
        'overall_accuracy', 'accuracy_level', 'confidence_score', 
        'status', 'prediction_date'
    ]
    list_filter = [
        'status', 'accuracy_level', 'time_frame', 'cryptocurrency', 
        'prediction_date', 'risk_level', 'market_trend'
    ]
    search_fields = ['user__username', 'cryptocurrency__name', 'cryptocurrency__symbol']
    readonly_fields = [
        'prediction_date', 'overall_accuracy', 'price_accuracy', 
        'volume_accuracy', 'price_variance', 'percentage_error',
        'days_since_prediction', 'profit_loss_percentage'
    ]
    fieldsets = (
        ('Basic Information', {
            'fields': ('user', 'cryptocurrency', 'status', 'confidence_score', 'risk_level')
        }),
        ('Prediction Data', {
            'fields': ('predicted_open', 'predicted_high', 'predicted_low', 'predicted_close', 'predicted_volume')
        }),
        ('Actual Market Data', {
            'fields': ('actual_open', 'actual_high', 'actual_low', 'actual_close', 'actual_volume'),
            'description': 'Fill these fields when actual market data becomes available'
        }),
        ('Accuracy Metrics', {
            'fields': ('price_accuracy', 'volume_accuracy', 'overall_accuracy', 'accuracy_level', 'price_variance', 'percentage_error'),
            'classes': ('collapse',)
        }),
        ('Time Information', {
            'fields': ('time_frame', 'forecasting_period', 'prediction_date', 'target_date', 'verification_date')
        }),
        ('Additional Analytics', {
            'fields': ('market_trend', 'prediction_details'),
            'classes': ('collapse',)
        })
    )
    
    actions = ['calculate_accuracy_for_selected', 'mark_as_verified']
    
    def calculate_accuracy_for_selected(self, request, queryset):
        """Admin action to calculate accuracy for selected predictions"""
        count = 0
        for prediction in queryset:
            if prediction.actual_close:
                prediction.calculate_accuracy()
                count += 1
        self.message_user(request, f'Accuracy calculated for {count} predictions.')
    calculate_accuracy_for_selected.short_description = "Calculate accuracy for selected predictions"
    
    def mark_as_verified(self, request, queryset):
        """Admin action to mark predictions as verified"""
        count = queryset.update(status='verified')
        self.message_user(request, f'{count} predictions marked as verified.')
    mark_as_verified.short_description = "Mark selected predictions as verified"

@admin.register(UserPreference)
class UserPreferenceAdmin(admin.ModelAdmin):
    list_display = ['user', 'preferred_cryptocurrency', 'default_timeframe', 'created_at']
    list_filter = ['default_timeframe', 'created_at']
    search_fields = ['user__username']

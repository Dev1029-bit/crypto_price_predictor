"""
Chart Generation Module for FutureCoin AI
Handles creation of various chart types for cryptocurrency predictions
"""
import matplotlib
matplotlib.use('Agg')  # Use non-GUI backend
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
from matplotlib.patches import Rectangle

# Optional seaborn import with fallback
try:
    import seaborn as sns
    SEABORN_AVAILABLE = True
except ImportError:
    SEABORN_AVAILABLE = False

import plotly.graph_objects as go
from plotly.subplots import make_subplots
import plotly.express as px
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import base64
import io
import json
import logging

logger = logging.getLogger(__name__)

class ChartGenerator:
    """Generate various types of charts for cryptocurrency predictions"""
    
    def __init__(self):
        # Set up matplotlib style
        plt.style.use('dark_background')
        
        # Set seaborn palette only if available
        if SEABORN_AVAILABLE:
            sns.set_palette("husl")
        
        # Color scheme
        self.colors = {
            'primary': '#3b82f6',
            'success': '#10b981', 
            'danger': '#ef4444',
            'warning': '#f59e0b',
            'info': '#06b6d4',
            'background': '#1f2937',
            'text': '#ffffff'
        }
    
    def generate_line_chart_base64(self, ohlcv_data, crypto_symbol, feature='close'):
        """
        Generate a line chart and return as base64 string for web display
        
        Args:
            ohlcv_data (list): List of OHLCV dictionaries
            crypto_symbol (str): Cryptocurrency symbol
            feature (str): Feature to plot (open, high, low, close, volume)
        
        Returns:
            str: Base64 encoded PNG image
        """
        try:
            # Create DataFrame
            df = pd.DataFrame(ohlcv_data)
            df['datetime'] = pd.to_datetime(df['timestamp'])
            
            # Create figure
            fig, ax = plt.subplots(figsize=(12, 6), facecolor=self.colors['background'])
            ax.set_facecolor(self.colors['background'])
            
            # Plot data
            feature_color = self.colors['success'] if feature == 'volume' else self.colors['primary']
            ax.plot(df['datetime'], df[feature], 
                   color=feature_color, linewidth=2.5, marker='o', markersize=4)
            
            # Styling
            ax.set_title(f'{crypto_symbol} {feature.title()} Prediction', 
                        color=self.colors['text'], fontsize=16, fontweight='bold')
            ax.set_xlabel('Date/Time', color=self.colors['text'])
            ax.set_ylabel(f'{feature.title()} (₹)', color=self.colors['text'])
            
            # Format axes
            ax.tick_params(colors=self.colors['text'])
            ax.grid(True, alpha=0.3, color='gray')
            
            # Format date axis
            ax.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m-%d'))
            ax.xaxis.set_major_locator(mdates.DayLocator(interval=1))
            plt.xticks(rotation=45)
            
            # Add value annotations for key points
            if len(df) > 0:
                max_idx = df[feature].idxmax()
                min_idx = df[feature].idxmin()
                
                ax.annotate(f'High: ₹{df.loc[max_idx, feature]:,.2f}',
                           xy=(df.loc[max_idx, 'datetime'], df.loc[max_idx, feature]),
                           xytext=(10, 10), textcoords='offset points',
                           color=self.colors['success'], fontweight='bold',
                           bbox=dict(boxstyle='round,pad=0.3', facecolor='black', alpha=0.7))
                
                ax.annotate(f'Low: ₹{df.loc[min_idx, feature]:,.2f}',
                           xy=(df.loc[min_idx, 'datetime'], df.loc[min_idx, feature]),
                           xytext=(10, -20), textcoords='offset points',
                           color=self.colors['danger'], fontweight='bold',
                           bbox=dict(boxstyle='round,pad=0.3', facecolor='black', alpha=0.7))
            
            plt.tight_layout()
            
            # Convert to base64
            buffer = io.BytesIO()
            plt.savefig(buffer, format='png', facecolor=self.colors['background'], 
                       bbox_inches='tight', dpi=150)
            buffer.seek(0)
            image_base64 = base64.b64encode(buffer.getvalue()).decode()
            plt.close()
            
            return image_base64
            
        except Exception as e:
            logger.error(f"Error generating line chart: {str(e)}")
            return None
    
    def generate_candlestick_chart_base64(self, ohlcv_data, crypto_symbol):
        """
        Generate a candlestick chart and return as base64 string
        
        Args:
            ohlcv_data (list): List of OHLCV dictionaries
            crypto_symbol (str): Cryptocurrency symbol
        
        Returns:
            str: Base64 encoded PNG image
        """
        try:
            # Create DataFrame
            df = pd.DataFrame(ohlcv_data)
            df['datetime'] = pd.to_datetime(df['timestamp'])
            
            # Create figure
            fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(12, 10), 
                                          facecolor=self.colors['background'],
                                          gridspec_kw={'height_ratios': [3, 1]})
            
            ax1.set_facecolor(self.colors['background'])
            ax2.set_facecolor(self.colors['background'])
            
            # Plot candlesticks
            for i, row in df.iterrows():
                color = self.colors['success'] if row['close'] >= row['open'] else self.colors['danger']
                
                # High-Low line
                ax1.plot([row['datetime'], row['datetime']], 
                        [row['low'], row['high']], color=color, linewidth=1)
                
                # Open-Close rectangle
                height = abs(row['close'] - row['open'])
                bottom = min(row['open'], row['close'])
                
                rect = Rectangle((mdates.date2num(row['datetime']) - 0.3, bottom),
                               0.6, height, facecolor=color, edgecolor=color)
                ax1.add_patch(rect)
            
            # Volume bars
            colors_vol = [self.colors['success'] if df.iloc[i]['close'] >= df.iloc[i]['open'] 
                         else self.colors['danger'] for i in range(len(df))]
            
            ax2.bar(df['datetime'], df['volume'], color=colors_vol, alpha=0.7)
            
            # Styling
            ax1.set_title(f'{crypto_symbol} OHLC Prediction (Candlestick)', 
                         color=self.colors['text'], fontsize=16, fontweight='bold')
            ax1.set_ylabel('Price (₹)', color=self.colors['text'])
            ax1.tick_params(colors=self.colors['text'])
            ax1.grid(True, alpha=0.3, color='gray')
            
            ax2.set_ylabel('Volume', color=self.colors['text'])
            ax2.set_xlabel('Date/Time', color=self.colors['text'])
            ax2.tick_params(colors=self.colors['text'])
            ax2.grid(True, alpha=0.3, color='gray')
            
            # Format date axis
            ax2.xaxis.set_major_formatter(mdates.DateFormatter('%Y-%m-%d'))
            ax2.xaxis.set_major_locator(mdates.DayLocator(interval=1))
            plt.setp(ax2.xaxis.get_majorticklabels(), rotation=45)
            
            plt.tight_layout()
            
            # Convert to base64
            buffer = io.BytesIO()
            plt.savefig(buffer, format='png', facecolor=self.colors['background'], 
                       bbox_inches='tight', dpi=150)
            buffer.seek(0)
            image_base64 = base64.b64encode(buffer.getvalue()).decode()
            plt.close()
            
            return image_base64
            
        except Exception as e:
            logger.error(f"Error generating candlestick chart: {str(e)}")
            return None
    
    def generate_plotly_chart_json(self, ohlcv_data, crypto_symbol, chart_type='line'):
        """
        Generate interactive Plotly chart and return as JSON for web display
        
        Args:
            ohlcv_data (list): List of OHLCV dictionaries
            crypto_symbol (str): Cryptocurrency symbol  
            chart_type (str): 'line' or 'candlestick'
        
        Returns:
            dict: Plotly figure as dictionary/JSON
        """
        try:
            # Create DataFrame
            df = pd.DataFrame(ohlcv_data)
            df['datetime'] = pd.to_datetime(df['timestamp'])
            
            if chart_type == 'candlestick':
                # Create candlestick chart with volume
                fig = make_subplots(
                    rows=2, cols=1,
                    shared_xaxes=True,
                    vertical_spacing=0.1,
                    subplot_titles=(f'{crypto_symbol} OHLC Prediction', 'Volume'),
                    row_width=[0.7, 0.3]
                )
                
                # Add candlestick
                fig.add_trace(
                    go.Candlestick(
                        x=df['datetime'],
                        open=df['open'],
                        high=df['high'],
                        low=df['low'],
                        close=df['close'],
                        name='OHLC',
                        increasing_line_color='#10b981',
                        decreasing_line_color='#ef4444'
                    ),
                    row=1, col=1
                )
                
                # Add volume
                colors = ['#10b981' if df.iloc[i]['close'] >= df.iloc[i]['open'] 
                         else '#ef4444' for i in range(len(df))]
                
                fig.add_trace(
                    go.Bar(
                        x=df['datetime'],
                        y=df['volume'],
                        name='Volume',
                        marker_color=colors,
                        opacity=0.7
                    ),
                    row=2, col=1
                )
                
            else:  # line chart
                fig = go.Figure()
                
                # Add multiple lines for OHLC
                fig.add_trace(go.Scatter(
                    x=df['datetime'], y=df['open'],
                    mode='lines+markers',
                    name='Open',
                    line=dict(color='#fbbf24', width=2)
                ))
                
                fig.add_trace(go.Scatter(
                    x=df['datetime'], y=df['high'],
                    mode='lines+markers',
                    name='High',
                    line=dict(color='#10b981', width=2)
                ))
                
                fig.add_trace(go.Scatter(
                    x=df['datetime'], y=df['low'],
                    mode='lines+markers',
                    name='Low',
                    line=dict(color='#ef4444', width=2)
                ))
                
                fig.add_trace(go.Scatter(
                    x=df['datetime'], y=df['close'],
                    mode='lines+markers',
                    name='Close',
                    line=dict(color='#3b82f6', width=3),
                    fill='tonexty'
                ))
            
            # Update layout
            fig.update_layout(
                title=f'{crypto_symbol} Price Prediction',
                template='plotly_dark',
                showlegend=True,
                height=500,
                margin=dict(l=0, r=0, t=40, b=0)
            )
            
            fig.update_yaxes(title_text="Price (₹)")
            fig.update_xaxes(title_text="Date/Time")
            
            return fig.to_dict()
            
        except Exception as e:
            logger.error(f"Error generating Plotly chart: {str(e)}")
            return None
    
    def generate_chart_data_for_frontend(self, ohlcv_data, crypto_symbol):
        """
        Generate chart data optimized for frontend JavaScript libraries
        
        Args:
            ohlcv_data (list): List of OHLCV dictionaries
            crypto_symbol (str): Cryptocurrency symbol
        
        Returns:
            dict: Chart data formatted for frontend consumption
        """
        try:
            chart_data = {
                'labels': [],
                'datasets': {
                    'open': [],
                    'high': [], 
                    'low': [],
                    'close': [],
                    'volume': []
                },
                'metadata': {
                    'crypto_symbol': crypto_symbol,
                    'total_points': len(ohlcv_data),
                    'date_range': {
                        'start': ohlcv_data[0]['date'] if ohlcv_data else None,
                        'end': ohlcv_data[-1]['date'] if ohlcv_data else None
                    }
                }
            }
            
            for item in ohlcv_data:
                chart_data['labels'].append(item['date'])
                chart_data['datasets']['open'].append(float(item['open']))
                chart_data['datasets']['high'].append(float(item['high']))
                chart_data['datasets']['low'].append(float(item['low']))
                chart_data['datasets']['close'].append(float(item['close']))
                chart_data['datasets']['volume'].append(float(item['volume']))
            
            return chart_data
            
        except Exception as e:
            logger.error(f"Error generating frontend chart data: {str(e)}")
            return None


# Global chart generator instance
chart_generator = ChartGenerator()

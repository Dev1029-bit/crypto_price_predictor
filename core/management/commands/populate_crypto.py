from django.core.management.base import BaseCommand
from core.models import Cryptocurrency
import random

class Command(BaseCommand):
    help = 'Populate the database with initial cryptocurrency data'

    def handle(self, *args, **options):
        # Check if cryptocurrencies already exist
        if Cryptocurrency.objects.exists():
            self.stdout.write(
                self.style.WARNING('Cryptocurrencies already exist in the database. Updating prices...')
            )
            # Update existing prices
            for crypto in Cryptocurrency.objects.all():
                crypto.current_price = self.generate_price(crypto.symbol)
                crypto.save()
        else:
            # Create initial cryptocurrency data
            cryptocurrencies = [
                {
                    'name': 'Bitcoin',
                    'symbol': 'BTC',
                    'icon_class': 'fab fa-bitcoin',
                    'current_price': 43250.00
                },
                {
                    'name': 'Ethereum',
                    'symbol': 'ETH',
                    'icon_class': 'fab fa-ethereum',
                    'current_price': 2680.00
                },
                {
                    'name': 'Binance Coin',
                    'symbol': 'BNB',
                    'icon_class': 'fas fa-coins',
                    'current_price': 315.80
                },
                {
                    'name': 'Solana',
                    'symbol': 'SOL',
                    'icon_class': 'fas fa-sun',
                    'current_price': 24.80
                },
                {
                    'name': 'Avalanche',
                    'symbol': 'AVAX',
                    'icon_class': 'fas fa-mountain',
                    'current_price': 28.45
                }
            ]

            for crypto_data in cryptocurrencies:
                crypto, created = Cryptocurrency.objects.get_or_create(
                    symbol=crypto_data['symbol'],
                    defaults=crypto_data
                )
                if created:
                    self.stdout.write(
                        self.style.SUCCESS(f'Created cryptocurrency: {crypto.name} ({crypto.symbol})')
                    )
                else:
                    self.stdout.write(
                        self.style.WARNING(f'Cryptocurrency already exists: {crypto.name} ({crypto.symbol})')
                    )

        self.stdout.write(
            self.style.SUCCESS('Successfully populated cryptocurrency data!')
        )

    def generate_price(self, symbol):
        """Generate realistic price based on symbol"""
        base_prices = {
            'BTC': 43250.00,
            'ETH': 2680.00,
            'BNB': 315.80,
            'SOL': 24.80,
            'AVAX': 28.45
        }
        base_price = base_prices.get(symbol, 100.00)
        # Add some random variation (-5% to +5%)
        variation = random.uniform(-0.05, 0.05)
        return round(base_price * (1 + variation), 2)

import requests
from django.conf import settings
import logging

logger = logging.getLogger(__name__)

ZARINPAL_REQUEST_URL = 'https://api.zarinpal.com/pg/v4/payment/request.json'
ZARINPAL_VERIFY_URL = 'https://api.zarinpal.com/pg/v4/payment/verify.json'
ZARINPAL_PAYMENT_URL = 'https://www.zarinpal.com/pg/StartPay/'

if settings.ZARINPAL_SANDBOX:
    ZARINPAL_REQUEST_URL = 'https://sandbox.zarinpal.com/pg/v4/payment/request.json'
    ZARINPAL_VERIFY_URL = 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json'
    ZARINPAL_PAYMENT_URL = 'https://sandbox.zarinpal.com/pg/StartPay/'


def initiate_zarinpal_payment(amount, description, mobile, callback_url):
    """
    Initiate ZarinPal payment
    Returns: (success: bool, authority: str, error: str)
    """
    merchant_id = settings.ZARINPAL_MERCHANT_ID
    
    if not merchant_id:
        logger.error("ZarinPal merchant ID not configured")
        return False, None, "Payment gateway not configured"
    
    data = {
        'merchant_id': merchant_id,
        # Prices and persisted order/payment amounts use toman. ZarinPal's
        # default v4 API unit is rial; convert only at the gateway boundary.
        'amount': int(amount) * 10,
        'description': description,
        'callback_url': callback_url,
        'metadata': {
            'mobile': mobile
        }
    }
    
    try:
        response = requests.post(ZARINPAL_REQUEST_URL, json=data, timeout=10)
        response_data = response.json()
        
        payment_data = response_data.get('data') or {}
        if isinstance(payment_data, dict) and payment_data.get('code') == 100:
            authority = payment_data['authority']
            return True, authority, None
        else:
            errors = response_data.get('errors') or {}
            if isinstance(errors, list):
                errors = errors[0] if errors and isinstance(errors[0], dict) else {}
            error_code = errors.get('code', 'Unknown')
            error_message = errors.get('message', 'Payment initiation failed')
            logger.error(f"ZarinPal error: {error_code} - {error_message}")
            return False, None, error_message
    
    except requests.RequestException as e:
        logger.error(f"ZarinPal request error: {str(e)}")
        return False, None, "Payment gateway connection error"


def verify_zarinpal_payment(amount, authority):
    """
    Verify ZarinPal payment
    Returns: (success: bool, ref_id: str, tracking_code: str, error: str)
    """
    merchant_id = settings.ZARINPAL_MERCHANT_ID
    
    data = {
        'merchant_id': merchant_id,
        'amount': int(amount) * 10,
        'authority': authority
    }
    
    try:
        response = requests.post(ZARINPAL_VERIFY_URL, json=data, timeout=10)
        response_data = response.json()
        
        payment_data = response_data.get('data') or {}
        if not isinstance(payment_data, dict):
            payment_data = {}
        if payment_data.get('code') in (100, 101):
            ref_id = payment_data.get('ref_id', '')
            card_pan = payment_data.get('card_pan', '')
            return True, str(ref_id), card_pan, None
        else:
            # Handle errors - can be dict or list
            errors = response_data.get('errors', {})
            if isinstance(errors, dict):
                error_code = errors.get('code', 'Unknown')
                error_message = errors.get('message', 'Payment verification failed')
            elif isinstance(errors, list) and len(errors) > 0:
                error_code = errors[0].get('code', 'Unknown') if isinstance(errors[0], dict) else 'Unknown'
                error_message = errors[0].get('message', 'Payment verification failed') if isinstance(errors[0], dict) else 'Payment verification failed'
            else:
                error_code = payment_data.get('code', 'Unknown')
                error_message = 'Payment verification failed'
            
            logger.error(f"ZarinPal verification error: {error_code} - {error_message}")
            return False, None, None, error_message
    
    except requests.RequestException as e:
        logger.error(f"ZarinPal verification error: {str(e)}")
        return False, None, None, "Payment gateway connection error"


def get_zarinpal_payment_url(authority):
    """Get ZarinPal payment URL"""
    return f"{ZARINPAL_PAYMENT_URL}{authority}"

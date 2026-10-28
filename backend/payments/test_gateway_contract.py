from unittest.mock import patch

from django.test import SimpleTestCase, override_settings

from .utils import initiate_zarinpal_payment, verify_zarinpal_payment


@override_settings(ZARINPAL_MERCHANT_ID='00000000-0000-4000-8000-000000000001')
class GatewayContractTests(SimpleTestCase):
    @patch('payments.utils.requests.post')
    def test_toman_order_amount_is_converted_to_rials_for_request_and_verify(self, post):
        post.return_value.json.return_value = {'data': {'code': 100, 'authority': 'AUTH'}}
        self.assertEqual(initiate_zarinpal_payment(1790000, 'Bag', '09121111111',
                                                  'https://example.test/payment/verify'), (True, 'AUTH', None))
        self.assertEqual(post.call_args.kwargs['json']['amount'], 17900000)
        post.return_value.json.return_value = {'data': {'code': 100, 'ref_id': 123}}
        self.assertEqual(verify_zarinpal_payment(1790000, 'AUTH'), (True, '123', '', None))
        self.assertEqual(post.call_args.kwargs['json']['amount'], 17900000)

    @patch('payments.utils.requests.post')
    def test_gateway_already_verified_response_can_recover_after_server_interruption(self, post):
        post.return_value.json.return_value = {'data': {'code': 101, 'ref_id': 321}}
        self.assertEqual(verify_zarinpal_payment(1790000, 'AUTH'), (True, '321', '', None))

    @patch('payments.utils.requests.post')
    def test_initiation_error_list_is_reported_without_crashing(self, post):
        post.return_value.json.return_value = {'data': [], 'errors': [{'code': -9, 'message': 'Invalid request'}]}
        self.assertEqual(initiate_zarinpal_payment(100, 'Bag', '09121111111',
                                                  'https://example.test/payment/verify'), (False, None, 'Invalid request'))

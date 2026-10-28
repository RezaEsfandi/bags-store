import test from 'node:test'
import assert from 'node:assert/strict'
import * as validation from '../src/lib/lila/validation.ts'
const { checkoutSchema, checkoutAttemptSchema, safePaymentUrl, paymentSucceeded, shippingCost } = validation
const valid = { name: 'لیلا احمدی', phone: '۰۹۱۲۱۲۳۴۵۶۷', province: 'تهران', city: 'تهران', address: 'خیابان نمونه، کوچه بهار، پلاک ۲۴', postal: '۱۲۳۴۵۶۷۸۹۰', notes: '', consent: true }
test('checkout normalizes Persian and Arabic digits and requires province and consent', () => {
 const result = checkoutSchema.parse(valid)
 assert.equal(result.phone, '09121234567'); assert.equal(result.postal, '1234567890')
 assert.equal(checkoutSchema.parse({ ...valid, phone: '٠٩١٢١٢٣٤٥٦٧' }).phone, result.phone)
 for (const invalid of [{ province: '' }, { consent: false }, { phone: '123' }, { postal: '123' }, { notes: 'x'.repeat(1001) }]) assert.equal(checkoutSchema.safeParse({ ...valid, ...invalid }).success, false)
})
test('gateway redirect allows only configured payment destinations', () => {
 const origin = 'http://localhost:3000'
 assert.equal(safePaymentUrl('/payment/demo?authority=demo-a', origin, true), origin + '/payment/demo?authority=demo-a')
 assert.equal(safePaymentUrl('https://www.zarinpal.com/pg/StartPay/abc', origin, false), 'https://www.zarinpal.com/pg/StartPay/abc')
 for (const url of ['javascript:alert(1)', '//evil.test/payment/demo', 'https://www.zarinpal.com.evil.test/pg/StartPay/a', 'https://www.zarinpal.com@evil.test/pg/StartPay/a', '/orders', 'https://www.zarinpal.com/elsewhere']) assert.equal(safePaymentUrl(url, origin, true), null)
 assert.equal(safePaymentUrl('/payment/demo?authority=a', origin, false), null)
 assert.equal(safePaymentUrl('https://www.zarinpal.com/pg/StartPay/abc', origin, undefined), null)
 assert.equal(safePaymentUrl('/payment/demo?authority=a', origin, undefined), null)
})
test('successful HTTP or gateway query is insufficient to mark payment paid', () => {
 for (const response of [{}, { success: false }, { success: 'true' }, { Status: 'OK' }, null]) assert.equal(paymentSucceeded(response), false)
 assert.equal(paymentSucceeded({ success: true, order_id: 42 }), true)
})
test('shipping becomes free exactly at the API threshold', () => {
 const method = { base_cost: '50000', free_shipping_threshold: '499000' }
 assert.equal(shippingCost(method, 498999), 50000); assert.equal(shippingCost(method, 499000), 0)
 assert.equal(shippingCost({ ...method, free_shipping_threshold: null }, 900000), 50000)
})
test('checkout recovery retains exact payload and order identity, rejecting corrupt sessions', () => {
 const attempt = { key: 'e75e192c-94f0-452e-8089-bab899c257c3', payload: { address_id: 2, shipping_method_id: 4, notes: 'تحویل عصر', coupon_code: 'LILA' }, orderId: 42 }
 assert.deepEqual(checkoutAttemptSchema.parse(attempt), attempt)
 for (const invalid of [{ ...attempt, key: 'bad' }, { ...attempt, orderId: -1 }, { ...attempt, payload: {} }]) assert.equal(checkoutAttemptSchema.safeParse(invalid).success, false)
})

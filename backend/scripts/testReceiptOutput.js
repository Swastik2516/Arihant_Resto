require('dotenv').config();
const { formatKotReceipt, formatBillReceipt } = require('../dist/utils/receiptFormatter');

const kot = {
  kotNumber: 'KOT-002', orderNumber: 'ORD-005', tableNumber: 1, orderType: 'DINE_IN',
  items: [
    { name: 'Butter Kulcha', variant: 'FULL', quantity: 6, instructions: '' },
    { name: 'Paneer Butter Masala', variant: 'FULL', quantity: 2, instructions: 'Less spicy' },
    { name: 'Very Long Item Name That Should Wrap Onto The Next Line Properly', variant: 'HALF', quantity: 10, instructions: '' },
  ]
};
console.log('=== KOT NEW ORDER ===');
console.log(formatKotReceipt(kot, false, 'Admin User'));
console.log('=== KOT CHANGED ===');
console.log(formatKotReceipt(kot, true));

const s = {
  restaurantName: 'HOTEL ARIHANT', tagline: 'PURE VEG FAMILY RESTAURANT',
  address: 'Railway Station Road, Opp. BPCL Pump, Raibag, Karnataka - 591317',
  phone1: '9986593284', gstStatus: 'UNREGISTERED',
  invoiceFooter: 'THANK YOU FOR VISITING!', paperWidthMm: 80,
};
const bill = {
  invoiceNumber: 'INV-0042', orderNumber: 'ORD-005', orderType: 'DINE_IN', tableNumber: 1,
  items: [
    { name: 'Butter Kulcha', variant: 'FULL', quantity: 1, totalPaise: 4500 },
    { name: 'Butter Naan', variant: 'FULL', quantity: 1, totalPaise: 4000 },
    { name: 'Paneer Butter Masala', variant: 'FULL', quantity: 2, totalPaise: 32000 },
    { name: 'Very Long Item Name That Wraps', variant: 'HALF', quantity: 3, totalPaise: 15000 },
  ],
  subtotalPaise: 55500, discountPaise: 500, parcelChargePaise: 0,
  cgstPaise: 1375, sgstPaise: 1375, igstPaise: 0, gstRatePercent: 5,
  roundOffPaise: -50, grandTotalPaise: 57700,
  paidPaise: 60000, balancePaise: 0,
  paymentMethod: 'CASH', paymentStatus: 'PAID',
};
console.log('=== BILL 4 ITEMS WITH GST ===');
console.log(formatBillReceipt(bill, s, false));

const partialBill = { ...bill, paidPaise: 30000, balancePaise: 27700, paymentStatus: 'PARTIAL' };
console.log('=== BILL PARTIAL PAYMENT ===');
console.log(formatBillReceipt(partialBill, s, false));

import { Router, Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { requireAuth, AuthRequest } from '../middleware/requireAuth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { Expense, ExpenseCategory } from '../models/Expense';
import { Bill } from '../models/Bill';
import { Order } from '../models/Order';
import { Payment } from '../models/Payment';
import { RestaurantTable } from '../models/RestaurantTable';
import { OnlineOrder } from '../models/OnlineOrder';
import { startOfTodayIST, endOfTodayIST, startOfMonthIST, parseISTDateRange } from '../utils/dates';
import { ok, paginated } from '../utils/response';

const router = Router();
router.use(requireAuth);

router.get('/dashboard', asyncHandler(async (_req: AuthRequest, res: Response) => {
  const todayStart = startOfTodayIST();
  const todayEnd = endOfTodayIST();
  const monthStart = startOfMonthIST();
  const billMatch: Record<string, unknown> = { createdAt: { $gte: todayStart, $lte: todayEnd }, status: { $in: ['FINAL','REFUNDED'] } };
  const [todayBills, monthBills, todayExpenses, orderCounts, tables, recentOrders, recentBills, onlineOrderCounts] = await Promise.all([
    Bill.find(billMatch).lean(),
    Bill.find({ createdAt: { $gte: monthStart }, status: { $in: ['FINAL','REFUNDED'] } }).lean(),
    Expense.aggregate([{ $match: { date: { $gte: todayStart, $lte: todayEnd }, isCancelled: false } }, { $group: { _id: null, total: { $sum: '$amountPaise' } } }]),
    Order.aggregate([
      { $match: { createdAt: { $gte: todayStart, $lte: todayEnd } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    RestaurantTable.find({ isActive: true }).lean(),
    Order.find({ createdAt: { $gte: todayStart, $lte: todayEnd } }).sort({ createdAt: -1 }).limit(8).lean(),
    Bill.find(billMatch).sort({ createdAt: -1 }).limit(8).lean(),
    OnlineOrder.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const sum = (items: Array<{ grandTotalPaise: number }>) => items.reduce((n, b) => n + b.grandTotalPaise, 0);
  const totalSales = sum(todayBills);
  const monthlyRevenue = sum(monthBills);
  const expensePaise = todayExpenses[0]?.total || 0;
  const paymentTotals = await Payment.aggregate([
    { $match: { createdAt: { $gte: todayStart, $lte: todayEnd }, status: 'CONFIRMED' } },
    { $group: { _id: '$method', total: { $sum: '$amountPaise' } } },
  ]);
  const counts: Record<string, number> = {};
  orderCounts.forEach((r: { _id: string; count: number }) => { counts[r._id] = r.count; });
  const paymentMap: Record<string, number> = {};
  paymentTotals.forEach((r: { _id: string; total: number }) => { paymentMap[r._id] = r.total; });
  const onlineMap: Record<string, number> = {};
  onlineOrderCounts.forEach((r: { _id: string; count: number }) => { onlineMap[r._id] = r.count; });
  ok(res, {
    todaySalesPaise: totalSales,
    todayOrders: todayBills.length,
    cashCollectionPaise: paymentMap.CASH || 0,
    upiCollectionPaise: paymentMap.UPI || 0,
    cardCollectionPaise: paymentMap.CARD || 0,
    pendingOrders: counts.PENDING + counts.CONFIRMED + counts.PREPARING + counts.READY + counts.SERVED || 0,
    completedOrders: counts.COMPLETED || 0,
    cancelledOrders: counts.CANCELLED || 0,
    occupiedTables: tables.filter(t => t.status === 'OCCUPIED').length,
    availableTables: tables.filter(t => t.status === 'AVAILABLE').length,
    monthlyRevenuePaise: monthlyRevenue,
    todayExpensesPaise: expensePaise,
    netOperatingBalancePaise: monthlyRevenue - expensePaise,
    recentOrders,
    recentBills,
    onlinePendingOrders: onlineMap.PENDING || 0,
    onlineActiveOrders: (onlineMap.ACCEPTED || 0) + (onlineMap.PREPARING || 0) + (onlineMap.READY || 0) + (onlineMap.OUT_FOR_DELIVERY || 0),
  });
}));

router.get('/expenses/categories', asyncHandler(async (_req: AuthRequest, res: Response) => {
  if (await ExpenseCategory.countDocuments({}) === 0) {
    await ExpenseCategory.insertMany([
      'Vegetables','Groceries','Milk and dairy','Cooking gas','Electricity','Water',
      'Staff salaries','Rent','Maintenance','Transportation','Other expenses',
    ].map(name => ({ name, isActive: true })));
  }
  ok(res, await ExpenseCategory.find({ isActive: true }).sort({ name: 1 }));
}));

router.post('/expenses/categories', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({ name: z.string().trim().min(1).max(100) }).parse(req.body);
  ok(res, await ExpenseCategory.create(data), 201);
}));

router.get('/expenses', asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter: Record<string, unknown> = {};
  if (req.query.categoryId) filter.categoryId = req.query.categoryId;
  if (req.query.search) filter.title = { $regex: String(req.query.search), $options: 'i' };
  const { start, end } = parseISTDateRange(
    typeof req.query.from === 'string' ? req.query.from : undefined,
    typeof req.query.to === 'string' ? req.query.to : undefined
  );
  if (start || end) filter.date = { ...(start ? { $gte: start } : {}), ...(end ? { $lte: end } : {}) };
  const [items, total] = await Promise.all([
    Expense.find(filter).populate('categoryId', 'name').sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    Expense.countDocuments(filter),
  ]);
  paginated(res, items, total, page, limit);
}));

router.post('/expenses', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    title: z.string().trim().min(1).max(160),
    categoryId: z.string(),
    amountPaise: z.number().int().positive(),
    date: z.string(),
    paymentMethod: z.enum(['CASH','UPI','CARD','OTHER']).default('CASH'),
    description: z.string().trim().max(1000).optional(),
    receiptRef: z.string().trim().max(200).optional(),
  }).parse(req.body);
  const expense = await Expense.create({ ...data, date: new Date(data.date), recordedBy: req.manager!.id });
  ok(res, expense, 201);
}));

router.put('/expenses/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({
    title: z.string().trim().min(1).max(160).optional(),
    categoryId: z.string().optional(),
    amountPaise: z.number().int().positive().optional(),
    date: z.string().optional(),
    paymentMethod: z.enum(['CASH','UPI','CARD','OTHER']).optional(),
    description: z.string().trim().max(1000).optional(),
    receiptRef: z.string().trim().max(200).optional(),
  }).parse(req.body);
  const update: Record<string, unknown> = { ...data };
  if (data.date) update.date = new Date(data.date);
  const expense = await Expense.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!expense) throw new AppError('Expense not found', 404);
  ok(res, expense);
}));

router.post('/expenses/:id/cancel', asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = z.object({ reason: z.string().trim().min(1).max(500) }).parse(req.body);
  const expense = await Expense.findByIdAndUpdate(req.params.id, {
    isCancelled: true, cancelReason: data.reason, cancelledBy: new mongoose.Types.ObjectId(req.manager!.id), cancelledAt: new Date(),
  }, { new: true });
  if (!expense) throw new AppError('Expense not found', 404);
  ok(res, expense);
}));

router.get('/reports', asyncHandler(async (req: AuthRequest, res: Response) => {
  const { start, end } = parseISTDateRange(
    typeof req.query.from === 'string' ? req.query.from : undefined,
    typeof req.query.to === 'string' ? req.query.to : undefined
  );
  const dateFilter = start && end ? { createdAt: { $gte: start, $lte: end } } : {};
  const [bills, expenses, refunds] = await Promise.all([
    Bill.find({ ...dateFilter, status: { $in: ['FINAL','REFUNDED'] } }).lean(),
    Expense.find({ ...dateFilter, isCancelled: false }).lean(),
    Bill.find({ ...dateFilter, status: 'REFUNDED' }).lean(),
  ]);
  const revenue = bills.reduce((n, b) => n + b.grandTotalPaise, 0);
  const discounts = bills.reduce((n, b) => n + b.discountPaise, 0);
  const expenseTotal = expenses.reduce((n, e) => n + e.amountPaise, 0);
  const refunded = refunds.reduce((n, b) => n + b.refundedPaise, 0);
  ok(res, {
    totalRevenuePaise: revenue,
    totalOrders: bills.length,
    averageOrderValuePaise: bills.length ? Math.round(revenue / bills.length) : 0,
    netSalesPaise: revenue - refunded,
    outstandingPaymentsPaise: bills.reduce((n, b) => n + b.balancePaise, 0),
    totalDiscountsPaise: discounts,
    refundsPaise: refunded,
    expensesPaise: expenseTotal,
    netOperatingBalancePaise: revenue - expenseTotal - refunded,
  });
}));

export default router;

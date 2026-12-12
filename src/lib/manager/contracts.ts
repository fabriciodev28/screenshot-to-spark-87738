import { z } from 'zod';

const amount = z.number().finite();
const id = z.string().min(1);
const payment = z.enum(['Pix', 'Dinheiro', 'Crédito', 'Débito', 'Transferência', 'Outros']);
export const saleSchema = z.object({ id, product: z.string(), value: amount, date: z.string(), payment, notes: z.string().default('') });
export const transactionSchema = z.object({ id, description: z.string(), value: amount, category: z.string(), type: z.enum(['income', 'expense']), date: z.string(), payment, notes: z.string().default('') });
export const filamentSchema = z.object({ id, name: z.string(), brand: z.string(), material: z.string(), color: z.string(), weight: amount, minimum: amount, cost: amount });
export const movementSchema = z.object({ id, filamentId: id, type: z.enum(['purchase', 'consume', 'adjust']), quantity: amount, date: z.string(), notes: z.string().default(''), cost: amount, previousWeight: amount, resultingWeight: amount });
export const settingsSchema = z.object({ name: z.string(), email: z.string(), phone: z.string(), city: z.string(), theme: z.enum(['dark', 'light']), alerts: z.boolean() });
export const summarySchema = z.object({ income: amount, expense: amount, result: amount, weight: amount, count: z.number().int().nonnegative(), sold: amount, average: amount, transactionCount: z.number().int().nonnegative() });
export const dashboardSchema = z.object({
  summary: summarySchema,
  previousSummary: summarySchema,
  filamentCount: z.number().int().nonnegative(),
  chartData: z.array(z.object({ month: z.string(), income: amount, expense: amount })),
  categories: z.array(z.object({ name: z.string(), value: amount })),
  recentSales: z.array(saleSchema),
  recentTransactions: z.array(transactionSchema),
  lowStock: z.array(filamentSchema),
});
export type Summary = z.infer<typeof summarySchema>;
export type DashboardData = z.infer<typeof dashboardSchema>;

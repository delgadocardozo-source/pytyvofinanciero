import { config } from 'dotenv';
config();

import '@/ai/flows/savings-verification-ocr.ts';
import '@/ai/flows/automated-budget-allocation.ts';
import '@/ai/flows/categorize-transaction.ts';
import '@/ai/flows/detect-ant-expenses.ts';

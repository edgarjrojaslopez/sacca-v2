import { z } from 'zod';

const beneficiarySchema = z.object({
  name: z.string().min(1),
  nationalId: z.string().optional().default(''),
  relationship: z.string().optional().default(''),
  percentage: z.number().min(0).max(100).optional(),
});

export const socioSchema = z.object({
  nationalId: z.string().trim().min(5, 'La cédula es requerida'),
  fullName: z.string().trim().min(3, 'El nombre es requerido'),
  email: z.string().trim().email('Correo inválido'),
  phone: z.string().trim().optional().nullable(),
  employeeCode: z.string().trim().optional().nullable(),
  employer: z.string().trim().optional().nullable(),
  jobTitle: z.string().trim().optional().nullable(),
  hireDate: z.string().optional().nullable(),
  membershipDate: z.string().optional().nullable(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'RETIRED', 'DECEASED']).optional(),
  bankAccount: z.string().trim().optional().nullable(),
  monthlySalaryVes: z.string().regex(/^\d+(\.\d{1,4})?$/, 'Salario inválido').optional(),
  beneficiaries: z.array(beneficiarySchema).optional(),
});


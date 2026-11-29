import { db } from '../../../config/database';
import {
  employees, departments, timeOffRequests, hrLeaveApplications,
} from '../../../db/schema';
import { eq, and, sql, gte, lte, count } from 'drizzle-orm';
import { logger } from '../../../utils/logger';
import { createEmployee, updateEmployee } from './employee.service';
import { createDepartment, updateDepartment } from './department.service';
import { createTimeOffRequest, updateTimeOffRequest, allocateLeave } from './time-off.service';
import { seedDefaultLeaveTypes } from './leave-config.service';
import { seedDefaultTemplate } from './onboarding.service';

const UNASSIGNED_DEPT_COLOR = '#94a3b8';

// ─── Dashboard ─────────────────────────────────────────────────────

export async function getDashboardData(userId: string, tenantId: string) {
  const allEmployees = await db
    .select()
    .from(employees)
    .where(and(eq(employees.tenantId, tenantId), eq(employees.isArchived, false)));

  const allDepartments = await db
    .select()
    .from(departments)
    .where(and(eq(departments.tenantId, tenantId), eq(departments.isArchived, false)));

  const allTimeOff = await db
    .select()
    .from(timeOffRequests)
    .where(and(eq(timeOffRequests.tenantId, tenantId), eq(timeOffRequests.isArchived, false)));

  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 86400000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Count by status
  const statusCounts: Record<string, number> = { active: 0, 'on-leave': 0, terminated: 0 };
  for (const emp of allEmployees) {
    if (emp.status in statusCounts) statusCounts[emp.status]++;
  }

  // Count by department
  const departmentCounts: { name: string; color: string; count: number }[] = [];
  for (const dept of allDepartments) {
    const count = allEmployees.filter((e) => e.departmentId === dept.id).length;
    departmentCounts.push({ name: dept.name, color: dept.color, count });
  }
  const noDeptCount = allEmployees.filter((e) => !e.departmentId).length;
  if (noDeptCount > 0) {
    departmentCounts.push({ name: 'Unassigned', color: UNASSIGNED_DEPT_COLOR, count: noDeptCount });
  }

  // Count by employment type
  const typeCounts: Record<string, number> = {};
  for (const emp of allEmployees) {
    const t = emp.employmentType || 'full-time';
    typeCounts[t] = (typeCounts[t] || 0) + 1;
  }

  // Upcoming birthdays (next 30 days)
  const upcomingBirthdays: { id: string; name: string; dateOfBirth: string; avatarUrl: string | null }[] = [];
  for (const emp of allEmployees) {
    if (!emp.dateOfBirth) continue;
    const dob = new Date(emp.dateOfBirth);
    const thisYearBday = new Date(currentYear, dob.getMonth(), dob.getDate());
    if (thisYearBday < now) thisYearBday.setFullYear(currentYear + 1);
    if (thisYearBday <= thirtyDaysFromNow) {
      upcomingBirthdays.push({ id: emp.id, name: emp.name, dateOfBirth: emp.dateOfBirth, avatarUrl: emp.avatarUrl });
    }
  }

  // Leave stats — pending count from the active hrLeaveApplications table (#54)
  const [pendingAgg] = await db
    .select({ count: count() })
    .from(hrLeaveApplications)
    .where(and(eq(hrLeaveApplications.tenantId, tenantId), eq(hrLeaveApplications.status, 'pending'), eq(hrLeaveApplications.isArchived, false)));
  const pendingRequests = Number(pendingAgg?.count ?? 0);
  let approvedDaysThisMonth = 0;
  for (const req of allTimeOff) {
    if (req.status !== 'approved') continue;
    const start = new Date(req.startDate);
    const end = new Date(req.endDate);
    if (start.getMonth() === currentMonth && start.getFullYear() === currentYear) {
      approvedDaysThisMonth += Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    }
  }

  // Recent hires (last 30 days)
  const recentHires = allEmployees
    .filter((e) => e.startDate && new Date(e.startDate) >= thirtyDaysAgo)
    .sort((a, b) => new Date(b.startDate!).getTime() - new Date(a.startDate!).getTime())
    .slice(0, 5)
    .map((e) => ({ id: e.id, name: e.name, startDate: e.startDate!, role: e.role, avatarUrl: e.avatarUrl }));

  // Tenure distribution
  const tenure = { '0-1yr': 0, '1-3yr': 0, '3-5yr': 0, '5yr+': 0 };
  for (const emp of allEmployees) {
    if (!emp.startDate) continue;
    const years = (now.getTime() - new Date(emp.startDate).getTime()) / (365.25 * 86400000);
    if (years < 1) tenure['0-1yr']++;
    else if (years < 3) tenure['1-3yr']++;
    else if (years < 5) tenure['3-5yr']++;
    else tenure['5yr+']++;
  }

  return {
    totalHeadcount: allEmployees.length,
    statusCounts,
    departmentCounts,
    typeCounts,
    upcomingBirthdays,
    pendingRequests,
    approvedDaysThisMonth,
    recentHires,
    tenure,
  };
}

// ─── Widget summary (lightweight) ──────────────────────────────────

export async function getWidgetData(userId: string, tenantId: string) {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  // Employee count (active, non-archived)
  const [empAgg] = await db
    .select({ count: sql<number>`COUNT(*)`.as('count') })
    .from(employees)
    .where(and(
      eq(employees.tenantId, tenantId),
      eq(employees.isArchived, false),
      eq(employees.status, 'active'),
    ));

  // Department count
  const [deptAgg] = await db
    .select({ count: sql<number>`COUNT(*)`.as('count') })
    .from(departments)
    .where(and(
      eq(departments.tenantId, tenantId),
      eq(departments.isArchived, false),
    ));

  // On leave today (approved leave applications where today falls within start-end)
  const [leaveAgg] = await db
    .select({ count: sql<number>`COUNT(*)`.as('count') })
    .from(hrLeaveApplications)
    .where(and(
      eq(hrLeaveApplications.tenantId, tenantId),
      eq(hrLeaveApplications.status, 'approved'),
      lte(hrLeaveApplications.startDate, today),
      gte(hrLeaveApplications.endDate, today),
    ));

  return {
    employeeCount: Number(empAgg?.count ?? 0),
    departmentCount: Number(deptAgg?.count ?? 0),
    onLeaveToday: Number(leaveAgg?.count ?? 0),
  };
}

// ─── Seed Sample Data ───────────────────────────────────────────────

export async function seedSampleData(userId: string, tenantId: string) {
  // Idempotency guard — skip if data already exists
  const existing = await db.select({ id: employees.id }).from(employees)
    .where(eq(employees.userId, userId)).limit(1);
  if (existing.length > 0) return { skipped: true };

  // ── Dates ────────────────────────────────────────────────────────
  const d = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().split('T')[0];
  const today = d(0);
  const threeMonthsAgo = d(-90);
  const sixMonthsAgo = d(-180);
  const nineMonthsAgo = d(-270);
  const oneYearAgo = d(-365);
  const eighteenMonthsAgo = d(-545);
  const twoYearsAgo = d(-730);
  const threeYearsAgo = d(-1095);
  const fourYearsAgo = d(-1460);
  const fiveYearsAgo = d(-1825);
  const nextWeek = d(7);
  const inTwoWeeks = d(14);
  const inThreeWeeks = d(21);
  const inFourWeeks = d(28);

  // ── Departments (4 for Kooblr) ──────────────────────────────────
  const cobblersDept = await createDepartment(userId, tenantId, {
    name: 'Master Cobblers & Resoling', color: '#8b5cf6', description: 'Vibram resoling, welt stitching, and heel reconstruction',
  });
  const sneakerDept = await createDepartment(userId, tenantId, {
    name: 'Sneaker Spa & Laundry', color: '#3b82f6', description: 'Deep shoe cleaning, suede revival, and midsole un-yellowing',
  });
  const leatherDept = await createDepartment(userId, tenantId, {
    name: 'Leather Care & Restoration', color: '#f59e0b', description: 'Bag, jacket & boot leather conditioning, coloring, and patina repair',
  });
  const opsDept = await createDepartment(userId, tenantId, {
    name: 'Store Operations & Billing', color: '#10b981', description: 'Front-desk order booking, billing, customer delivery, and dispatch',
  });

  // ── Employees (6) ────────────────────────────────────────────────
  // Cobblers (2)
  const vikram = await createEmployee(userId, tenantId, {
    name: 'Vikram Singh', email: 'vikram@kooblr.com', role: 'Head Master Cobbler',
    departmentId: cobblersDept.id, startDate: twoYearsAgo,
    jobTitle: 'Head Master Cobbler', employmentType: 'full-time',
    tags: ['master-cobbler', 'resoling', 'leather'],
  });
  const arjun = await createEmployee(userId, tenantId, {
    name: 'Arjun Sharma', email: 'arjun@kooblr.com', role: 'Sole & Welt Specialist',
    departmentId: cobblersDept.id, startDate: oneYearAgo,
    jobTitle: 'Sole & Welt Specialist', employmentType: 'full-time', managerId: vikram.id,
    tags: ['goodyear-welt', 'stitching'],
  });
  // Sneaker Laundry (2)
  const pooja = await createEmployee(userId, tenantId, {
    name: 'Pooja Verma', email: 'pooja@kooblr.com', role: 'Sneaker Spa Lead',
    departmentId: sneakerDept.id, startDate: eighteenMonthsAgo,
    jobTitle: 'Sneaker Spa Lead', employmentType: 'full-time',
    tags: ['sneakers', 'suede-care'],
  });
  const sameer = await createEmployee(userId, tenantId, {
    name: 'Sameer Khan', email: 'sameer@kooblr.com', role: 'Laundry & Un-yellowing Tech',
    departmentId: sneakerDept.id, startDate: sixMonthsAgo,
    jobTitle: 'Laundry & Un-yellowing Tech', employmentType: 'full-time', managerId: pooja.id,
    tags: ['deep-cleaning', 'oxidation'],
  });

  // Store Operations (2)
  const anita = await createEmployee(userId, tenantId, {
    name: 'Anita Roy', email: 'anita@kooblr.com', role: 'Store & Customer Ops Head',
    departmentId: opsDept.id, startDate: threeYearsAgo,
    jobTitle: 'Store & Customer Ops Head', employmentType: 'full-time',
    tags: ['store-manager', 'billing'],
  });
  const rohit = await createEmployee(userId, tenantId, {
    name: 'Rohit Joshi', email: 'rohit@kooblr.com', role: 'Front Desk & Dispatch Executive',
    departmentId: opsDept.id, startDate: nineMonthsAgo,
    jobTitle: 'Front Desk & Dispatch Executive', employmentType: 'full-time', managerId: anita.id,
    tags: ['customer-service', 'delivery'],
  });

  // ── Department heads ─────────────────────────────────────────────
  await updateDepartment(userId, tenantId, cobblersDept.id, { headEmployeeId: vikram.id });
  await updateDepartment(userId, tenantId, sneakerDept.id, { headEmployeeId: pooja.id });
  await updateDepartment(userId, tenantId, opsDept.id, { headEmployeeId: anita.id });

  // ── Time-off requests (2) ──────────────────────────────────────
  const t1 = await createTimeOffRequest(userId, tenantId, { employeeId: vikram.id, type: 'vacation', startDate: nextWeek, endDate: inTwoWeeks, notes: 'Family vacation' });
  await createTimeOffRequest(userId, tenantId, { employeeId: arjun.id, type: 'sick', startDate: today, endDate: today });
  await updateTimeOffRequest(userId, tenantId, t1.id, { status: 'approved', approverId: anita.id });

  // ── Leave balances ─────────────────────────────────────────────
  const currentYear = new Date().getFullYear();
  const allEmps = [vikram, arjun, pooja, sameer, anita, rohit];
  for (const emp of allEmps) {
    await allocateLeave(tenantId, emp.id, 'vacation', currentYear, 20);
    await allocateLeave(tenantId, emp.id, 'sick', currentYear, 10);
  }

  // ── Leave types + holiday calendar ──────────────────────────────
  await seedDefaultLeaveTypes(tenantId);
  await seedDefaultTemplate(tenantId);

  logger.info({ userId, tenantId }, 'Seeded HR sample data for Kooblr');
  return {
    departments: 4,
    employees: 6,
    timeOffRequests: 2,
    leaveBalances: 12,
  };
}

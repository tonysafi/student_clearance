import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { Role, ApprovalStatus } from '@prisma/client';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  private ok(data: unknown, message = 'OK') {
    return { success: true, message, data };
  }

  health() {
    return this.ok({ status: 'up', service: 'SCMS API' });
  }

  async authenticate(header?: string) {
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Bearer token required.');
    try {
      const payload = await this.jwt.verifyAsync(header.slice(7));
      const user = await this.prisma.user.findUnique({ where: { id: Number(payload.sub) } });
      if (!user) throw new UnauthorizedException('Invalid token.');
      const { password, ...safe } = user;
      return safe;
    } catch {
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }

  private requireRole(user: { role: Role }, roles: Role[]) {
    if (!roles.includes(user.role)) throw new ForbiddenException('Forbidden.');
  }

  async register(body: any) {
    const required = ['name', 'email', 'password', 'student_number', 'program', 'faculty', 'academic_year'];
    if (required.some((key) => !body[key])) throw new BadRequestException('Validation failed.');
    if (String(body.password).length < 8) throw new BadRequestException('Use at least 8 characters.');
    const existing = await this.prisma.user.findUnique({ where: { email: String(body.email).toLowerCase() } });
    if (existing) throw new BadRequestException('Email already registered.');
    const user = await this.prisma.user.create({
      data: {
        name: body.name,
        email: String(body.email).toLowerCase(),
        password: bcrypt.hashSync(body.password, 10),
        role: 'student',
        student: {
          create: {
            studentNumber: body.student_number,
            program: body.program,
            faculty: body.faculty,
            academicYear: body.academic_year,
          },
        },
      },
      include: { student: true },
    });
    const { password, ...safe } = user;
    return this.ok({ user: safe, token: this.jwt.sign({ sub: user.id, role: user.role }) }, 'Account created.');
  }

  async login(body: any) {
    const user = await this.prisma.user.findUnique({ where: { email: String(body.email ?? '').toLowerCase() } });
    if (!user || !bcrypt.compareSync(String(body.password ?? ''), user.password)) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    const { password, ...safe } = user;
    return this.ok({ user: safe, token: this.jwt.sign({ sub: user.id, role: user.role }) });
  }

  async me(header?: string) {
    const user = await this.authenticate(header);
    const student = user.role === 'student' ? await this.prisma.student.findUnique({ where: { userId: user.id } }) : undefined;
    return this.ok({ ...user, ...(student ? { student } : {}) });
  }

  async departments(header?: string) {
    await this.authenticate(header);
    return this.ok(await this.prisma.department.findMany({ orderBy: { name: 'asc' } }));
  }

  async createDepartment(header: string | undefined, body: any) {
    const user = await this.authenticate(header);
    this.requireRole(user, ['admin']);
    if (!body.name) throw new BadRequestException('Validation failed.');
    return this.ok(await this.prisma.department.create({ data: { name: body.name, description: body.description ?? null, isActive: body.is_active ?? true } }), 'Department created.');
  }

  async requests(header: string | undefined) {
    const user = await this.authenticate(header);
    if (user.role === 'student') {
      const student = await this.prisma.student.findUnique({ where: { userId: user.id } });
      return this.ok(await this.prisma.clearanceRequest.findMany({ where: { studentId: student?.id }, orderBy: { createdAt: 'desc' } }));
    }
    return this.ok(await this.prisma.clearanceRequest.findMany({ include: { student: { include: { user: true } } }, orderBy: { createdAt: 'desc' } }));
  }

  async createRequest(header: string | undefined, body: any) {
    const user = await this.authenticate(header);
    this.requireRole(user, ['student']);
    if (!body.clearance_period) throw new BadRequestException('Validation failed.');
    const student = await this.prisma.student.findUnique({ where: { userId: user.id } });
    if (!student) throw new NotFoundException('Student profile not found.');
    const number = `CLR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const request = await this.prisma.clearanceRequest.create({
      data: {
        studentId: student.id,
        requestNumber: number,
        clearancePeriod: body.clearance_period,
        submittedAt: new Date(),
      },
    });
    const departments = await this.prisma.department.findMany({ where: { isActive: true } });
    await this.prisma.approval.createMany({ data: departments.map((department) => ({ requestId: request.id, departmentId: department.id })) });
    return this.ok(request, 'Request submitted.');
  }

  async approvals(header: string | undefined) {
    const user = await this.authenticate(header);
    this.requireRole(user, ['officer', 'admin']);
    return this.ok(await this.prisma.approval.findMany({
      where: user.role === 'officer' ? { departmentId: user.departmentId ?? -1 } : undefined,
      include: { department: true, request: true },
    }));
  }

  async decideApproval(header: string | undefined, id: number, body: any) {
    const user = await this.authenticate(header);
    this.requireRole(user, ['officer', 'admin']);
    const approval = await this.prisma.approval.findUnique({ where: { id } });
    if (!approval) throw new NotFoundException('Approval not found.');
    if (user.role === 'officer' && approval.departmentId !== user.departmentId) throw new ForbiddenException('Forbidden.');
    if (!['approved', 'rejected'].includes(body.status)) throw new BadRequestException('Invalid approval status.');
    return this.ok(await this.prisma.approval.update({
      where: { id },
      data: { status: body.status as ApprovalStatus, remarks: body.remarks ?? null, officerId: user.id, reviewedAt: new Date() },
    }));
  }

  async users(header: string | undefined) {
    const user = await this.authenticate(header);
    this.requireRole(user, ['admin']);
    const users = await this.prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, departmentId: true } });
    return this.ok(users);
  }
}

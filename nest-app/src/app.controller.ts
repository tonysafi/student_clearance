import { Body, Controller, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('Student Clearance')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  health() { return this.appService.health(); }

  @Post('auth/register')
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['name', 'email', 'password', 'student_number', 'program', 'faculty', 'academic_year'],
      properties: {
        name: { type: 'string', example: 'Amina Student' },
        email: { type: 'string', format: 'email', example: 'amina@example.com' },
        password: { type: 'string', format: 'password', minLength: 8, example: 'ChangeMe123!' },
        student_number: { type: 'string', example: 'KC-2026-001' },
        program: { type: 'string', example: 'Information Technology' },
        faculty: { type: 'string', example: 'ICT' },
        academic_year: { type: 'string', example: 'Year 3' },
      },
    },
  })
  register(@Body() body: any) { return this.appService.register(body); }

  @Post('auth/login')
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email', example: 'amina@example.com' },
        password: { type: 'string', format: 'password', example: 'ChangeMe123!' },
      },
    },
  })
  login(@Body() body: any) { return this.appService.login(body); }

  @Get('me')
  @ApiBearerAuth()
  me(@Headers('authorization') authorization?: string) { return this.appService.me(authorization); }

  @Get('departments')
  @ApiBearerAuth()
  departments(@Headers('authorization') authorization?: string) { return this.appService.departments(authorization); }

  @Post('departments')
  @ApiBearerAuth()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', example: 'Library' },
        description: { type: 'string', example: 'Library materials' },
        is_active: { type: 'boolean', example: true },
      },
    },
  })
  createDepartment(@Headers('authorization') authorization: string | undefined, @Body() body: any) {
    return this.appService.createDepartment(authorization, body);
  }

  @Get('requests')
  @ApiBearerAuth()
  requests(@Headers('authorization') authorization?: string) { return this.appService.requests(authorization); }

  @Post('requests')
  @ApiBearerAuth()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['clearance_period'],
      properties: { clearance_period: { type: 'string', example: '2026' } },
    },
  })
  createRequest(@Headers('authorization') authorization: string | undefined, @Body() body: any) {
    return this.appService.createRequest(authorization, body);
  }

  @Get('approvals')
  @ApiBearerAuth()
  approvals(@Headers('authorization') authorization?: string) { return this.appService.approvals(authorization); }

  @Patch('approvals/:id')
  @ApiBearerAuth()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', enum: ['approved', 'rejected'], example: 'approved' },
        remarks: { type: 'string', example: 'No outstanding requirements.' },
      },
    },
  })
  decideApproval(@Headers('authorization') authorization: string | undefined, @Param('id') id: string, @Body() body: any) {
    return this.appService.decideApproval(authorization, Number(id), body);
  }

  @Get('users')
  @ApiBearerAuth()
  users(@Headers('authorization') authorization?: string) { return this.appService.users(authorization); }
}

import { Body, Controller, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  health() { return this.appService.health(); }

  @Post('auth/register')
  register(@Body() body: any) { return this.appService.register(body); }

  @Post('auth/login')
  login(@Body() body: any) { return this.appService.login(body); }

  @Get('me')
  me(@Headers('authorization') authorization?: string) { return this.appService.me(authorization); }

  @Get('departments')
  departments(@Headers('authorization') authorization?: string) { return this.appService.departments(authorization); }

  @Post('departments')
  createDepartment(@Headers('authorization') authorization: string | undefined, @Body() body: any) {
    return this.appService.createDepartment(authorization, body);
  }

  @Get('requests')
  requests(@Headers('authorization') authorization?: string) { return this.appService.requests(authorization); }

  @Post('requests')
  createRequest(@Headers('authorization') authorization: string | undefined, @Body() body: any) {
    return this.appService.createRequest(authorization, body);
  }

  @Get('approvals')
  approvals(@Headers('authorization') authorization?: string) { return this.appService.approvals(authorization); }

  @Patch('approvals/:id')
  decideApproval(@Headers('authorization') authorization: string | undefined, @Param('id') id: string, @Body() body: any) {
    return this.appService.decideApproval(authorization, Number(id), body);
  }

  @Get('users')
  users(@Headers('authorization') authorization?: string) { return this.appService.users(authorization); }
}

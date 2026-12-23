import 'reflect-metadata';
import { Body, Controller, Get, HttpException, Module, Post } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import rateLimit from 'express-rate-limit';

@Controller('api')
class Checks {
  @Get('health') health() { return { ok: true }; }

  @Post('check') async check(@Body() body: { value?: unknown }) {
    const value = body?.value;
    if (typeof value !== 'string' || value.trim().length < 4 || value.length > 2000) throw new HttpException('Enter a link or wallet address', 422);
    const res = await fetch(`${process.env.INTEL_URL ?? 'http://localhost:8000'}/check`, {
      method: 'POST', body: JSON.stringify({ value }), signal: AbortSignal.timeout(70000),
      headers: { 'content-type': 'application/json', 'x-internal-key': process.env.INTERNAL_KEY ?? '' },
    }).catch(() => null);
    if (!res?.ok) throw new HttpException('The check could not be completed', res?.status === 422 ? 422 : 502);
    return res.json();
  }
}
@Module({ controllers: [Checks] }) class App {}

async function start() {
  const app = await NestFactory.create<NestExpressApplication>(App);
  app.set('trust proxy', 1);
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' });
  app.use('/api/check', rateLimit({ windowMs: 60_000, limit: 10 }));
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
start();

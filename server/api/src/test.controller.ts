import { Controller, Get } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";

@Controller("test")
export class TestController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  getOk() {
    return { ok: true };
  }

  @Get("db")
  async getDbOk() {
    await this.dataSource.query("SELECT 1");
    return { ok: true };
  }
}

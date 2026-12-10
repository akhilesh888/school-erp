import { Test, TestingModule } from "@nestjs/testing";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";

describe("AppController", () => {
  let appController: AppController;
  let callCount: number;

  beforeEach(async () => {
    callCount = 0;

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: {
            checkDatabase: async () => {
              callCount++;

              return {
                status: "ok",
                database: "connected",
              };
            },
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe("checkHealth", () => {
    it("should return database health status", async () => {
      await expect(appController.checkHealth()).resolves.toEqual({
        status: "ok",
        database: "connected",
      });

      expect(callCount).toBe(1);
    });
  });
});

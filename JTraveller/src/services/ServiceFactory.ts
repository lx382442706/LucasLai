import { USE_MOCK } from './mock/MockConfig';
import { MockPOIService } from './mock/MockPOIService';
import { RealPOIService } from './real/RealPOIService';
import { MockAuthService } from './auth/MockAuthService';
import { RealAuthService } from './auth/RealAuthService';
import { AuthService } from './auth/AuthService';

export class ServiceFactory {
  private static poiService: MockPOIService | RealPOIService;
  private static authService: AuthService;

  static getPOIService() {
    if (!this.poiService) {
      this.poiService = USE_MOCK ? new MockPOIService() : new RealPOIService();
      console.log(`[ServiceFactory] POIService 模式: ${USE_MOCK ? 'MOCK' : 'REAL'}`);
    }
    return this.poiService;
  }

  static getAuthService(): AuthService {
    if (!this.authService) {
      this.authService = USE_MOCK ? new MockAuthService() : new RealAuthService();
      console.log(`[ServiceFactory] AuthService 模式: ${USE_MOCK ? 'MOCK' : 'REAL'}`);
    }
    return this.authService;
  }
}

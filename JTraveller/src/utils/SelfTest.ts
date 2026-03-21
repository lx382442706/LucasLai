import { POIDAO } from '../database/POIDAO';
import { isWatermelonDatabaseEnabled } from '../database';
import { ServiceFactory } from '../services/ServiceFactory';
import { USE_MOCK } from '../services/mock/MockConfig';

export async function runSelfTest() {
  console.log('--- 开始自我验证测试 ---');

  // 1. 测试 Mock 服务切换
  console.log(`[测试] 当前 Mock 模式: ${USE_MOCK}`);
  const poiService = ServiceFactory.getPOIService();
  
  // 测试格鲁吉亚数据
  const georgiaPois = await poiService.searchPOIs('第比利斯');
  console.log(`[测试] 第比利斯搜索结果数量: ${georgiaPois.length}`);
  if (georgiaPois.length > 0) {
    console.log(`[测试] 第一个格鲁吉亚景点: ${georgiaPois[0].name}`);
  }

  const batumiPois = await poiService.searchPOIs('巴统');
  console.log(`[测试] 巴统搜索结果数量: ${batumiPois.length}`);

  // 2. 测试本地数据库 CRUD
  if (!isWatermelonDatabaseEnabled) {
    console.log('[测试] 跳过数据库 CRUD（WatermelonDB 未启用，属正常：Expo Go 或原生未注册 Bridge）');
  } else {
    try {
      console.log('[测试] 开始数据库 CRUD 测试');

      const newPoi = await POIDAO.createPOI({
        name: '测试景点',
        city: '测试城市',
        category: 'attraction',
        lat: 0,
        lng: 0,
        images: [],
        dataSource: 'mock',
      });
      console.log(`[测试] 创建成功: ${newPoi.name}, ID: ${newPoi.id}`);

      const fetchedPoi = await POIDAO.getPOIById(newPoi.id);
      console.log(`[测试] 读取成功: ${fetchedPoi?.name}`);

      const updatedPoi = await POIDAO.updatePOI(newPoi.id, { name: '更新后的测试景点' });
      console.log(`[测试] 更新成功: ${updatedPoi.name}`);

      await POIDAO.deletePOI(newPoi.id);
      const deletedPoi = await POIDAO.getPOIById(newPoi.id);
      console.log(`[测试] 删除验证: ${deletedPoi === null ? '成功 (已删除)' : '失败'}`);

      console.log('[测试] 数据库 CRUD 测试完成');
    } catch (error) {
      console.error('[测试] 数据库测试出错:', error);
    }
  }

  console.log('--- 自我验证测试结束 ---');
}

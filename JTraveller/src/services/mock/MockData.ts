import { POI, User, Trip } from '../../types/DataContract';

const now = Date.now();

export const MockData = {
  pois: [
    // --- 中国城市 ---
    {
      id: 'poi_cn_1',
      name: '故宫博物院',
      city: '北京',
      category: 'attraction',
      lat: 39.9163,
      lng: 116.3972,
      rating: 4.9,
      avgPrice: 60,
      visitDuration: 240,
      description: '明清两代的皇家宫殿，世界上现存规模最大、保存最为完整的木质结构古建筑之一。',
      images: [{ url: 'https://example.com/gugong1.jpg', isPrimary: true, caption: '故宫午门' }],
      dataSource: 'mock',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'poi_cn_2',
      name: '全聚德烤鸭店',
      city: '北京',
      category: 'food',
      lat: 39.9055,
      lng: 116.4012,
      rating: 4.5,
      avgPrice: 200,
      visitDuration: 90,
      description: '中华老字号，以挂炉烤鸭闻名。',
      images: [{ url: 'https://example.com/quanjude.jpg', isPrimary: true }],
      dataSource: 'mock',
      createdAt: now,
      updatedAt: now,
    },
    // --- 格鲁吉亚 (Georgia) ---
    // 第比利斯 (Tbilisi)
    {
      id: 'poi_ge_1',
      name: '圣三一主教座堂 (Holy Trinity Cathedral)',
      city: '第比利斯',
      category: 'attraction',
      lat: 41.6975,
      lng: 44.8167,
      rating: 4.9,
      avgPrice: 0,
      visitDuration: 60,
      description: '格鲁吉亚最大的东正教教堂，第比利斯的标志性建筑。',
      images: [{ url: 'https://example.com/tbilisi_cathedral.jpg', isPrimary: true }],
      dataSource: 'mock',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'poi_ge_2',
      name: 'Shavi Lomi (黑狮餐厅)',
      city: '第比利斯',
      category: 'food',
      lat: 41.7089,
      lng: 44.8015,
      rating: 4.7,
      avgPrice: 50,
      visitDuration: 90,
      description: '著名的格鲁吉亚传统料理餐厅，环境极具艺术气息。',
      images: [{ url: 'https://example.com/shavi_lomi.jpg', isPrimary: true }],
      dataSource: 'mock',
      createdAt: now,
      updatedAt: now,
    },
    // 巴统 (Batumi)
    {
      id: 'poi_ge_3',
      name: 'Ali and Nino 雕像',
      city: '巴统',
      category: 'attraction',
      lat: 41.6556,
      lng: 41.6431,
      rating: 4.8,
      avgPrice: 0,
      visitDuration: 30,
      description: '会移动的钢制雕像，象征着跨越种族与宗教的爱情故事。',
      images: [{ url: 'https://example.com/ali_nino.jpg', isPrimary: true }],
      dataSource: 'mock',
      createdAt: now,
      updatedAt: now,
    },
    // 卡兹别克 (Kazbegi/Stepantsminda)
    {
      id: 'poi_ge_4',
      name: '格尔盖蒂圣三一教堂 (Gergeti Trinity Church)',
      city: '卡兹别克',
      category: 'attraction',
      lat: 42.6625,
      lng: 44.6203,
      rating: 5.0,
      avgPrice: 0,
      visitDuration: 120,
      description: '坐落在卡兹别克山脚下的孤独教堂，格鲁吉亚最壮丽的风景之一。',
      images: [{ url: 'https://example.com/gergeti.jpg', isPrimary: true }],
      dataSource: 'mock',
      createdAt: now,
      updatedAt: now,
    },
    // 库塔伊西 (Kutaisi)
    {
      id: 'poi_ge_5',
      name: '普罗米修斯溶洞 (Prometheus Cave)',
      city: '库塔伊西',
      category: 'attraction',
      lat: 42.3764,
      lng: 42.6008,
      rating: 4.7,
      avgPrice: 25,
      visitDuration: 90,
      description: '格鲁吉亚最大的溶洞，拥有壮观的钟乳石和石笋。',
      images: [{ url: 'https://example.com/prometheus_cave.jpg', isPrimary: true }],
      dataSource: 'mock',
      createdAt: now,
      updatedAt: now,
    }
  ] as POI[],

  users: [
    {
      id: 'user_1',
      nickname: '旅行达人',
      avatar: 'https://example.com/avatar1.jpg',
      email: 'traveler@example.com',
      createdAt: now,
    }
  ] as User[],

  trips: [
    {
      id: 'trip_1',
      userId: 'user_1',
      title: '格鲁吉亚高加索之行',
      destination: '格鲁吉亚',
      startDate: now + 86400000,
      endDate: now + 86400000 * 10,
      status: 'planning',
      createdAt: now,
      updatedAt: now,
    }
  ] as Trip[],

  getPOIs(city?: string, category?: 'attraction' | 'food' | 'accommodation'): POI[] {
    return this.pois.filter(p => 
      (!city || p.city === city) && 
      (!category || p.category === category)
    );
  },

  getPOIById(id: string): POI | undefined {
    return this.pois.find(p => p.id === id);
  },

  searchPOIs(keyword: string): POI[] {
    const lowerKeyword = keyword.toLowerCase();
    return this.pois.filter(p => 
      p.name.toLowerCase().includes(lowerKeyword) || 
      p.city.toLowerCase().includes(lowerKeyword)
    );
  }
};

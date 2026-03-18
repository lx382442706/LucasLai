# J-Traveller 架构设计文档

## 1. 文档概述

### 1.1 文档目的
本文档详细描述 J-Traveller 灵感旅行助手应用的整体架构设计，涵盖业务架构、数据架构、技术/系统架构、组件结构、界面与交互设计、错误处理、性能优化、基础设施架构和运维架构，为个人开发者提供完整的技术实现指引。

### 1.2 项目背景
J-Traveller 是一款面向年轻城市旅行爱好者的移动应用，通过智能化的卡片筛选、灵感导入和行程生成功能，帮助用户快速规划个性化的城市旅行。

### 1.3 架构原则
- **跨平台优先**：React Native 实现 iOS/Android 双端
- **低成本运行**：核心数据服务采用免费开源方案，仅短信验证码产生少量费用（约 ¥0.04-0.05/条）
- **本地优先**：数据本地存储为主，云端同步为辅（可选）
- **模块化设计**：功能模块高内聚、低耦合，易于单人维护
- **性能导向**：首屏 <3s，UI >55fps，行程生成 <30s
- **渐进增强**：核心功能离线可用，高级功能在线增强
- **安全可靠**：数据加密、隐私保护、故障重试

---

## 2. 业务架构

### 2.1 业务场景地图

```
┌─────────────────────────────────────────────────────────────────┐
│                     J-Traveller 业务架构                          │
└─────────────────────────────────────────────────────────────────┘

┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│  灵感发现阶段  │ -->  │  决策筛选阶段  │ -->  │  行程规划阶段  │
└──────────────┘      └──────────────┘      └──────────────┘
       │                     │                     │
       ├─ 社交平台导入         ├─ 城市筛选           ├─ 智能行程生成
       ├─ 内容解析(Spider)    ├─ POI卡片滑动        ├─ 地图可视化
       └─ 灵感收藏            ├─ 三向决策逻辑       ├─ 实时编辑调整
                             └─ 候选池管理         ├─ 动态重排
                                                  └─ 行程优化
           │
           v
┌──────────────┐      ┌──────────────┐      ┌──────────────┐
│  出行准备阶段  │ -->  │  行程执行阶段  │ -->  │  分享复用阶段  │
└──────────────┘      └──────────────┘      └──────────────┘
       │                     │                     │
       ├─ 航班搜索(外链)      ├─ 实时重排           ├─ 行程分享
       ├─ 签证信息(静态库)    ├─ 地点打卡           ├─ 他人克隆
       ├─ 汇率查询(免费API)   ├─ 当前位置定位       └─ 导出分享图
       └─ 预算管理           └─ 离线查看
```

### 2.2 核心业务流程

#### 2.2.1 灵感收集与筛选流程
1. **输入源**：小红书/Instagram/微博链接
2. **解析**：调用 Spider_XHS 等爬虫工具提取地点、图片、标签
3. **结构化**：POI 归类（景点/美食/住宿），通过 Overpass API 补全坐标
4. **初筛**：城市多选、标签过滤
5. **精筛**：卡片滑动决策（必去/排除/候选）

#### 2.2.2 智能行程生成流程
1. **输入收集**：出行天数、预算、旅行风格、必去清单
2. **数据准备**：POI 营业时间、地理位置、游玩时长、价格
3. **算法计算**：
   - 时间窗口匹配（营业时间）
   - 地理路径优化（贪心+2-opt）
   - 预算约束满足
   - 行李寄存逻辑（跨城市）
4. **结果生成**：按天分组、按时段排序、标注交通方式
5. **可视化呈现**：地图视图 + 列表视图同步

#### 2.2.3 行程调整与执行流程
1. **实时位置获取**（GPS）
2. **基于当前时间/位置重排**
3. **用户手动编辑**：拖拽、删除、新增
4. **动态重算**：保持逻辑一致性
5. **离线降级**：缓存行程可查看

### 2.3 业务规则

| 规则类别 | 规则描述 | 实现要求 |
|---------|---------|---------|
| 决策逻辑 | 右滑=必去，左滑=排除，上滑=候选 | 必去>候选>其他，排除不出现在行程中 |
| 行程约束 | 景点营业时间必须匹配 | 闭馆时段不安排，跨午夜自动分日 |
| 地理优化 | 同一时段尽量地理连续 | TSP算法优化，减少往返 |
| 预算控制 | 总费用不超过预算 | 优先满足必去，候选按性价比排序 |
| 行李逻辑 | 跨城市时安排寄存/提取 | 检测城市变化，插入寄存点 |
| 实时重排 | 基于当前位置重新规划未完成项 | 保留已完成，重排未完成 |

---

## 3. 数据架构

### 3.1 核心数据模型

#### 3.1.1 用户域（User Domain）

```typescript
interface User {
  id: string               // UUID
  phone: string            // AES-256 加密存储
  nickname: string
  avatar: string           // 本地文件路径或 URL
  preferences: UserPreferences
  createdAt: number        // Unix 时间戳
  updatedAt: number
}

interface UserPreferences {
  travelStyle: 'budget' | 'quality' | 'luxury'
  interests: string[]      // ['美食', '文化', '自然', '购物', '亲子']
  avgBudgetPerDay: number
  defaultCurrency: string  // 'CNY' | 'USD' | 'EUR' ...
  preferredLanguage: string
}
```

#### 3.1.2 POI 域（POI Domain）

```typescript
interface POI {
  id: string               // 本地 UUID，与外部来源解耦
  name: string
  nameEn?: string          // 英文名（用于 Nominatim 查询）
  category: POICategory
  subCategory?: string     // 如：'博物馆' | '主题公园' | '街市'
  city: string
  country: string
  location: {
    lat: number
    lng: number
  }
  address: string
  description?: string
  images: POIImage[]       // 来源可为 Wikimedia / Unsplash / 用户上传 等 见13.2
  openingHours: OpeningHours
  avgDurationMinutes: number
  avgPrice: number
  currency: string
  rating?: number
  tags: string[]
  osmId?: string           // OpenStreetMap 节点 ID（如 node/123456）
  osmType?: 'node' | 'way' | 'relation'
  dataSource: DataSource
  lastSyncAt: number
}

type POICategory = 'attraction' | 'food' | 'accommodation' | 'transport' | 'other'

interface POIImage {
  url: string
  source: 'wikimedia' | 'unsplash' | 'user' | 'scraped'
  license?: string         // 'CC BY-SA 4.0' 等
  attribution?: string     // 版权声明
  width?: number
  height?: number
}

interface OpeningHours {
  raw?: string             // OSM 原始格式 "Mo-Fr 09:00-18:00"
  periods: OpenPeriod[]    // 解析后的结构化数据
  isAlwaysOpen?: boolean   // 24小时营业
  isClosed?: boolean       // 永久关闭
}

interface OpenPeriod {
  dayOfWeek: number[]      // 0=周日, 1=周一 ...
  open: string             // "09:00"
  close: string            // "18:00"
}

type DataSource = 'osm' | 'wikimedia' | 'xhs_spider' | 'manual' | 'booking_spider'
```

#### 3.1.3 灵感域（Inspiration Domain）

```typescript
interface InspirationImport {
  id: string
  userId: string
  sourceUrl: string
  platform: 'xiaohongshu' | 'instagram' | 'weibo' | 'manual'
  status: 'pending' | 'parsing' | 'success' | 'failed'
  parsedAt?: number
  errorMessage?: string
  poiIds: string[]         // 解析出的 POI ID 列表
  rawContent?: string      // 原始解析内容（调试用）
  createdAt: number
}
```

#### 3.1.4 决策域（Decision Domain）

```typescript
interface UserPOIDecision {
  userId: string
  poiId: string
  action: 'must_go' | 'candidate' | 'excluded'
  decidedAt: number
  sessionId?: string       // 本次筛选会话 ID
}

interface FilterSession {
  id: string
  userId: string
  selectedCities: string[]
  selectedTags: string[]
  selectedCategories: POICategory[]
  startedAt: number
  completedAt?: number
}
```

#### 3.1.5 行程域（Itinerary Domain）

```typescript
interface Trip {
  id: string
  userId: string
  title: string
  coverImage?: string
  cities: string[]
  startDate: string        // ISO 日期 "2026-04-01"
  endDate: string
  totalBudget: number
  currency: string
  status: TripStatus
  travelStyle: string
  generationParams?: GenerationParams
  generatedAt?: number
  lastEditedAt: number
  sharedAt?: number
  shareToken?: string      // 分享链接 token
  clonedFrom?: string      // 克隆来源行程 ID
  version: number          // 乐观锁，防并发编辑冲突
}

type TripStatus = 'draft' | 'confirmed' | 'active' | 'completed' | 'archived'

interface GenerationParams {
  mustGoPoiIds: string[]
  candidatePoiIds: string[]
  totalDays: number
  budget: number
  travelStyle: string
  startCity: string
}

interface DailyPlan {
  id: string
  tripId: string
  day: number
  date: string
  city: string
  items: ItineraryItem[]
  totalEstimatedCost: number
  totalDurationMinutes: number
}

interface ItineraryItem {
  id: string
  dailyPlanId: string
  poiId?: string           // 交通/行李寄存条目可无 POI
  sequence: number
  startTime: string        // "09:00"
  endTime: string          // "11:00"
  type: ItemType
  transportMode?: TransportMode
  transportDurationMinutes?: number
  transportDistanceKm?: number
  estimatedCost?: number
  notes?: string
  isCompleted: boolean
  completedAt?: number
}

type ItemType = 'visit' | 'meal' | 'transport' | 'accommodation' | 'luggage_storage'
type TransportMode = 'walk' | 'bus' | 'subway' | 'taxi' | 'flight' | 'train'
```

#### 3.1.6 外部缓存域（Cache Domain）

```typescript
interface ExchangeRate {
  baseCurrency: string
  rates: Record<string, number>  // { USD: 0.138, EUR: 0.127, ... }
  updatedAt: number
  expiresAt: number        // 24小时后过期
}

interface VisaRecord {
  id: string
  destinationCountry: string
  passportNationality: string  // 'CN' (中国护照)
  visaType: 'visa_free' | 'visa_on_arrival' | 'e_visa' | 'visa_required'
  maxStayDays?: number
  notes: string
  referenceUrl?: string
  updatedAt: number
  dataVersion: string
}

interface OSMCache {
  queryHash: string        // 查询的 MD5 哈希
  result: string           // JSON 字符串
  createdAt: number
  expiresAt: number        // 7天过期
}
```

### 3.2 数据流图

```
┌──────────────────────────────────────────────────────────────┐
│                        用户操作层                              │
│  (卡片滑动 / 行程编辑 / 灵感导入 / 地图交互)                    │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          v
┌──────────────────────────────────────────────────────────────┐
│                  业务逻辑层（内存 + Zustand）                   │
│  userStore / tripStore / filterStore / inspirationStore       │
└─────────────────────────┬────────────────────────────────────┘
                          │
             ┌────────────┴────────────┐
             v                         v
┌────────────────────┐      ┌──────────────────────┐
│  SQLite 本地数据库  │      │   文件缓存（磁盘）      │
│  (WatermelonDB)    │      │   - 图片缓存           │
│                    │      │   - OSM地图瓦片        │
│  - 全量业务数据     │      │   - 已导入图片         │
│  - 外部数据缓存     │      └──────────────────────┘
└────────────────────┘
             │
             v
┌──────────────────────────────────────────────────────────────────────────┐
│                          外部免费数据源（含备选）                           │
│                                                                           │
│  ── 地图/地理 ──────────────────────────────────────────────────────────  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────────┐   │
│  │ OSM Tiles    │  │  Nominatim   │  │           OSRM               │   │
│  │ (地图瓦片)   │  │  (地理编码)  │  │  (步行/驾车路线+时间)         │   │
│  │ 主: tile.osm │  │ 1 req/s 限制 │  │ router.project-osrm.org      │   │
│  └──────────────┘  └──────────────┘  └──────────────────────────────┘   │
│                                                                           │
│  ── POI 数据 ───────────────────────────────────────────────────────────  │
│  ┌─────────────────────┐  ┌───────────────────────────────────────────┐  │
│  │  Overpass API (主)  │  │  Wikipedia API (描述)                      │  │
│  │  景点/美食/住宿 POI  │  │  WikiData API (结构化分类)                 │  │
│  │  间隔≥1s，备: kumi  │  └───────────────────────────────────────────┘  │
│  └─────────────────────┘                                                  │
│                                                                           │
│  ── 图片来源（优先级从高到低）────────────────────────────────────────────  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐   │
│  │ Pexels API   │  │  Flickr API  │  │  Wikimedia   │  │  Unsplash  │   │
│  │ ★ 最佳选择   │  │  3600 req/hr │  │  Commons     │  │ 50 req/hr  │   │
│  │ 无限制，免费  │  │  需注册 Key  │  │  CC授权图片  │  │  需注册Key  │   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └────────────┘   │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  Google Images Scraper (Apify, 备选·离线预构建)                     │  │
│  │  apify.com/crawlerbros/google-images-scraper  ← 景点/美食图片补充   │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ── 住宿数据（离线预构建）───────────────────────────────────────────────  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐   │
│  │HotelSpider   │  │hotel_Crawling│  │  pyairbnb    │  │ Airbnb     │   │
│  │(携程/Agoda)  │  │(Booking.com) │  │ github:      │  │ Scraper    │   │
│  │国内酒店数据  │  │国际酒店图片  │  │johnbalvin/   │  │ (Apify,    │   │
│  └──────────────┘  └──────────────┘  │pyairbnb      │  │ 备选)      │   │
│                                       └──────────────┘  └────────────┘   │
│                                                                           │
│  ── 其他 ───────────────────────────────────────────────────────────────  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────────┐   │
│  │  Frankfurter │  │  内置签证    │  │  航班外链跳转                 │   │
│  │  (汇率API)   │  │  静态数据    │  │  (携程/去哪儿/飞猪/天巡)      │   │
│  │  无限制无Key  │  │  版本内嵌    │  └──────────────────────────────┘   │
│  └──────────────┘  └──────────────┘                                      │
│                                                                           │
│  ── 社交平台导入 ────────────────────────────────────────────────────────  │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  Spider_XHS (cv-cat/Spider_XHS)  ← 小红书笔记内容/图片/地点标签    │  │
│  │  需要用户提供 Cookie（App 内提供获取教程）                           │  │
│  └────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

### 3.3 POI 数据来源规划

#### 3.3.1 景点数据（Attractions）

| 来源 | 接口 | 数据内容 | 限制 | 优先级 |
|------|------|---------|------|--------|
| OpenStreetMap Overpass API | `https://overpass-api.de/api/interpreter` | 名称、坐标、营业时间、标签 | 公共实例间隔≥1s | ★ 主数据源 |
| Overpass 备用实例 | `https://overpass.kumi.systems/api/interpreter` | 同上 | 同上 | 主实例故障时切换 |
| Wikipedia REST API | `https://zh.wikipedia.org/api/rest_v1/page/summary/{name}` | 中文景点描述 | 无限制 | 景点描述文字 |
| WikiData API | `https://www.wikidata.org/w/api.php` | 结构化分类、多语言名称 | 无限制 | 分类标签补充 |

**Overpass 景点查询示例：**
```
[out:json][timeout:30];
(
  node["tourism"~"attraction|museum|artwork|viewpoint|zoo|theme_park"]({{bbox}});
  way["tourism"~"attraction|museum|artwork|viewpoint|zoo|theme_park"]({{bbox}});
);
out center tags;
```

#### 3.3.2 美食数据（Food）

| 来源 | 接口/标签 | 数据内容 | 优先级 |
|------|---------|---------|--------|
| OpenStreetMap Overpass API | `amenity=restaurant/cafe/fast_food/bar/food_court` | 餐厅名称、位置、营业时间、菜系标签 | ★ 主数据源 |
| Overpass `cuisine` 标签 | `node["amenity"="restaurant"]["cuisine"]` | 菜系类型（chinese/japanese/italian等） | 菜系精细筛选 |

**Overpass 美食查询示例：**
```
[out:json][timeout:30];
(
  node["amenity"~"restaurant|cafe|fast_food|bar|food_court"]["name"]({{bbox}});
);
out center tags;
```

#### 3.3.3 住宿数据（Accommodation）

| 来源 | 方式 | 数据内容 | 优先级 | 说明 |
|------|------|---------|--------|------|
| OpenStreetMap Overpass API | `tourism=hotel/hostel/guest_house/motel` | 酒店名称、位置、星级 | ★ 基础点位 | 实时查询 |
| HotelSpider（[zhaopeng0103/HotelSpider](https://github.com/zhaopeng0103/HotelSpider)） | Python 爬虫预处理 | 携程/Agoda 酒店详情、图片、评分、价格区间 | ★ 国内酒店主力 | 离线预构建 |
| hotel_Crawling（[A-BigTree/hotel_Crawling](https://github.com/A-BigTree/hotel_Crawling)） | Python 爬虫预处理 | Booking.com 酒店图片、描述、设施 | 国际酒店图片补充 | 离线预构建 |
| pyairbnb（[johnbalvin/pyairbnb](https://github.com/johnbalvin/pyairbnb)） | Python 爬虫预处理 | Airbnb 民宿/短租房数据、图片、价格 | 民宿/特色住宿 | 离线预构建 |
| Free Airbnb Scraper（[Apify](https://apify.com/curious_coder/airbnb-scraper)） | Apify 云端爬虫（备选） | 同上，可按城市批量抓取 | pyairbnb 备选 | 无需本地 Python 环境 |

> **说明**：所有住宿爬虫均**仅作离线 POI 数据库预构建**，不在 App 运行时实时爬取。预先构建热门城市酒店/民宿基础信息到内置数据包，用户选择住宿时实时跳转对应 OTA 平台完成预订。

#### 3.3.4 图片获取来源规划（优先级排序）

| 图片来源 | License | API 地址 | 限制 | 优先级 | 使用说明 |
|---------|---------|---------|------|--------|---------|
| **Pexels API** | Pexels License（可商用） | `https://api.pexels.com/v1/search` | 无速率限制，需免费注册 Key | ★★★ 最优 | 注册即可，图片质量高，旅游类图片丰富 |
| **Flickr API** | 各图片独立协议（多为 CC） | `https://www.flickr.com/services/rest/` | 3600 req/hr，需免费注册 Key | ★★★ 次优 | 世界各地地标图片极丰富，需检查每张图片 License |
| **Wikimedia Commons** | CC BY-SA / CC BY 等 | `https://commons.wikimedia.org/w/api.php` | 无限制，无需 Key | ★★ 良好 | 知名景点覆盖好，需标注 Attribution |
| **Unsplash** | Unsplash License（可商用） | `https://api.unsplash.com/` | 免费 50 req/hr | ★★ 良好 | 高质量，必须显示摄影师姓名 |
| Google Images Scraper（[Apify](https://apify.com/crawlerbros/google-images-scraper)） | 图片版权各异，仅用于离线预构建参考 | Apify 云端 | 按使用量计费（有免费额度） | 备选·离线预构建 | 仅用于构建离线数据包，不在 App 内展示原图 |

#### 3.3.5 图片 License 合规策略

| 图片来源 | App 内展示要求 | 实现方式 |
|---------|-------------|---------|
| Pexels | 显示摄影师姓名（可选标注"via Pexels"） | `photo.photographer` 字段显示在图片角落 |
| Flickr | 显示作者名 + License 类型 | `owner.realname` + `license` 字段，底部小字 |
| Wikimedia Commons | 必须显示作者 + License（CC要求） | `extmetadata.Artist` + `License` 字段，点击可查看详情 |
| Unsplash | 必须链接回 Unsplash + 显示摄影师 | `user.name` + `links.html` 标注 |
| 爬虫获取（住宿图片） | 不展示原图，仅展示外链 | 存储图片 URL，点击跳转 OTA 平台 |

### 3.4 数据存储策略

| 数据类型 | 存储位置 | 缓存策略 | 更新策略 |
|---------|---------|---------|---------|
| 用户资料 | SQLite | 永久存储 | 用户主动修改 |
| POI 基础数据 | SQLite | 永久，7天后台刷新 | Overpass API 增量更新 |
| 灵感导入记录 | SQLite | 90天未使用后清理 | 用户操作时更新 |
| 决策记录 | SQLite | 永久存储 | 用户滑卡时实时写入 |
| 行程数据 | SQLite | 永久存储 | 用户编辑时实时写入 |
| OSM Overpass 缓存 | SQLite + 磁盘 | 7天过期 | 首次查询存入，过期重查 |
| 地图瓦片 | 磁盘 LRU | 50MB 上限，LRU 淘汰 | 按需加载 |
| 汇率数据 | SQLite | 24小时过期 | Frankfurter API 定时更新 |
| 签证数据 | 内置 JSON + SQLite | App 版本更新 | 随版本发布更新 |
| 爬取的住宿图片 | 磁盘缓存 | 30天 LRU | 首次访问时缓存 |

---

## 4. 技术/系统架构

### 4.1 整体系统架构图

```
┌───────────────────────────────────────────────────────────────────────┐
│                           移动客户端（React Native）                    │
│                                                                        │
│  ┌─────────────────────────────────────────────────────────────────┐  │
│  │                        UI 展示层                                  │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────────┐  │  │
│  │  │ 屏幕组件  │  │ 通用组件  │  │  主题系统  │  │  动画/手势系统  │  │  │
│  │  │(Screens) │  │(UI Kit)  │  │ (Theme)  │  │  (Reanimated)  │  │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └────────────────┘  │  │
│  └──────────────────────────────────┬──────────────────────────────┘  │
│                                     │                                  │
│  ┌──────────────────────────────────▼──────────────────────────────┐  │
│  │                      状态管理层 (Zustand)                         │  │
│  │  userStore  │  filterStore  │  tripStore  │  inspirationStore    │  │
│  └──────────────────────────────────┬──────────────────────────────┘  │
│                                     │                                  │
│  ┌──────────────────────────────────▼──────────────────────────────┐  │
│  │                        业务服务层                                  │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │  │
│  │  │灵感解析   │ │决策引擎  │ │行程生成  │ │地图/路线服务      │   │  │
│  │  │Service   │ │Service   │ │Algorithm │ │Service            │   │  │
│  │  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │  │
│  └──────────────────────────────────┬──────────────────────────────┘  │
│                                     │                                  │
│  ┌──────────────────────────────────▼──────────────────────────────┐  │
│  │                        数据访问层 (DAO)                            │  │
│  │  UserDAO │ POIDAO │ TripDAO │ DecisionDAO │ CacheDAO             │  │
│  └──────────┬────────────────────────────────┬──────────────────────┘  │
│             │                                │                          │
│  ┌──────────▼──────────┐         ┌───────────▼──────────────────────┐  │
│  │   SQLite 本地数据库   │         │  文件系统缓存（RNFS）              │  │
│  │    (WatermelonDB)    │         │  图片 / 地图瓦片 / 导出文件       │  │
│  └─────────────────────┘         └──────────────────────────────────┘  │
└──────────────────────────────┬────────────────────────────────────────┘
                               │ HTTP / HTTPS
                               v
┌──────────────────────────────────────────────────────────────────────┐
│                    轻量后端服务层（Supabase 免费额度）                    │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  Supabase Auth（手机号+短信验证码登录）                             │  │
│  │  Supabase Edge Functions（shareToken 解析 / 未来扩展）             │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
                               │ HTTP / HTTPS
                               v
┌──────────────────────────────────────────────────────────────────────┐
│                       外部免费服务层（全部免费）                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────┐  │
│  │OSM Tiles │  │Overpass  │  │Nominatim │  │  OSRM    │  │Wiki-  │  │
│  │(地图瓦片) │  │API(POI)  │  │(地理编码) │  │(路线规划) │  │media  │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  └───────┘  │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────────────────────┐  │
│  │Frankfurter│  │Unsplash  │  │Spider_XHS / 爬虫（离线预处理）       │  │
│  │(汇率API)  │  │(图片)    │  │(小红书/携程/Booking/airbnb/agoda 数据预构建)     │  │
│  └──────────┘  └──────────┘  └────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### 4.2 后端服务架构（Supabase BaaS）

本项目采用 Supabase 作为轻量后端服务，利用其免费额度满足个人开发者需求。

#### 4.2.0a 后端服务选型

| 功能 | 方案 | 免费额度 | 说明 |
|------|------|---------|------|
| 用户认证 | Supabase Auth（Phone OTP） | 免费 | 手机号+短信验证码登录 |
| 短信发送 | Supabase 集成 Twilio / 阿里云短信 | 需付费（¥0.04-0.05/条） | 唯一产生费用的服务 |
| Serverless 函数 | Supabase Edge Functions | 500K 次调用/月（免费） | shareToken 解析、未来扩展 |
| 数据库（可选） | Supabase PostgreSQL | 500MB（免费） | 当前仅用于 Auth，数据仍以本地 SQLite 为主 |

#### 4.2.0b 认证流程

```
┌──────────────┐     ┌──────────────────┐     ┌──────────────┐
│  移动客户端   │────>│  Supabase Auth   │────>│  短信服务商   │
│              │     │                  │     │  (Twilio /    │
│  输入手机号   │     │  生成 OTP        │     │  阿里云短信)  │
│  输入验证码   │     │  校验 OTP        │     │  发送验证码   │
│              │<────│  返回 JWT Token  │     └──────────────┘
└──────────────┘     └──────────────────┘
       │
       v
┌──────────────────────────────────────────┐
│  本地存储                                 │
│  - JWT Token → Secure Storage (Keychain) │
│  - User Profile → WatermelonDB           │
└──────────────────────────────────────────┘
```

#### 4.2.0c 费用预估（个人开发阶段）

| 项目 | 预估量 | 单价 | 月费用 |
|------|-------|------|-------|
| 短信验证码（国内） | 100 条/月 | ¥0.045/条 | ≈ ¥4.5 |
| Supabase 免费额度 | Auth + Edge Functions | 免费 | ¥0 |
| **合计** | | | **≈ ¥5/月** |

> 注：用户登录后 JWT Token 本地持久化，无需频繁重新验证，实际短信用量极低。

### 4.3 技术栈选型（免费/开源为主）

#### 4.3.1 前端核心技术栈

| 技术领域 | 选型 | 版本 | 理由 |
|---------|------|------|------|
| 跨平台框架 | React Native | 0.76+ | 成熟稳定，双端统一，New Architecture 默认启用 |
| 语言 | TypeScript | 5.x | 类型安全，开发体验好 |
| UI 组件库 | React Native Paper | 5.x | Material Design，免费，主题支持好 |
| 状态管理 | Zustand | 4.x | 轻量，TypeScript 友好，无 boilerplate |
| 路由导航 | React Navigation | 7.x | 官方推荐，静态类型安全 API |
| 动画库 | React Native Reanimated | 3.x | 在 UI 线程运行，流畅度优秀 |
| 手势识别 | React Native Gesture Handler | 2.x | 与 Reanimated 配套使用 |
| 地图组件 | react-native-maps | 1.x | 支持 OSM 自定义 tile 源 |
| 卡片滑动 | 自实现（Reanimated + Gesture Handler） | - | 基于 Reanimated 3 + Gesture Handler 自定义实现 Tinder 式卡片交互，避免依赖停维库 |
| 本地数据库 | WatermelonDB | 0.27+ | 高性能，支持 SQLite，RxJS 响应式 |
| 文件系统 | react-native-fs | 2.x | 文件读写，缓存管理 |
| 网络请求 | Axios | 1.x | 拦截器、取消、超时完善 |
| 图片加载 | expo-image | 1.x | 高性能图片组件，替代已停维的 react-native-fast-image |
| 后端认证 | @supabase/supabase-js | 2.x | Supabase Auth 客户端，手机号+OTP 登录 |
| 位置服务 | react-native-geolocation-service | 5.x | 精准定位，权限管理 |
| 拖拽排序 | react-native-draggable-flatlist | 4.x | 行程列表拖拽排序 |
| 触感反馈 | react-native-haptic-feedback | 2.x | 卡片滑动震动反馈 |
| 分享功能 | react-native-share | 10.x | 系统分享面板，图片分享 |
| 图片生成 | react-native-view-shot | 3.x | 截图生成分享卡片 |
| SVG 渲染 | react-native-svg | 14.x | 行程时间轴、图表 |

#### 4.3.2 免费外部服务技术栈

**地图与地理服务（全部无需 API Key）：**

| 服务 | 提供商 | 接口地址 | 限制 | 说明 |
|------|-------|---------|------|------|
| 地图瓦片（主） | OpenStreetMap | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | 遵守 Tile Usage Policy | 用于 react-native-maps urlTemplate |
| 地图瓦片（备） | OpenTopoMap | `https://tile.opentopomap.org/{z}/{x}/{y}.png` | 同上 | OSM 主实例封禁时切换 |
| 地理编码 | Nominatim | `https://nominatim.openstreetmap.org/search` | 1 req/s，需设 User-Agent | 地址→坐标转换 |
| POI 数据（主） | Overpass API | `https://overpass-api.de/api/interpreter` | 间隔≥1s | 景点/美食/住宿 POI 查询 |
| POI 数据（备） | Overpass kumi | `https://overpass.kumi.systems/api/interpreter` | 同上 | 主实例拥堵时自动切换 |
| 路线规划 | OSRM | `https://router.project-osrm.org/route/v1` | 公共实例，无 SLA | 步行/驾车路线 + 时间 |

**图片服务（优先级排序）：**

| 服务 | 提供商 | 接口地址 | 是否需要 Key | 限制 | 优先级 |
|------|-------|---------|------------|------|--------|
| Pexels API | Pexels | `https://api.pexels.com/v1/search` | 是（免费注册） | 无速率限制 | ★★★ 最优 |
| Flickr API | Flickr/Yahoo | `https://www.flickr.com/services/rest/` | 是（免费注册） | 3600 req/hr | ★★★ 次优 |
| Wikimedia Commons | Wikimedia | `https://commons.wikimedia.org/w/api.php` | 否 | 无限制 | ★★ 良好 |
| Unsplash | Unsplash | `https://api.unsplash.com/photos/random` | 是（免费注册） | 50 req/hr | ★★ 良好 |
| Wikipedia 摘要图 | Wikipedia | `https://en.wikipedia.org/api/rest_v1/page/summary/` | 否 | 无限制 | ★ 补充 |

**POI 描述与其他服务：**

| 服务 | 提供商 | 接口地址 | 限制 | 说明 |
|------|-------|---------|------|------|
| 景点描述（中文） | Wikipedia | `https://zh.wikipedia.org/api/rest_v1/page/summary/` | 无限制 | 景点一句话介绍 |
| 汇率数据 | Frankfurter | `https://api.frankfurter.dev/v1/latest` | 无限制，无需 Key | 每日欧洲央行汇率 |

**离线数据预构建爬虫（Python，开发期一次性执行）：**

| 用途 | 工具 | 链接 | 数据内容 | 优先级 |
|------|------|------|---------|--------|
| 小红书内容解析 | Spider_XHS | [cv-cat/Spider_XHS](https://github.com/cv-cat/Spider_XHS) | 笔记/图片/地点标签 | ★ 主力 |
| 国内酒店数据 | HotelSpider | [zhaopeng0103/HotelSpider](https://github.com/zhaopeng0103/HotelSpider) | 携程/Agoda酒店详情+图片 | ★ 主力 |
| 国际酒店数据 | hotel_Crawling | [A-BigTree/hotel_Crawling](https://github.com/A-BigTree/hotel_Crawling) | Booking.com 酒店图片+描述 | ★ 主力 |
| 民宿/短租数据 | pyairbnb | [johnbalvin/pyairbnb](https://github.com/johnbalvin/pyairbnb) | Airbnb 民宿数据+图片 | 补充 |
| 民宿数据（备） | Airbnb Scraper | [Apify](https://apify.com/curious_coder/airbnb-scraper) | 同上，云端运行 | pyairbnb 备选 |
| 景点/美食图片 | Google Images Scraper | [Apify](https://apify.com/crawlerbros/google-images-scraper) | 批量获取景点美食图片 | 图片预构建备选 |

#### 4.3.3 离线数据预构建流程（Python 脚本，独立于 App）

```
离线数据构建 Pipeline（开发期执行一次，生成内置数据包）

┌──────────────────┐    ┌──────────────────┐    ┌──────────────────────────┐
│  1. POI 采集      │ -> │  2. 数据清洗      │ -> │  3. 图片获取（多源）        │
│                  │    │                  │    │                          │
│  • Overpass API  │    │  • 去重           │    │  优先: Pexels API         │
│    批量查询城市   │    │  • 标准化字段     │    │  次选: Flickr API         │
│  • Wikipedia     │    │  • 营业时间解析   │    │  补充: Wikimedia Commons  │
│    景点描述      │    │  • 坐标验证       │    │  备用: Google Images      │
│  • WikiData      │    │  • 图片 License   │    │       Scraper (Apify)    │
│    分类标签      │    │    合规检查        │    │  • 存缩略图URL+Attribution │
└──────────────────┘    └──────────────────┘    └──────────────────────────┘
          │
          v
┌──────────────────────────────┐    ┌──────────────────┐
│  4. 住宿数据（多源）           │ -> │  5. 打包内置数据   │
│                              │    │                  │
│  • HotelSpider (携程/Agoda)  │    │  • SQLite 文件    │
│  • hotel_Crawling (Booking)  │    │  • 图片资源包     │
│  • pyairbnb (Airbnb民宿)     │    │  • App assets/   │
│    备选: Airbnb Scraper       │    │  • visa_data.json│
│  • 合并到 pois 表              │    └──────────────────┘
└──────────────────────────────┘
```

#### 4.3.4 核心算法技术

| 算法场景 | 选型 | 时间复杂度 | 说明 |
|---------|------|-----------|------|
| 行程路径优化 | 贪心最近邻 + 2-opt 改进 | O(n²) | 适合 n<50 POI，单人旅行场景 |
| 时间窗口匹配 | 线段扫描 | O(n log n) | 检测营业时间与安排时间冲突 |
| 实时重排 | 增量更新 | O(k)，k为未完成条目 | 仅重算未完成部分 |
| 预算约束 | 优先级排序 + 贪心删除 | O(n log n) | 超预算时按性价比移除候选 |
| 地理距离 | Haversine 公式 | O(1) | 计算两点球面距离 |

---

## 5. 组件结构

### 5.1 屏幕导航结构

```
App
└── NavigationContainer
    ├── ErrorBoundary（全局错误捕获）
    ├── ThemeProvider（主题上下文）
    └── RootNavigator (Stack)
        │
        ├── SplashScreen（启动画面，检查登录态）
        │
        ├── AuthStack（未登录路由组）
        │   ├── LoginScreen（手机号登录）
        │   └── OnboardingScreen（偏好设置向导，3步）
        │
        └── MainStack（已登录路由组）
            ├── MainTabNavigator（底部 Tab）
            │   ├── ExploreTab（探索）
            │   │   ├── InspirationHomeScreen（灵感主页）
            │   │   ├── ImportInspirationScreen（导入链接）
            │   │   ├── MyInspirationsScreen（我的灵感列表）
            │   │   ├── CityFilterScreen（城市筛选）
            │   │   └── CardSwipeScreen（卡片滑动决策）
            │   │       └── SwipeResultScreen（决策汇总）
            │   │
            │   ├── TripsTab（行程）
            │   │   └── TripListScreen（我的行程列表）
            │   │
            │   ├── TravelTab（出行）
            │   │   ├── TravelHomeScreen（出行工具主页）
            │   │   ├── FlightSearchScreen（航班搜索）
            │   │   ├── CurrencyScreen（汇率换算）
            │   │   └── VisaScreen（签证查询）
            │   │
            │   └── ProfileTab（我的）
            │       ├── ProfileScreen（个人信息）
            │       └── SettingsScreen（设置）
            │
            ├── TripDetailScreen（行程详情，含列表/地图视图切换）
            │   ├── TripListView（时间轴列表视图）
            │   └── TripMapView（地图视图）
            │
            ├── TripGeneratingScreen（行程生成 Loading）
            ├── TripGenerateParamsScreen（生成参数配置）
            ├── POIDetailScreen（POI 详情，Modal）
            └── POISearchScreen（POI 搜索添加，Modal）
```

### 5.2 UI 组件库（src/components/）

#### 5.2.1 基础原子组件（atoms）

| 组件名 | 说明 | Props 要点 |
|-------|------|-----------|
| `AppText` | 统一字体/颜色文字 | `variant`: h1/h2/h3/body/caption/label |
| `AppButton` | 按钮 | `variant`: primary/secondary/ghost/danger；`loading`；`disabled` |
| `AppCard` | 圆角卡片容器 | `elevation`；`onPress`；`style` |
| `AppInput` | 输入框 | `label`；`error`；`secureTextEntry`；`leftIcon` |
| `AppAvatar` | 头像 | `uri`；`size`；`fallbackText`（首字母） |
| `AppBadge` | 标签/角标 | `color`；`size`: sm/md |
| `AppDivider` | 分割线 | `orientation`: horizontal/vertical |
| `AppTag` | 可选中标签 | `selected`；`onToggle` |
| `AppSkeleton` | 骨架屏占位 | `width`；`height`；`borderRadius` |
| `AppIcon` | 图标（MaterialCommunityIcons） | `name`；`size`；`color` |

#### 5.2.2 业务分子组件（molecules）

| 组件名 | 说明 |
|-------|------|
| `POICard` | 卡片滑动中的 POI 大卡片（封面图+信息+标签） |
| `POIListItem` | 行程列表中的 POI 条目（时间轴样式） |
| `POISearchItem` | 搜索结果列表中的 POI 小卡片 |
| `TripCard` | 我的行程列表中的行程卡片（封面图+城市+日期） |
| `DayTab` | 行程详情的天数选择 Tab |
| `TimelineItem` | 时间轴单个条目（时间+图标+内容+交通段） |
| `TransportSegment` | 两个条目之间的交通段展示（时长+方式图标） |
| `CityChip` | 城市筛选已选城市标签 |
| `SwipeActionHint` | 卡片滑动方向提示动画 |
| `DecisionBadge` | 卡片上的决策标签（必去/候选/排除） |
| `FlightCard` | 航班搜索结果卡片 |
| `RateRow` | 汇率换算中的货币行 |

#### 5.2.3 全局功能组件（global）

| 组件名 | 说明 |
|-------|------|
| `Toast` | 全局轻提示（成功/失败/信息/警告），底部弹出 |
| `LoadingOverlay` | 全屏半透明加载蒙层 |
| `BottomSheet` | 底部弹出抽屉（基于 @gorhom/bottom-sheet） |
| `ConfirmDialog` | 确认对话框（标题+内容+确认/取消） |
| `NetworkStatusBar` | 离线时顶部显示橙色条 |
| `ErrorFallback` | ErrorBoundary 的降级 UI |
| `PermissionGuard` | 权限请求封装（位置/相册） |

### 5.3 状态管理结构（Zustand Stores）

```typescript
// src/stores/userStore.ts
interface UserStore {
  user: User | null
  isLoggedIn: boolean
  isLoading: boolean
  sendOTP: (phone: string) => Promise<void>          // Supabase Auth 发送短信验证码
  verifyOTP: (phone: string, code: string) => Promise<void>  // Supabase Auth 校验验证码
  logout: () => Promise<void>
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<void>
}

// src/stores/filterStore.ts
interface FilterStore {
  session: FilterSession | null
  selectedCities: string[]
  selectedTags: string[]
  selectedCategories: POICategory[]
  filteredPOIs: POI[]
  currentCardIndex: number
  decisions: Map<string, UserPOIDecision>
  startSession: (cities: string[], tags: string[]) => Promise<void>
  recordDecision: (poiId: string, action: DecisionAction) => void
  undoLastDecision: () => void
  getMustGoList: () => POI[]
  getCandidateList: () => POI[]
}

// src/stores/tripStore.ts
interface TripStore {
  trips: Trip[]
  activeTrip: Trip | null
  activeDailyPlans: DailyPlan[]
  isGenerating: boolean
  generationProgress: number  // 0-100
  loadTrips: (userId: string) => Promise<void>
  generateTrip: (params: GenerationParams) => Promise<Trip>
  updateItem: (itemId: string, changes: Partial<ItineraryItem>) => Promise<void>
  reorderItems: (dailyPlanId: string, orderedIds: string[]) => Promise<void>
  deleteItem: (itemId: string) => Promise<void>
  markCompleted: (itemId: string) => Promise<void>
  rescheduleFromCurrent: (currentLocation: GeoPoint) => Promise<void>
  shareTrip: (tripId: string) => Promise<string>  // 返回分享链接
}

// src/stores/inspirationStore.ts
interface InspirationStore {
  imports: InspirationImport[]
  isImporting: boolean
  importProgress: string  // 当前步骤描述
  startImport: (url: string) => Promise<void>
  deleteImport: (importId: string) => Promise<void>
  getImportPOIs: (importId: string) => Promise<POI[]>
}
```

---

## 6. 界面设计

### 6.1 设计规范

#### 6.1.1 颜色系统

```
主品牌色:   #FF6B35  (旅行热情橙)
辅助色:     #2D9CDB  (天空蓝，地图、导航)
背景色:     #FAFAFA  (浅灰白)
卡片色:     #FFFFFF
文字主色:   #1A1A1A
文字次色:   #666666
文字提示:   #AAAAAA
边框色:     #EBEBEB
成功色:     #27AE60  (必去绿)
警告色:     #F2994A  (候选黄橙)
危险色:     #EB5757  (排除红)
```

深色模式：
```
背景色:     #121212
卡片色:     #1E1E1E
文字主色:   #F0F0F0
文字次色:   #AAAAAA
边框色:     #333333
```

#### 6.1.2 字体与排版

```
H1 (页面标题):    28sp, Bold
H2 (区块标题):    22sp, Bold
H3 (卡片标题):    18sp, SemiBold
Body (正文):      15sp, Regular, 行高 22sp
Caption (说明):   12sp, Regular
Label (标签):     11sp, Medium
```

#### 6.1.3 间距与圆角

```
间距: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 48 px
圆角: 4(输入框) / 8(小卡片) / 12(标签) / 16(大卡片) / 24(底部弹窗) / 999(胶囊按钮)
阴影: elevation 2(卡片) / elevation 4(悬浮按钮) / elevation 8(底部弹窗)
```

### 6.2 核心页面布局

#### 6.2.1 卡片滑动决策页（核心体验）

```
┌─────────────────────────┐
│  ← 返回     北京·5张剩余  │ ← 顶部导航 + 进度
├─────────────────────────┤
│                         │
│  ╔═════════════════╗    │
│  ║  [卡片3 (背景)]  ║    │ ← 后方层叠卡片
│  ║  ╔═══════════╗  ║    │
│  ║  ║  [卡片2]  ║  ║    │
│  ║  ║  ╔═════╗  ║  ║    │
│  ║  ║  ║     ║  ║  ║    │
│  ║  ║  ║ 图  ║  ║  ║    │ ← 当前卡片 (大图占60%)
│  ║  ║  ║ 片  ║  ║  ║    │
│  ║  ║  ╚═════╝  ║  ║    │
│  ║  ║  故宫博物院 ║  ║    │ ← POI名称
│  ║  ║  景点·北京  ║  ║    │ ← 分类·城市
│  ║  ║  ⭐4.9  ¥80 ║  ║    │ ← 评分·票价
│  ║  ║  #古建筑...  ║  ║    │ ← 标签
│  ║  ╚═══════════╝  ║    │
│  ╚═════════════════╝    │
│                         │
│   ✗         ◎        ✓  │ ← 辅助操作按钮（排除/候选/必去）
│  (排除)    (候选)   (必去) │
└─────────────────────────┘

滑动方向手势指示：
- 右滑动画：卡片偏右，绿色"必去"标签渐现
- 左滑动画：卡片偏左，红色"跳过"标签渐现
- 上滑动画：卡片偏上，黄色"候选"标签渐现
```

#### 6.2.2 行程详情-列表视图

```
┌─────────────────────────┐
│ ← 东京五日游         ⋮  │ ← 标题（可编辑）+ 更多菜单
│ 2026/04/01-05  ¥6,000  │ ← 日期 + 预算
├─────────────────────────┤
│ Day1 │ Day2 │ Day3 │... │ ← 天数 Tab（横向滚动）
├─────────────────────────┤
│                         │
│ 08:00 ●─────────────── │
│       │ 浅草寺          │ ← 时间节点
│       │ 景点 · 约2小时   │
│       │ ¥0              │
│       ↕ 步行15分钟       │ ← 交通段（可折叠）
│ 10:30 ●─────────────── │
│       │ 上野公园         │
│       │ 景点 · 约1.5小时 │
│       ↕ 地铁12分钟 ¥250  │
│ 12:30 ●─────────────── │
│       │ 築地市场 🍣      │ ← 美食类型特殊图标
│       │ 美食 · 约1小时   │
│ ...                     │
│                         │
├─────────────────────────┤
│ + 添加地点               │ ← 固定在底部
└─────────────────────────┘
```

#### 6.2.3 行程详情-地图视图

```
┌─────────────────────────┐
│ ← 列表      地图      🔍 │
├─────────────────────────┤
│                         │
│   [OpenStreetMap 底图]   │
│                         │
│  ①────②                │ ← 带数字序号的标注点，路径连线
│         \               │
│          ③             │
│         /               │
│        ④               │
│                         │
│  [📍当前位置]           │
│                         │
│ ◉定位  ⊕适应视野         │ ← 地图工具栏
├────────────────────────┤
│ ▲ [点击标注展开]        │ ← 底部卡片（可向上拉展开完整列表）
│ ① 浅草寺  08:00-10:00  │
│   景点 · 约2小时         │
└─────────────────────────┘
```

### 6.3 核心视觉交互规范

| 交互场景 | 动画方式 | 参数 |
|---------|---------|------|
| 页面切换（Stack） | 右进左出（iOS原生） | 默认 |
| Tab 切换 | 淡入淡出 | duration: 200ms |
| 卡片滑出 | Spring 物理动画 | damping: 15, stiffness: 150 |
| 卡片决策标签 | 透明度+缩放 | opacity, scale 0.8→1.0 |
| 底部弹窗 | slide up | duration: 300ms, easing: ease-out |
| 行程生成 Loading | Lottie 动画 | 5帧步骤动画 |
| 删除条目 | swipe left reveal | spring 动画 |
| 拖拽排序 | 跟手 + 放置弹簧 | useNativeDriver: true |
| 骨架屏 | 闪烁呼吸 | shimmer, duration: 1200ms |

---

## 7. 交互设计

### 7.1 手势体系

| 手势 | 触发位置 | 效果 |
|------|---------|------|
| 右滑 | POI 卡片 | 标记"必去"，卡片飞出右侧 |
| 左滑 | POI 卡片 | 标记"排除"，卡片飞出左侧 |
| 上滑 | POI 卡片 | 标记"候选"，卡片飞出上方 |
| 双击 | POI 卡片 | 打开 POI 详情页 |
| 长按 | 行程列表条目 | 进入拖拽排序模式 |
| 左滑 | 行程列表条目 | 显示"删除"操作按钮 |
| 上拉 | 地图视图底部卡片 | 展开行程列表 |
| 下拉 | 我的行程列表 | 刷新行程 |
| 捏合 | 地图 | 缩放地图 |
| 双指旋转 | 地图 | 旋转地图（OSM 支持） |

### 7.2 状态流转图

```
┌────────────────────────────────────────────────────────┐
│                     POI 决策状态机                       │
└────────────────────────────────────────────────────────┘

         [未决策]
         /  │  \
   左滑 /   │上滑\
       v    v    v
  [排除] [候选] [必去]
       \   │   /
    撤销\  │  /撤销
         \ │ /
         [未决策]

┌────────────────────────────────────────────────────────┐
│                     行程状态机                           │
└────────────────────────────────────────────────────────┘

  [草稿] --用户确认--> [已确认] --出发日到达--> [进行中]
    |                                              |
    └─────────────── 删除 ──────────────────┐     └─ 全部打卡 → [已完成]
                                           v
                                        [已删除]
```

### 7.3 反馈机制

| 操作 | 视觉反馈 | 触感反馈 | 音效 |
|------|---------|---------|------|
| 右滑必去 | 绿色标签 + 卡片飞出 | 轻震动 (Light) | 无 |
| 左滑排除 | 红色标签 + 卡片飞出 | 轻震动 (Light) | 无 |
| 上滑候选 | 黄色标签 + 卡片飞出 | 轻震动 (Light) | 无 |
| 撤销操作 | 卡片飞回 | 中震动 (Medium) | 无 |
| 行程生成完成 | 页面跳转 + 成功 Toast | 成功震动 (Success) | 无 |
| 删除条目 | 条目消失 + Undo 提示 | 无 | 无 |
| 打卡完成 | 勾选动画 + 变灰 | 成功震动 | 无 |
| 操作失败 | 红色 Toast | 错误震动 (Error) | 无 |

### 7.4 空状态与加载状态设计

| 场景 | 空状态显示内容 | 加载状态 |
|------|------------|---------|
| 我的行程（无行程） | 插图 + "还没有行程" + "去探索" CTA | 骨架屏（2个行程卡片骨架） |
| 灵感列表（无导入） | 插图 + "导入你的旅行灵感" + 导入按钮 | 骨架屏 |
| 卡片滑动（无POI） | 插图 + "该城市暂无数据" + 换城市按钮 | 全屏 Loading Spinner |
| 搜索无结果 | "没有找到结果" + 修改搜索建议 | N/A |
| 地图加载 | 灰色底图占位 | 渐进式瓦片加载 |

---

## 8. 错误处理架构

### 8.1 错误分类体系

```typescript
// src/utils/errors.ts

// 业务错误基类
class AppError extends Error {
  code: string
  userMessage: string
  isFatal: boolean
  retryable: boolean
}

// 网络错误（API 请求失败）
class NetworkError extends AppError {
  statusCode?: number
  // code: 'NETWORK_TIMEOUT' | 'NETWORK_OFFLINE' | 'API_ERROR' | 'API_RATE_LIMIT'
}

// 数据错误（数据库/解析失败）
class DataError extends AppError {
  // code: 'DB_CORRUPTED' | 'DB_WRITE_FAILED' | 'PARSE_FAILED' | 'VALIDATION_FAILED'
}

// 第三方服务错误
class ExternalServiceError extends AppError {
  service: string  // 'overpass' | 'osrm' | 'nominatim' | 'frankfurter'
  // code: 'SERVICE_DOWN' | 'QUOTA_EXCEEDED' | 'INVALID_RESPONSE'
}

// 权限错误
class PermissionError extends AppError {
  permission: string  // 'location' | 'camera' | 'storage'
  // code: 'PERMISSION_DENIED' | 'PERMISSION_RESTRICTED'
}

// 算法错误
class AlgorithmError extends AppError {
  // code: 'GENERATION_TIMEOUT' | 'NO_VALID_ROUTE' | 'BUDGET_TOO_LOW'
}
```

### 8.2 错误处理策略

```typescript
// src/utils/ErrorHandler.ts

class ErrorHandler {
  
  // 统一入口
  static handle(error: unknown, context: ErrorContext): ErrorResult {
    const appError = this.normalize(error)
    
    // 1. 日志记录
    this.log(appError, context)
    
    // 2. 按类型分发处理
    switch (appError.constructor) {
      case NetworkError:     return this.handleNetwork(appError as NetworkError)
      case ExternalServiceError: return this.handleExternalService(appError as ExternalServiceError)
      case DataError:        return this.handleData(appError as DataError)
      case AlgorithmError:   return this.handleAlgorithm(appError as AlgorithmError)
      case PermissionError:  return this.handlePermission(appError as PermissionError)
      default:               return this.handleUnknown(appError)
    }
  }
  
  // 网络错误：指数退避重试
  static async withRetry<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    baseDelayMs = 1000
  ): Promise<T> {
    for (let i = 0; i <= maxRetries; i++) {
      try {
        return await fn()
      } catch (err) {
        if (i === maxRetries || !(err instanceof NetworkError) || !err.retryable) throw err
        await sleep(baseDelayMs * Math.pow(2, i) + Math.random() * 500)
      }
    }
    throw new Error('Max retries exceeded')
  }
  
  // 外部服务：自动降级
  static handleExternalService(error: ExternalServiceError): ErrorResult {
    const fallbacks: Record<string, () => unknown> = {
      overpass: () => POIService.getCachedPOIs(),    // 使用本地缓存
      osrm:     () => RouteService.estimateByBird(), // 使用直线距离估算
      nominatim:() => null,                           // 跳过地理编码
    }
    const fallback = fallbacks[error.service]
    if (fallback) {
      Toast.show({ type: 'warning', message: '网络受限，使用缓存数据' })
      return { fallbackResult: fallback(), handled: true }
    }
    return { handled: false }
  }
}
```

### 8.3 各模块错误降级策略

| 模块 | 错误场景 | 降级方案 | 用户提示 |
|------|---------|---------|---------|
| Overpass API | 服务不可用 | 使用本地 SQLite 缓存 POI | "使用本地数据，部分信息可能不是最新" |
| Nominatim 地理编码 | 请求失败 | 跳过坐标补全，手动坐标 | 静默处理，不影响主流程 |
| OSRM 路线规划 | 服务不可用 | 使用 Haversine 直线距离 × 1.3 系数估算 | "交通时间为估算值" |
| Frankfurter 汇率 | 请求失败 | 使用24小时前缓存数据 | "汇率数据更新于 XX 小时前" |
| Wikimedia 图片 | 图片加载失败 | 显示品类占位图（本地 SVG） | 图片区域显示默认图 |
| Spider_XHS 解析 | Cookie 失效/反爬 | 引导用户手动输入地点名称 | 弹窗"解析失败，请手动搜索" |
| 行程生成算法 | 超时 (>30s) | 降级为简单按类别时段排序 | "行程较复杂，已自动简化方案" |
| SQLite 写入 | 磁盘满 | 提示清理缓存 | 弹窗"存储空间不足" |

### 8.4 全局错误边界

```typescript
// src/components/global/ErrorFallback.tsx
// 包裹整个 App，防止白屏崩溃
<ErrorBoundary
  FallbackComponent={ErrorFallback}
  onError={(error, info) => {
    // 记录崩溃信息到本地日志
    LocalLogger.logCrash(error, info.componentStack)
  }}
  onReset={() => {
    // 重置应用状态
    resetAllStores()
    NavigationService.navigate('Home')
  }}
>
  <App />
</ErrorBoundary>
```

---

## 9. 性能优化

### 9.1 启动性能优化（目标：冷启动 <3s）

| 优化点 | 措施 | 预期收益 |
|-------|------|---------|
| 数据库初始化 | 移到后台 Worker，非阻塞 | 减少启动阻塞 ~500ms |
| 代码分割 | Metro bundler 按路由分割，Tab 页懒加载 | Bundle 首次解析减少 ~300ms |
| 图片资源 | 内置图片 WebP 格式，体积减少 30% | 资源加载加快 |
| 启动画面 | 原生 Splash Screen（react-native-splash-screen），遮盖 RN 初始化过程 | 视觉体验优化 |
| 内置数据 | 预置 POI 数据库，无需首次联网 | 首次加载完全离线 |

### 9.2 渲染性能优化（目标：UI >55fps）

```typescript
// 1. 所有动画使用 useNativeDriver: true
Animated.timing(value, {
  toValue: 1,
  useNativeDriver: true,  // 必须
  duration: 300,
})

// 2. 列表优化
<FlatList
  data={items}
  windowSize={5}              // 预渲染窗口
  maxToRenderPerBatch={10}    // 每批渲染数量
  initialNumToRender={8}      // 首次渲染数量
  removeClippedSubviews={true} // 裁剪不可见项
  getItemLayout={getItemLayout}// 固定高度布局，避免测量
  keyExtractor={item => item.id}
/>

// 3. 组件 Memo 化
const TimelineItem = React.memo(({ item }: Props) => {
  // ...
}, (prev, next) => prev.item.id === next.item.id && prev.item.isCompleted === next.item.isCompleted)

// 4. useMemo / useCallback 防止子组件重渲染
const onPress = useCallback(() => navigate('POIDetail', { id: poi.id }), [poi.id])

// 5. 图片使用 expo-image 的 Image 组件
<Image
  source={{ uri: imageUrl }}
  contentFit="cover"
  transition={200}
/>
```

### 9.3 内存管理

| 场景 | 措施 |
|------|------|
| 卡片队列 | 仅保留当前 + 前后各2张卡片在内存中 |
| 图片缓存 | expo-image 内存缓存上限 50MB，磁盘缓存 200MB |
| 地图瓦片 | 最多缓存 100 个瓦片在内存，50MB 磁盘 |
| 大列表 | FlatList removeClippedSubviews 释放不可见项 |
| 页面卸载 | useEffect cleanup 清理定时器、事件监听、位置监听 |
| Store 清理 | 退出行程详情时清空 activeDailyPlans |

### 9.4 网络性能优化

```typescript
// 请求防抖（搜索框）
const debouncedSearch = useMemo(
  () => debounce((keyword: string) => searchPOI(keyword), 300),
  []
)

// 请求取消（页面离开时取消进行中的请求）
const controller = new AbortController()
axios.get(url, { signal: controller.signal })
// cleanup:
return () => controller.abort()

// Overpass API 缓存（查询结果缓存7天）
const cachedResult = await CacheDAO.getOSMCache(queryHash)
if (cachedResult) return JSON.parse(cachedResult.result)
const result = await overpassAPI.query(ql)
await CacheDAO.setOSMCache(queryHash, JSON.stringify(result), 7 * 24 * 3600 * 1000)

// 图片预加载（滑动卡片时预加载下2张图片）
Image.prefetch([nextCard1.images[0].url, nextCard2.images[0].url])
```

### 9.5 行程生成性能优化（目标：<30s）

```typescript
// 使用 react-native-workers 或 @shopify/react-native-skia 的后台线程
// 将算法计算移出 JS 主线程

// src/algorithms/ItineraryWorker.ts（运行在 Worker 线程）
self.onmessage = async (event) => {
  const { type, params } = event.data
  if (type === 'GENERATE') {
    const result = await ItineraryGenerator.generate(params)
    self.postMessage({ type: 'RESULT', result })
  }
}

// 优化点：
// 1. 路径优化采用贪心+2-opt，避免全排列（O(n!) → O(n²)）
// 2. POI数量超过30个时，先按城市分区，每区独立优化
// 3. 已知最优路径缓存（相同POI集合）
// 4. 营业时间冲突检查前置，尽早剪枝
```

---

## 10. 基础设施架构

### 10.1 开发环境配置

| 环境 | 配置 |
|------|------|
| 开发 IDE | VS Code + React Native Tools 插件 |
| Node 版本 | 18.x LTS（使用 nvm 管理） |
| React Native CLI | 最新稳定版 |
| iOS 开发 | Xcode 15+, macOS 13+, CocoaPods 1.14+ |
| Android 开发 | Android Studio Hedgehog+, JDK 17, SDK API 34 |
| 版本控制 | Git + GitHub（私有仓库） |
| 包管理 | npm（不使用 yarn，减少工具复杂度） |
| 代码规范 | ESLint + Prettier + TypeScript strict mode |
| Commit 规范 | Conventional Commits（feat/fix/docs/refactor） |

### 10.2 目录结构

```
JTraveller/
├── android/                    # Android 原生代码
├── ios/                        # iOS 原生代码
├── src/
│   ├── algorithms/             # 行程生成算法
│   │   ├── ItineraryGenerator.ts
│   │   ├── RouteOptimizer.ts
│   │   └── TimeAllocator.ts
│   ├── api/                    # 外部 API 封装
│   │   ├── overpassAPI.ts      # OSM Overpass API（主+备用实例切换）
│   │   ├── nominatimAPI.ts     # 地理编码 API
│   │   ├── osrmAPI.ts          # 路线规划 API
│   │   ├── frankfurterAPI.ts   # 汇率 API（无需 Key）
│   │   ├── wikimediaAPI.ts     # Wikimedia Commons 图片 + Wikipedia 描述
│   │   ├── pexelsAPI.ts        # Pexels 图片 API（★ 主要图片源）
│   │   ├── flickrAPI.ts        # Flickr 图片 API（次要图片源）
│   │   └── unsplashAPI.ts      # Unsplash 图片 API（补充图片源）
│   ├── components/
│   │   ├── atoms/              # 基础原子组件
│   │   ├── molecules/          # 业务分子组件
│   │   └── global/             # 全局功能组件
│   ├── constants/
│   │   ├── theme.ts            # 颜色/字体/间距
│   │   ├── cities.ts           # 热门城市列表
│   │   └── visa.ts             # 签证静态数据
│   ├── database/
│   │   ├── DatabaseManager.ts  # 数据库初始化
│   │   ├── migrations/         # 数据库迁移脚本
│   │   └── dao/                # 数据访问对象
│   ├── navigation/
│   │   ├── RootNavigator.tsx
│   │   ├── AuthStack.tsx
│   │   └── MainStack.tsx
│   ├── screens/                # 页面组件
│   ├── services/               # 业务服务层
│   │   └── ImageService.ts     # 统一图片服务（Pexels→Flickr→Wikimedia→Unsplash 优先级）
│   ├── stores/                 # Zustand 状态
│   ├── types/                  # TypeScript 类型定义
│   └── utils/                  # 工具函数
│       ├── errors.ts           # 错误类定义
│       ├── ErrorHandler.ts     # 错误处理
│       ├── logger.ts           # 本地日志
│       └── cache.ts            # 缓存工具
├── assets/
│   ├── data/
│   │   ├── seed_pois.db        # 预置 POI 数据库（脚本生成）
│   │   └── visa_data.json      # 签证静态数据
│   ├── images/                 # 内置图片资源（占位图/图标）
│   └── lottie/                 # Lottie 动画文件
├── scripts/                    # 离线数据预构建脚本（Python，开发期运行）
│   ├── fetch_osm_pois.py       # Overpass API 批量采集 POI
│   ├── fetch_wikipedia.py      # Wikipedia/WikiData 描述和分类
│   ├── fetch_images.py         # 多源图片获取（Pexels/Flickr/Wikimedia）
│   ├── crawl_hotels.py         # HotelSpider 携程/Agoda 酒店爬虫
│   ├── crawl_booking.py        # hotel_Crawling Booking 酒店爬虫
│   ├── crawl_airbnb.py         # pyairbnb 民宿/短租数据爬虫
│   └── build_seed_db.py        # 汇总所有数据，打包生成 seed_pois.db
├── __tests__/                  # 测试文件
├── .env.development
├── .env.production
├── package.json
└── tsconfig.json
```

### 10.3 环境变量管理

```bash
# .env.development
# ── 后端服务（Supabase）──────────────────────────────────
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key_here

# ── 图片 API（均为免费注册）──────────────────────────────
PEXELS_API_KEY=your_pexels_key_here          # 主要图片源，注册: pexels.com/api/
FLICKR_API_KEY=your_flickr_key_here          # 次要图片源，注册: flickr.com/services/apps/create/
UNSPLASH_ACCESS_KEY=your_unsplash_key_here   # 补充图片源，注册: unsplash.com/developers

# ── 地图与 POI 服务（无需 API Key）──────────────────────────
OVERPASS_API_URL=https://overpass-api.de/api/interpreter
OVERPASS_BACKUP_URL=https://overpass.kumi.systems/api/interpreter
NOMINATIM_API_URL=https://nominatim.openstreetmap.org
OSRM_API_URL=https://router.project-osrm.org
FRANKFURTER_API_URL=https://api.frankfurter.dev/v1

# .env.production
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_prod_supabase_anon_key_here
PEXELS_API_KEY=your_prod_pexels_key_here
FLICKR_API_KEY=your_prod_flickr_key_here
UNSPLASH_ACCESS_KEY=your_prod_unsplash_key_here
# 其他服务端点与 dev 相同
```

### 10.4 CI/CD 流程（GitHub Actions，个人开发者精简版）

```
代码提交到 main 分支
         │
         v
┌─────────────────────────┐
│  自动化检查（~5min）       │
│  1. npx tsc --noEmit    │
│  2. npm run lint        │
│  3. npm test            │
└──────────┬──────────────┘
           │ (通过)
           v
┌─────────────────────────┐
│  手动触发构建            │
│  • iOS: Xcode Archive   │
│    → TestFlight         │
│  • Android: ./gradlew   │
│    bundleRelease        │
│    → Google Play 内测   │
└──────────┬──────────────┘
           │ (测试通过)
           v
┌─────────────────────────┐
│  App Store Connect      │
│  + Google Play Console  │
│  手动提交审核            │
└─────────────────────────┘
```

### 10.5 第三方服务清单（低成本）

| 服务类型 | 服务商 | 是否需要 API Key | 费用 | 备注 |
|---------|-------|----------------|------|------|
| 地图瓦片 | OpenStreetMap | 否 | 免费 | 需遵守 [Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/) |
| POI 数据 | Overpass API | 否 | 免费 | 请求间隔 ≥ 1s |
| 地理编码 | Nominatim | 否 | 免费 | 1 req/s，需设 User-Agent |
| 路线规划 | OSRM 公共实例 | 否 | 免费 | 无 SLA 保障，可自建 |
| 汇率数据 | Frankfurter.dev | 否 | 完全免费 | 无限制，每日更新 |
| 景点图片 | Wikimedia Commons | 否 | 免费 | 需遵守各图片 CC 协议 |
| 图片补充 | Unsplash | 是（免费注册） | 免费 50 req/hr | 需标注摄影师 |
| 景点描述 | Wikipedia REST API | 否 | 免费 | 无限制 |
| 用户认证 | Supabase Auth | 是（免费注册） | 免费（50,000 MAU） | 手机号+OTP 登录 |
| 短信验证码 | Twilio / 阿里云短信 | 是 | ≈ ¥0.04-0.05/条 | 唯一付费服务，月费用 ≈ ¥5 |
| Serverless | Supabase Edge Functions | 是（免费注册） | 免费（500K 调用/月） | shareToken 解析等 |
| 错误监控 | Sentry（个人计划） | 是（免费注册） | 免费（5000 events/月） | 错误自动上报 |
| 版本控制 | GitHub（私有仓库） | 是（免费注册） | 免费 | 个人开发者免费私有仓库 |

### 10.6 数据安全与隐私

| 安全措施 | 实现方案 |
|---------|---------|
| 数据库加密 | WatermelonDB 底层 SQLite 开启加密（通过 SQLCipher 插件） |
| 敏感字段 | 手机号 AES-256 加密存储，界面脱敏显示（138****8888） |
| 密钥管理 | AES-256 加密密钥存储在设备安全区域：iOS Keychain / Android Keystore；密钥在用户首次注册时随机生成，绑定设备 |
| 本地存储策略 | 数据库中存储加密后的手机号密文；JWT Token 存储在 react-native-keychain（系统级安全存储） |
| 网络传输 | 全部接口使用 HTTPS，TLS 1.2+ |
| 位置权限 | 仅在执行模式请求位置，使用"使用时允许" |
| 最小权限 | 不请求通讯录、麦克风等无关权限 |
| 数据删除 | 提供"删除我的所有数据"功能，彻底清除 SQLite 和缓存 |
| Cookie 保护 | Spider_XHS Cookie 仅存储在用户本地设备，不上传服务器 |

---

## 11. 运维架构

### 11.1 发布策略（个人开发者精简版）

| 发布渠道 | 方式 | 频率 | 审核周期 |
|---------|------|------|---------|
| iOS TestFlight | Xcode Archive → App Store Connect | 功能完成后 | 无需等待（内测） |
| iOS App Store | TestFlight 通过后提交审核 | 重大版本 | 3-7 天 |
| Android 内测（Google Play） | Signed AAB 上传内测轨道 | 功能完成后 | 数小时 |
| Android Google Play | 内测通过后发布 | 重大版本 | 2-5 天 |
| 热更新（JS Bundle） | EAS Update（Expo，免费额度 1000 用户/月） | Bug 修复 | 无需审核 |

### 11.2 版本号规范

```
格式: MAJOR.MINOR.PATCH (语义化版本)

• MAJOR: 重大架构变更或用户体验重设计
• MINOR: 新功能模块上线
• PATCH: Bug 修复，体验优化

示例：
• 1.0.0 - MVP 首版（核心功能可用）
• 1.1.0 - 新增行程分享功能
• 1.1.1 - 修复地图加载崩溃
• 1.2.0 - 新增航班搜索

iOS: CFBundleShortVersionString = "1.0.0", CFBundleVersion = Build 号
Android: versionName = "1.0.0", versionCode = 自增整数
```

### 11.3 监控指标

#### 11.3.1 性能指标

| 指标 | 目标值 | 告警阈值 | 监控工具 |
|------|-------|---------|---------|
| 冷启动时间 | <3000ms | >5000ms | Sentry Performance |
| UI 帧率 | >55fps | <50fps | React Native Profiler |
| 行程生成时间 | <30000ms | >40000ms | 自定义埋点 |
| 内存峰值 | <300MB | >500MB | Xcode/Android Studio |
| 崩溃率 | <0.5% | >1% | Sentry |
| ANR 率（Android） | <0.1% | >0.3% | Google Play Console |

#### 11.3.2 业务指标

| 指标 | 说明 | 监控频率 |
|------|------|---------|
| 灵感导入成功率 | 解析成功 / 总尝试次数 | 每日（本地日志统计） |
| 行程生成完成率 | 生成成功 / 发起次数 | 每日 |
| 行程分享率 | 分享次数 / 创建行程总数 | 每周 |
| 卡片平均决策数 | 用户平均处理 POI 卡片数 | 每周 |

### 11.4 故障处理预案

| 故障场景 | 影响 | 处理方案 |
|---------|------|---------|
| Overpass API 公共实例故障 | POI 搜索失败 | 自动切换备用实例 `overpass.kumi.systems` |
| OSRM 公共实例不可用 | 路线规划失败 | 降级为 Haversine 直线距离 × 1.3 估算 |
| 地图瓦片无法加载 | 地图显示空白 | 重试3次，失败后显示离线提示 |
| Frankfurter 汇率 API 故障 | 汇率无法更新 | 使用本地缓存，显示更新时间 |
| 行程生成超时 | 用户等待卡住 | 30s 超时强制终止，提示简化条件或降级方案 |
| SQLite 损坏 | 应用无法启动 | 检测到损坏后自动重置，提示从备份恢复 |
| App Store/Google Play 审核被拒 | 发布延迟 | 认真阅读拒绝原因，针对性修复，通常1-3次 |

### 11.5 本地日志与调试

```typescript
// src/utils/logger.ts
class Logger {
  static info(tag: string, message: string, data?: unknown): void
  static warn(tag: string, message: string, data?: unknown): void
  static error(tag: string, error: Error, context?: unknown): void
  
  // 导出日志（用户反馈时附带）
  static exportLogs(): Promise<string>   // 返回日志文件路径
  
  // 生产环境：写入本地文件（最近7天，最大10MB）
  // 开发环境：同时输出到 console
}
```

### 11.6 本地数据管理

| 数据类型 | 持久化策略 | 清理策略 |
|---------|---------|---------|
| 行程数据 | WatermelonDB 本地永久存储 | 用户主动删除 |
| 用户设置 | AsyncStorage 本地永久存储 | "删除我的所有数据"功能清除 |
| POI 决策记录 | WatermelonDB 本地永久存储 | 随对应行程/筛选会话删除 |
| 行程导出 | 支持导出为 JSON 文件（手动分享/保存） | 导出文件由用户自行管理 |

---

## 12. 架构演进规划

### 12.1 MVP 阶段（V1.0，核心目标：跑通完整流程）
- **核心功能**：灵感导入 + 卡片筛选 + 行程生成 + 地图查看
- **用户系统**：手机号+短信验证码登录（Supabase Auth），数据与账号绑定
- **数据来源**：内置预置 POI 数据（5个热门城市），Overpass API 在线补充
- **后端依赖**：Supabase Auth（认证）+ 短信服务商（验证码发送）

### 12.2 成长阶段（V1.5-2.0）
- **功能增强**：实时重排、航班跳转、行程分享（本地导出 + shareToken 链接分享）
- **数据扩展**：支持更多城市的 POI 在线查询

### 12.3 成熟阶段（V2.5+）
- **云端同步**：可选 Firebase/Supabase（依然免费额度内）
- **社交功能**：行程分享链接，克隆他人行程
- **智能推荐**：基于历史决策的个性化 POI 推荐

---

## 13. 附录

### 13.1 术语表

| 术语 | 说明 |
|------|------|
| POI | Point of Interest，兴趣点（景点/餐厅/酒店等） |
| OSM | OpenStreetMap，开源地图项目 |
| Overpass API | OSM 的只读查询接口，通过 OverpassQL 查询 POI |
| Nominatim | OSM 的地理编码服务（地址 ↔ 坐标） |
| OSRM | Open Source Routing Machine，开源路线规划引擎 |
| TSP | Traveling Salesman Problem，旅行商问题（路径优化） |
| 2-opt | 路径优化局部搜索算法，交换两段路径改善总距离 |
| LRU | Least Recently Used，缓存淘汰策略 |
| ANR | Application Not Responding，Android 应用无响应 |

### 13.2 关键外部资源链接

| 资源 | 地址 | 说明 |
|------|------|------|
| **地图与地理** | | |
| OpenStreetMap | https://www.openstreetmap.org/ | 地图底图数据 |
| Overpass API（主） | https://overpass-api.de/ | POI 数据查询 |
| Overpass API（备） | https://overpass.kumi.systems/ | 主实例故障时切换 |
| Overpass Turbo（调试） | https://overpass-turbo.eu/ | 开发期 OverpassQL 调试工具 |
| Nominatim | https://nominatim.openstreetmap.org/ | 地理编码/逆地理编码 |
| OSRM | https://project-osrm.org/ | 路线规划与时间估算 |
| **POI 描述** | | |
| Wikipedia REST API（中） | https://zh.wikipedia.org/api/rest_v1/ | 中文景点描述 |
| Wikipedia REST API（英） | https://en.wikipedia.org/api/rest_v1/ | 英文景点描述 |
| WikiData API | https://www.wikidata.org/w/api.php | 结构化分类数据 |
| **图片服务** | | |
| Pexels API ★最优 | https://www.pexels.com/api/ | 无速率限制，商业可用，免费注册 |
| Flickr API ★次优 | https://www.flickr.com/services/developer/api/ | 3600 req/hr，地标图片丰富，免费注册 |
| Wikimedia Commons API | https://commons.wikimedia.org/w/api.php | CC 授权图片，无需 Key |
| Unsplash API | https://unsplash.com/developers | 50 req/hr，高质量，免费注册 |
| Google Images Scraper（备） | https://apify.com/crawlerbros/google-images-scraper | Apify 爬虫，离线预构建用 |
| **汇率** | | |
| Frankfurter API | https://api.frankfurter.dev/ | 完全免费无限制，欧洲央行数据 |
| **住宿数据爬虫** | | |
| HotelSpider（携程/Agoda） | https://github.com/zhaopeng0103/HotelSpider | 国内酒店数据预构建 |
| hotel_Crawling（Booking.com） | https://github.com/A-BigTree/hotel_Crawling | 国际酒店数据预构建 |
| pyairbnb（Airbnb 民宿） | https://github.com/johnbalvin/pyairbnb | 民宿/短租数据预构建 |
| Free Airbnb Scraper（备） | https://apify.com/curious_coder/airbnb-scraper | pyairbnb 的云端备选 |
| **社交平台** | | |
| Spider_XHS（小红书） | https://github.com/cv-cat/Spider_XHS | 小红书笔记/图片/地点解析 |
| **框架与库** | | |
| React Navigation | https://reactnavigation.org/ | 导航框架 |
| WatermelonDB | https://watermelondb.dev/ | 高性能本地数据库 |
| React Native Reanimated | https://docs.swmansion.com/react-native-reanimated/ | 动画库 |
## 14. 开发规范：Cursor Rules 体系

本项目使用 `.cursor/rules/` 目录中的 Cursor Rules 为 AI 辅助编码提供统一的技术标准与最佳实践约束。所有规则来自 [awesome-cursor-rules-mdc](https://github.com/sanjeed5/awesome-cursor-rules-mdc) 项目，共 241 条，按文件类型自动激活。

### 14.1 规则与架构层的映射

| 架构层 | 适用规则 | 说明 |
|--------|---------|------|
| **UI 展示层** | `react-native.mdc` · `react.mdc` | RN 组件结构、hooks 模式、手势/动画最佳实践 |
| **状态管理层** | `zustand.mdc` · `react.mdc` | Store 拆分设计、selector 订阅优化、不可变更新 |
| **业务服务层** | `typescript.mdc` · `zod.mdc` | 严格类型约束、外部数据运行时 schema 验证 |
| **数据访问层** | `sqlite.mdc` · `typescript.mdc` | WatermelonDB/SQLite 查询规范、数据模型类型定义 |
| **网络请求层** | `axios.mdc` · `zod.mdc` | 请求封装、拦截器重试、响应数据验证 |
| **Python 数据脚本** | `python.mdc` · `requests.mdc` · `beautifulsoup4.mdc` · `pillow.mdc` · `sqlite.mdc` · `pytest.mdc` | 离线种子数据库构建脚本规范 |
| **测试层** | `jest.mdc` · `detox.mdc` · `pytest.mdc` | JS/TS 单元测试、E2E 移动端测试、Python 脚本测试 |
| **工程规范** | `eslint.mdc` · `git.mdc` · `github-actions.mdc` | 代码风格统一、提交规范、CI/CD 流程 |

### 14.2 规则文件激活场景

| 规则文件 | 关联文件/目录 | 自动激活场景 |
|---------|--------------|------------|
| `react-native.mdc` | `src/screens/`、`src/components/` | 编写 RN 屏幕组件与通用组件 |
| `react.mdc` | `*.tsx`、`*.ts` | 编写 React hooks、memo、性能优化 |
| `typescript.mdc` | `*.ts`、`*.tsx` | 所有 TypeScript/TSX 文件（全局） |
| `zustand.mdc` | `src/store/*.ts` | 编写 Zustand Store 与 selector |
| `sqlite.mdc` | `src/database/`、`scripts/*.py` | 编写数据库 Schema、查询、迁移 |
| `zod.mdc` | `src/api/`、`src/types/` | 编写 API 响应验证 schema |
| `axios.mdc` | `src/api/`、`src/services/` | 封装 HTTP 请求客户端 |
| `jest.mdc` | `**/*.test.ts`、`**/*.spec.ts` | 编写 JS/TS 单元测试与集成测试 |
| `detox.mdc` | `e2e/**/*.ts` | 编写 E2E 自动化测试 |
| `python.mdc` | `scripts/*.py` | 编写所有 Python 数据构建脚本 |
| `requests.mdc` | `scripts/*.py` | Python 脚本中的 HTTP API 请求 |
| `beautifulsoup4.mdc` | `scripts/crawl_*.py` | HTML 解析（酒店/POI 爬虫） |
| `pillow.mdc` | `scripts/fetch_images.py` | 图片下载与压缩处理 |
| `pytest.mdc` | `scripts/tests/*.py` | Python 脚本的单元测试 |
| `eslint.mdc` | `*.ts`、`*.tsx`（全局） | 代码静态检查与格式规范 |
| `git.mdc` | Git 仓库操作 | 分支策略、提交信息格式 |
| `github-actions.mdc` | `.github/workflows/*.yml` | CI/CD 自动化构建与测试配置 |

### 14.3 各规则核心约束摘要

开发时以下约束为最高优先级，须严格遵守：

**`react-native.mdc`**
- 列表渲染必须用 `FlatList`，设置 `keyExtractor`、`getItemLayout`、`windowSize`
- 动画必须启用 `useNativeDriver: true`，禁止在 JS 线程驱动布局动画
- 禁止在 render 中创建内联函数/对象（破坏 `React.memo` 效果）
- 图片组件必须显式指定 `width`/`height`，避免布局抖动

**`typescript.mdc`**
- `tsconfig.json` 启用 `"strict": true`，禁止使用 `any`
- API 响应数据必须经 `zod` schema 验证后方可使用
- 枚举统一使用字符串字面量联合类型（`"CardSwipe" | "MapView"`）

**`zustand.mdc`**
- Store 按功能域拆分（`userStore`、`filterStore`、`tripStore`、`inspirationStore`）
- 组件使用细粒度 selector 订阅，避免整个 Store 引起重渲染
- 异步 action 中的状态更新必须返回全新对象（不可直接 mutate state）

**`axios.mdc`**
- 所有外部请求通过统一实例发出，配置 `baseURL`、`timeout`、请求/响应拦截器
- 网络错误触发指数退避重试（最多 3 次），超时设为 10s

**`git.mdc`**
- 提交信息遵循 Conventional Commits 规范：`feat:`、`fix:`、`refactor:`、`test:`、`chore:`
- 每个 Task 完成后独立提交，message 描述具体功能变更
- 禁止将 `.env`、`seed.db`、`node_modules/` 提交至仓库

---

**文档版本**：V2.3  
**编写日期**：2026-03-15  
**开发者**：个人独立开发  
**主要更新**：
- V2.0: 全面替换为免费开源 API，新增组件结构/界面设计/交互设计/错误处理/性能优化章节
- V2.1: 补充多源图片备选渠道（Pexels★/Flickr/Google Images Scraper），补充住宿数据备选（pyairbnb/Airbnb Scraper），统一外部资源优先级排序
- V2.2: 新增第14章「开发规范：Cursor Rules 体系」，按架构层映射 17 条适用规则，明确激活场景与核心约束摘要
- V2.3: 引入 Supabase 轻量后端服务（手机号+OTP 登录），"零成本"调整为"低成本"；MVP 阶段纳入用户系统；统一数据库选型为 WatermelonDB；更新过时依赖（expo-image 替代 fast-image、EAS Update 替代 CodePush、自实现卡片滑动替代 deck-swiper、RN 0.76+、React Navigation 7.x）；补充 AES-256 密钥管理方案；删除云备份功能改为本地数据管理

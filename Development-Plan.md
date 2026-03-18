# J-Traveller 开发计划文档

## 1. 文档概述

### 1.1 文档目的
本文档定义 J-Traveller 应用的串联开发任务顺序、具体开发内容和可验证的验收标准。每个任务在前一任务完成后方可开始，并能在前序任务基础上进行完整的功能验证。

### 1.2 开发原则
- **前后端分离**：前端UI开发使用Mock数据，不依赖后端服务完成
- **可并行开发**：前端、后端、数据准备可同时进行，最大化开发效率
- **可验证性**：每个任务完成后均可通过具体操作步骤验证
- **增量交付**：每个任务形成可运行的功能增量
- **低成本运行**：核心数据服务采用免费开源 API，仅短信验证码产生少量费用（≈ ¥5/月）
- **单人执行**：任务粒度适合单人开发，2-5天为一个任务块

### 1.3 全局数据契约（Global Data Contract）

**动工前必读**：在开始任何模块开发前，必须严格遵守 Architecture.md 第 3.1 节定义的全局数据模型。

#### 核心数据实体

```typescript
// 核心：POI（兴趣点）- 全应用统一数据结构
interface POI {
  id: string;                    // 全局唯一ID
  name: string;                  // POI名称
  city: string;                  // 所属城市
  category: POICategory;         // 类型：attraction | food | accommodation
  lat: number;                   // 纬度
  lng: number;                   // 经度
  rating?: number;               // 评分 (0-5)
  avgPrice?: number;             // 人均消费（元）
  visitDuration?: number;        // 建议游玩时长（分钟）
  description?: string;          // 描述文本
  images: POIImage[];            // 图片列表
  openingHours?: OpenPeriod[];   // 营业时间
  dataSource: 'osm' | 'manual' | 'llm' | 'mock';  // 数据来源标识
  osmId?: string;                // OpenStreetMap ID（如有）
  createdAt: number;             // 创建时间戳
  updatedAt: number;             // 更新时间戳
}

// 用户偏好与行程参数
interface User {
  id: string;
  phone: string;
  nickname: string;
  travelStyle: 'budget' | 'balanced' | 'luxury';
  interests: string[];           // 旅行偏好标签
}

// 行程与每日计划
interface Trip {
  id: string;
  userId: string;
  title: string;
  cities: string[];
  startDate: string;             // YYYY-MM-DD
  endDate: string;
  status: 'planning' | 'active' | 'completed';
  dailyPlans: DailyPlan[];
}
```

**数据契约强制规则**：
1. **前端Mock数据必须100%符合上述结构** - 切换到真实API时无需修改UI代码
2. **后端手动录入/Python脚本采集的数据必须符合此结构** - 保证数据一致性
3. **未来LLM生成的数据必须符合此结构** - 为AI增强功能预留接口
4. **所有数据源通过 `dataSource` 字段标识** - 便于调试和数据质量追踪

### 1.4 数据调用策略优化

本项目根据数据特性采用三种不同策略，最大化降低开发成本和API调用费用：

#### 1.4.1 策略分类

| 数据类型 | 策略 | 数据源 | 标识方式 | 示例 |
|---------|-----|--------|---------|------|
| 🆓 **结构化数据（免费不限次）** | **直接上线真实API** | Overpass API, Nominatim, OSRM, Frankfurter | `dataSource: 'osm'` | POI查询、地理编码、路线规划、汇率 |
| 💰 **生成式数据（昂贵LLM）** | **样本缓存（Sample Caching）** | Spider_XHS + LLM解析 | `dataSource: 'llm'` / `useSample: true` | 小红书链接解析出的Spot内容 |
| ⏱️ **异步交互（UX调试）** | **逻辑Mock（UX Mocking）** | 模拟延迟、Loading状态 | `__DEV__ && MOCK_DELAY` | 解析等待动画、网络延迟状态 |
| 🧪 **开发调试数据** | **Mock数据** | 本地静态JSON | `dataSource: 'mock'` | 前端开发阶段临时数据 |

#### 1.4.2 真实数据（Real Data）- 免费API直接使用

对于以下免费、不限次数的数据源，**从Task 07-08开始直接集成真实API**，不使用Mock：

- ✅ **POI数据**：Overpass API（OpenStreetMap） - 每秒1次请求，遵守使用规范
- ✅ **地理编码**：Nominatim - 每秒1次请求
- ✅ **路线规划**：OSRM 公共实例 - 无速率限制
- ✅ **汇率查询**：Frankfurter API - 无限制
- ✅ **图片获取**：Pexels（无限制）→ Flickr（3600次/小时）→ Wikimedia（无限制）

**开发过程标识**：
- 开发阶段在日志中标注 `[REAL DATA]` 前缀
- 测试时UI上显示数据来源角标（如"数据来源：OpenStreetMap"）

#### 1.4.3 样本缓存（Sample Caching）- LLM成本控制

**适用场景**：小红书链接解析等需要LLM生成内容的功能

**实现方案**：
```typescript
// src/services/InspirationParserService.ts
class InspirationParserService {
  private useSampleCache = __DEV__ && process.env.USE_SAMPLE_CACHE === 'true';
  
  async parseXiaohongshu(url: string): Promise<ParsedContent> {
    if (this.useSampleCache) {
      console.log('[SAMPLE CACHE] 使用本地样本库，避免LLM调用');
      return SampleLibrary.getByUrl(url) || SampleLibrary.getRandom();
    }
    
    console.log('[REAL LLM] 调用真实API解析');
    return await this.callRealLLMParser(url);
  }
}
```

**样本库构建**：
- 在 `src/services/mock/SampleLibrary.ts` 中预置 **10-20条** 典型解析结果
- 涵盖不同城市、不同POI类型、不同内容长度的样例
- 前端开发时通过环境变量 `USE_SAMPLE_CACHE=true` 启用

**开发流程开关**：
```bash
# .env.development - UI开发阶段
USE_SAMPLE_CACHE=true   # 使用样本库，避免LLM费用

# .env.production - 正式发布
USE_SAMPLE_CACHE=false  # 使用真实LLM解析
```

#### 1.4.4 逻辑Mock（UX Mocking）- 异步交互调试

**目的**：即使后端调用不昂贵，也需要模拟真实网络延迟以调试前端Loading状态。

**实现示例**：
```typescript
// src/services/mock/MockConfig.ts
export const MOCK_DELAYS = {
  xhsParser: 3000,        // 模拟小红书解析：3秒
  poiSearch: 500,         // 模拟POI搜索：0.5秒
  routePlanning: 1500,    // 模拟路线规划：1.5秒
  imageUpload: 2000,      // 模拟图片上传：2秒
};

// 使用示例
async searchPOIs(keyword: string): Promise<POI[]> {
  if (__DEV__ && process.env.UX_MOCK === 'true') {
    await new Promise(resolve => setTimeout(resolve, MOCK_DELAYS.poiSearch));
  }
  return await this.realAPI.search(keyword);
}
```

**适用场景**：
- ✅ 解析等待动画调试
- ✅ Skeleton屏效果验证
- ✅ 超时处理逻辑测试
- ✅ 网络弱化场景模拟

### 1.5 前后端分离开发策略

#### 1.5.1 任务分类

| 类型 | 说明 | 示例任务 |
|------|------|---------|
| 🔧 基础设施 | 项目配置、工具链、开发环境 | Task 01 |
| 🎨 前端 | UI组件、页面、交互逻辑（可用Mock数据） | Task 02, 06, 11, 13, 14 |
| ⚙️ 后端 | 数据服务、API、外部服务集成 | Task 04d, 07, 08 |
| 🗄️ 数据 | 数据库Schema、种子数据、Python脚本 | Task 03, 04a/b/c |
| 🔄 全栈 | 需要前后端配合的功能 | Task 09, 12, 15 |

#### 1.5.2 垂直切片开发顺序（Vertical Slicing）

**重要**：放弃传统的"先做完所有后端再做前端"模式，改为按用户操作流程逐模块击破。

**垂直切片顺序**（每个切片交付可交互UI + 核心逻辑）：

```
切片1: 首页与框架    → Task 01-02 基础设施 + 组件库
       ↓
切片2: 登录认证      → Task 03-05 数据库+Mock Auth → 可登录进入主界面
       ↓
切片3: 主导航        → Task 06 导航框架 → 4个Tab可切换，页面骨架可见
       ↓
切片4: 灵感导入      → Task 09 灵感导入UI → 可粘贴链接/手动搜索，Mock解析返回POI
       ↓
切片5: 城市筛选      → Task 10 城市筛选 → 可选城市，统计POI数量
       ↓
切片6: POI卡片决策   → Task 11 卡片滑动 → 可滑动卡片做决策，记录到数据库
       ↓
切片7: 智能规划      → Task 12 行程生成 → 可生成行程，查看结果
       ↓
切片8: 行程管理      → Task 13-14 列表+地图 → 可编辑、可视化行程
       ↓
切片9: 出行工具      → Task 15-17 重排+汇率+航班 → 实时调整+旅行辅助
       ↓
切片10: 分享与完善   → Task 18-22 分享+优化+上线
```

**每个切片的验收标准**：UI可交互 + 数据流通 + 核心体验完整

#### 1.5.3 Mock数据策略

**阶段1（Task 01-05）：基础设施搭建**
- 完成项目初始化、组件库、数据库Schema
- 定义全局数据契约（POI/User/Trip等TypeScript接口）
- 创建Mock数据服务层（MockPOIService、MockAuthService、SampleLibrary）

**阶段2（Task 06-11）：前端垂直切片开发**
- ✅ 前端使用Mock数据进行UI开发和交互测试
- ⏸️ 后端数据服务（Task 07-08）可并行开发
- ⏸️ 真实数据采集（Task 04a/b/c）可并行开发
- 🎯 目标：前端功能完整可演示，不依赖真实API

**阶段3（Task 12+）：后端集成与真实数据**
- 🔄 切换到真实API（免费结构化数据）
- 🔄 集成样本缓存（昂贵LLM数据）
- 🧪 集成测试，确保前后端对接正常

#### 1.5.4 Mock Service实现规范

**三种数据模式的统一管理**：

```typescript
// src/services/config/DataConfig.ts
export const USE_MOCK = __DEV__ && process.env.USE_MOCK === 'true';
export const USE_SAMPLE_CACHE = __DEV__ && process.env.USE_SAMPLE_CACHE === 'true';
export const UX_MOCK = __DEV__ && process.env.UX_MOCK === 'true';

// 每个Service都支持多种数据模式
class POIService {
  async getCityPOIs(city: string): Promise<POI[]> {
    // 模式1: 完全Mock（前端开发阶段）
    if (USE_MOCK) {
      console.log('[MOCK DATA] 使用Mock POI数据');
      return MockData.getPOIs(city);
    }
    
    // 模式2: 真实数据（免费API，直接使用）
    console.log('[REAL DATA] 从Overpass API查询');
    const result = await this.realAPI.getCityPOIs(city);
    
    // 模式3: UX Mock（模拟延迟）
    if (UX_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    return result;
  }
}

// LLM服务的样本缓存策略
class InspirationParserService {
  async parseXiaohongshu(url: string): Promise<ParsedContent> {
    // 样本缓存模式（避免LLM费用）
    if (USE_SAMPLE_CACHE) {
      console.log('[SAMPLE CACHE] 使用本地样本库');
      return SampleLibrary.getByUrl(url) || SampleLibrary.getRandom();
    }
    
    // 真实LLM解析
    console.log('[REAL LLM] 调用真实解析API');
    return await this.callRealLLMParser(url);
  }
}
```

**环境变量配置示例**：
```bash
# .env.development（前端开发阶段）
USE_MOCK=true              # 使用Mock数据
USE_SAMPLE_CACHE=true      # LLM解析使用样本库
UX_MOCK=true               # 模拟网络延迟

# .env.integration（前后端集成测试）
USE_MOCK=false             # 使用真实API
USE_SAMPLE_CACHE=true      # LLM仍用样本（节省成本）
UX_MOCK=false              # 真实网络速度

# .env.production（正式发布）
USE_MOCK=false
USE_SAMPLE_CACHE=false     # 使用真实LLM解析
UX_MOCK=false
```

### 1.6 样式变量化与UI库使用

#### 1.6.1 全局主题系统（必须先行）

**原则**：在Task 02必须先定义全局 `theme.ts`，将Neo-Minimalism设计理念参数化。

```typescript
// src/constants/theme.ts
export const theme = {
  // 色彩系统（浅色/深色双主题）
  colors: {
    light: {
      primary: '#FF6B35',        // 主品牌橙色
      secondary: '#004E89',      // 辅助深蓝
      surface: '#FFFFFF',        // 卡片背景
      background: '#F7F9FB',     // 页面背景
      text: '#1A1A1A',           // 主文本
      textSecondary: '#6B7280',  // 次要文本
      border: '#E5E7EB',         // 边框
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
    },
    dark: { /* ... */ }
  },
  
  // 圆角系统
  radius: {
    sm: 8,    // 小组件（按钮、输入框）
    md: 12,   // 卡片
    lg: 16,   // 底部弹窗
    xl: 24,   // 全屏模态
  },
  
  // 卡片阴影
  shadows: {
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
    cardHover: { /* ... */ }
  },
  
  // 间距系统（8倍数）
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  
  // 字体系统
  typography: {
    h1: { fontSize: 28, fontWeight: '700', lineHeight: 36 },
    h2: { fontSize: 24, fontWeight: '600', lineHeight: 32 },
    h3: { fontSize: 20, fontWeight: '600', lineHeight: 28 },
    body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
    caption: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
    label: { fontSize: 12, fontWeight: '500', lineHeight: 16 },
  },
};
```

**强制规则**：
- ❌ 禁止在组件中硬编码颜色值（如 `color: '#FF6B35'`）
- ✅ 必须使用主题变量（如 `color: theme.colors.light.primary`）
- ✅ 所有卡片必须使用 `theme.shadows.card`
- ✅ 所有间距必须使用 `theme.spacing.*`

#### 1.6.2 React Native UI库选型

**重要**：你提到的 Element Plus, Ant Design, Tailwind UI 是Web端库，React Native环境需使用以下对等方案：

| Web端库 | React Native对应方案 | 说明 |
|---------|---------------------|------|
| Element Plus / Ant Design | **React Native Paper** | Material Design风格，组件完整 |
| Tailwind UI | **NativeWind (Tailwind for RN)** | 可选，提供类似Tailwind的utility-first样式 |
| 自定义组件 | **React Native Elements** | 备选，轻量级组件库 |

**本项目采用方案**（已在Architecture.md定义）：
- ✅ **React Native Paper**（已在Task 01安装） - 提供基础组件（Button, Card, TextInput等）
- ✅ **自定义Design System**（Task 02实现） - 在Paper基础上封装符合Neo-Minimalism的组件
- ⭐ **可选**：集成 NativeWind 提供utility-class支持

```bash
# 可选：安装NativeWind（类似Tailwind的RN方案）
npm install nativewind
npm install --dev tailwindcss
```

**组件封装优先级**：
1. 优先使用 `react-native-paper` 基础组件并定制主题
2. 基于Paper组件封装业务组件（如POICard、TimelineItem）
3. 复杂交互组件自行实现（如CardSwipe、BottomSheet）

### 1.7 开发环境要求

| 工具 | 版本要求 | 安装验证命令 |
|------|---------|-----------|
| Node.js | 18.x LTS | `node --version` |
| React Native CLI | 最新 | `npx react-native --version` |
| Xcode | 15+ | `xcodebuild -version` |
| Android Studio | 最新稳定 | 打开 Android Studio 查看版本 |
| Git | 2.x+ | `git --version` |
| CocoaPods | 1.14+ | `pod --version` |
| Python | 3.10+（用于 POI 数据预构建脚本） | `python3 --version` |

---

## 2. 开发任务总览

### 2.1 任务依赖图

```
Task 01: 项目初始化与工程配置（含 Sentry 基础集成）🔧
    ↓
Task 02: 设计系统与基础UI组件库 🎨
    ↓
Task 03: 本地数据库与数据模型 + Mock数据服务 🗄️
    ↓
    ├──────────────────────────────────────┬──────────────────────────┐
    ↓ (可并行-数据准备)                    ↓ (可并行-后端)           ↓ (可并行-前端)
Task 04a: POI 种子数据采集 🗄️            Task 04d: 后端服务        Task 05: 用户注册与登录 🎨
    ↓                                      (Supabase Auth) ⚙️        (使用Mock Auth)
Task 04b: 图片与描述数据获取 🗄️            ↓                        ↓
    ↓                                      (真实Auth准备好后)        Task 06: 主导航框架 🎨
Task 04c: 住宿数据爬取与数据打包 🗄️        ↓                        (使用Mock数据)
    ↓                                      集成真实Auth              ↓
    └──────────────────────────────────────┴──────────────────────────┘
                    ↓
         (前端使用Mock数据继续开发)
                    ↓
    ├──────────────────────────────────────┬──────────────────────────┐
    ↓ (并行-后端)                          ↓ (并行-前端Mock)         ↓ (并行-前端Mock)
Task 07: 免费地图集成 ⚙️                  Task 09: 灵感导入功能 🎨  Task 10: 城市筛选 🎨
(OpenStreetMap)                           (Mock解析)                (Mock POI列表)
    ↓                                      ↓                        ↓
Task 08: POI 数据服务 ⚙️                  ↓                        Task 11: POI卡片滑动 🎨
(Overpass API + 本地查询)                 ↓                        (Mock卡片数据)
    ↓                                      ↓                        ↓
    └──────────────────────────────────────┴──────────────────────────┘
                    ↓
         (集成真实API，替换Mock)
                    ↓
Task 12: 基础行程生成算法 🔄
(前期Mock数据测试，后期真实API)
    ↓
Task 13: 行程列表视图与基础编辑 🎨
    ↓
Task 14: 地图视图与地图编辑 🔄
    ↓
Task 15: 行程实时重排功能 🔄
    ↓
Task 16: 汇率与签证信息功能 ⚙️
    ↓
Task 17: 航班搜索外链跳转 🎨
    ↓
Task 18: 行程分享与导出 🎨
    ↓
Task 19: 离线缓存完善与错误处理强化 🔄
    ↓
Task 20: 性能优化与体验打磨 🔄
    ↓
Task 21: 测试与错误修复 🔄
    ↓
Task 22: 发布准备与上线 🔧
```

### 2.2 并行开发时间线

| 时间段 | 前端开发 🎨 | 后端开发 ⚙️ | 数据准备 🗄️ |
|--------|-----------|-----------|-----------|
| Week 1-2 | Task 01-02 基础设施 | - | - |
| Week 3 | Task 03 (含Mock Service) | - | - |
| Week 4-5 | Task 05-06 (用Mock Auth + Mock POI) | Task 04d Supabase Auth | Task 04a/b/c 数据采集 |
| Week 6-8 | Task 09-11 (用Mock数据) | Task 07-08 地图和POI服务 | - |
| Week 9 | **集成真实API** | 配合前端联调 | - |
| Week 10+ | Task 12-22 (使用真实数据) | 持续优化API性能 | - |

> **并行优化说明**：
> - Week 4-5：前端、后端、数据准备三线并行，节省约 **5-7 个工作日**
> - Week 6-8：前端UI开发与后端API开发并行，节省约 **4-6 个工作日**
> - 前端使用Mock数据可以不受后端进度影响，持续推进UI和交互开发
> - 通过并行化总共可节省约 **9-13 个工作日**

---

## 3. 详细任务说明

---

### Task 01：项目初始化与工程配置（含 Sentry 基础集成）

**前置任务**：无（起始任务）  
**预计工期**：2天  
**适用 Cursor Rules**：`typescript.mdc` · `eslint.mdc` · `react-native.mdc` · `git.mdc`

#### 3.1.1 开发内容

1. **初始化 React Native 项目**
   ```bash
   npx react-native init JTraveller --template react-native-template-typescript
   ```
   - 配置 Bundle ID：`com.yourname.jtraveller`（iOS）
   - 配置 Application ID：`com.yourname.jtraveller`（Android）

2. **安装核心依赖**
   ```bash
   # 导航
   npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
   npm install react-native-screens react-native-safe-area-context
   
   # 状态管理
   npm install zustand
   
   # 数据库
   npm install @nozbe/watermelondb
   npm install @nozbe/with-observables
   
   # 网络请求
   npm install axios
   
   # 本地存储（KV）
   npm install @react-native-async-storage/async-storage
   
   # 文件系统
   npm install react-native-fs
   
   # 工具库
   npm install dayjs lodash react-native-uuid
   npm install @types/lodash
   
   # 错误监控（尽早集成，贯穿整个开发周期）
   npm install @sentry/react-native
   ```

3. **工程配置**
   - 使用expo来搭建react-native项目，一定要这么做，zhe'hen'zhong
   - 配置 ESLint + Prettier（`.eslintrc.js`, `.prettierrc`）
   - 配置 TypeScript `tsconfig.json`（`strict: true`）
   - 配置路径别名（`@/components`, `@/services`, `@/stores` 等）
   - 配置 `.env.development` 和 `.env.production`
   - 安装 `react-native-config` 管理环境变量
   - 初始化 Git 仓库，配置 `.gitignore`

4. **配置 Sentry 错误监控**
   - 注册 Sentry 个人免费账号（5000 events/月）
   - 在 `App.tsx` 中初始化 `Sentry.init({ dsn: Config.SENTRY_DSN })`
   - 配置 `.env` 中添加 `SENTRY_DSN`
   - 验证 Sentry Dashboard 可接收测试错误

5. **建立完整目录结构**（参照 Architecture.md 第 10.2 节）

6. **Git 首次提交**：`feat: initial project setup with sentry`

#### 3.1.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| iOS 运行 | `npx react-native run-ios` | 模拟器启动，显示默认页面 |
| Android 运行 | `npx react-native run-android` | 模拟器/真机启动，显示默认页面 |
| TypeScript 检查 | `npx tsc --noEmit` | 零报错 |
| ESLint 检查 | `npm run lint` | 零 Error（警告可接受）|
| 路径别名 | 在 App.tsx 中 `import '@/utils/xxx'` | 无编译报错 |
| 环境变量 | 在 App.tsx 中打印 `Config.ENV` | 控制台输出 `development` |
| Sentry 集成 | 在代码中触发 `Sentry.captureException(new Error('test'))` | Sentry Dashboard 出现该测试错误 |

---

### Task 02：设计系统与基础UI组件库

**前置任务**：Task 01（项目可运行）  
**预计工期**：2-3天  
**适用 Cursor Rules**：`react-native.mdc` · `react.mdc` · `typescript.mdc`

#### 3.2.1 开发内容

**⚠️ 重要**：本任务是全局样式变量化的基础，必须严格执行，确保全App视觉一致。

1. **安装 UI 相关依赖**

   ```bash
   # 基础UI库（Material Design组件）
   npm install react-native-paper
   
   # 可选：NativeWind（Tailwind-like utility classes）
   npm install nativewind
   npm install --dev tailwindcss
   
   # 底部弹窗组件（高质量开源库）
   npm install @gorhom/bottom-sheet
   npm install react-native-reanimated react-native-gesture-handler
   
   # 错误边界
   npm install react-native-error-boundary
   
   # SVG支持（用于图标和占位图）
   npm install react-native-svg
   ```

2. **定义全局主题系统（`src/constants/theme.ts`）- 必须先行**

   **严格按照Neo-Minimalism设计理念定义**（参照 Architecture.md 第 6.1.1 节）：
   
   ```typescript
   // src/constants/theme.ts
   export const theme = {
     // 色彩系统（浅色/深色双主题）
     colors: {
       light: {
         primary: '#FF6B35',        // 主品牌橙色
         secondary: '#004E89',      // 辅助深蓝
         accent: '#F7B801',         // 强调黄色
         surface: '#FFFFFF',        // 卡片背景
         background: '#F7F9FB',     // 页面背景
         text: '#1A1A1A',           // 主文本
         textSecondary: '#6B7280',  // 次要文本
         textTertiary: '#9CA3AF',   // 三级文本
         border: '#E5E7EB',         // 边框
         divider: '#F3F4F6',        // 分割线
         success: '#10B981',
         warning: '#F59E0B',
         error: '#EF4444',
         info: '#3B82F6',
       },
       dark: {
         primary: '#FF8A5B',
         secondary: '#0077B6',
         accent: '#FFD60A',
         surface: '#1F2937',
         background: '#111827',
         text: '#F9FAFB',
         textSecondary: '#D1D5DB',
         textTertiary: '#9CA3AF',
         border: '#374151',
         divider: '#1F2937',
         success: '#34D399',
         warning: '#FBBF24',
         error: '#F87171',
         info: '#60A5FA',
       }
     },
     
     // 圆角系统
     radius: {
       xs: 4,    // 标签
       sm: 8,    // 小组件（按钮、输入框）
       md: 12,   // 卡片
       lg: 16,   // 底部弹窗
       xl: 24,   // 全屏模态
       full: 999, // 完全圆形
     },
     
     // 卡片阴影（Neo-Minimalism特征：轻微阴影）
     shadows: {
       none: {},
       sm: {
         shadowColor: '#000',
         shadowOffset: { width: 0, height: 1 },
         shadowOpacity: 0.05,
         shadowRadius: 2,
         elevation: 1,
       },
       card: {
         shadowColor: '#000',
         shadowOffset: { width: 0, height: 2 },
         shadowOpacity: 0.08,
         shadowRadius: 8,
         elevation: 3,
       },
       cardHover: {
         shadowColor: '#000',
         shadowOffset: { width: 0, height: 4 },
         shadowOpacity: 0.12,
         shadowRadius: 12,
         elevation: 5,
       },
       lg: {
         shadowColor: '#000',
         shadowOffset: { width: 0, height: 8 },
         shadowOpacity: 0.15,
         shadowRadius: 16,
         elevation: 8,
       },
     },
     
     // 间距系统（严格8倍数）
     spacing: {
       xs: 4,
       sm: 8,
       md: 12,
       lg: 16,
       xl: 20,
       xxl: 24,
       xxxl: 32,
       xxxxl: 48,
     },
     
     // 字体系统
     typography: {
       h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 36 },
       h2: { fontSize: 24, fontWeight: '600' as const, lineHeight: 32 },
       h3: { fontSize: 20, fontWeight: '600' as const, lineHeight: 28 },
       body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
       bodyBold: { fontSize: 16, fontWeight: '600' as const, lineHeight: 24 },
       caption: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
       label: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
     },
   };
   
   export type Theme = typeof theme;
   ```
   
   **强制规则**（Code Review必查项）：
   - ❌ **禁止**在任何组件中硬编码颜色值（如 `backgroundColor: '#FF6B35'`）
   - ✅ **必须**使用主题变量（如 `backgroundColor: theme.colors.light.primary`）
   - ❌ **禁止**硬编码间距（如 `marginTop: 16`）
   - ✅ **必须**使用间距变量（如 `marginTop: theme.spacing.lg`）
   - ✅ 所有卡片**必须**使用 `theme.shadows.card`
   - ✅ 所有圆角**必须**使用 `theme.radius.*`

3. **实现主题上下文（`src/theme/ThemeProvider.tsx`）**
   - 基于 React Context 提供全局主题
   - `useTheme()` Hook 访问当前主题颜色
   - 监听系统深色模式自动切换

4. **实现基础原子组件**（参照 Architecture.md 第 5.2.1 节）
   - `AppText`, `AppButton`, `AppCard`, `AppInput`
   - `AppAvatar`, `AppBadge`, `AppDivider`, `AppTag`
   - `AppSkeleton`（骨架屏）, `AppIcon`

5. **实现全局功能组件**（参照 Architecture.md 第 5.2.3 节）
   - `Toast`（底部轻提示，4种类型）
   - `LoadingOverlay`（全屏加载蒙层）
   - `BottomSheet`（底部弹出抽屉，基于 `@gorhom/bottom-sheet`）
   - `ConfirmDialog`（确认对话框）
   - `NetworkStatusBar`（离线状态顶部条）
   - `ErrorFallback`（崩溃降级 UI）
   - 安装 `react-native-error-boundary` 并配置 `ErrorBoundary`

6. **ComponentGallery 展示页**（仅开发调试用，后续可删除）

#### 3.2.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 所有组件渲染 | 打开 ComponentGallery 页面 | 所有组件正常显示，无崩溃 |
| 深色模式切换 | 切换系统深色模式 | 全部颜色正确切换，无白色残留 |
| Toast 显示 | 在 Gallery 中触发各类 Toast | 成功/失败/警告/信息样式均正确 |
| AppButton loading | 点击 loading 状态按钮 | 显示 spinner，不可再次点击 |
| ErrorBoundary | 在 Gallery 中触发 throw Error | 显示 ErrorFallback UI，不白屏 |
| TypeScript 检查 | `npx tsc --noEmit` | 零报错 |

---

### Task 03：本地数据库与数据模型 + Mock数据服务

**前置任务**：Task 02（组件库完成，数据模型确认后不再变更表结构）  
**预计工期**：3天  
**任务类型**：🗄️ 数据 + 🔧 基础设施  
**适用 Cursor Rules**：`sqlite.mdc` · `typescript.mdc` · `zod.mdc`

#### 3.3.1 开发内容

**⚠️ 关键任务**：本任务定义全局数据契约，所有后续开发必须严格遵守。

1. **配置 WatermelonDB**
   - 原生层配置（iOS Podfile + Android build.gradle）
   - 数据库适配器配置（SQLiteAdapter）

2. **定义全局数据契约（`src/types/DataContract.ts`）**

   **重要**：此文件定义全应用统一数据结构，以下接口不可随意修改：
   
   ```typescript
   // src/types/DataContract.ts
   
   /**
    * 全局数据契约：POI（兴趣点）
    * 
    * 数据来源标识规则：
    * - 'osm': OpenStreetMap/Overpass API（免费真实数据）
    * - 'manual': 手动录入/Python脚本采集
    * - 'llm': LLM生成（如Spider_XHS解析）
    * - 'mock': 前端开发Mock数据
    */
   export interface POI {
     id: string;
     name: string;
     city: string;
     category: 'attraction' | 'food' | 'accommodation';
     lat: number;
     lng: number;
     rating?: number;              // 0-5
     avgPrice?: number;            // 人均消费（元）
     visitDuration?: number;       // 建议游玩时长（分钟）
     description?: string;
     images: POIImage[];
     openingHours?: OpenPeriod[];
     dataSource: 'osm' | 'manual' | 'llm' | 'mock';  // 数据来源标识
     osmId?: string;
     createdAt: number;
     updatedAt: number;
   }
   
   export interface POIImage {
     url: string;
     source: 'pexels' | 'flickr' | 'wikimedia' | 'unsplash' | 'mock';
     attribution?: string;         // 摄影师/作者名
     license?: string;             // 许可证类型
   }
   
   export interface OpenPeriod {
     dayOfWeek: number;            // 1-7 (周一到周日)
     openTime: string;             // "HH:MM"
     closeTime: string;
   }
   
   export interface User {
     id: string;
     phone: string;
     nickname: string;
     travelStyle: 'budget' | 'balanced' | 'luxury';
     interests: string[];
   }
   
   export interface Trip {
     id: string;
     userId: string;
     title: string;
     cities: string[];
     startDate: string;            // YYYY-MM-DD
     endDate: string;
     status: 'planning' | 'active' | 'completed';
     budget?: number;
     dailyPlans: DailyPlan[];
     shareToken?: string;
     clonedFrom?: string;
     createdAt: number;
     updatedAt: number;
   }
   
   export interface DailyPlan {
     id: string;
     tripId: string;
     day: number;                  // 第几天（1-based）
     date: string;                 // YYYY-MM-DD
     city: string;
     items: ItineraryItem[];
   }
   
   export interface ItineraryItem {
     id: string;
     dailyPlanId: string;
     poiId?: string;               // 可选：非POI类型（如交通）无此字段
     poi?: POI;                    // 关联的POI对象（查询时填充）
     sequence: number;
     startTime: string;            // "HH:MM"
     endTime?: string;
     type: 'poi' | 'transport' | 'accommodation';
     notes?: string;
     isCompleted: boolean;         // 打卡状态
   }
   
   export interface InspirationImport {
     id: string;
     userId: string;
     sourceUrl: string;
     platform: 'xiaohongshu' | 'weibo' | 'instagram' | 'manual';
     status: 'parsing' | 'completed' | 'failed';
     pois: POI[];
     usedSample?: boolean;         // 是否使用样本缓存（调试用）
     createdAt: number;
   }
   
   export interface UserPOIDecision {
     id: string;
     userId: string;
     poiId: string;
     action: 'must_go' | 'candidate' | 'excluded';
     sessionId: string;
     createdAt: number;
   }
   ```

3. **定义全部 Schema（`src/database/schema.ts`）**

   严格按照 Architecture.md 第 3.1 节数据模型创建以下表：

   | 表名 | 对应模型 | 关键字段 |
   |------|---------|---------|
   | `users` | User | id, phone, nickname, travel_style, interests |
   | `pois` | POI | id, name, category, city, lat, lng, data_source, osm_id |
   | `poi_images` | POIImage | poi_id, url, source, license, attribution |
   | `opening_hours` | OpenPeriod | poi_id, day_of_week, open_time, close_time |
   | `inspiration_imports` | InspirationImport | user_id, source_url, platform, status, used_sample |
   | `import_poi_links` | 关联表 | import_id, poi_id |
   | `user_poi_decisions` | UserPOIDecision | user_id, poi_id, action, session_id |
   | `filter_sessions` | FilterSession | user_id, selected_cities, selected_tags |
   | `trips` | Trip | user_id, title, cities, status, share_token |
   | `daily_plans` | DailyPlan | trip_id, day, date, city |
   | `itinerary_items` | ItineraryItem | daily_plan_id, poi_id, sequence, start_time, type |
   | `exchange_rate_cache` | ExchangeRate | base_currency, rates_json, expires_at |
   | `osm_cache` | OSMCache | query_hash, result_json, expires_at |

4. **实现数据访问对象（DAOs）**
   ```
   src/database/dao/
   ├── UserDAO.ts        # 用户 CRUD
   ├── POIDAO.ts         # POI 查询（按城市、分类、关键词）
   ├── DecisionDAO.ts    # 决策记录读写
   ├── TripDAO.ts        # 行程及嵌套数据完整 CRUD
   ├── InspirationDAO.ts # 灵感导入记录
   └── CacheDAO.ts       # OSM 查询缓存 / 汇率缓存读写
   ```

5. **数据库初始化与应用启动集成**
   - App.tsx 中异步初始化数据库（不阻塞 UI）
   - 开发环境插入测试种子数据（3个城市、30条 POI，**必须符合全局数据契约**）

6. **创建Mock数据服务层（`src/services/mock/`）**
   
   **重要**：Mock数据是前后端分离开发的关键，让前端可以在后端API未就绪时独立开发。
   
   ```typescript
   // src/services/mock/MockConfig.ts
   export const USE_MOCK = __DEV__ && process.env.USE_MOCK === 'true';
   export const USE_SAMPLE_CACHE = __DEV__ && process.env.USE_SAMPLE_CACHE === 'true';
   export const UX_MOCK = __DEV__ && process.env.UX_MOCK === 'true';
   
   export const MOCK_DELAYS = {
     xhsParser: 3000,        // 模拟小红书解析：3秒
     poiSearch: 500,         // 模拟POI搜索：0.5秒
     auth: 1000,             // 模拟登录：1秒
     routePlanning: 1500,    // 模拟路线规划：1.5秒
   };
   
   // src/services/mock/MockData.ts
   import { POI, User, Trip } from '@/types/DataContract';
   
   /**
    * Mock数据库
    * 
    * ⚠️ 重要规则：
    * 1. 所有Mock数据必须100%符合DataContract定义的接口
    * 2. dataSource必须标注为'mock'
    * 3. 数据结构与真实API返回的数据完全一致
    * 4. 切换到真实API时，UI代码无需任何修改
    */
   export const MockData = {
     // Mock POI数据（30条测试数据，覆盖3个城市）
     pois: [
       {
         id: 'mock_poi_001',
         name: '故宫博物院',
         city: '北京',
         category: 'attraction' as const,
         lat: 39.9163,
         lng: 116.3972,
         rating: 4.8,
         avgPrice: 60,
         visitDuration: 180,
         description: '明清两代的皇宫，世界文化遗产，藏品丰富。',
         images: [
           { 
             url: 'https://via.placeholder.com/400x300?text=Gugong', 
             source: 'mock' as const, 
             attribution: 'Mock Data',
             license: 'CC0'
           }
         ],
         openingHours: [
           { dayOfWeek: 2, openTime: '08:30', closeTime: '17:00' },
           { dayOfWeek: 3, openTime: '08:30', closeTime: '17:00' },
           { dayOfWeek: 4, openTime: '08:30', closeTime: '17:00' },
           { dayOfWeek: 5, openTime: '08:30', closeTime: '17:00' },
           { dayOfWeek: 6, openTime: '08:30', closeTime: '17:00' },
         ],
         dataSource: 'mock' as const,
         osmId: 'way/12345678',
         createdAt: Date.now(),
         updatedAt: Date.now(),
       },
       {
         id: 'mock_poi_002',
         name: '天坛公园',
         city: '北京',
         category: 'attraction' as const,
         lat: 39.8828,
         lng: 116.4067,
         rating: 4.7,
         avgPrice: 30,
         visitDuration: 120,
         description: '明清两代皇帝祭天祈谷的场所，古建筑群。',
         images: [
           { url: 'https://via.placeholder.com/400x300?text=Tiantan', source: 'mock' as const, attribution: 'Mock Data', license: 'CC0' }
         ],
         openingHours: [
           { dayOfWeek: 1, openTime: '06:00', closeTime: '22:00' },
         ],
         dataSource: 'mock' as const,
         createdAt: Date.now(),
         updatedAt: Date.now(),
       },
       // ... 添加更多Mock POI（北京10条、上海10条、东京10条）
     ] as POI[],
     
     // Mock 用户数据
     users: [
       {
         id: 'mock_user_001',
         phone: '13800138000',
         nickname: '测试用户',
         travelStyle: 'balanced' as const,
         interests: ['美食', '文化', '自然']
       }
     ] as User[],
     
     // Mock 行程数据
     trips: [
       {
         id: 'mock_trip_001',
         userId: 'mock_user_001',
         title: '北京三日游',
         cities: ['北京'],
         startDate: '2026-04-01',
         endDate: '2026-04-03',
         status: 'planning' as const,
         budget: 2000,
         dailyPlans: [
           {
             id: 'mock_daily_001',
             tripId: 'mock_trip_001',
             day: 1,
             date: '2026-04-01',
             city: '北京',
             items: [
               {
                 id: 'mock_item_001',
                 dailyPlanId: 'mock_daily_001',
                 poiId: 'mock_poi_001',
                 sequence: 1,
                 startTime: '09:00',
                 endTime: '12:00',
                 type: 'poi' as const,
                 isCompleted: false,
               }
             ]
           }
         ],
         createdAt: Date.now(),
         updatedAt: Date.now(),
       }
     ] as Trip[],
     
     // 辅助方法：按城市筛选POI
     getPOIs(city?: string, category?: 'attraction' | 'food' | 'accommodation'): POI[] {
       return this.pois.filter(poi => 
         (!city || poi.city === city) && 
         (!category || poi.category === category)
       );
     },
     
     // 辅助方法：按ID获取POI
     getPOIById(id: string): POI | undefined {
       return this.pois.find(p => p.id === id);
     },
   };
   
   // src/services/mock/MockPOIService.ts
   export class MockPOIService {
     async getCityPOIs(city: string, category?: 'attraction' | 'food' | 'accommodation'): Promise<POI[]> {
       // 模拟网络延迟（用于调试Loading状态）
       if (UX_MOCK) {
         await new Promise(resolve => setTimeout(resolve, MOCK_DELAYS.poiSearch));
       }
       
       console.log(`[MOCK DATA] 返回 ${city} 的POI（category: ${category || 'all'}）`);
       return MockData.getPOIs(city, category);
     }
     
     async searchPOIs(keyword: string): Promise<POI[]> {
       if (UX_MOCK) {
         await new Promise(resolve => setTimeout(resolve, MOCK_DELAYS.poiSearch));
       }
       
       console.log(`[MOCK DATA] 搜索POI关键词: ${keyword}`);
       return MockData.pois.filter(poi => 
         poi.name.includes(keyword) || poi.description?.includes(keyword)
       );
     }
     
     async getPOIDetail(poiId: string): Promise<POI> {
       if (UX_MOCK) {
         await new Promise(resolve => setTimeout(resolve, 200));
       }
       
       const poi = MockData.getPOIById(poiId);
       if (!poi) throw new Error('POI not found');
       
       console.log(`[MOCK DATA] 获取POI详情: ${poi.name}`);
       return poi;
     }
   }
   
   // src/services/mock/MockAuthService.ts
   export class MockAuthService {
     async sendOTP(phone: string): Promise<void> {
       console.log(`[MOCK AUTH] 发送验证码到 ${phone}: 123456`);
       if (UX_MOCK) {
         await new Promise(resolve => setTimeout(resolve, MOCK_DELAYS.auth));
       }
     }
     
     async verifyOTP(phone: string, code: string): Promise<Session> {
       if (code === '123456') {
         console.log(`[MOCK AUTH] 验证通过，返回Mock Session`);
         return {
           userId: 'mock_user_001',
           token: 'mock_token_' + Date.now(),
           expiresAt: Date.now() + 86400000
         };
       }
       throw new Error('验证码错误');
     }
     
     async signOut(): Promise<void> {
       console.log(`[MOCK AUTH] 退出登录`);
     }
     
     async getSession(): Promise<Session | null> {
       // Mock模式下，从AsyncStorage读取Session
       return null;
     }
   }
   ```

7. **Service工厂模式（自动切换Mock/真实服务）**
   
   ```typescript
   // src/services/ServiceFactory.ts
   import { USE_MOCK } from './mock/MockConfig';
   import { MockPOIService } from './mock/MockPOIService';
   import { RealPOIService } from './POIService';
   import { MockAuthService } from './mock/MockAuthService';
   import { RealAuthService } from './AuthService';
   
   /**
    * 服务工厂：根据环境变量自动切换Mock/真实服务
    * 
    * 优点：
    * 1. UI代码完全无感知，调用方式相同
    * 2. 切换服务只需修改.env文件
    * 3. 便于自动化测试
    */
   export class ServiceFactory {
     static getPOIService() {
       const service = USE_MOCK ? new MockPOIService() : new RealPOIService();
       console.log(`[ServiceFactory] POIService模式: ${USE_MOCK ? 'MOCK' : 'REAL'}`);
       return service;
     }
     
     static getAuthService() {
       const service = USE_MOCK ? new MockAuthService() : new RealAuthService();
       console.log(`[ServiceFactory] AuthService模式: ${USE_MOCK ? 'MOCK' : 'REAL'}`);
       return service;
     }
   }
   
   // 使用示例（在任何组件或页面中）
   const poiService = ServiceFactory.getPOIService();
   const pois = await poiService.getCityPOIs('北京'); // 自动使用Mock或真实服务
   ```

8. **样本缓存库（Sample Library）- 用于LLM数据Mock**
   
   ```typescript
   // src/services/mock/SampleLibrary.ts
   import { InspirationImport, POI } from '@/types/DataContract';
   
   /**
    * 样本缓存库：预置典型的LLM解析结果
    * 
    * 用途：
    * 1. 避免在UI开发阶段反复调用昂贵的LLM API
    * 2. 提供10-20条典型解析结果，覆盖不同场景
    * 3. 通过USE_SAMPLE_CACHE环境变量控制
    * 
    * 添加新样本流程：
    * 1. 在正式环境调用真实LLM解析
    * 2. 复制解析结果JSON
    * 3. 添加到samples数组（修改dataSource为'mock'）
    */
   export const SampleLibrary = {
     samples: [
       {
         id: 'sample_import_001',
         userId: 'mock_user_001',
         sourceUrl: 'https://www.xiaohongshu.com/explore/xxxx',
         platform: 'xiaohongshu' as const,
         status: 'completed' as const,
         usedSample: true,
         pois: [
           MockData.getPOIById('mock_poi_001')!,
           MockData.getPOIById('mock_poi_002')!,
           // ... 3-5个POI
         ],
         createdAt: Date.now(),
       },
       // ... 添加更多样本（10-20条）
     ] as InspirationImport[],
     
     getByUrl(url: string): InspirationImport | null {
       return this.samples.find(s => s.sourceUrl === url) || null;
     },
     
     getRandom(): InspirationImport {
       return this.samples[Math.floor(Math.random() * this.samples.length)];
     },
   };
   ```

9. **配置环境变量**
   
   ```bash
   # .env.development（前端开发阶段）
   USE_MOCK=true              # 使用Mock数据服务
   USE_SAMPLE_CACHE=true      # LLM解析使用样本库
   UX_MOCK=true               # 模拟网络延迟（用于调试Loading）
   
   # .env.integration（前后端集成测试）
   USE_MOCK=false             # 使用真实免费API
   USE_SAMPLE_CACHE=true      # LLM仍用样本（节省成本）
   UX_MOCK=false              # 真实网络速度
   
   # .env.production（正式发布）
   USE_MOCK=false
   USE_SAMPLE_CACHE=false     # 使用真实LLM解析
   UX_MOCK=false
   ```

#### 3.3.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 数据库初始化 | 启动应用，查看日志 | 日志输出 "Database initialized" |
| 所有表存在 | 用 DB Browser for SQLite 打开数据库文件 | 全部13张表存在 |
| User CRUD | 调用 UserDAO 插入/查询/更新用户 | 数据正确存储和读取 |
| POI CRUD | 调用 POIDAO 批量插入30条 POI | 查询返回30条记录 |
| Trip 嵌套查询 | 插入一条行程及其 DailyPlan + Items | 通过 TripDAO 关联查询到完整树形结构 |
| 缓存写入读取 | 向 CacheDAO 写入一条 OSM 缓存 | 读取返回相同内容，过期后返回 null |
| **Mock服务验证** | 设置 `USE_MOCK=true`，调用 `ServiceFactory.getPOIService().getCityPOIs('北京')` | 返回Mock数据（30条POI），无需真实API |
| **Mock切换验证** | 设置 `USE_MOCK=false`（暂时返回空，后续任务实现真实API） | 代码能正常切换，不报错 |

---

### Task 04a：POI 种子数据采集（Python 脚本）

**前置任务**：Task 03（数据库 Schema 已定义，Python 脚本按此写入数据）  
**预计工期**：2天  
**任务类型**：🗄️ 数据准备  
**可并行**：✅ 与 Task 04d（后端服务搭建）+ Task 05-06（前端开发）并行  
**适用 Cursor Rules**：`python.mdc` · `requests.mdc` · `sqlite.mdc` · `pytest.mdc`

> **并行说明**：此任务是数据准备工作，前端在此期间使用Mock数据继续开发，互不阻塞。

#### 3.4a.1 开发内容

本任务用 Python 脚本通过 Overpass API 采集 POI 基础数据。

1. **安装 Python 依赖**
   ```bash
   pip install requests
   ```

2. **编写 Overpass API 批量采集脚本（`scripts/fetch_osm_pois.py`）**

   目标城市：北京、上海、东京、首尔、曼谷（5个热门城市）

   查询类型：
   ```python
   # 景点查询
   ATTRACTION_TAGS = ["tourism=attraction", "tourism=museum", "tourism=artwork",
                      "tourism=viewpoint", "tourism=zoo", "tourism=theme_park"]
   # 美食查询
   FOOD_TAGS = ["amenity=restaurant", "amenity=cafe", "amenity=bar",
                "amenity=food_court", "amenity=fast_food"]
   # 住宿查询
   ACCOMMODATION_TAGS = ["tourism=hotel", "tourism=hostel", "tourism=guest_house",
                         "tourism=motel"]
   ```

   每城市每类别限制采集最多50条，请求间隔 ≥ 1.5秒（遵守 Overpass 使用规范）。

3. **编写 Wikipedia 描述获取脚本（`scripts/fetch_wiki_descriptions.py`）**
   ```python
   url = f"https://zh.wikipedia.org/api/rest_v1/page/summary/{poi_name}"
   # 获取 extract 字段作为 POI 描述
   ```

4. **编写签证静态数据文件（`assets/data/visa_data.json`）**

   格式：
   ```json
   [
     {
       "id": "CN_JP",
       "destinationCountry": "日本",
       "passportNationality": "CN",
       "visaType": "visa_required",
       "maxStayDays": 90,
       "notes": "需提前办理签证，单次/多次可选...",
       "updatedAt": 1700000000
     }
   ]
   ```
   覆盖：中国护照前往20个热门旅游目的地的签证信息。

#### 3.4a.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| Overpass 采集成功 | 运行 `fetch_osm_pois.py` | 输出日志显示每城市采集到 POI 数量，无请求失败 |
| Wikipedia 描述获取 | 运行 `fetch_wiki_descriptions.py` | 50% 以上景点获取到中文描述 |
| 签证数据 | 查看 visa_data.json | 包含至少20个国家/地区条目 |

---

### Task 04b：图片与描述数据获取（Python 脚本）

**前置任务**：Task 04a（POI 基础数据已采集，图片按 POI 名称获取）  
**预计工期**：2天  
**适用 Cursor Rules**：`python.mdc` · `requests.mdc` · `pillow.mdc` · `pytest.mdc`

#### 3.4b.1 开发内容

1. **安装 Python 依赖**
   ```bash
   pip install Pillow flickrapi
   ```

2. **编写多源图片获取脚本（`scripts/fetch_images.py`）**

   按优先级依次尝试，成功即停止，最大化图片覆盖率：

   ```python
   # 优先级1: Pexels API（★最优，无速率限制）
   # 注册: https://www.pexels.com/api/
   def fetch_pexels(poi_name: str, api_key: str) -> list[dict]:
       resp = requests.get(
           "https://api.pexels.com/v1/search",
           params={"query": poi_name, "per_page": 3},
           headers={"Authorization": api_key}
       )
       return [{"url": p["src"]["medium"], "attribution": p["photographer"],
                "source": "pexels", "license": "Pexels License"} for p in resp.json()["photos"]]

   # 优先级2: Flickr API（次优，地标图片极丰富）
   # 注册: https://www.flickr.com/services/apps/create/
   def fetch_flickr(poi_name: str, api_key: str) -> list[dict]:
       resp = requests.get(
           "https://www.flickr.com/services/rest/",
           params={"method": "flickr.photos.search", "api_key": api_key,
                   "text": poi_name, "sort": "relevance", "per_page": 3,
                   "format": "json", "nojsoncallback": 1,
                   "license": "1,2,4,5,7,9,10"} # CC/公域授权
       )
       # 构建图片 URL: https://live.staticflickr.com/{server}/{id}_{secret}_b.jpg
       ...

   # 优先级3: Wikimedia Commons（无需 Key）
   def fetch_wikimedia(poi_name: str) -> list[dict]:
       params = {"action": "query", "format": "json",
                 "prop": "pageimages", "titles": poi_name, "pithumbsize": 800}
       # 响应包含 thumbnail.source (图片URL)，attribution 信息
       ...

   # 优先级4: Unsplash（50 req/hr）
   def fetch_unsplash(poi_name: str, access_key: str) -> list[dict]:
       resp = requests.get(
           "https://api.unsplash.com/photos/random",
           params={"query": poi_name, "count": 2},
           headers={"Authorization": f"Client-ID {access_key}"}
       )
       ...
   ```

#### 3.4b.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| Pexels 图片获取 | 运行 `fetch_images.py`（Pexels 优先） | 70% 以上 POI 从 Pexels 获取到图片 URL |
| Flickr 图片获取 | 查看 `fetch_images.py` 日志 | Pexels 未覆盖的 POI 通过 Flickr/Wikimedia 补充，总覆盖率 ≥85% |
| Wikimedia 降级 | 临时屏蔽 Pexels/Flickr Key 后运行 | 仍能从 Wikimedia 获取图片，不报错退出 |
| 图片 Attribution | 查看输出数据 | 每张图片有 source/license/attribution 字段 |

---

### Task 04c：住宿数据爬取与数据打包（Python 脚本）

**前置任务**：Task 04b（POI 基础数据和图片数据已就绪，住宿数据合并后统一打包）  
**预计工期**：2天  
**适用 Cursor Rules**：`python.mdc` · `requests.mdc` · `beautifulsoup4.mdc` · `sqlite.mdc` · `pytest.mdc`

#### 3.4c.1 开发内容

1. **编写酒店数据爬取脚本（多源，`scripts/crawl_hotels.py` / `crawl_airbnb.py`）**

   **携程/Agoda 酒店**（参考 [zhaopeng0103/HotelSpider](https://github.com/zhaopeng0103/HotelSpider)）：
   - 目标：每城市爬取30家酒店基础信息（名称、地址、坐标、星级、价格区间）
   - 图片：存储缩略图 URL（外链），不下载原图，需标注来源
   
   **Booking.com 酒店**（参考 [A-BigTree/hotel_Crawling](https://github.com/A-BigTree/hotel_Crawling)）：
   - 目标：补充国际酒店，每城市20家
   
   **Airbnb 民宿**（[johnbalvin/pyairbnb](https://github.com/johnbalvin/pyairbnb)，可选）：
   ```bash
   pip install pyairbnb
   ```
   ```python
   import pyairbnb
   # 按城市搜索民宿，获取名称/坐标/价格/图片
   results = pyairbnb.search_all(currency="CNY", ne_lat=..., ne_lng=..., sw_lat=..., sw_lng=...)
   ```
   - 目标：每城市10-20家特色民宿，丰富住宿选项
   - 备选：若 pyairbnb 不可用，使用 [Apify Airbnb Scraper](https://apify.com/curious_coder/airbnb-scraper)（云端，需注册免费账户）

2. **编写数据打包脚本（`scripts/build_seed_db.py`）**
   - 将 Task 04a/04b/04c 采集的全部数据写入 SQLite 文件
   - 按 Task 03 定义的表结构写入
   - 输出文件：`assets/data/seed_pois.db`

#### 3.4c.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 住宿数据（酒店） | 运行 `crawl_hotels.py` | 每城市至少20条酒店记录 |
| 住宿数据（民宿） | 运行 `crawl_airbnb.py` | 每城市至少10条 Airbnb 民宿记录 |
| 数据库文件生成 | 运行 `build_seed_db.py` | 生成 `assets/data/seed_pois.db`，文件大小在5-30MB |
| 数据完整性 | 用 DB Browser 打开 seed_pois.db | 共计 5 城市 × (景点50+美食50+住宿40+民宿10) ≈ 750+ 条 POI |
| App 加载种子数据 | App 启动，查询北京 POI | 返回北京 POI 列表（无需联网） |

---

### Task 04d：后端服务搭建（Supabase Auth）

**前置任务**：Task 03（数据库 Schema 已定义，需要与 Auth 用户 ID 关联）  
**预计工期**：2天  
**任务类型**：⚙️ 后端服务  
**可并行**：✅ 与 Task 04a/b/c（种子数据库构建）+ Task 05-06（前端Mock开发）并行  
**适用 Cursor Rules**：`typescript.mdc` · `axios.mdc` · `zod.mdc`

> **并行说明**：前端在此期间使用MockAuthService进行开发，后端Auth准备好后再切换到真实服务。

#### 3.4d.1 开发内容

1. **创建 Supabase 项目**
   - 注册 Supabase 账号，创建新项目
   - 获取 Project URL 和 Anon Key
   - 配置 `.env.development` 和 `.env.production` 中的 Supabase 环境变量

2. **配置 Supabase Auth（Phone OTP）**
   - 在 Supabase Dashboard 启用 Phone Auth
   - 配置短信服务商（推荐阿里云短信 / Twilio）
   - 设置 OTP 有效期（默认 60 秒）
   - 设置发送频率限制（60 秒/次）

3. **安装 Supabase 客户端**
   ```bash
   npm install @supabase/supabase-js
   npm install react-native-url-polyfill
   ```

4. **实现 Supabase 客户端初始化（`src/services/supabase.ts`）**
   ```typescript
   import { createClient } from '@supabase/supabase-js'
   import Config from 'react-native-config'

   export const supabase = createClient(
     Config.SUPABASE_URL!,
     Config.SUPABASE_ANON_KEY!,
     {
       auth: {
         storage: AsyncStorage,
         autoRefreshToken: true,
         persistSession: true,
       },
     }
   )
   ```

5. **实现认证服务（`src/services/AuthService.ts`）**
   ```typescript
   class AuthService {
     async sendOTP(phone: string): Promise<void>
     async verifyOTP(phone: string, token: string): Promise<Session>
     async signOut(): Promise<void>
     async getSession(): Promise<Session | null>
     onAuthStateChange(callback: (event, session) => void): Subscription
   }
   ```

6. **安装安全存储依赖**
   ```bash
   npm install react-native-keychain
   ```

#### 3.4d.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| Supabase 项目创建 | 访问 Supabase Dashboard | 项目可访问，API 正常 |
| OTP 发送 | 调用 `sendOTP('13800138000')` | 手机收到 6 位验证码短信 |
| OTP 验证 | 输入正确验证码调用 `verifyOTP` | 返回有效 Session（含 JWT Token） |
| Session 持久化 | 验证成功后杀掉 App 重新打开 | 自动恢复 Session，无需重新登录 |
| 登出 | 调用 `signOut()` | Session 清除，需重新登录 |
| 环境变量 | 检查 `.env` 文件 | Supabase URL 和 Key 正确配置 |

---

### Task 05：用户注册与登录功能

**前置任务**：Task 03（Mock Service已就绪，可用Mock Auth开发）  
**后续集成**：Task 04d完成后切换到真实Supabase Auth  
**预计工期**：2天  
**任务类型**：🎨 前端（初期Mock，后期集成）  
**适用 Cursor Rules**：`react-native.mdc` · `react.mdc` · `zustand.mdc` · `zod.mdc`

> **前后端分离说明**：
> - 初期使用MockAuthService，验证码固定为"123456"，前端UI和流程可完整开发测试
> - Task 04d完成后，通过ServiceFactory切换到真实Supabase Auth，仅需改环境变量
> - 前端开发不受后端进度影响

#### 3.5.1 开发内容

1. **Zustand 用户状态（`src/stores/userStore.ts`）**

2. **登录页面（`screens/LoginScreen.tsx`）**
   - 手机号输入（+86 国家前缀）
   - 发送验证码按钮（60秒倒计时），调用 `ServiceFactory.getAuthService().sendOTP()`
   - 验证码 6 位输入框，调用 `ServiceFactory.getAuthService().verifyOTP()`
   - **Mock模式开发**：
     * 使用MockAuthService，验证码固定为"123456"
     * 控制台会打印Mock提示信息
     * UI和交互逻辑完全一致，切换到真实Auth时无需修改UI代码

3. **Onboarding 向导（`screens/OnboardingScreen.tsx`）**
   - Step 1：昵称设置（必填，3-12字符）
   - Step 2：旅行风格选择（穷游/品质游/奢华游 单选卡片）
   - Step 3：旅行偏好多选标签（美食/文化/自然/购物/亲子/艺术）
   - 进度条显示（3/3）
   - 完成后保存 UserPreferences 到数据库

4. **登录态持久化**
   - Mock模式：Session存储在AsyncStorage
   - 真实模式：Supabase Auth Session 自动持久化（SDK 内置）
   - JWT Token 存储在 react-native-keychain（系统级安全存储）
   - 应用启动 SplashScreen 中通过 `getAuthService().getSession()` 判断登录态

5. **个人信息页面（基础版）**
   - 展示头像（首字母降级）、昵称、旅行风格
   - 修改偏好标签入口
   - 退出登录按钮（带确认弹窗）

6. **真实Auth集成准备**
   ```typescript
   // 切换到真实Auth只需修改环境变量
   // .env.development
   USE_MOCK=false  // 改为false
   SUPABASE_URL=your_project_url
   SUPABASE_ANON_KEY=your_anon_key
   ```

#### 3.5.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| **Mock模式验证** | 设置`USE_MOCK=true`，输入任意手机号 | 控制台打印Mock提示，验证码为123456 |
| 完成注册（Mock） | 输入123456验证码，完成3步向导 | 进入主页，数据库中 users 表有Mock用户记录 |
| 登录态持久化（Mock） | 注册后杀掉应用重新打开 | 自动进入主页，Session有效无需重新登录 |
| 退出登录 | 点击退出，确认 | 回到登录页，Session 已清除 |
| 偏好已保存 | 退出后重新登录 | 之前设置的旅行风格和偏好正确显示 |
| 表单验证 | 昵称输入空字符串或仅空格 | 显示错误提示，无法进入下一步 |
| **切换真实Auth准备** | 设置`USE_MOCK=false`（Task 04d完成后） | ServiceFactory自动切换到RealAuthService |

---

### Task 06：主导航框架与页面骨架

**前置任务**：Task 03（Mock Service已就绪）  
**预计工期**：1-2天  
**任务类型**：🎨 前端（使用Mock数据）  
**可并行**：✅ 与 Task 04a/b/c/d（数据和后端准备）并行  
**适用 Cursor Rules**：`react-native.mdc` · `react.mdc` · `typescript.mdc`

> **前后端分离说明**：此任务纯前端UI框架，使用Mock用户数据，完全不依赖后端服务。

#### 3.6.1 开发内容

1. **根路由配置（`src/navigation/RootNavigator.tsx`）**

   严格按照 Architecture.md 第 5.1 节导航结构实现：
   - `AuthStack`（未登录）：LoginScreen → OnboardingScreen
   - `MainStack`（已登录）：MainTabNavigator + 模态页面

2. **底部 Tab 导航（4个 Tab）**

   | Tab | 图标 | 名称 |
   |-----|------|------|
   | 1 | compass | 探索 |
   | 2 | map-marker-multiple | 行程 |
   | 3 | airplane | 出行 |
   | 4 | account | 我的 |

3. **页面骨架**（每个页面仅显示标题和占位内容）

   全部页面清单（参照 Architecture.md 第 5.1 节）：
   - ExploreTab: InspirationHomeScreen, ImportInspirationScreen, MyInspirationsScreen, CityFilterScreen, CardSwipeScreen, SwipeResultScreen
   - TripsTab: TripListScreen, TripDetailScreen（含 ListView/MapView 子视图）, TripGeneratingScreen, TripGenerateParamsScreen
   - TravelTab: TravelHomeScreen, FlightSearchScreen, CurrencyScreen, VisaScreen
   - ProfileTab: ProfileScreen, SettingsScreen
   - 模态页: POIDetailScreen, POISearchScreen

4. **页面切换动画配置**

#### 3.6.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 4个 Tab 切换 | 点击底部 Tab | 正确切换，选中状态高亮，图标颜色变化 |
| Stack 页面跳转 | 在骨架页面中点击测试按钮 | 正确进入子页面，有返回箭头 |
| 登录跳转 | 清除 AsyncStorage 后重启 | 自动进入登录页 |
| 深色模式 | 切换系统深色模式 | TabBar 和 NavigationBar 颜色正确切换 |
| 所有页面可访问 | 遍历每个页面入口 | 无页面报错崩溃 |

---

### Task 07：免费地图集成（OpenStreetMap）

**前置任务**：Task 06（导航框架已有地图视图容器，可集成地图组件）  
**预计工期**：2-3天  
**任务类型**：⚙️ 后端服务集成  
**可并行**：✅ 与 Task 09-11（前端Mock开发）并行  
**适用 Cursor Rules**：`react-native.mdc` · `axios.mdc` · `typescript.mdc` · `zod.mdc`

> **并行说明**：地图服务开发期间，前端可以使用静态坐标Mock数据继续开发POI相关UI。

#### 3.7.1 开发内容

1. **安装地图依赖**
   ```bash
   npm install react-native-maps
   cd ios && pod install
   ```

2. **配置 OpenStreetMap 瓦片**

   react-native-maps 默认使用 Google Maps / Apple Maps，需配置 OSM 瓦片：
   ```tsx
   // iOS 使用 UrlTile（基于 Apple Maps 底图 + OSM 覆盖）
   // Android 使用 UrlTile
   <MapView
     mapType="none"           // 不使用内置底图
     customMapStyle={[]}
   >
     <UrlTile
       urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
       maximumZ={19}
       flipY={false}
       // 遵守 OSM Tile Usage Policy：User-Agent 标注
     />
   </MapView>
   ```

3. **封装地图服务（`src/services/MapService.ts`）**

   **Nominatim 地理编码**（地址 → 坐标）：
   ```typescript
   async geocode(query: string): Promise<GeoPoint | null> {
     const resp = await axios.get('https://nominatim.openstreetmap.org/search', {
       params: { q: query, format: 'json', limit: 1 },
       headers: { 'User-Agent': 'JTraveller/1.0 contact@yourmail.com' }
     })
     // 解析响应 ...
   }
   ```

   **OSRM 路线规划**（步行/驾车时间）：
   ```typescript
   async getRoute(from: GeoPoint, to: GeoPoint, mode: 'walk' | 'drive'): Promise<RouteResult> {
     const profile = mode === 'walk' ? 'foot' : 'driving'
     const url = `https://router.project-osrm.org/route/v1/${profile}/${from.lng},${from.lat};${to.lng},${to.lat}`
     const resp = await axios.get(url, { params: { overview: 'simplified' } })
     return {
       durationSeconds: resp.data.routes[0].duration,
       distanceMeters: resp.data.routes[0].distance,
       polyline: resp.data.routes[0].geometry
     }
   }
   ```

4. **地图基础组件（`src/components/molecules/AppMap.tsx`）**
   - OSM 底图 + UrlTile
   - POI 标注（Marker）
   - 路径折线（Polyline）
   - 当前位置标注
   - 地图工具栏（定位按钮、fitBounds）

5. **地图演示页面**（在 TripDetailScreen 骨架中临时集成）
   - 显示3个静态 POI 标注
   - 显示连接路径
   - 测试定位按钮

#### 3.7.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| OSM 瓦片加载 | 打开地图页面 | 显示 OSM 地图（可看到道路、地名），非空白/黑色 |
| 标注显示 | 在地图上添加3个静态 Marker | 3个标注正确显示在对应坐标 |
| 路径连线 | 连接3个 Marker 的 Polyline | 显示彩色路径连线 |
| Nominatim 地理编码 | 调用 `geocode('北京故宫')` | 返回正确坐标（约 lat:39.91, lng:116.39） |
| OSRM 路线 | 调用从天安门到故宫的路线 | 返回步行时间（约 5-10 分钟）和距离 |
| 瓦片版权声明 | 查看地图底部 | 显示 © OpenStreetMap contributors 文字 |

---

### Task 08：POI 数据服务（Overpass API + 本地查询）

**前置任务**：Task 07（地图服务已就绪，POI 数据需要在地图上展示）  
**预计工期**：2-3天  
**任务类型**：⚙️ 后端服务  
**集成时机**：完成后替换Task 03创建的MockPOIService  
**适用 Cursor Rules**：`axios.mdc` · `zod.mdc` · `sqlite.mdc` · `typescript.mdc` · `jest.mdc`

> **前后端分离说明**：
> - 前端在Task 09-11使用MockPOIService开发，不受此任务影响
> - 本任务完成后，通过ServiceFactory切换到真实POI服务
> - 切换时前端UI代码无需修改

#### 3.8.1 开发内容

1. **封装 Overpass API 服务（`src/api/overpassAPI.ts`）**

   ```typescript
   class OverpassAPI {
     private static BASE_URL = 'https://overpass-api.de/api/interpreter'
     private static BACKUP_URL = 'https://overpass.kumi.systems/api/interpreter'
     
     // 按城市边界框查询 POI
     async queryByCity(city: string, tags: string[]): Promise<OSMElement[]>
     
     // 按关键词搜索（景点/美食/住宿）
     async searchNearby(lat: number, lng: number, radius: number, tags: string[]): Promise<OSMElement[]>
     
     // 私有方法：构建 OverpassQL 查询语句
     private buildQuery(bbox: BBox, tags: string[]): string
     
     // 私有方法：解析 OSM 元素为应用 POI 格式
     private parseElement(element: OSMElement): Partial<POI>
   }
   ```

2. **POI 服务（`src/services/POIService.ts`）** - 真实实现

   ```typescript
   class POIService {
     // 获取城市 POI（本地缓存优先，7天后过期重新从 Overpass 拉取）
     async getCityPOIs(city: string, category?: POICategory): Promise<POI[]>
     
     // 搜索 POI（关键词）
     async searchPOIs(keyword: string, city: string): Promise<POI[]>
     
     // 获取 POI 详情（图片按优先级：Pexels → Flickr → Wikimedia → Unsplash）
     async getPOIDetail(poiId: string): Promise<POI>
     
     // 从 Overpass 同步城市数据到本地数据库（后台执行）
     async syncCityData(city: string): Promise<void>
     
     // 丰富 POI 图片（多源按优先级：Pexels★ > Flickr > Wikimedia > Unsplash）
     private async enrichWithImages(poi: POI): Promise<POI>
     
     // 丰富 POI 描述（调用 Wikipedia API）
     private async enrichWithDescription(poi: POI): Promise<POI>
   }
   ```

   **重要**：此真实实现完成后，通过以下方式替换Mock：
   ```typescript
   // src/services/ServiceFactory.ts
   static getPOIService() {
     return USE_MOCK ? new MockPOIService() : new POIService(); // ← 自动切换
   }
   ```

3. **统一图片服务（`src/services/ImageService.ts`）**

   封装多源图片获取逻辑，按优先级瀑布式尝试：
   ```typescript
   class ImageService {
     // 按优先级依次尝试，返回第一个成功的结果
     async fetchImages(keyword: string, count = 3): Promise<POIImage[]> {
       return (
         await this.tryPexels(keyword, count)       // ★ 无速率限制，最优
         || await this.tryFlickr(keyword, count)    // 地标图片丰富，3600/hr
         || await this.tryWikimedia(keyword, count) // 无需 Key，CC 授权
         || await this.tryUnsplash(keyword, count)  // 50/hr，最后备选
         || []
       )
     }
   }
   ```

4. **Pexels 图片 API（`src/api/pexelsAPI.ts`）**
   ```typescript
   // 需要 PEXELS_API_KEY（免费注册：pexels.com/api/）
   async searchImages(keyword: string, perPage = 3): Promise<POIImage[]>
   ```

5. **Flickr 图片 API（`src/api/flickrAPI.ts`）**
   ```typescript
   // 需要 FLICKR_API_KEY（免费注册：flickr.com/services/apps/create/）
   // 仅搜索 CC/公域授权图片（license=1,2,4,5,7,9,10）
   async searchImages(keyword: string, perPage = 3): Promise<POIImage[]>
   ```

6. **Wikimedia 图片服务（`src/api/wikimediaAPI.ts`）**
   ```typescript
   async getImagesForPOI(poiName: string): Promise<POIImage[]>
   ```

7. **Wikipedia 描述服务（`src/api/wikimediaAPI.ts`）**
   ```typescript
   async getDescription(poiName: string, lang = 'zh'): Promise<string | null>
   ```

8. **POI 详情页面（`screens/POIDetailScreen.tsx`）**
   - 顶部大图（横向滑动多图）
   - 图片来源角标（Pexels/Flickr/Wikimedia/Unsplash + 摄影师名）
   - POI 名称、分类、城市
   - 描述文本（来自 Wikipedia）
   - 营业时间（解析 OSM raw 格式）
   - 人均价格、游玩时长
   - 地图小缩略图（显示位置）
   - 数据来源标注（© OpenStreetMap contributors）

#### 3.8.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 离线 POI 查询 | 关闭网络，查询北京景点 | 返回本地数据库中北京景点列表 |
| 在线 Overpass 查询 | 开网，查询上海美食 | 返回结果，并缓存到本地数据库 |
| 缓存机制 | 关闭网络后再次查询上海美食 | 返回刚才缓存的数据 |
| 主备 Overpass 切换 | 模拟主实例超时 | 自动切换到备用实例 `overpass.kumi.systems` |
| Pexels 图片（主） | 点击景点 POI 查看详情 | 显示 Pexels 图片，角落显示摄影师名 |
| Flickr 降级 | 临时清空 PEXELS_API_KEY 后查看 POI 详情 | 降级使用 Flickr 图片，正常显示 |
| Wikimedia 降级 | 清空 Pexels/Flickr Key 后查看 | 显示 Wikimedia 图片，CC 版权说明正确 |
| POI 描述获取 | 查看故宫 POI 详情 | 显示来自 Wikipedia 的简短中文描述 |
| 营业时间显示 | 查看带营业时间的 POI | 正确显示"09:00-17:30"格式 |
| OSM 版权声明 | 查看 POI 详情页底部 | 显示"数据来源：© OpenStreetMap contributors" |
| **Mock切换验证** | 设置`USE_MOCK=false`后重启应用 | ServiceFactory使用真实POIService，数据来自Overpass |

---

### Task 09：灵感导入功能（Spider_XHS + 手动输入）

**前置任务**：Task 06（导航框架完成，可以开发灵感相关页面）  
**预计工期**：3-4天  
**任务类型**：🎨 前端（初期Mock） + 🔄 后期集成  
**可并行**：✅ 与 Task 07-08（后端服务开发）并行  
**适用 Cursor Rules**：`react-native.mdc` · `axios.mdc` · `zod.mdc` · `typescript.mdc`

> **前后端分离说明**：
> - 初期UI开发使用Mock解析结果（固定返回几个POI）
> - 真实Spider_XHS集成和POI匹配逻辑在Task 08完成后集成
> - 前端UI和交互流程可以完全独立开发测试

#### 3.9.1 开发内容

1. **链接解析服务（`src/services/InspirationParserService.ts`）**

   ```typescript
   class InspirationParserService {
     // 识别平台
     detectPlatform(url: string): 'xiaohongshu' | 'weibo' | 'instagram' | 'unknown'
     
     // 主要入口：解析小红书分享链接
     // 注意：需要用户配置 Cookie，引导用户从浏览器获取
     async parseXiaohongshu(url: string, cookie: string): Promise<ParsedContent>
     
     // 从解析内容提取地点关键词
     extractLocationKeywords(content: ParsedContent): string[]
     
     // 通过地点关键词查找 POI（Nominatim + Overpass）
     async resolveLocationsToPOIs(keywords: string[]): Promise<POI[]>
     
     // 保存导入记录
     async saveImport(userId: string, url: string, pois: POI[]): Promise<InspirationImport>
   }
   ```

2. **Mock灵感解析服务（`src/services/mock/MockInspirationService.ts`）**
   
   **用于前端开发阶段**：
   ```typescript
   export class MockInspirationService {
     async parseUrl(url: string): Promise<ParsedContent> {
       await new Promise(resolve => setTimeout(resolve, 1500)); // 模拟解析耗时
       
       // 返回固定Mock结果
       return {
         platform: 'xiaohongshu',
         title: '北京三日游攻略',
         content: '故宫、天坛、颐和园...',
         images: ['https://via.placeholder.com/400'],
         locations: ['故宫', '天坛', '颐和园'],
         pois: [
           MockData.pois.find(p => p.name === '故宫博物院')!,
           MockData.pois.find(p => p.name === '天坛')!,
           MockData.pois.find(p => p.name === '颐和园')!
         ]
       };
     }
     
     async searchPOIByKeyword(keyword: string): Promise<POI[]> {
       return MockData.pois.filter(p => p.name.includes(keyword));
     }
   }
   ```

3. **Spider_XHS 集成方案**（Task 08完成后集成）

   Spider_XHS（[cv-cat/Spider_XHS](https://github.com/cv-cat/Spider_XHS)）是 Python 项目，在移动端有两种集成路径：

   **方案A（推荐）：App 端 URL Schema 解析 + 用户手动提供内容**
   - 用户从小红书复制分享链接到 App
   - App 内置 HTTP 请求模拟小红书 Web 端接口，提取文本
   - 用户需从手机浏览器获取并粘贴 Cookie（App 内提供教程页面）

   **方案B：降级为关键词手动搜索**
   - 若链接解析失败（Cookie 失效/反爬限制）
   - 弹窗提示"自动解析失败，请输入你看到的地点名称"
   - 用户手动输入关键词，App 通过 POIService 搜索

4. **灵感导入 UI 流程**

   - **灵感主页（InspirationHomeScreen）**：
     - "导入灵感"按钮（+ 图标）
     - "我的灵感"入口
     - 最近导入的灵感卡片（最多3条）

   - **导入页面（ImportInspirationScreen）**：
     - 链接输入框（支持粘贴）
     - Cookie 配置入口（首次使用弹出说明）
     - 解析中状态（步骤：获取内容→提取地点→匹配POI→完成）
     - 解析结果预览列表（识别到的 POI）
     - 每个 POI 可勾选/取消勾选
     - "确认导入"按钮
     - **Mock模式**：直接返回固定的3个POI，无需真实解析

   - **Cookie 配置说明页**：
     - 图文说明如何从浏览器获取小红书 Cookie
     - Cookie 输入框（安全存储在本地 AsyncStorage）
     - 免责声明（仅作个人使用）

   - **我的灵感列表页（MyInspirationsScreen）**：
     - 历史导入记录列表（平台图标 + 时间 + POI 数量）
     - 左滑删除导入记录
     - 点击进入该次导入的 POI 列表

#### 3.9.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| **Mock模式UI验证** | 设置`USE_MOCK=true`，粘贴任意链接 | 显示解析Loading→返回3个Mock POI |
| 平台识别 | 粘贴小红书链接 | 显示"小红书"图标，进入解析流程 |
| Mock解析成功 | Mock模式下点击"解析" | 1.5秒后显示固定的故宫、天坛、颐和园3个POI |
| 降级提示（真实模式） | 切换到真实模式，粘贴链接但不配置Cookie | 显示友好提示，弹出手动搜索输入框 |
| 手动搜索添加 | 输入"故宫"点击搜索 | 搜索结果列表显示，可勾选 |
| 导入保存 | 勾选POI点击"确认导入" | 灵感列表出现该导入记录 |
| 导入记录删除 | 左滑删除一条导入记录 | 记录从列表消失，数据库删除 |
| Cookie 本地保存（真实模式） | 输入 Cookie 并保存 | 再次进入导入页面 Cookie 已预填 |
| **真实解析集成** | Task 08完成后，设置`USE_MOCK=false` | 使用真实Spider_XHS解析小红书链接 |

---

### Task 10：城市筛选功能

**前置任务**：Task 06（导航框架完成，可开发筛选页面）  
**预计工期**：2天  
**任务类型**：🎨 前端（使用Mock POI数据）  
**可并行**：✅ 与 Task 07-08（后端服务开发）并行  
**适用 Cursor Rules**：`react-native.mdc` · `zustand.mdc` · `react.mdc` · `typescript.mdc`

> **前后端分离说明**：使用MockPOIService提供的城市POI列表，UI和筛选逻辑完全独立开发。

#### 3.10.1 开发内容

1. **城市列表数据（`src/constants/cities.ts`）**
   - 内置50个国内外热门旅游城市
   - 字段：id, name, nameEn, country, region, coverImage
   - 覆盖：中国20城 + 东南亚10城 + 日韩5城 + 欧洲5城 + 其他10城

2. **城市筛选状态（`src/stores/filterStore.ts`）**

3. **城市筛选页面（`screens/CityFilterScreen.tsx`）**
   - 搜索框（实时筛选城市列表，300ms 防抖）
   - 热门城市网格（3列，城市封面图 + 名称）
   - 已选城市标签（横向滚动，带 × 删除）
   - 底部：分类标签多选（景点/美食/住宿）
   - 实时统计"已选 X 个城市，共 Y 个地点"
   - "开始探索"按钮（禁用状态：未选城市）

4. **筛选逻辑**
   - 已选城市 + 已选类别 → 查询 `ServiceFactory.getPOIService().getCityPOIs()`
   - **Mock模式**：直接返回Mock数据，无需联网
   - **真实模式**（Task 08完成后）：
     * 本地数据库优先
     * 本地无数据 → 触发 Overpass 在线同步（后台 + loading 提示）
   - 触发新的 FilterSession 记录

#### 3.10.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 城市搜索 | 输入"上海" | 列表实时过滤，只显示上海 |
| 多城市选择 | 选择北京 + 上海 | 两个城市在已选标签中显示 |
| 删除已选城市 | 点击已选城市的 × | 城市从标签中删除，地点统计更新 |
| 分类标签 | 选择"美食" | 统计数量只计美食类型 |
| 进入卡片筛选 | 点击"开始探索" | 跳转到 CardSwipeScreen，显示对应城市 POI 卡片 |
| 无数据时在线同步 | 选择"曼谷"（本地无数据） | 显示"正在加载曼谷数据..."，加载完成后可进入 |

---

### Task 11：POI卡片滑动决策功能

**前置任务**：Task 10（城市筛选完成，有筛选后的 POI 列表供卡片展示）  
**预计工期**：3-4天  
**任务类型**：🎨 前端（使用Mock卡片数据）  
**可并行**：✅ 与 Task 07-08（后端服务开发）并行  
**适用 Cursor Rules**：`react-native.mdc` · `react.mdc` · `zustand.mdc` · `typescript.mdc`

> **前后端分离说明**：
> - 卡片滑动UI和交互完全使用Mock POI数据
> - 决策记录保存到本地数据库
> - 图片使用placeholder，不依赖真实图片服务
> - Task 08完成后切换到真实POI数据和图片

#### 3.11.1 开发内容

1. **安装触感反馈依赖**
   ```bash
   npm install react-native-haptic-feedback
   ```

2. **自实现卡片滑动组件（基于 Reanimated + Gesture Handler）**
   - 基于 `react-native-reanimated` 3.x 和 `react-native-gesture-handler` 实现 Tinder 式卡片交互
   - 支持右滑（必去）、左滑（排除）、上滑（候选）三向手势
   - Spring 物理动画（damping: 15, stiffness: 150）
   - 卡片堆叠效果（当前+后2张预览）

3. **POI 卡片组件（`src/components/molecules/POICard.tsx`）**

   严格按照 Architecture.md 第 6.2.1 节布局：
   - 封面大图（expo-image Image 组件，占卡片 60% 高度）
   - 滑动方向提示文字（右滑显绿色"必去"，左滑显红色"跳过"，上滑显黄色"候选"）
   - POI 名称、城市、分类、评分、价格标签
   - 图片版权角标（Attribution）

3. **卡片滑动决策页（`screens/CardSwipeScreen.tsx`）**
   - 顶部：城市名 + 剩余数量
   - 卡片堆叠（当前+后2张预览）
   - 底部辅助按钮：排除 / 候选 / 必去
   - 撤销按钮（支持撤销上一步）

4. **决策记录逻辑**

   每次滑动调用 `filterStore.recordDecision()`，同步写入数据库，同时触发触感反馈。

5. **所有卡片滑完后 → 决策汇总页（`screens/SwipeResultScreen.tsx`）**
   - 必去列表（展示 POI 名称+分类，可删除）
   - 候选列表（可提升为必去，可删除）
   - 统计：X 个必去，Y 个候选
   - "生成行程"按钮 → 打开参数配置弹窗

6. **行程参数配置弹窗**
   - 出发日期（DatePicker）
   - 出行天数（1-14天 Slider）
   - 总预算（数字输入，货币单位）
   - 旅行风格（确认/修改）
   - 确认后跳转 TripGeneratingScreen

#### 3.11.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 卡片渲染 | 进入卡片滑动页 | POI 卡片正确显示，图片加载正常 |
| 右滑必去 | 右滑一张卡片 | 绿色"必去"浮现，触感震动，数据库 action=must_go |
| 左滑排除 | 左滑一张卡片 | 红色"跳过"浮现，震动，数据库 action=excluded |
| 上滑候选 | 上滑一张卡片 | 黄色"候选"浮现，震动，数据库 action=candidate |
| 撤销操作 | 点击撤销按钮 | 卡片飞回，数据库记录删除 |
| 滑完显示汇总 | 将所有卡片处理完 | 显示汇总页，必去/候选数量正确 |
| 生成参数弹窗 | 点击"生成行程" | 弹窗显示，日期/天数/预算均可输入 |

---

### Task 12：基础行程生成算法

**前置任务**：Task 11（有必去/候选列表和行程参数，可触发行程生成）  
**集成时机**：Task 08（POI服务）+ Task 07（地图服务）完成后切换到真实API  
**预计工期**：4-5天  
**任务类型**：🔄 全栈（前期Mock测试，后期真实API集成）  
**适用 Cursor Rules**：`typescript.mdc` · `jest.mdc`

> **前后端分离说明**：
> - 算法逻辑开发使用Mock POI坐标和固定距离
> - 不调用真实OSRM路线规划，使用Haversine公式估算
> - Task 07-08完成后集成真实地图服务和OSRM
> - 算法核心逻辑无需修改，只需替换距离计算方式

#### 3.12.1 开发内容

1. **路径优化器（`src/algorithms/RouteOptimizer.ts`）**

   ```typescript
   class RouteOptimizer {
     // Haversine 公式计算球面距离
     haversineKm(from: GeoPoint, to: GeoPoint): number
     
     // 贪心最近邻算法（初始解）
     nearestNeighbor(pois: POI[], startIdx?: number): POI[]
     
     // 2-opt 局部优化（改善初始解）
     twoOpt(route: POI[], maxIterations = 100): POI[]
     
     // 计算路线总步行距离（km）
     totalDistance(route: POI[]): number
   }
   ```

2. **时间分配器（`src/algorithms/TimeAllocator.ts`）**

   ```typescript
   class TimeAllocator {
     // 为每天的 POI 列表分配时间段
     // 考虑：营业时间、游玩时长、OSRM 交通时间、用餐时段
     allocate(dayPOIs: POI[], date: Date, startHour = 9): ItineraryItem[]
     
     // 检测给定时间段是否在 POI 营业时间内
     isWithinOpenHours(poi: POI, startTime: string, date: Date): boolean
     
     // 解析 OSM raw 营业时间格式（如 "Mo-Fr 09:00-18:00"）
     parseOpeningHours(raw: string): OpenPeriod[]
   }
   ```

3. **行程生成器（`src/algorithms/ItineraryGenerator.ts`）**

   ```typescript
   class ItineraryGenerator {
     async generate(params: GenerationParams): Promise<Trip> {
       // 1. 预处理：验证参数，过滤已排除 POI
       // 2. 分配 POI 到各天（优先必去，候选补充）
       // 3. 每天路径优化（RouteOptimizer）
       // 4. 获取交通时间
       //    - Mock模式：使用 RouteOptimizer.haversineKm() 估算
       //    - 真实模式：批量调用 OSRM（批量请求）
       // 5. 时间分配（TimeAllocator）
       // 6. 预算约束检查（超出时移除低优先级候选）
       // 7. 跨城市行李逻辑（插入寄存条目）
       // 8. 写入数据库，返回 Trip 对象
     }
     
     private async getTransportTime(from: GeoPoint, to: GeoPoint): Promise<number> {
       if (USE_MOCK) {
         // Mock: 用Haversine距离估算（步行4km/h）
         const distanceKm = RouteOptimizer.haversineKm(from, to);
         return (distanceKm / 4) * 60; // 返回分钟数
       }
       // 真实: 调用OSRM
       const route = await MapService.getRoute(from, to, 'walk');
       return route.durationSeconds / 60;
     }
   }
   ```

4. **行程生成 Loading 页（`screens/TripGeneratingScreen.tsx`）**

   - 5步进度动画（解析 POI → 优化路线 → 分配时间 → 检查预算 → 完成）
   - 每步用文字说明当前在做什么
   - 30 秒超时保护：超时后显示"计算超时，已为您简化方案"并提供降级结果
   - 成功后自动跳转 TripDetailScreen

5. **降级算法（超时/失败时）**
   - 按分类时段简单排序：景点上午，美食午/晚，住宿最后
   - 不做路径优化，直接生成基础版行程

#### 3.12.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| **Mock模式算法验证** | 设置`USE_MOCK=true`，5个必去POI生成3天行程 | 30秒内完成，使用Haversine估算距离 |
| 算法执行 | 5个必去 POI，生成3天行程 | 30秒内完成，无崩溃 |
| 必去 POI 全覆盖 | 检查生成行程 | 所有必去 POI 出现在行程中 |
| 排除 POI 不出现 | 检查行程所有条目 | 排除的 POI 均不在行程中 |
| 地理连续性 | 查看同天相邻 POI 距离 | 贪心优化后总距离 < 随机顺序 |
| 营业时间合规 | 查看景点安排时间 | 无在非营业时间安排的景点 |
| 降级算法 | 强制触发超时（暂时降低超时阈值至3s） | 30s超时后显示简化版行程，不卡死 |
| 数据库持久化 | 生成后重启应用 | 行程数据完整保存 |
| **真实OSRM集成** | Task 07完成后，设置`USE_MOCK=false` | 使用真实OSRM计算交通时间，更精确 |

---

### Task 13：行程列表视图与基础编辑

**前置任务**：Task 12（行程数据已在数据库中，需要列表视图展示和编辑）  
**预计工期**：3天  
**适用 Cursor Rules**：`react-native.mdc` · `react.mdc` · `zustand.mdc` · `typescript.mdc`

#### 3.13.1 开发内容

1. **安装拖拽排序依赖**
   ```bash
   npm install react-native-draggable-flatlist
   ```

2. **我的行程列表页（`screens/TripListScreen.tsx`）**
   - 行程卡片：封面图（自动取第一个 POI 图片）、标题、城市列表、日期区间、状态标签
   - 空状态 UI（插图 + "还没有行程，去发现灵感吧" + 跳转按钮）
   - 长按行程卡片：删除/重命名/分享选项（底部弹窗）
   - 下拉刷新

3. **行程详情-列表视图（`screens/TripDetailScreen.tsx` 的 `TripListView` 子组件）**

   严格按照 Architecture.md 第 6.2.2 节布局：
   - 顶部：行程标题（可点击内联编辑）、日期、预算概览
   - 天数 Tab 横向滚动
   - 时间轴列表（参照 `TimelineItem` + `TransportSegment` 组件）
   - 列表/地图视图切换按钮（地图功能 Task 14 实现）
   - 底部固定"+ 添加地点"按钮

4. **基础列表编辑功能**
   - **删除条目**：左滑显示红色删除按钮，点击带 Undo 提示（5秒内可撤销）
   - **拖拽排序**：长按进入拖拽模式，松手后自动重新计算时间
   - **添加条目**：点击"+"弹出 POISearchScreen（Modal）搜索并选择 POI 插入
   - **备注编辑**：点击条目备注图标弹出文本输入弹窗

5. **自动保存机制**
   - 每次编辑操作后 500ms 防抖自动写入数据库
   - 标题编辑后立即保存
   - 底部 Toast 提示"已保存"（仅首次提示）

#### 3.13.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 行程列表展示 | 进入行程 Tab | 已生成的行程卡片正确显示，含封面图 |
| 进入行程详情 | 点击行程卡片 | 正确显示每天时间轴，时间和 POI 一致 |
| 删除条目 | 左滑某条目删除 | 条目消失，前后时间重算，Undo 提示5秒 |
| Undo 删除 | 在5秒内点击 Undo | 条目恢复原位 |
| 拖拽排序 | 长按条目拖到另一位置 | 顺序改变，时间重新分配 |
| 添加条目 | 点击"+"搜索"天安门"并添加 | 天安门出现在指定位置，时间计算正确 |
| 自动保存 | 编辑后杀掉应用重新打开 | 编辑结果已持久化 |

---

### Task 14：地图视图与地图编辑

**前置任务**：Task 13（列表视图完成，地图是行程详情的第二视图，需要列表数据）  
**预计工期**：3-4天  
**适用 Cursor Rules**：`react-native.mdc` · `zustand.mdc` · `typescript.mdc`

#### 3.14.1 开发内容

1. **行程详情-地图视图（`TripMapView` 子组件）**

   严格按照 Architecture.md 第 6.2.3 节布局：
   - OSM 底图 + 当天 POI 标注（数字序号气泡，颜色区分类型）
   - 路径折线（按顺序连接 POI，颜色区分不同天）
   - 当前定位点（灰色，未激活行程时不显示）
   - 地图底部半透明卡片（可上拉展开完整列表）
   - 工具栏：定位按钮、适应边界按钮

2. **列表/地图视图联动**
   - 在列表点击某条目 → 地图跳转到该 POI 位置并高亮标注
   - 点击地图标注气泡 → 列表滚动到对应条目
   - 切换天数 → 地图重新渲染当天 POI + 路径

3. **地图编辑模式**
   - 右上角"编辑"按钮进入地图编辑模式
   - 编辑模式下：POI 标注可长按拖拽（调整位置）
   - 长按标注气泡：弹出操作菜单（查看详情/删除/设为当天首位）
   - "保存"/"取消"按钮

4. **Day 切换器**（集成在地图视图左下角）

5. **地图路径颜色**
   - 景点：主品牌橙色
   - 美食：绿色
   - 住宿：蓝色
   - 交通：灰色虚线

#### 3.14.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 地图视图加载 | 切换到地图视图 | OSM 底图正常，所有POI标注显示，有路径连线 |
| 序号标注 | 查看地图标注 | 每个 POI 标注有对应数字序号（①②③...） |
| 颜色区分 | 查看不同类型 POI 标注 | 景点/美食/住宿颜色不同 |
| 列表→地图联动 | 在列表中点击某条目 | 地图平移到该 POI 并高亮闪烁 |
| 地图→列表联动 | 点击地图标注气泡 | 下方列表滚动到对应条目 |
| 切换 Day | 点击 Day 2 | 地图显示 Day 2 的 POI 和路径 |
| 底部卡片上拉 | 上拉地图底部卡片 | 展开完整当天行程列表 |
| 地图编辑保存 | 拖拽标注后点击保存 | 坐标更新，列表和地图同步 |

---

### Task 15：行程实时重排功能

**前置任务**：Task 14（地图视图完成，实时重排同时依赖列表和地图展示）  
**预计工期**：2-3天  
**适用 Cursor Rules**：`typescript.mdc` · `react-native.mdc` · `jest.mdc`

#### 3.15.1 开发内容

1. **安装位置服务**
   ```bash
   npm install react-native-geolocation-service
   ```

2. **位置服务封装（`src/services/LocationService.ts`）**

3. **实时重排算法（`src/algorithms/RealtimeRescheduler.ts`）**

   ```typescript
   class RealtimeRescheduler {
     reschedule(
       todayItems: ItineraryItem[],
       currentLocation: GeoPoint,
       currentTime: string   // "14:30"
     ): RescheduleResult
     
     // 结果：{ completedItems, adjustedItems, skippedItems, skippedReasons }
   }
   ```

   重排逻辑：
   1. 已打卡条目 → 保留在顶部（completedItems）
   2. 根据当前时间推断哪些条目已来不及（营业时间过了）→ skippedItems
   3. 对剩余条目：从当前位置重新做贪心路径优化
   4. 调用 OSRM 重新计算到下一个 POI 的时间
   5. 重新分配时间段

4. **行程执行模式 UI**
   - 行程状态为 `active` 时，行程详情顶部显示"执行模式"横幅
   - "我到了 / 打卡" 按钮：标记当前正在进行的条目为已完成
   - "现在在哪？" 按钮：触发位置获取 + 重排
   - 重排弹窗：显示"已调整 X 个条目，跳过 Y 个"，可查看详情

5. **行程状态自动变更**
   - 行程开始日期到达 → 自动变更状态为 `active`
   - 所有条目打卡完成 → 提示"今日行程全部完成，是否标记整个行程为完成？"

#### 3.15.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 位置权限请求 | 点击"现在在哪？" | 弹出系统位置权限请求 |
| 打卡功能 | 点击"打卡"按钮 | 条目变灰+勾选，震动反馈 |
| 重排执行 | 点击"现在在哪？"（允许位置权限后） | 获取位置，重新计算剩余条目顺序和时间 |
| 已完成不重排 | 已打卡条目后触发重排 | 打卡条目保持不动，只重排未打卡部分 |
| 跳过信息 | 重排后查看结果弹窗 | 正确显示调整/跳过的条目数 |
| 地图同步 | 重排后切换到地图视图 | 地图路径和标注顺序与重排结果一致 |

---

### Task 16：汇率与签证信息功能

**前置任务**：Task 15（出行 Tab 的基础功能框架已就绪，汇率/签证是出行 Tab 的子功能）  
**预计工期**：2天  
**适用 Cursor Rules**：`axios.mdc` · `zod.mdc` · `react-native.mdc` · `typescript.mdc`

#### 3.16.1 开发内容

1. **Frankfurter 汇率服务（`src/api/frankfurterAPI.ts`）**

   ```typescript
   // 调用：https://api.frankfurter.dev/v1/latest?base=CNY
   // 无需 API Key，完全免费，每日更新
   async getLatestRates(baseCurrency: string): Promise<ExchangeRate>
   ```

   - 结果存入 `exchange_rate_cache` 表，24小时过期
   - 应用启动时后台静默更新

2. **汇率换算页（`screens/CurrencyScreen.tsx`）**
   - 基础货币选择（默认 CNY）
   - 输入金额（实时换算，防抖300ms）
   - 常用货币列表（CNY/USD/EUR/JPY/THB/KRW/SGD/HKD/GBP/AUD）
   - 汇率更新时间显示
   - 离线时：显示缓存汇率并注明"上次更新于 XX 小时前"

3. **签证静态数据服务（`src/services/VisaService.ts`）**

   - 读取 `assets/data/visa_data.json`（Task 04 已构建）
   - 按目的地国家和护照国籍查询

4. **签证查询页（`screens/VisaScreen.tsx`）**
   - 持有护照选择（默认：中国护照）
   - 目的地国家搜索
   - 签证类型展示（免签/落地签/电子签/签证）
   - 停留天数、所需材料、申请备注
   - 数据更新时间 + "信息仅供参考，请以官方为准"免责声明

5. **行程集成**
   - 行程中包含海外城市时，行程详情页顶部显示快捷汇率卡片
   - 点击跳转完整汇率/签证页

#### 3.16.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 汇率换算 | 输入1000元人民币，选择日元 | 显示当前汇率换算结果（约20000日元） |
| 离线汇率 | 关闭网络后打开汇率页 | 显示缓存汇率和"上次更新于X小时前" |
| 签证查询 | 选择中国护照、日本目的地 | 显示中国公民赴日本签证信息（需要签证）|
| 免签查询 | 选择中国护照、马尔代夫 | 显示免签，并说明可停留天数 |
| 数据免责声明 | 查看签证页 | 底部显示"仅供参考，以官方为准"声明 |
| 行程集成提示 | 创建含东京的行程，进入详情 | 顶部显示人民币→日元的快捷汇率卡片 |

---

### Task 17：航班搜索外链跳转

**前置任务**：Task 16（出行 Tab 功能继续完善）  
**预计工期**：2天  
**适用 Cursor Rules**：`react-native.mdc` · `typescript.mdc`

#### 3.17.1 开发内容

1. **航班搜索页（`screens/FlightSearchScreen.tsx`）**
   - 出发城市（带搜索）
   - 目的地城市（带搜索）
   - 出发日期（DatePicker）
   - 乘客数量（成人/儿童）
   - 单程/往返切换

2. **OTA 外链服务（`src/services/FlightService.ts`）**

   > 由于没有免费航班查询 API，采用"搜索参数拼接外链"方式：

   ```typescript
   // 生成携程搜索页 URL
   buildCtripUrl(params: FlightSearchParams): string {
     return `https://flights.ctrip.com/online/list/oneway-${params.from}-${params.to}?depdate=${params.date}`
   }
   
   // 生成去哪儿搜索页 URL
   buildQunarUrl(params: FlightSearchParams): string {
     return `https://flight.qunar.com/site/oneWay.htm?backfrom=${params.from}&backto=${params.to}&goDate=${params.date}`
   }
   
   // 打开系统浏览器
   openExternal(url: string): void {
     Linking.openURL(url)
   }
   ```

3. **搜索结果页（简化版）**
   - 展示多个 OTA 跳转按钮（携程、去哪儿、飞猪、天巡）
   - 每个按钮点击后通过 `Linking.openURL` 打开对应 App 或浏览器
   - 提示："我们将跳转到第三方平台完成预订"

4. **行程联动**
   - 在行程详情顶部，如有跨城市行程，显示"查找从X到Y的机票"快捷入口
   - 点击自动填充出发/目的地和日期

#### 3.17.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 表单填写 | 填写出发、目的地、日期 | 所有字段可输入，日期选择正常 |
| 携程跳转 | 点击"携程"按钮 | 打开系统浏览器/携程App，URL 含正确城市和日期 |
| 去哪儿跳转 | 点击"去哪儿"按钮 | 同上 |
| 行程联动 | 在含北京-上海跨城行程中 | 行程详情页显示"北京→上海"的机票快捷入口 |
| 联动自动填充 | 点击快捷入口 | 航班搜索页出发/目的地/日期已预填 |

---

### Task 18：行程分享与导出

**前置任务**：Task 17（行程功能完整，分享基于完整行程数据）  
**预计工期**：3天  
**适用 Cursor Rules**：`react-native.mdc` · `typescript.mdc`

#### 3.18.1 开发内容

1. **安装依赖**
   ```bash
   npm install react-native-share
   npm install react-native-view-shot
   ```

2. **分享图片生成服务（`src/services/ShareService.ts`）**

   ```typescript
   class ShareService {
     // 截图行程摘要卡片组件，生成分享图片
     async generateShareImage(tripId: string): Promise<string>
     
     // 生成行程深链接（本地 URL Schema + 行程 ID）
     generateDeepLink(tripId: string): string
     
     // 序列化行程数据为 JSON 字符串（用于分享/导出）
     serializeTrip(trip: Trip): string
     
     // 调用系统分享面板
     async shareToSystem(tripId: string): Promise<void>
   }
   ```

3. **行程分享卡片组件**（截图用，不直接展示给用户）
   - 城市封面图拼贴（最多4张）
   - 行程标题、天数、城市列表
   - 顶部 POI 亮点（最多3个）
   - 品牌 Logo + "J-Traveller" 文字
   - 适合 9:16 朋友圈比例

4. **行程导出 JSON**
   - 将完整行程数据（Trip + DailyPlans + Items + POI信息）序列化为 JSON
   - 保存到手机文件系统（Documents）
   - 系统分享面板分享该 JSON 文件（可发送给好友，好友可导入）

5. **行程导入（从 JSON 克隆）**
   - 接收系统分享的 JSON 文件
   - 解析后插入本地数据库，标注 `clonedFrom`
   - 弹窗预览行程信息，确认后导入

6. **分享入口**
   - 我的行程列表：长按行程卡片 → 底部弹窗 → 分享
   - 行程详情页：右上角 `⋮` 菜单 → 分享图片 / 导出 JSON

#### 3.18.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 生成分享图片 | 点击"分享图片" | 生成包含行程摘要的图片（可预览） |
| 系统分享面板 | 点击任意分享方式 | 弹出系统分享，图片附带 |
| 导出 JSON | 点击"导出行程" | 生成 JSON 文件，系统分享面板可选择发送到微信等 |
| 导入 JSON | 接收 JSON 文件，选择用 J-Traveller 打开 | App 解析成功，显示行程预览弹窗 |
| 克隆导入 | 确认导入 | 行程出现在我的行程列表，标注"来源：克隆自..." |
| 独立编辑 | 编辑克隆的行程 | 不影响原行程 |

---

### Task 19：离线缓存完善与错误处理强化

**前置任务**：Task 18（所有功能已开发，补强离线能力和错误处理）  
**预计工期**：2-3天  
**适用 Cursor Rules**：`react-native.mdc` · `axios.mdc` · `typescript.mdc`

#### 3.19.1 开发内容

1. **网络状态监听（`src/hooks/useNetworkStatus.ts`）**
   ```bash
   npm install @react-native-community/netinfo
   ```
   - 网络状态变化时 Toast 提示
   - 全局提供 `isOnline` 状态

2. **离线操作队列（`src/utils/OperationQueue.ts`）**
   - 离线时的编辑操作暂存到本地队列（AsyncStorage）
   - 恢复网络时自动执行队列中的操作

3. **全面实现 Architecture.md 第 8 节错误处理架构**
   - 实现 `AppError` 错误类体系
   - 实现 `ErrorHandler.withRetry()` 重试机制（应用到 Overpass、OSRM、Nominatim 请求）
   - 实现 Architecture.md 第 8.3 节各模块降级策略
   - 全局 `ErrorBoundary` 完善 `onError` 日志记录

4. **本地日志系统（`src/utils/logger.ts`）**
   - 日志写入本地文件（`react-native-fs` 写入）
   - 最多保留7天，10MB 限制
   - 设置页面"导出日志"功能（用于反馈问题）

5. **磁盘空间管理**
   - 图片缓存 LRU 清理（超过200MB时清理最旧的）
   - OSM 缓存7天过期清理
   - 设置页面"清理缓存"功能，显示当前占用

6. **NetworkStatusBar 集成**
   - 在 App 根组件中添加 NetworkStatusBar
   - 断网时顶部显示橙色条，恢复时自动消失

#### 3.19.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 离线行程查看 | 关闭网络，打开已生成的行程 | 行程完整显示（从本地数据库读取） |
| 离线提示 | 断网状态下打开 App | 顶部显示橙色"当前无网络连接"条 |
| Overpass 故障降级 | 模拟 Overpass 超时（修改 URL 为无效地址） | 自动切换备用实例，或显示"使用本地数据"提示 |
| OSRM 故障降级 | 模拟 OSRM 无响应 | 显示"交通时间为估算值"，用 Haversine 估算 |
| 错误重试 | 模拟网络短暂不稳定 | 自动重试3次（日志可见指数退避） |
| 缓存清理 | 点击设置中"清理缓存" | 显示清理前后的空间占用对比 |
| ErrorBoundary | 在代码中临时 throw Error | 显示 ErrorFallback UI，不白屏崩溃 |

---

### Task 20：性能优化与体验打磨

**前置任务**：Task 19（所有功能完整，全面性能优化）  
**预计工期**：3-4天  
**适用 Cursor Rules**：`react-native.mdc` · `react.mdc` · `typescript.mdc`

#### 3.20.1 开发内容

1. **启动性能优化（目标：冷启动 <3s）**
   - 安装 `react-native-splash-screen`，遮盖 RN 初始化过程
   - 数据库初始化移到后台（不阻塞 UI 渲染）
   - 检查并删除阻塞主线程的同步操作

2. **列表渲染优化（目标：>55fps）**
   - 所有 FlatList 添加 `windowSize`、`maxToRenderPerBatch`、`removeClippedSubviews` 参数
   - 时间轴列表项 `React.memo` 化
   - 使用 `useCallback` 防止列表 item 不必要重渲染

3. **动画优化**
   - 全面检查所有动画，确保 `useNativeDriver: true`
   - 替换 `Animated` 为 `Reanimated`（卡片滑动动画）
   - 卡片预加载：滑动时预加载下2张卡片图片

4. **行程生成算法优化（目标：<30s）**
   - 分析当前算法热点，重点优化 OSRM 请求次数
   - 批量请求：使用 OSRM `table` 服务一次获取 N×N 距离矩阵，替代逐个请求
   - 算法在单独的 `setTimeout` 中执行，避免阻塞 JS 线程

5. **体验打磨细节**
   - 安装 Lottie 动画（行程生成 Loading）：`npm install lottie-react-native`，从 [lottiefiles.com](https://lottiefiles.com) 选取免费旅行主题动画
   - 所有图片加载失败时显示对应分类占位图（SVG）
   - 空状态页面插图（SVG）
   - 确认所有底部弹窗统一使用 `@gorhom/bottom-sheet`（已在 Task 02 安装）
   - 触感反馈全面检查（卡片滑动、打卡、删除确认）

6. **内存泄漏检查**
   - 检查所有 `useEffect` 是否有正确的 cleanup
   - 检查位置监听是否在页面离开时停止
   - 检查 Axios 请求在页面卸载时是否取消

#### 3.20.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 首屏加载时间 | iOS Instruments 或 Android Profiler 测量 | 冷启动 <3000ms |
| 列表帧率 | 快速滚动行程列表，Profiler 观察 | 帧率不低于 55fps |
| 行程生成时间 | 用20个POI生成5天行程，计时 | <30000ms |
| Lottie 动画 | 触发行程生成 | 生成 Loading 页显示 Lottie 旅行动画 |
| 图片加载失败 | 断网后进入 POI 详情 | 显示占位图，无破图图标 |
| 卡片震动 | 右滑 POI 卡片 | 轻微震动反馈 |
| 内存稳定 | 连续操作 10 分钟，观察 Profiler | 内存无持续增长（无明显泄漏） |

---

### Task 21：测试与错误修复

**前置任务**：Task 20（性能优化完成，全功能回归测试）  
**预计工期**：3-5天  
**适用 Cursor Rules**：`jest.mdc` · `detox.mdc` · `pytest.mdc`

#### 3.21.1 开发内容

1. **单元测试（Jest）**
   ```bash
   npm install --save-dev @testing-library/react-native
   ```

   重点测试：
   - `RouteOptimizer.nearestNeighbor()` — 正确性和性能
   - `RouteOptimizer.twoOpt()` — 优化后距离 ≤ 初始解
   - `TimeAllocator.parseOpeningHours()` — 各种 OSM 格式解析
   - `TimeAllocator.isWithinOpenHours()` — 营业时间冲突检测
   - `ErrorHandler.withRetry()` — 重试逻辑
   - `CacheDAO` — 缓存过期逻辑

2. **端到端手动测试场景**（记录测试结果到文档）

   | 场景 | 测试步骤 | 预期结果 |
   |------|---------|---------|
   | 场景1: 新用户完整流程 | 新安装→注册→导入灵感→城市筛选→卡片决策→生成行程→查看地图 | 全流程无崩溃 |
   | 场景2: 行程编辑 | 生成行程→删除条目→拖拽排序→添加条目→保存 | 数据正确，时间重算 |
   | 场景3: 离线使用 | 断网→打开已有行程→查看地图→修改备注 | 功能可用，修改保存 |
   | 场景4: 出行工具 | 查汇率→查签证→搜索航班→跳转携程 | 功能正常，外链跳转 |
   | 场景5: 分享导出 | 分享行程图片→导出JSON→从JSON导入 | 图片生成，导入成功 |

3. **双端兼容测试**
   - iOS：16.x / 17.x 模拟器和真机
   - Android：API 30（Android 11）/ API 34（Android 14）

4. **Bug 修复优先级**
   - P0（必须修复）：崩溃、数据丢失、核心功能无法使用
   - P1（应修复）：功能异常、数据错误
   - P2（可修复）：UI 偏差、性能问题
   - P3（后续版本）：体验优化、边缘功能缺失

#### 3.21.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| 单元测试通过率 | `npm test` | ≥95% 测试用例通过 |
| 5个测试场景 | 手动执行并记录 | 5个场景均无 P0/P1 Bug |
| iOS 兼容 | iOS 16 + iOS 17 模拟器 | 主要功能正常 |
| Android 兼容 | API 30 + API 34 | 主要功能正常 |
| 崩溃率 | 执行50次行程生成+50次卡片滑动 | 零崩溃 |
| P0 Bug 清零 | 修复清单确认 | 无遗留 P0 Bug |

---

### Task 22：发布准备与上线

**前置任务**：Task 21（测试完成，所有 P0 Bug 已修复）  
**预计工期**：3-5天（含审核等待时间）  
**适用 Cursor Rules**：`github-actions.mdc` · `git.mdc`

#### 3.22.1 开发内容

1. **应用图标与启动屏**
   - 设计应用图标（建议使用 Figma，导出全部尺寸）
   - iOS：1024×1024（App Store），各模拟器尺寸
   - Android：48dp / 72dp / 96dp / 144dp / 192dp（适配密度）
   - 启动屏设计（品牌色背景 + Logo）

2. **隐私政策与服务条款**
   - 创建隐私政策网页（可使用 GitHub Pages 免费托管）
   - 内容要点：收集哪些数据（位置：仅执行时）、Cookie 存储用途、数据删除权利
   - 创建服务条款网页
   - 在注册页面添加链接（必须，否则审核被拒）

3. **App Store 上架材料**
   - 应用截图：5张（iPhone 6.5英寸），展示核心功能
   - 可选预览视频（效果更好）
   - 应用名称：J-Traveller（确认无商标冲突）
   - 副标题：灵感旅行，智能规划
   - 关键词：旅游 行程 攻略 旅行计划 景点 出行
   - 描述（中英文，重点突出核心价值）

4. **Google Play 上架材料**
   - 特色图（1024×500px）
   - 截图（Phone）
   - 应用描述（中文简体）
   - 内容分级问卷（填写）

5. **Release 构建**
   - iOS：Xcode Archive → Export IPA → 上传 App Store Connect
   - Android：`./gradlew bundleRelease` → 签名 → 上传 Google Play Console
   - 版本号：1.0.0，Build/VersionCode：1

6. **上线后监控准备**
   - 配置 Sentry Release Tracking（绑定版本号，基础集成已在 Task 01 完成）
   - 配置 Sentry Source Map 上传（Release 构建时自动上传）
   - App Store Connect 邮件通知开启
   - Google Play Console 崩溃报告开启

#### 3.22.2 验收标准

| 验证项 | 验证方法 | 通过标准 |
|-------|---------|---------|
| Release 构建成功 | iOS Archive + Android bundleRelease | 两端构建均无报错 |
| 应用图标正确 | 安装 Release 包到设备 | 桌面图标显示正确 |
| 隐私政策可访问 | 点击注册页隐私政策链接 | 成功打开隐私政策网页 |
| TestFlight 可用 | 上传到 TestFlight 后安装测试 | 安装成功，主要功能可用 |
| Google Play 内测 | 上传到内测轨道，安装测试 | 安装成功，功能正常 |
| App Store 审核通过 | 提交审核等待结果 | 审核通过，状态变为"可以出售" |
| Google Play 审核通过 | 提交正式发布 | 审核通过，状态变为"已发布" |
| 上线后验证 | 从商店重新下载安装 | 功能与测试版一致，Sentry 零崩溃记录 |

---

## 4. 开发阶段里程碑

| 里程碑 | 完成任务 | 关键可交付物 | 核心验收标准 |
|-------|---------|------------|------------|
| **M1: 工程与Mock基础** | Task 01-03 | 可运行App + Mock数据服务层 | 双端运行，Mock Service可切换，Sentry已集成 |
| **M2: 前端UI完整（Mock模式）** | Task 05-06, 09-11 | 完整UI流程（登录→导航→灵感→筛选→卡片） | 所有前端交互可用Mock数据完整演示，无需后端 |
| **M3: 后端服务就绪** | Task 04d, 07-08 | Supabase Auth + OSM地图 + POI多源服务 | 真实OTP发送成功，OSM瓦片加载，Pexels图片显示 |
| **M4: 数据准备完成** | Task 04a/b/c | POI种子数据库（750+条） | seed_pois.db生成，包含5城市完整POI数据 |
| **M5: 前后端集成** | 切换USE_MOCK=false | Mock→真实API完整切换 | 所有功能使用真实数据正常运行 |
| **M6: 行程核心功能** | Task 12-14 | 行程生成+列表+地图 | 生成行程，列表/地图联动编辑 |
| **M7: 功能完整** | Task 15-18 | 重排+出行工具+分享 | 所有核心功能可用 |
| **M8: 上线** | Task 19-22 | 正式发布版本 | 通过App Store + Google Play审核 |

### 里程碑时间线（优化后）

```
Week 1-2   ■■■■ M1: 工程与Mock基础
Week 3-5   ════════════════════════╗
           ■■■■ M2: 前端UI (Mock)  ║  三线并行
           ▓▓▓▓ M3: 后端服务       ║  节省 9-13 天
           ░░░░ M4: 数据准备       ║
Week 6     ════════════════════════╝
           ●●●● M5: 前后端集成（关键节点）
Week 7-10  ■■■■■■■■ M6: 行程核心功能
Week 11-14 ■■■■■■■■ M7: 功能完整
Week 15-20 ■■■■■■■■■■■■ M8: 测试与上线
```

**关键优化点**：
- Week 3-5：前端（M2）、后端（M3）、数据（M4）三线并行，传统串行需15天，优化后仅需9天
- Week 6：前后端集成周，切换`USE_MOCK=false`，验证所有功能
- 总工期：从传统的 **20-22周** 缩短至 **15-18周**，节省约 **5-7周**

---

## 5. 免费资源使用注意事项

| 资源 | 使用限制 | 遵守要求 |
|------|---------|---------|
| OpenStreetMap 瓦片 | 遵守 [Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/) | User-Agent 标注 App 名称；瓦片缓存不超过30天 |
| Overpass API（主） | 公共实例，建议请求间隔 ≥ 1s | 避免高频批量请求；大批量用专用实例 |
| Overpass API（备） | kumi.systems，同上 | 作为主实例自动故障切换，不主动优先使用 |
| Nominatim | 最多 1 req/s | 必须设置 User-Agent（含联系邮箱）；禁止批量地理编码 |
| OSRM 公共实例 | 无官方 SLA | 路线请求可能偶发超时，需容错处理 |
| **Pexels API ★** | 需免费注册 Key，**无速率限制** | 图片旁显示摄影师姓名；不得将图片二次分发 |
| **Flickr API** | 需免费注册 Key，3600 req/hr | 仅使用 CC/公域授权图片（license 1/2/4/5/7/9/10）；显示作者名+License |
| Wikimedia Commons | 无限制，无需 Key | CC 协议图片必须显示作者 + License 类型，点击可查看原页面 |
| Unsplash | 需免费注册 Key，50 req/hr | 必须显示摄影师姓名并链接 unsplash.com；禁止未经许可的图片再分发 |
| Google Images Scraper | Apify 按使用量计费（有免费额度） | 仅用于离线 POI 数据库预构建，不在 App 内直接展示 |
| Frankfurter | 无限制，无需 Key | 标注"汇率数据来源：欧洲央行（ECB）" |
| Wikipedia / WikiData | 无限制 | 标注"数据来源：Wikipedia"，内容遵循 CC BY-SA 4.0 |
| Spider_XHS | 个人/学习使用 | 需用户自行提供 Cookie；App 内注明仅供个人使用，不做商业用途 |
| pyairbnb | 开源，仅供研究 | 仅用于离线数据库预构建；数据仅展示基础信息，不展示 Airbnb 原始图片 |
| Airbnb Scraper (Apify) | 有免费额度 | 同 pyairbnb，仅用于离线预构建 |
| HotelSpider / hotel_Crawling | 学习/研究用途 | 不实时爬取；仅构建离线索引数据包；用户选择住宿时跳转 OTA 预订 |

---

## 6. 风险与对策

| 风险 | 可能性 | 影响 | 对策 |
|------|-------|------|------|
| 小红书反爬机制升级 | 高 | 灵感导入功能失效 | 提供手动输入地点名称作为主要降级方案 |
| Overpass 公共实例拥堵 | 中 | POI 搜索变慢 | 配置主备实例，必要时考虑自建 Overpass |
| OSRM 公共实例不稳定 | 中 | 路线规划失败 | Haversine 距离估算作为降级方案 |
| OSM Tile 封禁 | 低 | 地图显示失败 | 配置多个 OSM 镜像源（如 OpenTopoMap） |
| 苹果审核被拒 | 中 | 发布延迟 | 提前准备好隐私政策、位置权限说明 |
| 算法超时卡死 | 中 | 用户体验差 | 30s 强制超时 + 降级简化版行程 |
| Supabase 免费额度用尽 | 低 | Auth 服务受限 | 免费额度 50K MAU 远超个人项目需求；付费计划 $25/月可扩容 |
| 短信服务商接入问题 | 中 | 用户无法注册 | 开发环境使用测试手机号；预备 2 家短信服务商 |

---

## 7. 总体时间线与工期预估（前后端分离优化版）

### 7.1 工期汇总

| 阶段 | 任务 | 预估工期 | 并行方式 | 实际关键路径工期 |
|------|------|---------|---------|----------------|
| 工程基础 | Task 01 | 2天 | - | 2天 |
| 组件与数据库+Mock | Task 02 + Task 03 | 2-3天 + 3天 | 串行 | 5-6天 |
| **前后端并行阶段** | | | | |
| └ 前端UI开发 | Task 05-06, 09-11 | 2+2+4+2+4 = 14天 | 前端用Mock | **14天** |
| └ 后端服务 | Task 04d + Task 07-08 | 2+3+3 = 8天 | 后端开发 | 8天 ⊂ 14天 |
| └ 数据准备 | Task 04a/b/c | 2+2+2 = 6天 | 数据采集 | 6天 ⊂ 14天 |
| **前后端集成** | 切换USE_MOCK | 1-2天 | 联调测试 | 1-2天 |
| 行程核心 | Task 12-14 | 5+3+4 = 12天 | 串行 | 10-12天 |
| 功能完善 | Task 15-18 | 3+2+2+3 = 10天 | 串行 | 9-11天 |
| 优化与上线 | Task 19-22 | 3+4+5+5 = 17天 | 串行 | 11-17天 |
| **合计（优化前）** | | | | **70-85 个工作日** |
| **合计（优化后）** | | | **前后端并行** | **48-63 个工作日** |
| **节省工期** | | | | **约 22 个工作日（4-5周）** |

### 7.2 推荐时间线（前后端分离版，含 20% 缓冲）

| 月份 | 周数 | 前端开发 🎨 | 后端开发 ⚙️ | 数据准备 🗄️ | 里程碑 |
|------|------|-----------|-----------|-----------|-------|
| 第1月 | W1 | Task 01: 项目初始化 | - | - | |
| | W2 | Task 02: 组件库 | - | - | |
| | W3 | Task 03: 数据库+Mock Service | - | - | **M1: Mock基础** |
| | W4 | Task 05-06: 登录+导航（Mock） | Task 04d: Supabase Auth | Task 04a: POI采集 | |
| 第2月 | W5 | Task 09: 灵感导入（Mock） | Task 07: OSM地图 | Task 04b: 图片获取 | |
| | W6 | Task 10-11: 筛选+卡片（Mock） | Task 08: POI服务 | Task 04c: 住宿数据 | **M2: 前端UI完整** |
| | W7 | - | 完善API性能 | 数据打包 | **M3: 后端就绪** / **M4: 数据完成** |
| | W8 | **前后端集成周** | **联调测试** | - | **M5: 集成完成** |
| 第3月 | W9-10 | Task 12: 行程生成算法 | - | - | |
| | W11-12 | Task 13-14: 列表+地图视图 | - | - | **M6: 行程核心** |
| 第4月 | W13-14 | Task 15-16: 重排+汇率签证 | - | - | |
| | W15-16 | Task 17-18: 航班+分享 | - | - | **M7: 功能完整** |
| 第5月 | W17-18 | Task 19-20: 缓存+性能优化 | - | - | |
| | W19-20 | Task 21-22: 测试+发布 | - | - | **M8: 上线** |

### 7.3 对比传统串行开发

| 开发方式 | 关键路径工期 | 总周期 | 优势/劣势 |
|---------|------------|-------|---------|
| **传统串行** | 70-85工作日 | 约20周（5个月） | ❌ 前端等待后端，大量空闲时间 |
| **前后端分离（优化）** | 48-63工作日 | 约15周（3.5-4个月） | ✅ 前后端并行，节省4-5周 |

> **总工期预估：约 3.5-4 个月**（单人全职开发，采用前后端分离）
> 
> **风险缓冲**：
> - 前后端集成联调可能额外增加 2-3 天
> - 爬虫调试/反爬策略适配可能额外增加 3-5 天
> - 双端原生配置问题（CocoaPods/Gradle）可能额外增加 2-3 天
> - App Store 首次审核可能被拒，预留 1-2 周处理审核反馈
> - Supabase Auth 短信服务商接入调试预留 1-2 天

---

**文档版本**：V4.0  
**编写日期**：2026-03-17  
**开发者**：个人独立开发  
**主要更新**：

- V2.0: 新增 Task 04（Python POI 种子数据库构建）；地图改为 OpenStreetMap；POI 数据改为 Overpass API；灵感导入改用 Spider_XHS；汇率改用 Frankfurter API；航班改为多 OTA 外链
- V2.1: Task 04 图片脚本升级为多源优先级策略（Pexels★→Flickr→Wikimedia→Unsplash）；新增 Airbnb 民宿爬取（pyairbnb）；Task 08 图片服务重构为 ImageService 多源瀑布式；完善免费资源使用注意事项（新增 Pexels/Flickr/pyairbnb/Airbnb Scraper）
- V2.2: 全部 22 个任务新增「适用 Cursor Rules」字段，明确每个开发阶段应激活的规则文件，与 Architecture.md V2.2 第14章对应
- V2.3: Task 04 拆分为 04a/04b/04c 三个子任务 + 新增 Task 04d（Supabase Auth 后端服务搭建）；标注可并行任务优化关键路径；Sentry 集成提前至 Task 01；Task 02 增加 @gorhom/bottom-sheet 依赖；Task 11 卡片滑动改为自实现（Reanimated + Gesture Handler）；更新过时依赖引用（expo-image 替代 fast-image）；新增第7章「总体时间线与工期预估」；"零成本运行"调整为"低成本运行"
- V3.0: 采用前后端分离开发策略，新增Mock数据服务层；新增第1.3节「前后端分离开发策略」；Task 03新增Mock Service实现；Task 05-11标注使用Mock数据；Task 12行程生成算法支持Mock/真实模式切换；更新开发任务总览；重构里程碑定义；优化第7章时间线，节省4-5周工期
- **V4.0（本版本）**：
  * **核心架构调整**：全面贯彻数据驱动+垂直切片开发方法论
  * 新增第1.2节「核心原则」，明确数据驱动和垂直切片为首要原则
  * **新增第1.3节「全局数据契约」**，定义POI/User/Trip等核心数据接口，强制所有数据源遵守统一结构
  * **新增第1.4节「数据调用策略优化」**，详细定义三种数据模式：
    - 🆓 真实数据（Real Data）：免费API直接使用（Overpass/Nominatim/OSRM等）
    - 💰 样本缓存（Sample Caching）：LLM生成数据使用本地样本库（10-20条），避免开发阶段API费用
    - ⏱️ 逻辑Mock（UX Mocking）：模拟网络延迟以调试Loading状态
  * **新增第1.5.2节「垂直切片开发顺序」**，明确按用户操作流程（首页→登录→导入→筛选→规划）逐模块开发
  * **新增第1.6节「样式变量化与UI库使用」**：
    - 强制要求Task 02先行定义全局theme.ts，禁止硬编码颜色/间距/圆角
    - 澄清React Native环境下UI库选型（React Native Paper + 自定义Design System，非Web端的Element Plus/Ant Design）
    - 可选集成NativeWind提供Tailwind-like utility classes
  * **Task 03大幅扩展**：
    - 新增`src/types/DataContract.ts`全局数据契约定义（包含dataSource字段标识数据来源）
    - MockData严格遵守DataContract接口，确保Mock数据与真实数据100%结构一致
    - 新增SampleLibrary样本缓存库，预置10-20条典型LLM解析结果
    - 新增三种环境变量：USE_MOCK（Mock服务）/USE_SAMPLE_CACHE（样本缓存）/UX_MOCK（延迟模拟）
  * **Task 02新增**：
    - 详细定义全局theme.ts结构（colors/radius/shadows/spacing/typography）
    - 强制规则：禁止硬编码任何样式值，必须使用主题变量
    - 安装NativeWind作为可选项
  * 所有验收标准新增数据契约一致性验证、数据来源标识验证、样本缓存验证
  * 更新开发原则优先级：数据驱动和垂直切片排在首位

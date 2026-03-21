# 项目依赖版本记录 (dependencies.md)

> **最后更新时间**: 2026-03-18

## 核心依赖 (Dependencies)

### 根目录 (d:\J-Traveller\package.json)
| 库名 | 版本号 | 说明 |
| :--- | :--- | :--- |
| @gorhom/bottom-sheet | ^5.2.8 | 底部抽屉组件 |
| nativewind | ^4.2.3 | Tailwind CSS for React Native |
| react-native-error-boundary | 1.1.17 | 错误边界处理（1.1.17 无 safe-area-context peer，兼容 Expo SDK 52） |
| react-native-gesture-handler | ^2.30.0 | 手势处理 |
| react-native-paper | ^5.15.0 | UI 组件库 |
| react-native-reanimated | ^4.2.2 | 动画引擎 |
| react-native-safe-area-context | ^5.7.0 | 安全区域处理 |
| react-native-svg | ^15.15.3 | SVG 支持 |
| react-native-worklets-core | ^1.6.3 | Worklets 核心库 |
| tailwindcss | ^3.4.19 | 样式框架 |

### JTraveller 目录 (d:\J-Traveller\JTraveller\package.json)
| 库名 | 版本号 | 说明 |
| :--- | :--- | :--- |
| nativewind | ^4.2.3 | Tailwind CSS for React Native |
| @expo/vector-icons | ~14.0.4 | 图标库 |
| @gorhom/bottom-sheet | ^5.0.0 | 底部抽屉组件 |
| @nozbe/watermelondb | ^0.28.0 | 数据库 (WatermelonDB，>=0.27.1 支持 RN 0.73+ Bridgeless) |
| @nozbe/with-observables | ^0.28.0 | 响应式数据绑定 |
| @react-native-async-storage/async-storage | 1.23.1 | 本地存储 |
| expo | ~52.0.37 | Expo SDK |
| expo-blur | ~14.0.3 | 高斯模糊效果 |
| expo-constants | ~17.0.7 | Expo 常量 |
| expo-font | ~13.0.4 | 字体支持 |
| expo-haptics | ~14.0.3 | 触感反馈 |
| expo-linking | ~7.0.5 | 深度链接 |
| expo-router | ~4.0.17 | 路由管理器 |
| expo-splash-screen | ~0.29.22 | 启动页 |
| expo-status-bar | ~2.0.1 | 状态栏控制 |
| expo-symbols | ~0.2.2 | 符号支持 |
| expo-system-ui | ~4.0.8 | 系统 UI 控制 |
| expo-web-browser | ~14.0.2 | 应用内浏览器 |
| react | 18.3.1 | React 核心 |
| react-dom | 18.3.1 | React DOM (Web) |
| react-native | 0.76.7 | React Native 核心 |
| react-native-gesture-handler | ~2.20.2 | 手势处理 |
| @react-native-community/datetimepicker | ^8.2.0 | 原生日期选择器核心 |
| react-native-modal-datetime-picker | ^18.0.0 | 日期选择器模态框包装器 |
| react-native-reanimated | ~3.16.1 | 动画引擎 |
| react-native-safe-area-context | 4.12.0 | 安全区域处理 |
| react-native-screens | ~4.4.0 | 屏幕管理 |
| react-native-web | ~0.19.13 | React Native Web 支持 |

## 开发依赖 (DevDependencies)

### JTraveller 目录
| 库名 | 版本号 | 说明 |
| :--- | :--- | :--- |
| @babel/core | ^7.24.7 | Babel 核心 |
| @babel/plugin-transform-logical-assignment-operators | ^7.28.6 | Babel 插件 |
| @morrowdigital/watermelondb-expo-plugin | ^2.3.3 | WatermelonDB Expo 插件 |
| @types/jest | ^29.5.12 | Jest 类型定义 |
| @types/react | ~18.3.12 | React 类型定义 |
| @types/react-test-renderer | ^18.0.7 | React 测试渲染器类型 |
| eslint | ^8.57.0 | 代码检查 |
| eslint-config-expo | ~8.0.1 | Expo ESLint 配置 |
| jest | ^29.7.0 | 测试框架 |
| jest-expo | ~52.0.5 | Expo Jest 预设 |
| react-test-renderer | 18.3.1 | React 测试渲染器 |
| tailwindcss | ^3.4.17 | Tailwind CSS（NativeWind 依赖） |
| typescript | ~5.3.3 | TypeScript 编译器 |

## Python 脚本依赖 (scripts/requirements.txt)

> Task 04a 数据采集脚本独立于主项目，与 Node/React Native 无冲突。

| 库名 | 版本号 | 说明 |
| :--- | :--- | :--- |
| requests | >=2.28.0 | HTTP 请求（Overpass API、高德 API） |
| python-dotenv | >=1.0.0 | 从 .env 加载环境变量，保护 API Key 不提交 |
| scrapling | （可选，未锁定） | 自适应爬虫框架 [Scrapling](https://github.com/D4Vinci/Scrapling)；需 fetchers 时 `pip install "scrapling[fetchers]"` 并执行 `scrapling install`。Cursor 规则见 `.cursor/rules/scrapling.mdc` |

## 变更记录 (Change Log)
- **2026-03-21**: Cursor 开发参考新增 Scrapling（`.cursor/rules/scrapling.mdc`）；`dependencies.md` 记录为可选 Python 依赖。
- **2026-03-19**: 新增 python-dotenv，支持从 .env 加载 AMAP_KEY，避免密钥泄露。
- **2026-03-19**: 新增 Python 脚本依赖（Task 04a），`scripts/requirements.txt` 仅含 requests。
- **2026-03-18**: 初始化 `dependencies.md` 文件，同步当前项目所有 `package.json` 中的依赖版本。
